#!/usr/bin/env python3
"""問答第 2 階段的資料（GAME_DESIGN.md §6.4「第 2 階段」）→ data/cache/quiz-extra-2026.json，給 build_quiz.py 併進 quiz-2026.json。

抓的東西（全部 MLB Stats API）：
- 主力球員（quiz-2026.json 的 hitters＋pitchers）的生日、國籍、身高、初登場、選秀、大聯盟獎項（一次 100 位）
- 每位的 2026 逐月成績；投手再加球種（每位一次）
- 2026 季後賽每一輪的系列賽（誰對誰、幾勝幾敗、每場比分）、季後賽個人成績
- 2026 各大獎得主（MVP、賽揚、新人王、世界大賽 MVP…）

用法：
    python3 scripts/fetch_quiz_extra.py            # 每位球員的原始回應快取在 data/cache/quiz-extra-raw/，抓過的不重抓
    python3 scripts/fetch_quiz_extra.py --refresh  # 全部重抓
只用 Python 標準函式庫。
"""
import argparse
import datetime as dt
import json
import time
from pathlib import Path

from fetch_cardback import AWARDS, COUNTRY, award_key, get

ROOT = Path(__file__).resolve().parent.parent
RAW = ROOT / "data" / "cache" / "quiz-extra-raw"
OUT = ROOT / "data" / "cache" / "quiz-extra-2026.json"
SEASON = 2026
TEAMS = json.loads((ROOT / "data" / "teams.json").read_text(encoding="utf-8"))["teams"]
ROUND = {"F": "wc", "D": "ds", "L": "cs", "W": "ws"}
BIG_AWARDS = ["ALMVP", "NLMVP", "ALCY", "NLCY", "ALROY", "NLROY", "WSMVP", "ALCSMVP", "NLCSMVP",
              "ALCPOY", "NLCPOY", "ALHAA", "NLHAA", "ALREL", "NLREL"]


def abbr(team):
    t = TEAMS.get(str((team or {}).get("id")))
    return t["abbr"] if t else None


def inches(h):
    try:
        f, i = h.replace('"', "").split("'")
        return int(f) * 12 + int(i)
    except Exception:
        return None


def people(ids, refresh):
    f = RAW / "people.json"
    if f.exists() and not refresh:
        have = json.loads(f.read_text(encoding="utf-8"))
        if all(str(i) in have for i in ids):
            return have
    out = {}
    for k in range(0, len(ids), 100):
        chunk = ids[k:k + 100]
        print(f"個人資料 {k + 1}～{k + len(chunk)}")
        for p in get("/people", personIds=",".join(map(str, chunk)), hydrate="awards,draft")["people"]:
            out[str(p["id"])] = p
        time.sleep(0.5)
    f.write_text(json.dumps(out, ensure_ascii=False), encoding="utf-8")
    return out


def bio(p):
    d = {"bd": p.get("birthDate"), "ct": COUNTRY.get(p.get("birthCountry"), p.get("birthCountry")),
         "ht": inches(p.get("height", "")), "deb": p.get("mlbDebutDate")}
    drafts = [x for x in p.get("drafts", []) if x.get("isDrafted")]
    if drafts:
        x = drafts[-1]
        d["dr"] = [int(x["year"]), x.get("pickRound"), x.get("pickNumber"), abbr(x.get("team")) or (x.get("team") or {}).get("name")]
    else:
        d["dr"] = 0
    aw = {}
    for a in p.get("awards", []):
        if award_key(a):
            aw.setdefault(a["id"], set()).add(int(a["season"]))
    d["aw"] = {k: sorted(v) for k, v in aw.items()}
    return d


def player_stats(pid, groups, refresh):
    f = RAW / f"{pid}.json"
    if f.exists() and not refresh:
        return json.loads(f.read_text(encoding="utf-8"))
    raw = {}
    for g in groups:
        types = "byMonth,pitchArsenal" if g == "pitching" else "byMonth"
        raw[g] = get(f"/people/{pid}/stats", stats=types, group=g, season=SEASON)["stats"]
        time.sleep(0.25)
    f.write_text(json.dumps(raw, ensure_ascii=False), encoding="utf-8")
    return raw


def months(stats, g):
    """逐月：被交易的月份有各隊＋合計，用合計。打者 [月, 出賽, 全壘打, 安打, 打點]；投手 [月, 出賽, 局數, 三振, 勝]"""
    by = {}
    for s in stats:
        if s["type"]["displayName"] != "byMonth":
            continue
        for sp in s.get("splits", []):
            m = int(sp["month"])
            if m not in by or "team" not in sp:
                by[m] = sp["stat"]
    if g == "hitting":
        return [[m, x.get("gamesPlayed", 0), x.get("homeRuns", 0), x.get("hits", 0), x.get("rbi", 0)] for m, x in sorted(by.items())]
    return [[m, x.get("gamesPlayed", 0), x.get("inningsPitched", "0"), x.get("strikeOuts", 0), x.get("wins", 0)] for m, x in sorted(by.items())]


def arsenal(stats):
    for s in stats:
        if s["type"]["displayName"] == "pitchArsenal":
            ars = sorted((x["stat"] for x in s.get("splits", []) if x["stat"].get("count")), key=lambda x: -x["percentage"])
            return [[x["type"]["code"], round(x["percentage"] * 100, 1), round(x["averageSpeed"], 1)] for x in ars]
    return []


def postseason():
    series = []
    for s in get("/schedule/postseason/series", season=SEASON, sportId=1).get("series", []):
        games = [g for g in s["games"] if g.get("status", {}).get("codedGameState") == "F"]
        if not games:
            continue
        last = games[-1]["teams"]
        a, h = last["away"], last["home"]
        rec = {abbr(a["team"]): a["leagueRecord"]["wins"], abbr(h["team"]): h["leagueRecord"]["wins"]}
        win = max(rec, key=rec.get)
        lose = min(rec, key=rec.get)
        series.append({"r": ROUND[s["series"]["id"][0]], "w": win, "l": lose, "ww": rec[win], "lw": rec[lose],
                       "g": [[g["officialDate"][5:], abbr(g["teams"]["away"]["team"]), abbr(g["teams"]["home"]["team"]),
                              g["teams"]["away"].get("score"), g["teams"]["home"].get("score")] for g in games]})
    order = list(ROUND.values())
    series.sort(key=lambda x: order.index(x["r"]))

    def leaders(group, keys):
        rows = []
        for sp in get("/stats", stats="season", group=group, season=SEASON, sportId=1, gameType="P",
                      playerPool="ALL", limit=2000)["stats"][0]["splits"]:
            st = sp["stat"]
            rows.append({"id": sp["player"]["id"], "n": sp["player"]["fullName"], "t": abbr(sp.get("team")),
                         **{k: st.get(v) for k, v in keys.items()}})
        return rows
    hit = leaders("hitting", {"G": "gamesPlayed", "PA": "plateAppearances", "H": "hits", "HR": "homeRuns", "RBI": "rbi", "AVG": "avg"})
    pit = leaders("pitching", {"G": "gamesPlayed", "IP": "inningsPitched", "SO": "strikeOuts", "W": "wins", "SV": "saves", "ERA": "era"})
    return {"series": series, "hit": [x for x in hit if (x["PA"] or 0) >= 10], "pit": [x for x in pit if (x["SO"] or 0) >= 1]}


def award_winners():
    out = {}
    for a in BIG_AWARDS:
        rec = get(f"/awards/{a}/recipients", season=SEASON).get("awards", [])
        out[a] = [{"id": x["player"]["id"], "n": x["player"].get("nameFirstLast"), "t": abbr(x.get("team"))}
                  for x in rec if str(x.get("season")) == str(SEASON)]
        time.sleep(0.2)
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--refresh", action="store_true")
    refresh = ap.parse_args().refresh
    RAW.mkdir(parents=True, exist_ok=True)
    Q = json.loads((ROOT / "data" / f"quiz-{SEASON}.json").read_text(encoding="utf-8"))
    groups = {}
    for x in Q["hitters"]:
        groups.setdefault(x["id"], []).append("hitting")
    for x in Q["pitchers"]:
        groups.setdefault(x["id"], []).append("pitching")
    ids = list(groups)
    P = people(ids, refresh)
    players = {}
    for i, pid in enumerate(ids, 1):
        if i % 50 == 0:
            print(f"逐月／球種 {i}/{len(ids)}")
        p = P.get(str(pid))
        if not p:
            continue
        d = bio(p)
        raw = player_stats(pid, groups[pid], refresh)
        if "hitting" in raw:
            d["moB"] = months(raw["hitting"], "hitting")
        if "pitching" in raw:
            d["moP"] = months(raw["pitching"], "pitching")
            d["ars"] = arsenal(raw["pitching"])
        players[str(pid)] = d
    print("季後賽、各大獎…")
    out = {"season": SEASON, "fetched": dt.date.today().isoformat(), "players": players,
           "post": postseason(), "awards": award_winners()}
    OUT.write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    unknown = sorted({d["ct"] for d in players.values() if d["ct"] and not any("一" <= c <= "鿿" for c in d["ct"])})
    print(f"完成：{OUT.name}，{len(players)} 位，{len(out['post']['series'])} 組季後賽系列賽")
    if unknown:
        print("國名還沒有中文：", unknown)


if __name__ == "__main__":
    main()
