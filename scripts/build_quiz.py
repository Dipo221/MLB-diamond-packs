#!/usr/bin/env python3
"""知識問答用的資料（GAME_DESIGN.md §6）→ data/quiz-2026.json。

來源全部是已經抓好的 2026 真實資料，不自己編數字：
- data/league-2026.json：球員整季成績、守位、左右打投、背號、WAR；各隊戰績；各隊名單（用來找季中被交易的球員）
- data/season-2026.json：每一場比賽（日期、客隊、主隊、比分、先發打線、先發投手）、分區

內容：
- teams：每隊的中英文隊名、聯盟、分區、主色、戰績、得失分、主客場、一分差、最長連勝連敗、對每一隊的戰績、開幕戰
- hitters：打者 300 打席以上（主力，§6.1）
- pitchers：投手 50 局以上
- games：每場 [月-日, 客隊, 主隊, 客隊得分, 主隊得分]
- 第 2 階段（有 data/cache/quiz-extra-2026.json 時）：球員加 bd 生日、ct 國籍、ht 身高（英吋）、deb 初登場、
  dr 選秀 [年, 輪, 順位, 球隊]（0＝沒有選秀紀錄）、aw 大聯盟獎項 {award id: [年]}、mo 逐月、ars 球種；
  post 季後賽（series、hit、pit）、awards 2026 各大獎得主
球員的 tr＝季中被交易（出現在兩隊以上的名單）：資料裡的球隊是最後待的那隊、成績是整季加總，
所以「哪一隊」「隊內」的題目不出被交易的球員。q＝達到規定打席（502）／規定局數（162），打擊率、防禦率排行只比這些人。

只用 Python 標準函式庫。產生的 JSON 不可手改。
用法：python3 scripts/build_quiz.py
"""
import json
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
MIN_PA, MIN_IP = 300, 50
QUAL_PA, QUAL_IP = 502, 162


def outs(ip):  # "160.2" → 482
    a, _, b = str(ip).partition(".")
    return int(a) * 3 + int(b or 0)


def main():
    lg = json.loads((ROOT / "data" / "league-2026.json").read_text(encoding="utf-8"))
    se = json.loads((ROOT / "data" / "season-2026.json").read_text(encoding="utf-8"))
    meta = json.loads((ROOT / "data" / "teams.json").read_text(encoding="utf-8"))["teams"]
    P = lg["players"]
    tid = {str(t["id"]): t["abbr"] for t in lg["teams"].values()}

    # 季中被交易：出現在兩隊以上的名單
    rosters = defaultdict(set)
    for t, ro in lg["rosters"].items():
        for k in ("hitters", "pitchers"):
            for x in ro.get(k, []):
                rosters[x["id"]].add(tid[t])
    traded = {pid for pid, ts in rosters.items() if len(ts) > 1}

    # ── 球隊 ──
    div_of = {abbr: d for d, lst in se["divisions"].items() for abbr in lst}
    teams = {}
    for t in lg["teams"].values():
        a = t["abbr"]
        m = meta[str(t["id"])]
        teams[a] = {"zh": m["zh"], "en": m["en"], "lg": "AL" if div_of[a].startswith("美聯") else "NL", "div": div_of[a],
                    "color": t["primary"], "w": t["w"], "l": t["l"], "rs": 0, "ra": 0,
                    "home": [0, 0], "away": [0, 0], "one": [0, 0], "h2h": {}, "streakW": None, "streakL": None, "opener": None}
    games = []
    run = {a: [0, None, None] for a in teams}   # 目前連勝(+)／連敗(−)、開始日期
    best_w = {a: [0, "", ""] for a in teams}
    best_l = {a: [0, "", ""] for a in teams}
    for g in se["games"]:  # 照開賽時間排好的
        date, aw, hm, ar, hr = g[0], g[1], g[2], g[3], g[4]
        games.append([date[5:], aw, hm, ar, hr])
        for me, opp, rs, ra, home, lineup, sp in ((aw, hm, ar, hr, False, g[5], g[7]), (hm, aw, hr, ar, True, g[6], g[8])):
            T = teams[me]
            win = rs > ra
            T["rs"] += rs
            T["ra"] += ra
            T["home" if home else "away"][0 if win else 1] += 1
            if abs(rs - ra) == 1:
                T["one"][0 if win else 1] += 1
            h = T["h2h"].setdefault(opp, [0, 0])
            h[0 if win else 1] += 1
            if T["opener"] is None:
                T["opener"] = {"date": date[5:], "opp": opp, "home": home, "rs": rs, "ra": ra,
                               "sp": P[str(sp)]["name"] if sp and str(sp) in P else None,
                               "lead": P[str(lineup[0][0])]["name"] if lineup and str(lineup[0][0]) in P else None}
            r, d = run[me], date[5:]   # r＝[連勝(+)／連敗(−)場數, 開始, 結束]
            if win:
                if r[0] > 0:
                    r[0] += 1
                    r[2] = d
                else:
                    r[:] = [1, d, d]
                if r[0] > best_w[me][0]:
                    best_w[me] = list(r)
            else:
                if r[0] < 0:
                    r[0] -= 1
                    r[2] = d
                else:
                    r[:] = [-1, d, d]
                if -r[0] > best_l[me][0]:
                    best_l[me] = [-r[0], r[1], r[2]]
    for a, T in teams.items():
        T["streakW"], T["streakL"] = best_w[a], best_l[a]
        assert T["home"][0] + T["away"][0] == T["w"], (a, "勝場對不起來")

    # ── 球員 ──
    hitters, pitchers = [], []
    for p in P.values():
        pid = p["id"]
        base = {"id": pid, "n": p["name"], "t": p["team"], "num": p.get("number") or "", "war": p.get("war")}
        if pid in traded:
            base["tr"] = 1
        b = p.get("bat")
        if b and b.get("PA", 0) >= MIN_PA:
            h = dict(base, pos=p.get("primary") or (p.get("pos") or ["DH"])[0], b=p.get("bats") or "?")
            for k in ("G", "PA", "AB", "H", "2B", "3B", "HR", "R", "RBI", "SB", "BB", "SO", "AVG", "OBP", "SLG", "OPS"):
                h[k] = b.get(k)
            if b["PA"] >= QUAL_PA:
                h["q"] = 1
            hitters.append(h)
        t = p.get("pit")
        if t and outs(t.get("IP", "0")) >= MIN_IP * 3:
            role = "SP" if "SP" in (p.get("pos") or []) else "RP"
            x = dict(base, role=role, th=p.get("throws") or "?")
            for k in ("G", "GS", "W", "L", "SV", "HLD", "IP", "SO", "BB", "HR", "ERA", "WHIP"):
                x[k] = t.get(k)
            if outs(t["IP"]) >= QUAL_IP * 3:
                x["q"] = 1
            pitchers.append(x)
    hitters.sort(key=lambda x: -(x["war"] or 0))
    pitchers.sort(key=lambda x: -(x["war"] or 0))

    out = {"season": lg["season"], "fetched": lg["fetched"], "teams": teams, "hitters": hitters, "pitchers": pitchers, "games": games}

    # 第 2 階段（§6.4）：fetch_quiz_extra.py 抓的個人資料、獎項、逐月、球種、季後賽
    extra_path = ROOT / "data" / "cache" / f"quiz-extra-{lg['season']}.json"
    if extra_path.exists():
        ex = json.loads(extra_path.read_text(encoding="utf-8"))
        for lst, mo in ((hitters, "moB"), (pitchers, "moP")):
            for x in lst:
                e = ex["players"].get(str(x["id"]))
                if not e:
                    continue
                for k in ("bd", "ct", "ht", "deb", "dr", "aw"):
                    x[k] = e.get(k)
                if e.get(mo):
                    x["mo"] = e[mo]
                if lst is pitchers and e.get("ars"):
                    x["ars"] = e["ars"]
        out["post"] = ex["post"]
        out["awards"] = ex["awards"]
    else:
        print("（沒有 data/cache/quiz-extra-*.json，先跑 fetch_quiz_extra.py 才有第 2 階段題目）")
    path = ROOT / "data" / f"quiz-{lg['season']}.json"
    path.write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"{path.name}：{len(hitters)} 位打者、{len(pitchers)} 位投手、{len(games)} 場比賽，"
          f"{sum(1 for x in hitters + pitchers if x.get('tr'))} 人次季中被交易，{path.stat().st_size // 1024} KB")


if __name__ == "__main__":
    main()
