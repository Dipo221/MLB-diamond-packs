"""畫頁面背景（主頁三種風格＋卡店、圖鑑、問答、球場），用 Gemini API。要花錢，有張數上限。

用法：
  ~/.venvs/gemini/bin/python scripts/draw_bg.py <key> [-n 2] [--model 2.1] [--dry]
  key：homeA（球員休息室）、homeB（球場大螢幕）、homeC（收藏家的桌子）、shop、dex、quiz、park

- 輸出 art/_bg/_api-<key>-N.png（底線開頭＝候選，不上傳）；使用者挑好後轉成 art/_bg/<key>.jpg 給遊戲用。
- 手機直式 9:16。畫面上面是重點，下面會被內容蓋住、會調暗，所以下半部要簡單。
- 畫風參考跟插畫一樣用 art/_reference/style-swatch.png；不能有字、隊徽。
- 花費記在 data/cache/api-usage.jsonl（跟 gemini_api_draw.py 同一份）。
"""
import argparse
import datetime
import json
from pathlib import Path

from google import genai
from google.genai import types

ROOT = Path(__file__).resolve().parent.parent
KEY = Path.home() / ".config" / "gemini_api_key"
USAGE = ROOT / "data" / "cache" / "api-usage.jsonl"
SWATCH = ROOT / "art" / "_reference" / "style-swatch.png"
OUT = ROOT / "art" / "_bg"
MODELS = {"2.1": ("gemini-nano-banana-2.1", 0.0336), "3": ("gemini-nano-banana-3", 0.0336)}

HEAD = (
    "Image 1 is a STYLE SWATCH: detail crops from our baseball card series. Use it ONLY for the art style: bold black "
    "ink outlines, flat clean color fills, solid black shadows, Ben-Day halftone dots, the vintage 1950s lithograph look. "
    "Do NOT reproduce the grid. Make ONE single tall illustration.\n\n"
    "This is a full-screen BACKGROUND for a mobile card-collecting game (portrait phone screen). Game buttons and cards "
    "will be placed on top of it, so:\n"
    "- Put the interesting details in the TOP 45% of the image.\n"
    "- The lower half must be calm and simple with large quiet areas (it will be darkened and covered by the interface).\n"
    "- No people, no players."
)
TAIL = (
    "Style: vintage American comic-book illustration, bold clean black outlines, flat color fills, halftone dots in "
    "shadows and sky. No grainy paper texture, no sepia filter, no border or frame around the image.\n\n"
    "Absolutely NO text, letters, numbers, logos, team emblems, flags with symbols, or advertising with writing anywhere. "
    "Any signs, labels, pennants, boxes or plaques are plain solid colors."
)
SCENES = {
    "homeA": (
        "Scene: a vintage 1950s baseball CLUBHOUSE (locker room), seen from the front. A row of tall open wooden lockers "
        "fills the top half; inside the lockers hang plain jerseys with no lettering, caps and gloves. The locker in the "
        "exact CENTER is empty and lit by a warm overhead lamp (a big player card will be displayed there). A rack of "
        "wooden bats and a bucket of baseballs at the sides. Lower half: a long wooden bench and a plain dark wooden floor. "
        "Warm amber lamp light, deep brown and navy colors, cozy evening mood."
    ),
    "homeB": (
        "Scene: a classic ballpark at DUSK, seen from the infield looking toward center field. In the upper center there is "
        "a big old-fashioned green outfield SCOREBOARD with a gold trim frame and a grid of EMPTY dark panels (completely "
        "blank, nothing written). Behind it a sunset sky going from orange near the horizon to deep navy at the top, with a "
        "few stars and two tall light towers glowing. Packed outfield bleachers drawn as simple halftone crowds on both "
        "sides. Lower half: the green outfield grass with mowing stripes and the warning track, calm and simple."
    ),
    "homeC": (
        "Scene: a COLLECTOR'S DESK seen straight from above (top-down view). A warm wooden desk surface. Around the edges of "
        "the TOP half: a few sealed shiny foil card packs with plain diamond patterns (no writing), a brass magnifying glass, "
        "an old baseball, a leather glove, a small pile of plain card sleeves, a desk lamp casting a warm pool of light. "
        "The center of the image is an EMPTY spot of desk under the lamp light (a big card will be placed there). Lower half: "
        "mostly plain wooden desk surface with soft wood grain."
    ),
    "shop": (
        "Scene: the inside of a vintage 1950s BASEBALL CARD SHOP. Top half: wooden shelves and glass display cases full of "
        "colorful boxes of card packs (plain colored boxes, no writing), framed cards on the wall drawn as simple colored "
        "rectangles, pennants with no letters, a hanging warm lamp. Lower half: a long wooden shop counter and a plain floor. "
        "Warm, inviting colors: wood brown, cream, red and gold accents."
    ),
    "dex": (
        "Scene: a grand baseball HALL OF FAME gallery. Top half: a tall hall with a dark wood and marble wall, rows of empty "
        "glass display frames and bronze plaques (plain, no writing), spotlights shining down from the ceiling, a few "
        "pedestals with a single baseball or bat under glass. Lower half: a plain polished dark floor with soft reflections. "
        "Elegant, quiet colors: deep navy, dark wood, gold spotlights."
    ),
    "quiz": (
        "Scene: a baseball radio BROADCAST BOOTH high above the field, seen from inside. Top half: a big open window looking "
        "out over a sunny ballpark (diamond, green field, stands), two vintage chrome microphones on stands, a desk with "
        "headphones and a stack of plain paper score sheets (blank). Lower half: the plain wooden desk surface and dark "
        "booth wall. Bright daytime colors outside, warm wood inside."
    ),
    "park": (
        "Scene: a whole classic BALLPARK in bright DAYTIME seen from high up in the stands behind home plate. Top half: the "
        "entire diamond, outfield, green outfield wall, bleachers and blue sky with cream clouds and light towers. Lower "
        "half: empty seats of the upper deck in the foreground, simple rows of plain seats. Sunny summer colors."
    ),
}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("key", choices=SCENES)
    ap.add_argument("-n", type=int, default=2)
    ap.add_argument("--max", type=int, default=2, help="這次最多畫幾張（花錢上限）")
    ap.add_argument("--model", default="2.1", choices=MODELS)
    ap.add_argument("--dry", action="store_true")
    args = ap.parse_args()
    text = "\n\n".join([HEAD, SCENES[args.key], TAIL])
    if args.dry:
        print(text)
        return
    if args.n > args.max:
        raise SystemExit(f"要畫 {args.n} 張，超過上限 {args.max}")
    model_id, price = MODELS[args.model]
    client = genai.Client(api_key=KEY.read_text().strip())
    cfg = types.GenerateContentConfig(response_modalities=["IMAGE"],
                                      image_config=types.ImageConfig(aspect_ratio="9:16", image_size="1K"))
    parts = [types.Part.from_bytes(data=SWATCH.read_bytes(), mime_type="image/png"), types.Part.from_text(text=text)]
    OUT.mkdir(parents=True, exist_ok=True)
    for i in range(args.n):
        resp = client.models.generate_content(model=model_id, contents=parts, config=cfg)
        imgs = [p.inline_data.data for cand in (resp.candidates or []) for p in (cand.content.parts or [])
                if p.inline_data and p.inline_data.data]
        with USAGE.open("a", encoding="utf-8") as f:
            f.write(json.dumps({"time": datetime.datetime.now().isoformat(timespec="seconds"), "slug": f"_bg/{args.key}",
                                "model": model_id, "images": len(imgs), "est_usd": round(price * len(imgs), 4),
                                "photo": False, "edit": False}) + "\n")
        if not imgs:
            print(f"沒有拿到圖（{resp.candidates[0].finish_reason if resp.candidates else resp.prompt_feedback}）")
            continue
        out = OUT / f"_api-{args.key}-{i + 1}.png"
        out.write_bytes(imgs[0])
        print(f"存好 {out.relative_to(ROOT)}")
    total = sum(json.loads(l)["est_usd"] for l in USAGE.read_text().splitlines() if l.strip())
    print(f"到目前為止 API 累計估計花費：{total:.2f} 美元")


if __name__ == "__main__":
    main()
