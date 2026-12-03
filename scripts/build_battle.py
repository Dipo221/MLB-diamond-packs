#!/usr/bin/env python3
"""2026 全聯盟資料 → data/battle-2026.json（對戰模擬用，GAME_DESIGN.md §6）。

內容：
- league：聯盟平均每打席的結果比率（log5 的基準）
- teams：30 隊的 2026 陣容（9 棒＋守位、5 人輪值、3 人牛棚，第一位是終結者）、戰績、難度
- players：模擬會用到的球員：每打席／每位打者的結果比率（已經拉回平均）、先發每場面對打者數
- temps：臨時球員名單（各守位數據低於聯盟平均的真實球員），空位由這裡隨機補

只用 Python 標準函式庫。產生的 JSON 不可手改。
用法：python3 scripts/build_battle.py
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
EVENTS = ["SO", "BB", "HBP", "1B", "2B", "3B", "HR"]
REGRESS = 200          # 拉回平均：加上 200 個聯盟平均打席／打者
FIELD = ["C", "SS", "CF", "2B", "3B", "RF", "LF", "1B"]  # 排對手陣容時，先排難找的守位


def bat_rates(b, lg):
    pa = b["PA"]
    single = b["H"] - b["2B"] - b["3B"] - b["HR"]
    raw = {"SO": b["SO"], "BB": b["BB"], "HBP": b["HBP"], "1B": single, "2B": b["2B"], "3B": b["3B"], "HR": b["HR"]}
    return {e: round((raw[e] + lg[e] * REGRESS) / (pa + REGRESS), 5) for e in EVENTS}


def pit_rates(t, lg):
    bf = t["BF"]
    single = t["H"] - t["2B"] - t["3B"] - t["HR"]
    raw = {"SO": t["SO"], "BB": t["BB"], "HBP": t["HBP"], "1B": single, "2B": t["2B"], "3B": t["3B"], "HR": t["HR"]}
    return {e: round((raw[e] + lg[e] * REGRESS) / (bf + REGRESS), 5) for e in EVENTS}


def bf_per_start(t):
    if not t["GS"]:
        return 0
    relief = t["G"] - t["GS"]
    est = (t["BF"] - relief * 4.3) / t["GS"]
    return round(max(12, min(30, est)), 1)


def real_lineup(tid, games, P):
    """真實常用打線：依 2026 每場先發打線統計。
    守位：(先發場數, 球員, 守位) 由多到少，球員和守位都還沒被用掉就排進去（9 個位置含 DH）。
    棒次：這 9 人在這隊先發時的平均棒次，由小到大。"""
    starts, spots, n = {}, {}, 0
    for g in games:
        for side in ("away", "home"):
            if g[side]["team"] != tid:
                continue
            n += 1
            for i, (pid, pos) in enumerate(g[side]["order"]):
                if str(pid) not in P or not P[str(pid)].get("bat"):
                    continue
                starts[(pid, pos)] = starts.get((pid, pos), 0) + 1
                spots.setdefault(pid, []).append(i + 1)
    if not n:
        return None
    lineup, used_p, used_pos = [], set(), set()
    for (pid, pos), c in sorted(starts.items(), key=lambda kv: -kv[1]):
        if pos in FIELD + ["DH"] and pid not in used_p and pos not in used_pos:
            lineup.append({"id": pid, "pos": pos, "starts": c})
            used_p.add(pid); used_pos.add(pos)
    for pos in FIELD + ["DH"]:   # 很少見：某守位沒人，補先發最多的剩餘球員
        if pos not in used_pos:
            total = {}
            for (pid, _), c in starts.items():
                if pid not in used_p:
                    total[pid] = total.get(pid, 0) + c
            pid = max(total, key=total.get)
            lineup.append({"id": pid, "pos": pos, "starts": 0})
            used_p.add(pid); used_pos.add(pos)
    for s in lineup:
        sp = spots[s["id"]]
        s["spot"] = round(sum(sp) / len(sp), 2)
    lineup.sort(key=lambda s: s["spot"])
    return lineup


def pa_lineup(ros, P):
    """沒有逐場打線資料時的備案：各守位打席最多的人，棒次依 OBP×1.8＋SLG。"""
    hitters = [h for h in ros["hitters"] if P[str(h["id"])].get("bat")]
    pa_on_team = {h["id"]: h["PA"] for h in hitters}
    lineup, taken = [], set()
    for pos in FIELD:
        cands = [h["id"] for h in hitters if h["id"] not in taken and pos in P[str(h["id"])]["pos"]]
        if not cands:
            cands = [h["id"] for h in hitters if h["id"] not in taken]
        pid = max(cands, key=lambda i: pa_on_team[i])
        lineup.append({"id": pid, "pos": pos})
        taken.add(pid)
    dh = max((h["id"] for h in hitters if h["id"] not in taken), key=lambda i: pa_on_team[i])
    lineup.append({"id": dh, "pos": "DH"})

    def run_value(i):
        b = P[str(i)]["bat"]
        try:
            return float(b["OBP"]) * 1.8 + float(b["SLG"])
        except (TypeError, ValueError):
            return 0
    lineup.sort(key=lambda s: -run_value(s["id"]))
    return lineup


def ops(p):
    try:
        return float(p["bat"]["OPS"])
    except (KeyError, TypeError, ValueError):
        return 0.0


def main():
    import argparse
    ap = argparse.ArgumentParser()
    ap.add_argument("--temp-lo", type=float, default=0.15, help="臨時打者 OPS 百分位下限")
    ap.add_argument("--temp-hi", type=float, default=0.45, help="臨時打者 OPS 百分位上限")
    ap.add_argument("--out", help="輸出路徑（預設 data/battle-<季>.json）")
    args = ap.parse_args()
    lg_all = json.loads((ROOT / "data" / "league-2026.json").read_text(encoding="utf-8"))
    pool = json.loads((ROOT / "data" / "pool.json").read_text(encoding="utf-8"))
    L = lg_all["league"]
    lg = {e: L[e] for e in EVENTS}
    lg["SO"] = L["SO"]
    P = lg_all["players"]
    used = set()
    cache = ROOT / "data" / "cache" / f"lineups-{lg_all['season']}.json"
    games = json.loads(cache.read_text()) if cache.exists() else None
    print("對手打線：" + (f"真實常用打線（{len(games)} 場先發紀錄）" if games else "依打席數與成績（沒有 data/cache/lineups，先跑 fetch_lineups.py）"))

    teams = {}
    for tid, t in lg_all["teams"].items():
        ros = lg_all["rosters"][tid]
        lineup = real_lineup(int(tid), games, P) if games else None
        if lineup is None:
            lineup = pa_lineup(ros, P)
        pitchers = [x for x in ros["pitchers"] if P[str(x["id"])].get("pit")]
        rotation = [x["id"] for x in sorted(pitchers, key=lambda x: -x["GS"]) if x["GS"] > 0][:5]
        pen = sorted((x for x in pitchers if x["id"] not in rotation and x["GS"] <= 3),
                     key=lambda x: -(x["SV"] * 3 + x["HLD"] * 2 + x["G"]))[:3]
        bullpen = [x["id"] for x in pen]
        teams[t["abbr"]] = {"abbr": t["abbr"], "name": t["name"], "primary": t["primary"], "secondary": t["secondary"],
                            "w": t["w"], "l": t["l"], "tier": t["tier"],
                            "lineup": lineup, "rotation": rotation, "bullpen": bullpen}
        used.update(s["id"] for s in lineup)
        used.update(rotation)
        used.update(bullpen)

    # 臨時球員：各守位 OPS 在 15～45 百分位的打者；ERA 在中位數以上的投手
    regulars = [p for p in P.values() if p.get("bat", {}).get("PA", 0) >= 150]
    ops_sorted = sorted(ops(p) for p in regulars)
    lo, hi = ops_sorted[int(len(ops_sorted) * args.temp_lo)], ops_sorted[int(len(ops_sorted) * args.temp_hi)]
    temps = {}
    for pos in FIELD + ["DH"]:
        temps[pos] = [p["id"] for p in regulars if pos in p["pos"] and lo <= ops(p) <= hi]
    def era(p):
        try:
            return float(p["pit"]["ERA"])
        except (TypeError, ValueError):
            return 99
    sps = [p for p in P.values() if p.get("pit") and p["pit"]["GS"] >= 8]
    rps = [p for p in P.values() if p.get("pit") and p["pit"]["G"] >= 25 and p["pit"]["GS"] <= 3]
    sp_med = sorted(era(p) for p in sps)[len(sps) // 2]
    rp_med = sorted(era(p) for p in rps)[len(rps) // 2]
    temps["SP"] = [p["id"] for p in sps if sp_med <= era(p) <= 6.5]
    temps["RP"] = [p["id"] for p in rps if rp_med <= era(p) <= 6.5]
    for ids in temps.values():
        used.update(ids)
    used.update(e["id"] for e in pool["players"])

    players = {}
    for pid in sorted(used):
        p = P[str(pid)]
        row = {"name": p["name"], "team": p["team"], "pos": p["pos"], "bats": p.get("bats"), "throws": p.get("throws")}
        if p.get("bat") and p["bat"]["PA"] > 0:
            row["bat"] = bat_rates(p["bat"], lg)
            row["line"] = f'{p["bat"]["AVG"]}/{p["bat"]["OBP"]}/{p["bat"]["SLG"]}, {p["bat"]["HR"]} HR'
        if p.get("pit") and p["pit"]["BF"] > 0:
            row["pit"] = pit_rates(p["pit"], lg)
            row["bfStart"] = bf_per_start(p["pit"])
            row["pline"] = f'{p["pit"]["ERA"]} ERA, {p["pit"]["IP"]} IP, {p["pit"]["SO"]} SO'
        players[str(pid)] = row

    runs_pg = round(sum(p.get("bat", {}).get("R", 0) for p in P.values()) / (len(teams) * 162), 2)
    out = {"season": lg_all["season"], "lineupSource": "real" if games else "pa", "league": lg, "leagueRunsPerGame": runs_pg,
           "teams": teams, "temps": temps, "players": players}
    path = Path(args.out) if args.out else ROOT / "data" / f"battle-{lg_all['season']}.json"
    path.write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"{path.name}：{len(teams)} 隊、{len(players)} 位球員、臨時球員 "
          + "、".join(f"{k} {len(v)}" for k, v in temps.items()) + f"；{path.stat().st_size // 1024} KB")


if __name__ == "__main__":
    main()
