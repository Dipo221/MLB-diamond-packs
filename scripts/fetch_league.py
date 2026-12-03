#!/usr/bin/env python3
"""抓 2026 球季全聯盟資料，存成 data/league-2026.json（遊戲唯一的數據來源）。

用法：
    python3 scripts/fetch_league.py            # 預設 2026
    python3 scripts/fetch_league.py --season 2026

內容：
- teams：30 隊的縮寫、配色、2026 戰績、難度分級（tier 1 最弱～5 最強）
- players：每位 2026 有出賽的球員（整季合計，被交易的球員會合併各隊）
    bat：打擊計數數據；pit：投球計數數據；war：WAR；pos：可守位置（依守備出賽場數）
- rosters：每隊 2026 的打者、投手名單（只算在該隊的出賽），用來排對手陣容
- league：聯盟平均（模擬時的 log5 基準、少量樣本拉回平均用）

只用 Python 標準函式庫。產生的 JSON 不可手改，要更新就重跑。
"""
import argparse
import datetime as dt
import json
import time
import unicodedata
import urllib.parse
import urllib.request
from pathlib import Path

API = "https://statsapi.mlb.com/api/v1"
ROOT = Path(__file__).resolve().parent.parent
TEAM_META = json.loads((ROOT / "data" / "teams.json").read_text(encoding="utf-8"))["teams"]

BAT_KEYS = {"G": "gamesPlayed", "PA": "plateAppearances", "AB": "atBats", "H": "hits", "2B": "doubles",
            "3B": "triples", "HR": "homeRuns", "BB": "baseOnBalls", "IBB": "intentionalWalks",
            "HBP": "hitByPitch", "SO": "strikeOuts", "SB": "stolenBases", "R": "runs", "RBI": "rbi",
            "GIDP": "groundIntoDoublePlay", "SF": "sacFlies"}
PIT_KEYS = {"G": "gamesPitched", "GS": "gamesStarted", "BF": "battersFaced", "OUTS": "outs", "H": "hits",
            "2B": "doubles", "3B": "triples", "HR": "homeRuns", "BB": "baseOnBalls", "HBP": "hitBatsmen",
            "SO": "strikeOuts", "ER": "earnedRuns", "W": "wins", "L": "losses", "SV": "saves",
            "HLD": "holds"}
BAT_RATE = {"AVG": "avg", "OBP": "obp", "SLG": "slg", "OPS": "ops"}
PIT_RATE = {"ERA": "era", "WHIP": "whip", "IP": "inningsPitched"}
FIELD_POS = ["C", "1B", "2B", "3B", "SS", "LF", "CF", "RF"]


def get(path, **params):
    url = f"{API}{path}?" + urllib.parse.urlencode(params)
    req = urllib.request.Request(url, headers={"User-Agent": "mlb-diamond-packs/1.0"})
    for attempt in range(3):
        try:
            with urllib.request.urlopen(req, timeout=60) as r:
                return json.load(r)
        except Exception:
            if attempt == 2:
                raise
            time.sleep(2)


def slugify(name):
    s = unicodedata.normalize("NFKD", name).encode("ascii", "ignore").decode()
    s = "".join(c if c.isalnum() else " " for c in s.lower())
    return "-".join(s.split())


def splits(path, **params):
    data = get(path, **params)
    return data["stats"][0]["splits"] if data.get("stats") else []


def pick(stat, keys):
    return {k: stat.get(v, 0) for k, v in keys.items()}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--season", type=int, default=2026)
    season = ap.parse_args().season
    bulk = dict(season=season, sportId=1, playerPool="ALL", limit=3000)

    print("抓戰績…")
    teams = {}
    for rec in get("/standings", leagueId="103,104", season=season)["records"]:
        for t in rec["teamRecords"]:
            tid = str(t["team"]["id"])
            m = TEAM_META[tid]
            teams[tid] = {"id": int(tid), "abbr": m["abbr"], "name": m["en"], "primary": m["primary"],
                          "secondary": m["secondary"], "w": t["wins"], "l": t["losses"]}
    # 依勝場分 5 級，每級 6 隊：tier 1 最弱、tier 5 最強
    for i, tid in enumerate(sorted(teams, key=lambda k: (teams[k]["w"], -teams[k]["l"]))):
        teams[tid]["tier"] = i // 6 + 1

    print("抓全聯盟打擊／投球合計…")
    players = {}

    def player(sp):
        pid = str(sp["player"]["id"])
        if pid not in players:
            players[pid] = {"id": int(pid), "name": sp["player"]["fullName"],
                            "slug": slugify(sp["player"]["fullName"]),
                            "team": TEAM_META[str(sp["team"]["id"])]["abbr"] if "team" in sp else None,
                            "pos": [], "war": 0.0}
        return players[pid]

    for sp in splits("/stats", stats="season", group="hitting", **bulk):
        p = player(sp)
        p["bat"] = pick(sp["stat"], BAT_KEYS) | {k: sp["stat"].get(v) for k, v in BAT_RATE.items()}
        p["primary"] = sp.get("position", {}).get("abbreviation")
    for sp in splits("/stats", stats="season", group="pitching", **bulk):
        p = player(sp)
        p["pit"] = pick(sp["stat"], PIT_KEYS) | {k: sp["stat"].get(v) for k, v in PIT_RATE.items()}
        p.setdefault("primary", sp.get("position", {}).get("abbreviation"))
    for group in ("hitting", "pitching"):
        for sp in splits("/stats", stats="sabermetrics", group=group, **bulk):
            pid = str(sp["player"]["id"])
            if pid in players:
                players[pid]["war"] = round(players[pid]["war"] + sp["stat"].get("war", 0), 1)

    print("抓各隊名單與守備位置…")
    rosters = {}
    pos_games = {}
    for tid in teams:
        team_bulk = dict(season=season, teamId=tid, playerPool="ALL", limit=300)
        hitters = [{"id": sp["player"]["id"], "PA": sp["stat"].get("plateAppearances", 0)}
                   for sp in splits("/stats", stats="season", group="hitting", **team_bulk)
                   if sp["stat"].get("plateAppearances", 0) > 0]
        pitchers = [{"id": sp["player"]["id"], "GS": sp["stat"].get("gamesStarted", 0),
                     "G": sp["stat"].get("gamesPitched", 0), "BF": sp["stat"].get("battersFaced", 0),
                     "SV": sp["stat"].get("saves", 0), "HLD": sp["stat"].get("holds", 0)}
                    for sp in splits("/stats", stats="season", group="pitching", **team_bulk)
                    if sp["stat"].get("battersFaced", 0) > 0]
        for sp in splits("/stats", stats="season", group="fielding", **team_bulk):
            pos = sp.get("position", {}).get("abbreviation")
            if pos in FIELD_POS:
                g = pos_games.setdefault(str(sp["player"]["id"]), {})
                g[pos] = g.get(pos, 0) + sp["stat"].get("gamesPlayed", sp["stat"].get("games", 0))
        rosters[tid] = {"hitters": sorted(hitters, key=lambda h: -h["PA"]),
                        "pitchers": sorted(pitchers, key=lambda h: -h["BF"])}
        print(f"  {teams[tid]['abbr']}: 打者 {len(hitters)}、投手 {len(pitchers)}")
        time.sleep(0.2)

    print("抓球員基本資料（背號、打投）…")
    ids = list(players)
    for i in range(0, len(ids), 150):
        for pp in get("/people", personIds=",".join(ids[i:i + 150]),
                      hydrate=f"currentTeam")["people"]:
            p = players[str(pp["id"])]
            p["bats"] = pp.get("batSide", {}).get("code")
            p["throws"] = pp.get("pitchHand", {}).get("code")
            p["number"] = pp.get("primaryNumber")
            p["primary"] = pp.get("primaryPosition", {}).get("abbreviation") or p.get("primary")

    # 可守位置：守備出賽 ≥10 場、或佔該球員守備場數 20% 以上的位置；打者都可以當 DH
    for pid, p in players.items():
        g = pos_games.get(pid, {})
        total = sum(g.values())
        pos = [k for k in FIELD_POS if g.get(k, 0) >= 10 or (total and g.get(k, 0) / total >= 0.2)]
        if not pos and p.get("primary") in FIELD_POS:
            pos = [p["primary"]]
        if p.get("bat", {}).get("PA", 0) > 0:
            pos.append("DH")
        pit = p.get("pit")
        if pit and pit["BF"] > 0:
            pos.append("SP" if pit["GS"] >= 5 and pit["GS"] / max(pit["G"], 1) > 0.5 else "RP")
        p["pos"] = pos
        p["pos_games"] = g

    # 聯盟平均（投手打擊不算，避免拉低）
    tot = {k: 0 for k in ("PA", "H", "2B", "3B", "HR", "BB", "HBP", "SO", "IBB")}
    for p in players.values():
        b = p.get("bat")
        if b and p.get("primary") not in ("P",):
            for k in tot:
                tot[k] += b.get(k, 0)
    league = {"PA": tot["PA"]}
    for k in ("H", "2B", "3B", "HR", "BB", "HBP", "SO"):
        league[k] = round(tot[k] / tot["PA"], 5)
    league["1B"] = round((tot["H"] - tot["2B"] - tot["3B"] - tot["HR"]) / tot["PA"], 5)

    out = {"season": season, "fetched": dt.date.today().isoformat(),
           "source": "MLB Stats API (statsapi.mlb.com)",
           "league": league, "teams": teams, "rosters": rosters,
           "players": {pid: p for pid, p in sorted(players.items(), key=lambda kv: kv[1]["name"])}}
    path = ROOT / "data" / f"league-{season}.json"
    path.write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"完成：{path}（{len(players)} 位球員、{len(teams)} 隊，{path.stat().st_size // 1024} KB）")


if __name__ == "__main__":
    main()
