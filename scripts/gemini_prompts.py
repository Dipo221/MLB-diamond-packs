#!/usr/bin/env python3
"""產生給 Gemini App 手動畫插畫用的提示詞（AGENTS.md §5 的規則），寫到 art/提示詞_給GeminiApp.md。

- 隊色、背號、打投、守位都從 data/cards.json 讀，不手打。
- 參考圖一律用 art/_reference/style-swatch.png：從已完成插畫裁下的局部（頭、上半身、背景），
  只給畫風、不給全身姿勢，避免 Gemini 照抄參考圖的動作。沒有這張圖時會自動做一張（需要 Pillow）。
- 同一批的打者、投手各自輪流分配不同的揮棒／投球瞬間和鏡頭角度，同一批不會撞姿勢。
- 制服：照 data/uniforms.txt（球衣、球褲、襪子），彩色球衣不配灰褲。
- 長相：使用者自己找一張球員本人的照片當第 2 張圖上傳（MLB 官方大頭照網址拿不到圖）；
  身高體重從 MLB Stats API 抓（存在 data/cache/people-bio.json），寫進提示詞決定身材。

用法：
  python3 scripts/gemini_prompts.py            # 還沒畫的最後 10 位，從最後一位往前
  python3 scripts/gemini_prompts.py --last 5
  python3 scripts/gemini_prompts.py ben-rice james-wood   # 指定球員（已經有圖的也可以，用來重畫）
"""
import argparse
import json
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "art" / "提示詞_給GeminiApp.md"
SWATCH = "art/_reference/style-swatch.png"
SWATCH_TILES = [  # (插畫, 裁切範圍)：打者球衣、投手球衣＋手套、左側燈架看台、右側看台
    # 不放任何臉：放了 Skenes 的臉，Ben Rice 就被畫出一樣的八字鬍
    ("pete-crow-armstrong", (560, 250, 960, 550)),
    ("paul-skenes", (560, 230, 960, 530)),
    ("paul-skenes", (0, 330, 400, 630)),          # 不用有記分板的那塊，免得 Gemini 學去畫假字
    ("otto-lopez", (710, 300, 1110, 600)),
]
PITCHERS = {"SP", "RP"}
# 制服一律照 data/uniforms.txt（使用者確認過的每隊代表性制服），和 art_todo.py 共用
def load_uniforms():
    out = {}
    for line in (ROOT / "data" / "uniforms.txt").read_text(encoding="utf-8").splitlines():
        if line.strip() and not line.startswith("#"):
            team, jersey, pants, socks = line.split("\t")
            out[team] = (jersey, pants, socks)
    return out


UNIFORMS = load_uniforms()
NOTES = {}
for _line in (ROOT / "data" / "player_notes.txt").read_text(encoding="utf-8").splitlines():
    if _line.strip() and not _line.startswith("#"):
        _slug, _note = _line.split("\t", 1)
        NOTES[_slug] = _note

# 每一項：(中文說明, 動作, 鏡頭)。打者都是「揮棒」的不同瞬間，{front}＝面向投手那一側，{back}＝另一側
BAT_POSES = [
    ("擊中球的瞬間（正面斜角、略低）",
     # 2026-12-11：Cowser、Kurtz、Caglianone、Gelof 都把球畫成黏在球棒中段 → 改成球剛離開棒頭、往揮棒方向飛
     "just after contact: the ball has just left the END of the bat (the thick barrel, never the middle of the bat) "
     "and is flying away in the direction of the swing, with black speed lines trailing back toward the barrel; "
     "the bat is out in front of the plate, his {front} foot planted and his hips turning hard",
     "front three-quarter view from slightly low, so his face and chest are clearly visible"),
    # 2026-12-05：原本是「揮完棒的背影（從捕手方向看）」，背面看兩手縮在下巴旁，6 位右打被畫成左右手顛倒 → 改側面
    ("揮完棒收尾（側面）",
     "at the finish of his swing: body fully rotated toward the pitcher, the bat wrapped around behind his {front} "
     "shoulder with both hands still on the handle ({back} hand on top, {front} hand below it), the ball flying away "
     "toward the outfield",
     "side view from the direction he faces in his batting stance, so his face, chest and both hands on the bat are "
     "clearly visible"),
    ("準備揮棒、抬腿（從投手方向看）",
     "loading just before the pitch: his {front} knee lifted in a leg kick, hands cocked back near his {back} ear, "
     "eyes locked on the pitcher",
     "front three-quarter view, as seen from the pitcher's side of the field"),
    ("全壘打甩棒、看球飛出去",
     "just after crushing a home run: the bat flipped away and spinning in the air beside him, standing tall and "
     "watching the ball soar high into the upper-left sky",
     "front three-quarter view, medium-wide shot"),
    ("揮棒中、仰角英雄視角",
     "in mid-swing, his hips fully rotated and the bat sweeping through the zone as a curved motion arc",
     "dramatic low angle from near the ground looking up at him, front three-quarter, heroic perspective"),
]
# 投手都是「跨步出手」的不同階段；{arm}＝投球手那一側，{glove}＝戴手套那一側
PIT_POSES = [
    ("抬腿到最高點",
     "at the top of his windup: his {glove} knee raised high toward his chest, the ball hidden in his glove at chest "
     "height, eyes fixed on home plate",
     # 2026-12-10 使用者：左投正面要朝另一邊（Skubal 畫成右投的朝向，看起來怪）→ 寫明從哪一側看
     "front three-quarter view from the {side}-base side (the side his chest faces during his windup), so his chest, "
     "face and raised {glove} knee face the viewer; home plate is off the {dir} edge of the image, so he looks "
     "toward the {dir} side of the image and will throw toward image-{dir}, medium shot"),
    ("出手瞬間（從本壘後方看）",
     "at the release point: his {arm} arm whipping forward over the top, the ball just leaving his fingertips, his "
     "{glove} foot planted on a long stride, glove tucked against his chest",
     "front view from behind home plate, looking out at him on the mound, the ball coming toward the viewer"),
    ("出手後的收尾動作",
     "in the follow-through after release: his {arm} arm sweeping down across his body, his {arm} leg kicking up "
     "behind him, the ball streaking toward home plate",
     "three-quarter side view from slightly low"),
    ("跨步、手臂拉到最後面",
     "in a long stride toward home plate with his {arm} arm cocked back high behind his head holding the ball and "
     "his glove arm pointing at the target; his {glove} foot is the one striding forward and planted in front, his "
     "{arm} foot pushing off the rubber behind him",  # 2026-12-05 使用者指出 Tolle（左投）前後腳畫反
     "side view, wide shot showing the full stride"),
]

# 帽子不是「隊色裡較深那個的素色帽」的球隊：色碼＝素色帽；文字＝整句帽子描述（打者頭盔仍用素色深隊色）
CAP = {"CIN": "#C6011F",  # 2026-12-05 使用者：紅人是紅帽
       "WSH": "#AB0003",  # 國民主場紅帽（使用者給的 Cavalli 照片）
       "PHI": "#E81828", "STL": "#C41E3A",  # 2026-12-05 使用者確認：費城人、紅雀主場紅帽
       "MIA": "#111111",  # 馬林魚黑帽（隊色較深的是紅色，會被畫成粉紅帽）
       "CHC": "#0E3386",  # 小熊藍帽（顏色名另外在 NAME_FIX 修正）
       "BAL": "black baseball cap with a plain WHITE front panel and an orange brim"}  # 2026-12-05 使用者：金鶯帽子前片是白的

NAMES = {  # 只用來在色碼旁邊補一個大概的顏色名，讓 Gemini 比較不會看錯
    "black": "#111111", "white": "#F5F5F5", "light gray": "#C8C8C8", "silver": "#C4CED4", "gray": "#808080",
    "navy": "#14213D", "royal blue": "#1D4ED8", "blue": "#0057B8", "light blue": "#6CACE4", "teal": "#00838F",
    "red": "#C8102E", "maroon": "#5C0A1E", "orange": "#F26722", "gold": "#F2B300", "yellow": "#FFE600",
    "green": "#2E7D32", "dark green": "#0B3D2E", "purple": "#4B2E83", "brown": "#6B4226", "dark brown": "#2F241D",
    "tan": "#C8A97E", "pink": "#E91E63",
}
NEUTRAL = ("black", "gray", "light gray", "silver", "white")
# 只用在生圖提示詞的隊色修正（卡框顏色不變）：洛磯 #333366 太接近藍色，Nano Banana 3 畫成偏藍（2026-12-10 使用者）
PRIMARY_FIX = {"COL": "#4B2E83"}
# 背號顏色指定（自動規則不合用時）：雙城灰色條紋球衣是紅字深藍外框（2026-12-10 使用者給的照片）
NUM_COLOR = {"MIN": "red with a navy outline"}
NAME_FIX = {"#0E3386": "royal blue",  # 自動配色名配錯的色碼（小熊藍被叫成紫色）
            "#EF3E42": "red", "#EF3340": "red", "#E3D4AD": "sand"}  # 道奇／馬林魚的紅被叫成粉紅、響尾蛇沙色被叫成淺灰


def rgb(h):
    h = h.lstrip("#")
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


def cname(h):
    if h.upper() in NAME_FIX:
        return NAME_FIX[h.upper()]
    r, g, b = rgb(h)
    # 幾乎沒有色彩的顏色（例如巨人隊的 #27251F）只跟黑白灰比，免得被叫成棕色
    names = NEUTRAL if max(r, g, b) - min(r, g, b) < 12 else NAMES
    return min(names, key=lambda n: sum((a - c) ** 2 for a, c in zip((r, g, b), rgb(NAMES[n]))))


def lum(h):
    r, g, b = (c / 255 for c in rgb(h))
    return 0.2126 * r + 0.7152 * g + 0.0722 * b


def color(h):
    return f"{cname(h)} ({h.upper()})"


def make_swatch():
    path = ROOT / SWATCH
    if path.exists():
        return
    from PIL import Image
    w, h, gap = 400, 300, 16
    sheet = Image.new("RGB", (w * 2 + gap * 3, h * 2 + gap * 3), (245, 236, 215))
    for i, (slug, box) in enumerate(SWATCH_TILES):
        tile = Image.open(ROOT / "art" / slug / "gemini-01.png").convert("RGB").crop(box)
        sheet.paste(tile, (gap + (i % 2) * (w + gap), gap + (i // 2) * (h + gap)))
    sheet.save(path)
    print(f"做好畫風樣本：{SWATCH}")


def fetch_bio(ids):
    """身高體重（MLB Stats API），快取在 data/cache/people-bio.json。"""
    path = ROOT / "data" / "cache" / "people-bio.json"
    bio = json.loads(path.read_text()) if path.exists() else {}
    need = [str(i) for i in ids if str(i) not in bio]
    if need:
        url = "https://statsapi.mlb.com/api/v1/people?personIds=" + ",".join(need)
        req = urllib.request.Request(url, headers={"User-Agent": "mlb-diamond-packs/1.0"})
        with urllib.request.urlopen(req, timeout=60) as r:
            for x in json.load(r)["people"]:
                bio[str(x["id"])] = {"height": x.get("height"), "weight": x.get("weight")}
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(json.dumps(bio, ensure_ascii=False))
    return bio


def build_line(b):
    """身高體重 → 一句身材描述（只根據真實身高體重）。"""
    if not b or not b.get("height") or not b.get("weight"):
        return ""
    ft, inch = (int(x.strip().strip('"')) for x in b["height"].replace("'", " ").split())
    h, w = ft * 12 + inch, b["weight"]
    tall = "very tall" if h >= 77 else "tall" if h >= 74 else "average height" if h >= 71 else "on the shorter side"
    bmi = 703 * w / h ** 2
    frame = ("slim and wiry" if bmi < 23 else "lean and athletic" if bmi < 25.5 else "strong and athletic" if bmi < 28
             else "powerful and thick-set" if bmi < 31 else "big and heavy-set")
    return f" He is {b['height'].replace(' ', '')} and {w} lb: {tall}, {frame}."


def prompt(c, k, bio=None):
    """k：動作編號（這一批的打者、投手各自輪流）；bio：身高體重。"""
    bats, throws = c["bt"].split("/")
    pitcher = c["pos"] in PITCHERS
    p, s = PRIMARY_FIX.get(c["team"], c["primary"]), c["secondary"]
    dark = p if lum(p) <= lum(s) else s
    num = c["number"]
    num_color = f"white with a {cname(s)} outline" if lum(p) < 0.55 else f"{cname(s)}"
    if UNIFORMS[c["team"]][0].startswith("white"):  # 白色球衣：背號用隊色（不然白底白字看不到）
        num_color = f"{cname(p)} with a {cname(s)} outline"
    num_color = NUM_COLOR.get(c["team"], num_color)
    if pitcher:
        arm, glove = ("left", "right") if throws == "L" else ("right", "left")
        _, action, camera = PIT_POSES[k % len(PIT_POSES)]
        who = (f"MLB pitcher {c['name']}, a {arm.upper()}-handed pitcher (throws with his {arm.upper()} hand, "
               f"glove on his {glove.upper()} hand)")
        action = action.format(arm=arm, glove=glove)
        # 2026-12-10 使用者：正面抬腿時，左投要朝畫面左邊投、右投朝右邊
        camera = camera.format(side="first" if throws == "L" else "third", glove=glove,
                               dir="LEFT" if throws == "L" else "RIGHT")
        cap = CAP.get(c["team"], dark)
        cap = f"plain {color(cap)} baseball cap" if cap.startswith("#") else cap
        gear = f"{cap} with NO logo or letter, plain brown leather glove with no logo"
    else:
        hand = "LEFT" if bats == "L" else "RIGHT"
        front, back = ("right", "left") if hand == "LEFT" else ("left", "right")
        _, action, camera = BAT_POSES[k % len(BAT_POSES)]
        pos_word = {"C": "catcher", "1B": "first baseman", "2B": "second baseman", "3B": "third baseman",
                    "SS": "shortstop", "LF": "outfielder", "CF": "outfielder", "RF": "outfielder",
                    "DH": "designated hitter", "TWP": "two-way player"}.get(c["pos"], "player")
        switch = " (a switch-hitter, shown batting right-handed)" if bats == "S" else ""
        base = "first" if hand == "LEFT" else "third"
        who = (f"MLB {pos_word} {c['name']}, a {hand}-handed batter{switch} (he bats from the {hand.lower()}-handed "
               f"batter's box on the {base}-base side of home plate, {front} shoulder toward the pitcher; on the bat his "
               f"{back.upper()} hand is the top hand, nearer the barrel, and his {front.upper()} hand is the bottom hand at "
               f"the knob" + ("; this is the MIRROR IMAGE of a typical right-handed swing, do not draw a right-handed batter"
                              if hand == "LEFT" else "") + ")")
        action = action.format(front=front, back=back)
        camera = camera.format(num=num)
        helmet = CAP.get(c["team"], dark)  # 頭盔跟帽子同色（紅人、國民、費城人等是紅頭盔）；金鶯那種整句描述的仍用深隊色
        gear = f"black batting gloves, plain {color(helmet if helmet.startswith('#') else dark)} batting helmet with NO logo"
    head = "cap" if pitcher else "helmet"
    jersey, pants, socks = UNIFORMS[c["team"]]
    num_on = "" if "number on the back only" in jersey else f", jersey number {num} in {num_color}"
    uniform = (f"{jersey}{num_on}, {pants}, {socks}, {gear}; use the exact team colors ({color(p)} and {color(s)}), "
               f"bright and saturated")
    return f"""Image 1 is a STYLE SWATCH: four detail crops from our card series. Use it ONLY for the art style: ink line work, solid black shadows, Ben-Day halftone dots and the vintage ballpark background style. Do NOT reproduce the 2x2 grid and do not copy any player from it. Make ONE single full illustration.

Image 2 is a real photo of {c['name']}. Use it ONLY for his likeness: face shape, skin tone, hair and facial hair. Copy his facial hair exactly as in the photo: if he is clean-shaven there, draw him clean-shaven; do not add a mustache or beard he does not have. Redraw him completely in the comic style of Image 1. Do not copy the photo's pose, background, cap, or any logos or letters in it.

Subject: a vintage American comic-book illustration of {who}, shown {action}.{build_line(bio)}{(' Signature look: he ' + NOTES[c['slug']] + '.') if c['slug'] in NOTES else ''}

Camera: {camera}.

Uniform: {uniform}. Only the background uses the muted vintage palette; do not darken or fade the uniform colors.

Style: bold black ink outlines with varied line weight; large solid black shadows under the {head} brim, on the neck, under the arms and in the jersey folds; clear Ben-Day halftone dots in the midtones; a few crisp black curved speed lines around the motion. Heroic but realistic proportions, stylized comic-book face (not photorealistic).

Background: 1950s lithograph-style ballpark with a gray-blue sky, cream clouds, grandstands, light towers, a red-clay infield and muted green grass, with fine halftone texture. Any scoreboard or sign must be completely blank panels with no letters, numbers or symbols.

Composition: landscape 5:4. Player large in the frame, centered and slightly low, with a little sky above his head. Keep the top-right corner as plain sky, because a number will be placed there. Keep important details out of the bottom 10%, because a name banner will cover it. Full-bleed: the illustration fills the whole canvas to every edge, with no border, margin or frame.

Absolutely NO text anywhere: no letters, no words, no team names or wordmarks, no logos on the {head}, {"glove, " if pitcher else ""}jersey or background signs, no scoreboard text, no sound effects, no signature, no watermark, no card frame or border. The only characters allowed are the jersey number {num}."""


# ChatGPT 預設會整張鋪滿網點、加紙張顆粒，跟系列不像（2026-12-09 使用者試菊池）→ 額外要求乾淨平塗
GPT_EXTRA = """

IMPORTANT style correction: keep it CLEAN like Image 1. Smooth, flat, bright color fills with bold clean black outlines. Use halftone dots only lightly, inside shadow areas and the sky; do NOT cover the skin, face, uniform and grass with dots. No grainy paper texture, no print noise, no distressed or sepia filter."""


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("slugs", nargs="*", help="指定球員 slug；不給就用還沒畫的最後幾位")
    ap.add_argument("--last", type=int, default=10)
    ap.add_argument("--chatgpt", action="store_true", help="改產生給 ChatGPT 網頁版的版本（照片用本機的、存成 gpt-01）")
    args = ap.parse_args()
    out = ROOT / "art" / "提示詞_給ChatGPT.md" if args.chatgpt else OUT
    fname = "gpt-01" if args.chatgpt else "gemini-01"
    cards = json.loads((ROOT / "data" / "cards.json").read_text(encoding="utf-8"))["cards"]
    todo = [c for c in cards if not c["art"] or c["provisional"]]
    if args.slugs:
        by = {c["slug"]: c for c in cards}
        pick = [by[s] for s in args.slugs]
    else:
        pick = list(reversed(todo[-args.last:]))
    idx = {c["slug"]: i for i, c in enumerate(todo, 1)}
    # 動作依球員 id 固定分配（2026-12-11 改）：原本照「這一批的順序」輪流，
    # 一次只畫一位時排第一的打者永遠拿到動作 0，結果一連好幾位都是同一個動作
    rank = {c["slug"]: c["id"] for c in pick}
    make_swatch()
    bio = fetch_bio(c["id"] for c in pick)

    if args.chatgpt:
        lines = ["# 提示詞：用 ChatGPT 網頁版手動畫插畫",
                 "",
                 f"由 `scripts/gemini_prompts.py --chatgpt` 產生（不要手改，要改就改腳本再重跑）。共 {len(pick)} 位，"
                 "從卡池最後一位往前排（Antigravity 從前面畫，兩邊不會撞到）。",
                 "",
                 "## 每一位的步驟",
                 "",
                 "1. ChatGPT 開一個**新對話**（每位都開新的，才不會混到上一位的長相、球衣或姿勢）。",
                 "2. 上傳 **2 張圖**，順序不要錯：",
                 f"   - 第 1 張：畫風樣本 `{SWATCH}`（每位都用這張）。",
                 "   - 第 2 張：球員照片 `art/_reference/photos/<slug>.jpg`（每位下面有寫是哪個檔案）。",
                 "3. 貼上該球員的整段提示詞（灰色框裡全部），送出。",
                 "4. 下載圖片，存成該球員下面寫的檔名（資料夾 `art/<slug>/` 沒有就新建；檔名一定要改成 `gpt-01`，副檔名照下載的）。",
                 "5. 畫完一批跟 Claude 說「ChatGPT 的圖放好了」，Claude 會檢查有沒有字、隊徽、白邊，再跑 `build_cards.py`；"
                 "左右手由你判斷。",
                 "",
                 "畫出來不對時（直接在同一個對話跟它說）：",
                 "- 不是橫的 → 「make it landscape (wide), not square or portrait」。",
                 "- 畫成四格拼貼 → 「one single full illustration, not a grid」。",
                 "- 畫得太像照片、不像漫畫 → 「redraw in the comic style of image 1, not photorealistic」。",
                 "- 有字或隊徽 → 「remove all letters and logos, keep only the jersey number」。",
                 "- 左右手相反 → 「he is a LEFT-handed batter/pitcher, mirror the pose」（RIGHT 同理）。",
                 "- 拒絕畫真人 → 拿掉第 2 張照片再送一次，只用文字。",
                 "- 有外框或白邊 → 不用重畫，Claude 檢查時會裁掉。",
                 ""]
    else:
      lines = ["# 提示詞：用 Gemini App 手動畫插畫",
             "",
             f"由 `scripts/gemini_prompts.py` 產生（不要手改，要改就改腳本再重跑）。共 {len(pick)} 位，從卡池最後一位往前排"
             "（Antigravity 從前面畫，兩邊不會撞到）。",
             "",
             "設定：模型選有生圖的那個（2026-12-03 試的時候選 Neon、思考程度選高，效果最好）。",
             "",
             "## 每一位的步驟",
             "",
             "1. Gemini App 開一個**新對話**（每位球員都開新的，才不會混到上一位的長相、球衣或姿勢）。",
             f"2. 上傳 **2 張圖**，順序不要錯：",
             f"   - 第 1 張：畫風樣本 `{SWATCH}`（所有球員都用這張；它只有局部，沒有全身姿勢可以抄）。",
             "   - 第 2 張：球員照片 `art/_reference/photos/<slug>.jpg`（每位下面有寫是哪個檔案；你之前給的照片都放好了）。",
             "3. 貼上該球員的整段提示詞，送出。每位的動作和鏡頭角度都不一樣，寫在提示詞的 Subject 和 Camera。",
             "4. 下載圖片，存到該球員的資料夾 `art/<slug>/`（沒有就新建；空資料夾會讓 Antigravity 誤會，用不到就別建），**改名成 `gemini-01`**（Gemini 預設的檔名很長，要改），副檔名照下載的（.png／.jpeg 都可以）。",
             "5. 畫完一批跟 Claude 說「圖放好了」，Claude 會逐張檢查有沒有字、隊徽、浮水印，再跑 `build_cards.py`；左右手由你判斷。",
             "",
             "畫出來不對時：",
             "- 不是橫的 → 跟它說「改成 5:4 橫式」。",
             "- 畫成四格拼貼 → 跟它說「one single full illustration, not a grid」。",
             "- 姿勢跟提示詞不一樣 → 跟它說「follow the Subject and Camera exactly」。",
             "- 拒絕畫真人或不接受照片 → 跟 Claude 說，改用文字描述外型。",
             "- 球衣顏色變暗、變舊 → 跟它說「make the jersey color brighter, exactly the hex color in the prompt」。",
             "- 有外框或白邊 → 不用重畫，Claude 檢查時會裁掉。",
             "- 有字或隊徽 → 跟它說「remove all letters and logos, keep only the jersey number」。",
             "- 左右手相反 → 跟它說「he is a LEFT-handed batter/pitcher, mirror the pose」（RIGHT 同理）。",
             "- 多了本人沒有的鬍子 → 跟它說「match his facial hair exactly as in image 2」。",
             ""]
    for c in pick:
        pitcher = c["pos"] in PITCHERS
        poses = PIT_POSES if pitcher else BAT_POSES
        pose = poses[rank[c["slug"]] % len(poses)]
        lines += [f"## {idx.get(c['slug'], '-')}. {c['name']}（{c['team']} {c['pos']}，#{c['number']}，B/T {c['bt']}）",
                  "",
                  f"- 動作：{pose[0]}",
                  f"- 第 2 張照片：`art/_reference/photos/{c['slug']}.jpg`",
                  f"- 存成：`art/{c['slug']}/{fname}.png`（或 `.jpeg`／`.webp`）",
                  "",
                  "```",
                  prompt(c, rank[c["slug"]], bio.get(str(c["id"]))) + (GPT_EXTRA if args.chatgpt else ""),
                  "```",
                  ""]
    out.write_text("\n".join(lines), encoding="utf-8")
    print(f"{out.relative_to(ROOT)}：{len(pick)} 位 → " + "、".join(c["slug"] for c in pick))


if __name__ == "__main__":
    main()
