#!/usr/bin/env python3
"""卡池 + 2026 數據 + 插畫清單 → data/cards.json（網頁讀這份）。

- 卡面數字全部直接從 data/league-2026.json 取，不經手改。
- 插畫：掃 art/<slug>/ 底下的 .png/.jpg/.webp（檔名 _ 開頭的跳過）。
  檔名含 "hw12" 的標成暫用（provisional）。
- 卡池 150 位全部寫進來（畫圖腳本要讀），但遊戲只用有插畫的（main.js 過濾）：畫好才「上線」。
- tier：球員星等（pool.json 給的），開卡依星等加權（store.js TIER_ODDS）。
- 二刀流（TWP）：卡面預設是打者（打擊數據）；檔名 pitch- 開頭的是投手版插畫，和投手數據一起放在 "pitch"，
  排在投手格、或在圖鑑／開卡包按「看投手」時換上（不算收藏版本，抽卡不會抽到）。
- 夜間卡的球員遮罩（art/<slug>/_mask-<檔名>.png）：先自動跑 make_masks.py 補齊缺的（要有 ~/.venvs/rembg），
  有遮罩的插畫記在 "mask"（插畫路徑 → 遮罩路徑），夜間版只把背景調暗。
- 遊戲用的小 WebP（art/<slug>/web/<檔名>.webp）：自動跑 make_web_art.py 轉新的插畫；遊戲先讀 WebP，原圖留著下載、重畫用。
用法：python3 scripts/build_cards.py
"""
import json
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
NUMBER_FIX = {"trevor-rogers": "28"}  # MLB 資料沒有背號的球員，手動補（2026-12-05 使用者提供）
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


def stat_list(p, kind):
    out = []
    for label, grp, key in STATS[kind]:
        v = p[key] if grp is None else p[grp][key]
        out.append([label, f"{v:.1f}" if key == "war" else str(v)])
    return out


def make_masks():
    py = Path.home() / ".venvs" / "rembg" / "bin" / "python"
    if not py.exists():
        print("（沒有 ~/.venvs/rembg，跳過遮罩；新插畫的夜間版會用舊的整張調色）")
        return
    subprocess.run([str(py), str(ROOT / "scripts" / "make_masks.py")], check=False)


def main():
    make_masks()
    # 遊戲用的小 WebP（art/<slug>/web/）：新插畫自動轉，不然手機要下載 1 MB 的原圖
    subprocess.run([sys.executable, str(ROOT / "scripts" / "make_web_art.py")], check=False)
    lg = json.loads((ROOT / "data" / "league-2026.json").read_text(encoding="utf-8"))
    pool = json.loads((ROOT / "data" / "pool.json").read_text(encoding="utf-8"))
    teams = {t["abbr"]: t for t in lg["teams"].values()}
    cards = []
    for e in pool["players"]:
        p = lg["players"][str(e["id"])]
        kind = e["pos"] if e["pos"] in ("SP", "RP", "TWP") else "hitter"
        twp = kind == "TWP"
        if twp:  # 二刀流：預設打者面，投手面另外放
            kind = "hitter"
        stats = stat_list(p, kind)
        art_dir = ROOT / "art" / e["slug"]
        files = sorted(f.name for f in art_dir.iterdir()
                       if f.suffix.lower() in (".png", ".jpg", ".jpeg", ".webp") and not f.name.startswith("_")) \
            if art_dir.is_dir() else []
        arts = [f"art/{e['slug']}/{n}" for n in files if not n.startswith("pitch-")]
        pitch_arts = [f"art/{e['slug']}/{n}" for n in files if n.startswith("pitch-")]
        final = [a for a in arts if "hw12" not in a]
        t = teams[e["team"]]
        eligible = list(p["pos"])
        if e["pos"] not in ("SP", "RP", "TWP"):  # 野手偶爾上去投（垃圾時間）不算投手，不能放先發、牛棚
            eligible = [x for x in eligible if x not in ("SP", "RP")]
        # 牛棚（GAME_DESIGN.md §6.1）：先發投手 2026 救援出賽 ≥10 場或佔出賽 20% 以上，也可以放牛棚
        pit = p.get("pit") or {}
        relief = pit.get("G", 0) - pit.get("GS", 0)
        if e["pos"] == "SP" and "RP" not in eligible and (relief >= 10 or relief / max(pit.get("G", 0), 1) >= 0.2):
            eligible.append("RP")
        cards.append({
            "id": e["id"], "slug": e["slug"], "name": p["name"], "team": e["team"],
            "primary": t["primary"], "secondary": t["secondary"],
            "pos": e["pos"], "eligible": eligible, "number": p.get("number") or NUMBER_FIX.get(e["slug"], ""),
            "bt": f"{p.get('bats') or '?'}/{p.get('throws') or '?'}",
            "line": season_line(p, kind, lg["season"]), "stats": stats,
            "war": p["war"], "tier": e.get("tier", "STAR"), "art": final or arts, "provisional": not final and bool(arts),
        })
        masks = {a: a.rsplit("/", 1)[0] + "/_mask-" + Path(a).stem + ".png" for a in (final or arts) + pitch_arts}
        masks = {a: m for a, m in masks.items() if (ROOT / m).exists()}
        if masks:
            cards[-1]["mask"] = masks
        if twp:
            cards[-1]["pitch"] = {"line": season_line(p, "SP", lg["season"]), "stats": stat_list(p, "SP"),
                                  "art": pitch_arts}
    out = {"season": lg["season"], "source": lg["source"], "fetched": lg["fetched"], "cards": cards}
    (ROOT / "data" / "cards.json").write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding="utf-8")
    with_art = sum(1 for c in cards if c["art"])
    print(f"data/cards.json：卡池 {len(cards)} 位，{with_art} 位有插畫（遊戲裡只出現有插畫的；{sum(c['provisional'] for c in cards)} 位暫用）")


if __name__ == "__main__":
    main()
