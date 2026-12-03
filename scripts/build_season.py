#!/usr/bin/env python3
"""2026 逐場賽程＋那一天的真實先發 → data/season-2026.json（球季挑戰用，GAME_DESIGN.md §6.6）。

需要先跑：fetch_lineups.py（data/cache/ 的 lineups、schedule）、build_battle.py（battle-2026.json）。

內容：
- games：每場 [日期, 客隊, 主隊, 客隊得分, 主隊得分, 客隊打線, 主隊打線, 客隊先發, 主隊先發]
  打線是 [[球員, 守位] ×9]，照當天棒次。
- teams：每隊的分區、真實戰績、系列賽（照真實順序；每輪 = 對手、是否主場、哪幾場）
- divisions：6 個分區的球隊
- players：battle-2026.json 沒有、但球季會碰到的球員（模擬用比率）

只用 Python 標準函式庫。產生的 JSON 不可手改。
用法：python3 scripts/build_season.py
"""
import json
from pathlib import Path

from build_battle import bat_rates, pit_rates, bf_per_start

ROOT = Path(__file__).resolve().parent.parent
DIV_NAME = {201: "美聯東區", 202: "美聯中區", 200: "美聯西區", 204: "國聯東區", 205: "國聯中區", 203: "國聯西區"}
DIV_ORDER = [201, 202, 200, 204, 205, 203]


def main():
    lg_all = json.loads((ROOT / "data" / "league-2026.json").read_text(encoding="utf-8"))
    battle = json.loads((ROOT / "data" / f"battle-{lg_all['season']}.json").read_text(encoding="utf-8"))
    cache = ROOT / "data" / "cache"
    lineups = {g["pk"]: g for g in json.loads((cache / f"lineups-{lg_all['season']}.json").read_text())}
    sched = json.loads((cache / f"schedule-{lg_all['season']}.json").read_text())
    P, BP = lg_all["players"], battle["players"]
    L = battle["league"]
    abbr = {int(k): t["abbr"] for k, t in lg_all["teams"].items()}
    by_abbr = {t["abbr"]: t for t in battle["teams"].values()}

    # 同一場可能因為暫停續賽出現兩次：留最後一次（和 lineups 的日期一致）
    sg = {}
    for g in sorted(sched["games"], key=lambda g: g["start"]):
        if g["pk"] in lineups:
            sg[g["pk"]] = g
    order = sorted(sg.values(), key=lambda g: (g["date"], g["start"], g["gameNumber"]))

    extra, fixed = {}, {"bat": 0, "sp": 0}

    def ok_bat(pid):
        s = str(pid)
        if s in BP and BP[s].get("bat"):
            return True
        p = P.get(s)
        if p and p.get("bat") and p["bat"]["PA"] > 0:
            extra.setdefault(s, {"name": p["name"], "team": p["team"], "pos": p["pos"], "bats": p.get("bats"), "throws": p.get("throws")})
            extra[s]["bat"] = bat_rates(p["bat"], L)
            extra[s]["line"] = f'{p["bat"]["AVG"]}/{p["bat"]["OBP"]}/{p["bat"]["SLG"]}, {p["bat"]["HR"]} HR'
            return True
        return False

    def ok_pit(pid):
        s = str(pid)
        if s in BP and BP[s].get("pit"):
            return True
        p = P.get(s)
        if p and p.get("pit") and p["pit"]["BF"] > 0:
            extra.setdefault(s, {"name": p["name"], "team": p["team"], "pos": p["pos"], "bats": p.get("bats"), "throws": p.get("throws")})
            extra[s]["pit"] = pit_rates(p["pit"], L)
            extra[s]["bfStart"] = bf_per_start(p["pit"])
            extra[s]["pline"] = f'{p["pit"]["ERA"]} ERA, {p["pit"]["IP"]} IP, {p["pit"]["SO"]} SO'
            return True
        return False

    def side(lu, team):
        common = {s["pos"]: s["id"] for s in by_abbr[team]["lineup"]}
        out = []
        for pid, pos in lu["order"]:
            if not ok_bat(pid):  # 沒有打擊數據（例如投手上場打擊）：換成這隊同守位的常用先發
                pid = common.get(pos) or by_abbr[team]["lineup"][len(out)]["id"]
                fixed["bat"] += 1
            out.append([pid, pos])
        sp = lu["sp"]
        if not sp or not ok_pit(sp):
            sp = by_abbr[team]["rotation"][0]
            fixed["sp"] += 1
        return out, sp

    games, index = [], {}
    for g in order:
        lu = lineups[g["pk"]]
        a, h = abbr[g["away"]["team"]], abbr[g["home"]["team"]]
        al, asp = side(lu["away"], a)
        hl, hsp = side(lu["home"], h)
        index[g["pk"]] = len(games)
        games.append([g["date"], a, h, g["away"]["score"], g["home"]["score"], al, hl, asp, hsp])

    teams = {}
    for tid, ab in abbr.items():
        series, last = [], None
        for g in order:
            for me, opp, home in (("away", "home", False), ("home", "away", True)):
                if g[me]["team"] != tid:
                    continue
                key = g[me]["series"]
                if key != last:
                    series.append({"opp": abbr[g[opp]["team"]], "home": home, "games": []})
                    last = key
                series[-1]["games"].append(index[g["pk"]])
        t = by_abbr[ab]
        teams[ab] = {"division": DIV_NAME[sched["divisions"][str(tid)]], "w": t["w"], "l": t["l"], "series": series}

    divisions = {DIV_NAME[d]: sorted((abbr[int(t)] for t, dv in sched["divisions"].items() if dv == d),
                                     key=lambda a: -teams[a]["w"]) for d in DIV_ORDER}
    out = {"season": lg_all["season"], "games": games, "teams": teams, "divisions": divisions, "players": extra}
    path = ROOT / "data" / f"season-{lg_all['season']}.json"
    path.write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    n = sorted({len(t["series"]) for t in teams.values()})
    print(f"{path.name}：{len(games)} 場、每隊 {n[0]}～{n[-1]} 輪系列賽、新增 {len(extra)} 位球員；"
          f"換掉沒數據的打者 {fixed['bat']} 人次、先發投手 {fixed['sp']} 場；{path.stat().st_size // 1024} KB")


if __name__ == "__main__":
    main()
