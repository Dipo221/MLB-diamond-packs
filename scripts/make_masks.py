"""夜間卡用的球員遮罩（GAME_DESIGN.md §4.1 `sky`）：每張插畫去背，存成 art/<slug>/_mask-<檔名>.png。

- 夜間版只把背景調成夜晚、球員保持原本亮度，需要知道球員在哪裡。
- 去背用 rembg 的 isnet-general-use（本機跑、免費；2026-12-10 比過三種，這個最乾淨、球棒和球也算在球員裡）。
- 遮罩是白色＋透明度的 PNG，長邊縮到 768，每張幾十 KB。檔名 _ 開頭，build_cards.py 不會當成插畫。
- 只處理還沒有遮罩、或插畫比遮罩新（重畫過）的。build_cards.py 會自動呼叫這支。

用法（要用裝了 rembg 的 Python）：
  ~/.venvs/rembg/bin/python scripts/make_masks.py            # 補齊缺的
  ~/.venvs/rembg/bin/python scripts/make_masks.py --all      # 全部重做
  ~/.venvs/rembg/bin/python scripts/make_masks.py pete-crow-armstrong   # 只做某幾位
"""
import sys
from pathlib import Path

from PIL import Image
from rembg import new_session, remove

ROOT = Path(__file__).resolve().parent.parent
EXT = (".png", ".jpg", ".jpeg", ".webp")
MAX = 768


def mask_path(art: Path) -> Path:
    return art.with_name(f"_mask-{art.stem}.png")


def todo(slugs, redo):
    for d in sorted((ROOT / "art").iterdir()):
        if not d.is_dir() or d.name.startswith("_") or (slugs and d.name not in slugs):
            continue
        files = [f for f in sorted(d.iterdir()) if f.suffix.lower() in EXT and not f.name.startswith("_")]
        has_final = any("hw12" not in f.name for f in files)
        for f in files:
            if has_final and "hw12" in f.name:   # 有正式插畫時，暫用圖不會出現在卡上
                continue
            m = mask_path(f)
            if redo or not m.exists() or m.stat().st_mtime < f.stat().st_mtime:
                yield f


def main():
    args = sys.argv[1:]
    redo = "--all" in args
    slugs = {a for a in args if not a.startswith("--")}
    files = list(todo(slugs, redo))
    if not files:
        print("遮罩：全部都有了")
        return
    session = new_session("isnet-general-use")
    for i, f in enumerate(files, 1):
        im = Image.open(f).convert("RGB")
        m = remove(im, session=session, only_mask=True).convert("L")
        if max(m.size) > MAX:
            k = MAX / max(m.size)
            m = m.resize((round(m.width * k), round(m.height * k)), Image.LANCZOS)
        Image.merge("LA", (Image.new("L", m.size, 255), m)).save(mask_path(f), optimize=True)
        print(f"遮罩 {i}/{len(files)}：{f.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
