"""把插畫轉成遊戲用的小檔：art/<slug>/web/<檔名>.webp（寬 800、WebP 品質 82）。

原圖是 1100～1200 寬的 PNG，一張 0.7～1.6 MB；卡面上插圖最多只畫到 650 寬，
手機開 10 包要下載 10 MB 以上，網路慢的時候卡片會翻不開（2026-12-11）。
轉成 WebP 之後一張大約 100 KB 上下。遊戲（js/card.js）先讀 web/ 裡的 WebP，讀不到才讀原圖。

- 原圖不動（下載高解析、重畫、做遮罩都用原圖）。
- 只轉新的或改過的（WebP 比原圖舊才重轉）；build_cards.py 會自動先跑這支。
- 用法：python3 scripts/make_web_art.py [--force]
"""
import argparse
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
MAX_W = 800
QUALITY = 82


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--force", action="store_true", help="全部重轉")
    args = ap.parse_args()
    made = 0
    before = after = 0
    for d in sorted((ROOT / "art").iterdir()):
        if not d.is_dir() or d.name.startswith("_"):
            continue
        for src in sorted(d.iterdir()):
            if src.suffix.lower() not in (".png", ".jpg", ".jpeg") or src.name.startswith("_"):
                continue
            out = d / "web" / (src.stem + ".webp")
            if out.exists() and out.stat().st_mtime >= src.stat().st_mtime and not args.force:
                continue
            im = Image.open(src).convert("RGB")
            if im.width > MAX_W:
                im = im.resize((MAX_W, round(im.height * MAX_W / im.width)), Image.LANCZOS)
            out.parent.mkdir(exist_ok=True)
            im.save(out, "WEBP", quality=QUALITY, method=6)
            made += 1
            before += src.stat().st_size
            after += out.stat().st_size
    if made:
        print(f"轉好 {made} 張 WebP：{before / 1e6:.1f} MB → {after / 1e6:.1f} MB")
    else:
        print("WebP 都是最新的")


if __name__ == "__main__":
    main()
