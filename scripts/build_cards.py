#!/usr/bin/env python3
"""卡池 + 2026 數據 + 插畫清單 → data/cards.json（網頁讀這份）。

- 卡面數字全部直接從 data/league-2026.json 取，不經手改。
- 插畫：掃 art/<slug>/ 底下的 .png/.jpg/.webp（檔名 _ 開頭的跳過）。
  檔名含 "hw12" 的標成暫用（provisional）。
用法：python3 scripts/build_cards.py
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
STATS = {
    "hitter": [("AVG", "bat", "AVG"), ("HR", "bat", "HR"), ("OPS", "bat", "OPS"), ("WAR", None, "war")],
    "SP": [("ERA", "pit", "ERA"), ("SO", "pit", "SO"), ("WHIP", "pit", "WHIP"), ("WAR", None, "war")],
    "RP": [("ERA", "pit", "ERA"), ("SV", "pit", "SV"), ("SO", "pit", "SO"), ("WHIP", "pit", "WHIP")],
    "TWP": [("HR", "bat", "HR"), ("OPS", "bat", "OPS"), ("ERA", "pit", "ERA"), ("SO", "pit", "SO")],
}


def season_line(p, kind, season):
    b, t = p.get("bat", {}), p.get("pit", {})
    if kind == "SP":
        return f"{season} · {t['GS']} GS · {t['IP']} IP"
    if kind == "RP":
        return f"{season} · {t['G']} G · {t['IP']} IP"
    if kind == "TWP":
        return f"{season} · {b['G']} G · {t['GS']} GS"
    return f"{season} · {b['G']} G"


def main():
    lg = json.loads((ROOT / "data" / "league-2026.json").read_text(encoding="utf-8"))
    pool = json.loads((ROOT / "data" / "pool.json").read_text(encoding="utf-8"))
    teams = {t["abbr"]: t for t in lg["teams"].values()}
    cards = []
    for e in pool["players"]:
        p = lg["players"][str(e["id"])]
        kind = e["pos"] if e["pos"] in ("SP", "RP", "TWP") else "hitter"
        stats = []
        for label, grp, key in STATS[kind]:
            v = p[key] if grp is None else p[grp][key]
            stats.append([label, f"{v:.1f}" if key == "war" else str(v)])
        art_dir = ROOT / "art" / e["slug"]
        arts = sorted(f"art/{e['slug']}/{f.name}" for f in art_dir.iterdir()
                      if f.suffix.lower() in (".png", ".jpg", ".jpeg", ".webp") and not f.name.startswith("_")) \
            if art_dir.is_dir() else []
        final = [a for a in arts if "hw12" not in a]
        t = teams[e["team"]]
        cards.append({
            "id": e["id"], "slug": e["slug"], "name": p["name"], "team": e["team"],
            "primary": t["primary"], "secondary": t["secondary"],
            "pos": e["pos"], "eligible": p["pos"], "number": p.get("number") or "",
            "bt": f"{p.get('bats') or '?'}/{p.get('throws') or '?'}",
            "line": season_line(p, kind, lg["season"]), "stats": stats,
            "war": p["war"], "art": final or arts, "provisional": not final and bool(arts),
        })
    out = {"season": lg["season"], "source": lg["source"], "fetched": lg["fetched"], "cards": cards}
    (ROOT / "data" / "cards.json").write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding="utf-8")
    with_art = sum(1 for c in cards if c["art"])
    print(f"data/cards.json：{len(cards)} 張卡，{with_art} 位有插畫（{sum(c['provisional'] for c in cards)} 位暫用）")


if __name__ == "__main__":
    main()
