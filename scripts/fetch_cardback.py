#!/usr/bin/env python3
"""抓卡背資料（GAME_DESIGN.md §4.7）：卡池每位球員的個人資料、2026 細項、進階數據、生涯、榮譽。

用法：
    python3 scripts/fetch_cardback.py            # 抓還沒抓過的（原始回應快取在 data/cache/cardback-raw/）
    python3 scripts/fetch_cardback.py --refresh  # 全部重抓
    python3 scripts/fetch_cardback.py --build    # 不連網，只用快取重做 data/cardback/

輸出：data/cardback/<MLBAM id>.json（一位一份，網頁翻到卡背時才讀）。
全部來自 MLB Stats API，不手改、不自己補數字；API 沒有的欄位就不顯示。
只用 Python 標準函式庫。
"""
import argparse
import datetime as dt
import json
import time
import urllib.parse
import urllib.request
from pathlib import Path

API = "https://statsapi.mlb.com/api/v1"
ROOT = Path(__file__).resolve().parent.parent
RAW = ROOT / "data" / "cache" / "cardback-raw"
OUT = ROOT / "data" / "cardback"
SEASON = 2026
PITCHER_POS = {"SP", "RP"}

TEAMS = json.loads((ROOT / "data" / "teams.json").read_text(encoding="utf-8"))["teams"]


def get(path, **params):
    url = f"{API}{path}?" + urllib.parse.urlencode(params)
    req = urllib.request.Request(url, headers={"User-Agent": "mlb-diamond-packs/1.0"})
    for attempt in range(4):
        try:
            with urllib.request.urlopen(req, timeout=60) as r:
                return json.load(r)
        except Exception:
            if attempt == 3:
                raise
            time.sleep(3 * (attempt + 1))


def groups(card):
    if card["pos"] == "TWP":
        return ["hitting", "pitching"]
    return ["pitching"] if card["pos"] in PITCHER_POS else ["hitting"]


def fetch(card):
    pid = card["id"]
    raw = {"people": get(f"/people/{pid}", hydrate="draft,awards")["people"][0]}
    for g in groups(card):
        extra = "pitchArsenal" if g == "pitching" else "hotColdZones"
        raw[g] = get(f"/people/{pid}/stats", group=g, season=SEASON, sitCodes="vl,vr,h,a,risp",
                     stats=f"season,byMonth,statSplits,sabermetrics,expectedStatistics,{extra},yearByYear,gameLog,career")["stats"]
    raw["fetched"] = dt.date.today().isoformat()
    return raw


# ---------- 整理 ----------

def abbr_of(team):
    """MLB team id → 縮寫（teams.json 是用 team id 當 key）；不是 30 隊之一（例如小聯盟）就用 API 給的名字。"""
    if not team:
        return None
    t = TEAMS.get(str(team.get("id")))
    return t["abbr"] if t else team.get("name")


def by_type(stats):
    return {s["type"]["displayName"]: s.get("splits", []) for s in stats}


def merged(splits, key):
    """被交易的球員同一個 key 會有各隊＋合計；有合計（沒有 team）就用合計。"""
    out = {}
    for sp in splits:
        k = key(sp)
        if k not in out or "team" not in sp:
            out[k] = sp
    return out


BAT = [("G", "gamesPlayed"), ("PA", "plateAppearances"), ("AB", "atBats"), ("R", "runs"), ("H", "hits"),
       ("2B", "doubles"), ("3B", "triples"), ("HR", "homeRuns"), ("RBI", "rbi"), ("BB", "baseOnBalls"),
       ("SO", "strikeOuts"), ("SB", "stolenBases"), ("CS", "caughtStealing"),
       ("AVG", "avg"), ("OBP", "obp"), ("SLG", "slg"), ("OPS", "ops")]
PIT = [("W", "wins"), ("L", "losses"), ("ERA", "era"), ("G", "gamesPlayed"), ("GS", "gamesStarted"),
       ("SV", "saves"), ("HLD", "holds"), ("IP", "inningsPitched"), ("H", "hits"), ("R", "runs"),
       ("ER", "earnedRuns"), ("HR", "homeRuns"), ("BB", "baseOnBalls"), ("SO", "strikeOuts"),
       ("WHIP", "whip"), ("AVG", "avg"), ("K/9", "strikeoutsPer9Inn"), ("BB/9", "walksPer9Inn")]
# 細項表、生涯表用的短欄位
BAT_SHORT = ["G", "PA", "H", "HR", "RBI", "AVG", "OPS"]
PIT_SHORT = ["G", "IP", "W", "L", "SV", "ERA", "SO", "WHIP"]
BAT_SPLIT = ["PA", "H", "HR", "AVG", "OBP", "OPS"]
PIT_SPLIT = ["IP", "H", "HR", "BB", "SO", "ERA", "AVG"]


def line(stat, keys, only=None):
    d = dict(keys)
    names = only or [k for k, _ in keys]
    return [stat.get(d[k], "") for k in names]


def fmt_ip(x):
    return str(x) if x not in (None, "") else ""


def best_game(logs, g):
    """2026 最佳單場：打者看壘打＋打點＋得分＋保送＋盜壘；投手用 Game Score（Bill James）。"""
    best, top = None, -1e9
    for sp in logs:
        s = sp["stat"]
        if g == "hitting":
            tb = s.get("hits", 0) + s.get("doubles", 0) + 2 * s.get("triples", 0) + 3 * s.get("homeRuns", 0)
            score = tb + s.get("rbi", 0) + s.get("runs", 0) + s.get("baseOnBalls", 0) + s.get("stolenBases", 0) + 0.1 * s.get("homeRuns", 0)
        else:
            outs = s.get("outs", 0)
            score = (50 + outs + 2 * max(0, outs // 3 - 4) + s.get("strikeOuts", 0) - 2 * s.get("hits", 0)
                     - 4 * s.get("earnedRuns", 0) - 2 * (s.get("runs", 0) - s.get("earnedRuns", 0)) - s.get("baseOnBalls", 0))
        if score > top:
            best, top = sp, score
    if not best:
        return None
    return {"date": best["date"], "opp": abbr_of(best.get("opponent")), "home": best.get("isHome"),
            "win": best.get("isWin"), "sum": best["stat"].get("summary", ""),
            **({"gs": int(top)} if g == "pitching" else {})}


SPLIT_NAME = {"vl": "對左投", "vr": "對右投", "h": "主場", "a": "客場", "risp": "得點圈"}
SPLIT_NAME_P = {"vl": "對左打", "vr": "對右打", "h": "主場", "a": "客場", "risp": "得點圈"}


def build_group(stats, g):
    T = by_type(stats)
    season = merged(T.get("season", []), lambda s: 1).get(1)
    if not season:
        return None
    keys, short, splitk = (BAT, BAT_SHORT, BAT_SPLIT) if g == "hitting" else (PIT, PIT_SHORT, PIT_SPLIT)
    out = {"season": [[k, v] for k, v in zip([k for k, _ in keys], line(season["stat"], keys))]}

    months = merged(T.get("byMonth", []), lambda s: s.get("month"))
    out["months"] = {"cols": short, "rows": [[int(m)] + line(months[m]["stat"], keys, short) for m in sorted(months, key=int)]}
    sp = merged(T.get("statSplits", []), lambda s: s["split"]["code"])
    names = SPLIT_NAME if g == "hitting" else SPLIT_NAME_P
    out["splits"] = {"cols": splitk, "rows": [[names[c]] + line(sp[c]["stat"], keys, splitk) for c in names if c in sp]}
    out["best"] = best_game(T.get("gameLog", []), g)

    sab = merged(T.get("sabermetrics", []), lambda s: 1).get(1, {}).get("stat", {})
    exp = (T.get("expectedStatistics") or [{}])[0].get("stat", {})
    adv = []
    if g == "hitting":
        if "woba" in sab: adv.append(["wOBA", f"{sab['woba']:.3f}".lstrip("0")])
        if "wRcPlus" in sab: adv.append(["wRC+", str(round(sab["wRcPlus"]))])
        for k, n in (("avg", "xBA"), ("slg", "xSLG"), ("woba", "xwOBA")):
            if exp.get(k): adv.append([n, exp[k]])
    else:
        if "fip" in sab: adv.append(["FIP", f"{sab['fip']:.2f}"])
        if "xfip" in sab: adv.append(["xFIP", f"{sab['xfip']:.2f}"])
        if "eraMinus" in sab: adv.append(["ERA-", str(round(sab["eraMinus"]))])
        for k, n in (("avg", "xBA"), ("woba", "xwOBA")):
            if exp.get(k): adv.append([n + "（被）", exp[k]])
    if "war" in sab: adv.append(["WAR", f"{sab['war']:.1f}"])
    out["adv"] = adv

    if g == "pitching":
        ars = sorted((s["stat"] for s in T.get("pitchArsenal", [])), key=lambda s: -s["percentage"])
        out["arsenal"] = [[s["type"]["code"], s["type"]["description"], round(s["percentage"] * 100, 1),
                           round(s["averageSpeed"], 1)] for s in ars if s.get("count")]
    else:
        z = next((s["stat"]["zones"] for s in T.get("hotColdZones", []) if s["stat"]["name"] == "battingAverage"), [])
        out["zones"] = {x["zone"]: [x["value"], x["temp"]] for x in z}

    years = merged(T.get("yearByYear", []), lambda s: s["season"])
    teams_by_year = {}
    for s in T.get("yearByYear", []):
        if "team" in s:
            teams_by_year.setdefault(s["season"], []).append(abbr_of(s["team"]))
    out["years"] = {"cols": short, "rows": [[int(y), teams_by_year.get(y, [])] + line(years[y]["stat"], keys, short)
                                            for y in sorted(years, key=int)]}
    car = (T.get("career") or [{}])[0].get("stat")
    if car:
        out["career"] = line(car, keys, short)
    return out


# 只收大聯盟層級的獎項（MLB Stats API 的 award id，AL／NL 開頭的兩聯盟合併），照這個順序顯示
AWARDS = {
    "MVP": "最有價值球員 MVP", "CY": "賽揚獎", "ROY": "年度新人王",
    "WSCHAMP": "世界大賽冠軍", "WSMVP": "世界大賽 MVP", "CSMVP": "聯盟冠軍賽 MVP",
    "AS": "明星賽", "ASMVP": "明星賽 MVP", "HRDERBYWIN": "全壘打大賽冠軍", "HRDERBY": "全壘打大賽",
    "MLBAFIRST": "年度最佳陣容（一隊）", "MLBSECOND": "年度最佳陣容（二隊）",
    "SS": "銀棒獎", "GG": "金手套獎", "PG": "白金手套獎", "HAA": "Hank Aaron 獎",
    "REL": "年度最佳救援", "CPOY": "年度東山再起", "DHOY": "年度最佳指定打擊", "RC": "Roberto Clemente 獎",
    "POM": "月最佳球員", "PITOM": "月最佳投手", "RRELMON": "月最佳救援", "ROM": "月最佳新人", "POW": "週最佳球員",
}


def award_key(a):
    aid = a["id"]
    if aid in AWARDS:
        return aid
    for pre in ("AL", "NL", "MLB"):
        if aid.startswith(pre) and aid[len(pre):] in AWARDS:
            return aid[len(pre):]
    return None


COUNTRY = {"USA": "美國", "Dominican Republic": "多明尼加", "Venezuela": "委內瑞拉", "Japan": "日本", "Cuba": "古巴",
           "Mexico": "墨西哥", "Canada": "加拿大", "Italy": "義大利", "Curacao": "古拉索", "Puerto Rico": "波多黎各",
           "Peru": "秘魯", "Honduras": "宏都拉斯", "Bahamas": "巴哈馬", "Colombia": "哥倫比亞", "Panama": "巴拿馬",
           "Nicaragua": "尼加拉瓜", "South Korea": "韓國", "Taiwan": "台灣", "Aruba": "阿魯巴", "Australia": "澳洲",
           "Germany": "德國", "Brazil": "巴西", "Netherlands": "荷蘭",
           "Republic of Korea": "韓國", "United Kingdom": "英國"}
STATE = {"AL": "阿拉巴馬州", "AK": "阿拉斯加州", "AZ": "亞利桑那州", "AR": "阿肯色州", "CA": "加州", "CO": "科羅拉多州",
         "CT": "康乃狄克州", "DE": "德拉瓦州", "FL": "佛羅里達州", "GA": "喬治亞州", "HI": "夏威夷州", "ID": "愛達荷州",
         "IL": "伊利諾州", "IN": "印第安納州", "IA": "愛荷華州", "KS": "堪薩斯州", "KY": "肯塔基州", "LA": "路易斯安那州",
         "ME": "緬因州", "MD": "馬里蘭州", "MA": "麻薩諸塞州", "MI": "密西根州", "MN": "明尼蘇達州", "MS": "密西西比州",
         "MO": "密蘇里州", "MT": "蒙大拿州", "NE": "內布拉斯加州", "NV": "內華達州", "NH": "新罕布夏州", "NJ": "紐澤西州",
         "NM": "新墨西哥州", "NY": "紐約州", "NC": "北卡羅來納州", "ND": "北達科他州", "OH": "俄亥俄州", "OK": "奧克拉荷馬州",
         "OR": "奧勒岡州", "PA": "賓州", "RI": "羅德島州", "SC": "南卡羅來納州", "SD": "南達科他州", "TN": "田納西州",
         "TX": "德州", "UT": "猶他州", "VT": "佛蒙特州", "VA": "維吉尼亞州", "WA": "華盛頓州", "WV": "西維吉尼亞州",
         "WI": "威斯康辛州", "WY": "懷俄明州", "DC": "華盛頓特區"}


def place(p):
    country = COUNTRY.get(p.get("birthCountry"), p.get("birthCountry") or "")
    region = STATE.get(p.get("birthStateProvince"), "") if p.get("birthCountry") == "USA" else ""
    return " ".join(x for x in (country + region, p.get("birthCity") or "") if x)


def build(card, raw):
    p = raw["people"]
    out = {
        "id": card["id"], "name": p.get("fullName", card["name"]), "num": p.get("primaryNumber") or card.get("number"),
        "team": card["team"], "pos": card["pos"], "bt": card["bt"],
        "h": p.get("height"), "w": p.get("weight"), "birth": p.get("birthDate"),
        "place": place(p),
        "debut": p.get("mlbDebutDate"),
    }
    drafts = [d for d in p.get("drafts", []) if d.get("isDrafted")]
    if drafts:
        d = drafts[-1]
        out["draft"] = {"year": int(d["year"]), "round": d.get("pickRound"), "pick": d.get("pickNumber"),
                        "team": abbr_of(d.get("team")), "school": (d.get("school") or {}).get("name")}
    aw = {}
    for a in p.get("awards", []):
        k = award_key(a)
        if k:
            aw.setdefault(k, []).append(int(a["season"]))
    out["awards"] = sorted(([k, AWARDS[k], sorted(set(v))] for k, v in aw.items()), key=lambda x: list(AWARDS).index(x[0]))
    for g in groups(card):
        if raw.get(g):
            b = build_group(raw[g], g)
            if b:
                out["bat" if g == "hitting" else "pit"] = b
    out["fetched"] = raw.get("fetched")
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--refresh", action="store_true")
    ap.add_argument("--build", action="store_true", help="只用快取，不連網")
    ap.add_argument("--only", help="只做這些 id（逗號分隔）")
    a = ap.parse_args()
    cards = json.loads((ROOT / "data" / "cards.json").read_text(encoding="utf-8"))["cards"]
    if a.only:
        ids = {int(x) for x in a.only.split(",")}
        cards = [c for c in cards if c["id"] in ids]
    RAW.mkdir(parents=True, exist_ok=True)
    OUT.mkdir(parents=True, exist_ok=True)
    for i, c in enumerate(cards, 1):
        f = RAW / f"{c['id']}.json"
        if not a.build and (a.refresh or not f.exists()):
            print(f"[{i}/{len(cards)}] 抓 {c['name']}")
            f.write_text(json.dumps(fetch(c), ensure_ascii=False), encoding="utf-8")
            time.sleep(0.4)
        if not f.exists():
            print(f"  沒有快取，跳過 {c['name']}")
            continue
        data = build(c, json.loads(f.read_text(encoding="utf-8")))
        (OUT / f"{c['id']}.json").write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"完成：{OUT}（{len(list(OUT.glob('*.json')))} 位）")


if __name__ == "__main__":
    main()
