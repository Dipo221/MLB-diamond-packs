"""用 Gemini API（AI Studio 金鑰）直接畫無字插畫。要花錢，每次執行都有張數上限。

用法（要用裝了 google-genai 的 venv）：
  ~/.venvs/gemini/bin/python scripts/gemini_api_draw.py <slug> [--model pro|2.1|2|lite] [--pose N] [--out 路徑] [--max N]
  二刀流投手版：... <slug> --pitcher --pose N
  其他款制服：... <slug> --uniform "jersey|pants|socks"（只影響這次，不改 data/uniforms.txt）
  局部修改：... <slug> --edit "Change ONLY ..."  [--src art/<slug>/gemini-01.png]
            （輸出預設 art/<slug>/_api-edit.png，給使用者看過新舊對照、同意了才換掉 gemini-01，原圖備份成 _old-NN）

- 金鑰放在 ~/.config/gemini_api_key（不在 repo 裡，絕對不要放進 repo）。
- 提示詞和 gemini_prompts.py 共用（制服表、個人特色、身高體重、動作輪替）。
- 有本人照片就放 art/_reference/photos/<slug>.jpg（或 .png/.jpeg），會當第 2 張參考圖；沒有就靠模型自己認得的長相。
- 每次呼叫都記在 data/cache/api-usage.jsonl（時間、模型、張數、估計花費），用來算總共花了多少。
"""
import argparse
import datetime
import json
import re
import sys
from pathlib import Path

from google import genai
from google.genai import types

sys.path.insert(0, str(Path(__file__).resolve().parent))
import gemini_prompts as gp  # noqa: E402

ROOT = gp.ROOT
KEY = Path.home() / ".config" / "gemini_api_key"
USAGE = ROOT / "data" / "cache" / "api-usage.jsonl"
# 模型代號 → (模型 ID, 每張 1K 圖的價格 USD)，價格來自 aistudio.google.com/docs/pricing（2026-12-04 查）
MODELS = {
    "pro": ("gemini-3-pro-image", 0.134),
    "2.1": ("gemini-nano-banana-2.1", 0.0336),
    "3": ("gemini-nano-banana-3", 0.0336),  # 2026-12-10 查價：跟 2.1 一樣；Gemini App 用的就是這個
    "2": ("gemini-3.1-flash-image", 0.067),
    "lite": ("gemini-3.1-flash-lite-image", 0.0336),
}


def find_photo(slug):
    for ext in ("jpg", "jpeg", "png", "webp"):
        p = ROOT / "art" / "_reference" / "photos" / f"{slug}.{ext}"
        if p.exists():
            return p
    return None


def build_text(c, pose, photo):
    bio = gp.fetch_bio([c["id"]]).get(str(c["id"]))
    text = gp.prompt(c, pose, bio)
    if not photo:  # 沒有照片：拿掉「Image 2 是照片」那段，改叫模型照它認得的本人畫
        paras = text.split("\n\n")
        paras = [p for p in paras if not p.startswith("Image 2 is")]
        paras.insert(1, f"Draw the real {c['name']} as he actually looks (face shape, skin tone, hair, facial hair "
                        f"exactly as in real life; do not add a mustache or beard he does not have), redrawn in the "
                        f"comic style of Image 1.")
        text = "\n\n".join(paras)
    return text


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("slug")
    ap.add_argument("--model", default="pro", choices=MODELS)
    ap.add_argument("--pose", type=int, default=0, help="動作編號（gemini_prompts.py 的 BAT_POSES／PIT_POSES）")
    ap.add_argument("--out", help="存檔路徑；預設 art/<slug>/_api-<model>-pose<N>.png（底線開頭，不會被 build_cards 收進遊戲）")
    ap.add_argument("--max", type=int, default=1, help="這次最多畫幾張（花錢上限）")
    ap.add_argument("-n", type=int, default=1, help="要畫幾張")
    ap.add_argument("--dry", action="store_true", help="只印提示詞，不呼叫 API")
    ap.add_argument("--edit", help="局部修改的指示（英文）；有給就改 --src 那張圖，不重畫")
    ap.add_argument("--src", help="要修改的原圖，預設 art/<slug>/gemini-01.png")
    ap.add_argument("--no-photo", action="store_true", help="就算有本人照片也不用（比較用）")
    ap.add_argument("--pitcher", action="store_true", help="二刀流畫投手版（--pose 用投手動作編號）")
    ap.add_argument("--uniform", help='這次改穿別款制服（畫 gemini-02 等其他版本用），格式 "球衣|褲子|襪子[|背號顏色]"（英文），不改制服表')
    args = ap.parse_args()
    if args.n > args.max:
        sys.exit(f"要畫 {args.n} 張超過上限 --max {args.max}，不畫。")

    cards = json.loads((ROOT / "data" / "cards.json").read_text(encoding="utf-8"))["cards"]
    c = {x["slug"]: x for x in cards}[args.slug]
    if args.pitcher:  # 二刀流當投手畫：提示詞照投手寫
        c = dict(c, pos="SP")
    if args.uniform:
        parts3 = [s.strip() for s in args.uniform.split("|")]
        if len(parts3) not in (3, 4):
            sys.exit('--uniform 要寫成 "球衣|褲子|襪子"，可以再加 "|背號顏色"')
        gp.UNIFORMS[c["team"]] = tuple(parts3[:3])
    gp.make_swatch()
    photo = None if args.no_photo else find_photo(args.slug)
    if args.edit:
        src = Path(args.src) if args.src else ROOT / "art" / args.slug / "gemini-01.png"
        text = (f"Edit this illustration of {c['name']}. {args.edit} Keep EVERYTHING else exactly the same: pose, "
                f"body, uniform, colors, background, composition, framing, line work, halftone texture and art style. "
                f"Do not add any text, letters, logos, border or frame.")
    else:
        text = build_text(c, args.pose, photo)
        if args.uniform and len(parts3) == 4:  # 白底球衣配白色背號會看不到，改用指定的背號顏色
            text = re.sub(r"jersey number (\S+) in [^,]+,", lambda m: f"jersey number {m.group(1)} in {parts3[3]},", text, count=1)
    if args.dry:
        print(text)
        return

    model_id, price = MODELS[args.model]
    if args.edit:
        from PIL import Image
        w, h = Image.open(src).size
        ratios = ["1:1", "2:3", "3:2", "3:4", "4:3", "4:5", "5:4", "9:16", "16:9", "21:9"]
        aspect = min(ratios, key=lambda r: abs(int(r.split(":")[0]) / int(r.split(":")[1]) - w / h))
        mime = "image/png" if src.suffix == ".png" else "image/jpeg"
        parts = [types.Part.from_bytes(data=src.read_bytes(), mime_type=mime)]
    else:
        aspect = "5:4"
        parts = [types.Part.from_bytes(data=(ROOT / gp.SWATCH).read_bytes(), mime_type="image/png")]
    if photo and not args.edit:
        mime = "image/png" if photo.suffix == ".png" else "image/webp" if photo.suffix == ".webp" else "image/jpeg"
        parts.append(types.Part.from_bytes(data=photo.read_bytes(), mime_type=mime))
    parts.append(types.Part.from_text(text=text))
    client = genai.Client(api_key=KEY.read_text().strip())
    cfg = types.GenerateContentConfig(
        response_modalities=["IMAGE"],
        image_config=types.ImageConfig(aspect_ratio=aspect, image_size="1K"),
    )

    for i in range(args.n):
        resp = client.models.generate_content(model=model_id, contents=parts, config=cfg)
        imgs = [p.inline_data.data for cand in (resp.candidates or []) for p in (cand.content.parts or [])
                if p.inline_data and p.inline_data.data]
        USAGE.parent.mkdir(parents=True, exist_ok=True)
        with USAGE.open("a", encoding="utf-8") as f:
            f.write(json.dumps({"time": datetime.datetime.now().isoformat(timespec="seconds"), "slug": args.slug,
                                "model": model_id, "images": len(imgs), "est_usd": round(price * len(imgs), 4),
                                "photo": bool(photo), "edit": bool(args.edit)}) + "\n")
        if not imgs:
            reason = resp.candidates[0].finish_reason if resp.candidates else resp.prompt_feedback
            print(f"沒有拿到圖（{reason}）")
            continue
        suffix = f"-{i + 1}" if args.n > 1 else ""
        default = f"_api-edit{suffix}.png" if args.edit else f"_api-{args.model}-{'pit-' if args.pitcher else ''}pose{args.pose}{suffix}.png"
        out = Path(args.out) if args.out else ROOT / "art" / args.slug / default
        if args.n > 1 and args.out:
            out = out.with_name(out.stem + suffix + out.suffix)
        out.parent.mkdir(parents=True, exist_ok=True)
        out.write_bytes(imgs[0])
        print(f"存好 {out}（{model_id}，約 {price} 美元）")
    total = sum(json.loads(l)["est_usd"] for l in USAGE.read_text().splitlines() if l.strip())
    print(f"到目前為止 API 累計估計花費：{total:.2f} 美元")


if __name__ == "__main__":
    main()
