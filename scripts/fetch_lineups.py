#!/usr/bin/env python3
"""抓 2026 例行賽每一場的先發打線和賽程，存到 data/cache/（不進 git）：
- lineups-2026.json：每場兩隊的先發 9 人（棒次、先發守位）、先發投手。
  build_battle.py 用來排「真實常用打線」，build_season.py 用來排球季挑戰每一天的對手。
- schedule-2026.json：每場的開打時間、主客隊、比分、各隊第幾個系列賽，和 30 隊的分區（build_season.py 用）。

約 2,430 場；已經抓過的場次會跳過，中斷後重跑會接著抓（賽程每次都會重抓，只要一次請求）。
用法：python3 scripts/fetch_lineups.py [--season 2026] [--workers 6]
只用 Python 標準函式庫。
"""
import argparse
import json
import time
import urllib.request
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path

API = "https://statsapi.mlb.com/api/v1"
ROOT = Path(__file__).resolve().parent.parent
DONE = {"Final", "Completed Early"}


def get(path):
    req = urllib.request.Request(API + path, headers={"User-Agent": "mlb-diamond-packs/1.0"})
    for attempt in range(4):
        try:
            with urllib.request.urlopen(req, timeout=60) as r:
                return json.load(r)
        except Exception:
            if attempt == 3:
                raise
            time.sleep(2 * (attempt + 1))


def lineup(team):
    starters = []
    for p in team["players"].values():
        bo = p.get("battingOrder")
        if bo and bo.endswith("00"):
            pos = (p.get("allPositions") or [p.get("position", {})])[0].get("abbreviation")
            starters.append([int(bo) // 100, p["person"]["id"], pos])
    starters.sort()
    return {"team": team["team"]["id"], "order": [[pid, pos] for _, pid, pos in starters],
            "sp": team["pitchers"][0] if team.get("pitchers") else None}


def one(pk, date):
    b = get(f"/game/{pk}/boxscore")
    return {"pk": pk, "date": date, "away": lineup(b["teams"]["away"]), "home": lineup(b["teams"]["home"])}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--season", type=int, default=2026)
    ap.add_argument("--workers", type=int, default=6)
    args = ap.parse_args()
    out = ROOT / "data" / "cache" / f"lineups-{args.season}.json"
    out.parent.mkdir(parents=True, exist_ok=True)
    have = {g["pk"]: g for g in json.loads(out.read_text())} if out.exists() else {}

    sched = get(f"/schedule?sportId=1&season={args.season}&gameType=R")
    done = [(day["date"], g) for day in sched["dates"] for g in day["games"] if g["status"]["detailedState"] in DONE]
    games = {g["gamePk"]: date for date, g in done}
    teams = get(f"/teams?sportId=1&season={args.season}")["teams"]
    side = lambda t: {"team": t["team"]["id"], "score": t.get("score"), "series": t.get("seriesNumber")}
    (out.parent / f"schedule-{args.season}.json").write_text(json.dumps({
        "divisions": {t["id"]: t["division"]["id"] for t in teams},
        "games": [{"pk": g["gamePk"], "date": date, "start": g["gameDate"], "gameNumber": g.get("gameNumber", 1),
                   "away": side(g["teams"]["away"]), "home": side(g["teams"]["home"])} for date, g in done],
    }, separators=(",", ":")))
    todo = [pk for pk in games if pk not in have]
    print(f"{args.season} 例行賽完賽 {len(games)} 場，已有 {len(have)} 場，要抓 {len(todo)} 場")
    t0 = time.time()
    with ThreadPoolExecutor(args.workers) as ex:
        futs = {ex.submit(one, pk, games[pk]): pk for pk in todo}
        for i, f in enumerate(as_completed(futs), 1):
            g = f.result()
            have[g["pk"]] = g
            if i % 200 == 0 or i == len(todo):
                print(f"  {i}/{len(todo)}  {time.time() - t0:.0f}s")
                out.write_text(json.dumps(sorted(have.values(), key=lambda g: (g["date"], g["pk"])),
                                          separators=(",", ":")))
    bad = [g["pk"] for g in have.values() if len(g["away"]["order"]) != 9 or len(g["home"]["order"]) != 9]
    print(f"完成：{out}（{len(have)} 場；先發不是 9 人的場次 {len(bad)} 場）")


if __name__ == "__main__":
    main()
