#!/usr/bin/env python3
"""用本機 ComfyUI＋Z-Image Turbo 畫風格 D 的「無字插畫」。

先啟動 ComfyUI：
    cd ~/ComfyUI && venv/bin/python main.py --listen 127.0.0.1 --port 8188
再執行：
    python3 local-gpu/zimage_generate.py aaron-judge -n 4
    python3 local-gpu/zimage_generate.py aaron-judge --lora mdp_style_d.safetensors   # 之後有風格 LoRA 時

輸出到 art-local/<slug>/zimg-<seed>.png（實驗用，不會自動進遊戲）；
挑過、確認沒有字和隊徽後，才搬到 art/<slug>/ 並重跑 scripts/build_cards.py。
只用 Python 標準函式庫。
"""
import argparse
import json
import random
import time
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SERVER = "http://127.0.0.1:8188"
W, H = 1152, 960  # 約 6:5，對應卡片插圖區

COLOR_NAMES = {  # 隊色 hex → 英文顏色名（模型看不懂色碼）
    "navy blue": (12, 35, 64), "royal blue": (0, 90, 156), "red": (190, 20, 40), "crimson": (150, 10, 40),
    "orange": (240, 100, 20), "black": (25, 25, 25), "dark green": (0, 70, 50), "teal": (0, 115, 120),
    "purple": (60, 40, 110), "gold": (250, 180, 30), "brown": (80, 50, 30), "grey": (140, 140, 140),
    "white": (240, 240, 240), "sky blue": (110, 170, 220), "yellow": (255, 210, 0),
}

STYLE = ("Vintage 1950s baseball card illustration in American comic book art style. {who}. "
         "{pose} Wearing a {c1} and {c2} baseball uniform with the jersey number {num}, "
         "plain cap or batting helmet without any logo. "
         "Thick bold black ink outlines with varying line weight, heavy black spot shadows (chiaroscuro) under the "
         "helmet brim, neck, arms and uniform folds, clearly visible Ben-Day halftone dots in the midtones, "
         "a few clean black curved motion lines around the movement. "
         "Background: retro lithograph-printed ballpark with muted grey-blue sky, cream clouds, grandstand, "
         "light towers and a warm red clay infield, low-saturation grass, fine halftone print texture. "
         "Muted vintage colour palette on slightly yellowed paper. Heroic but realistic body proportions, "
         "stylized comic face, not photorealistic. "
         "No text, no letters, no words, no team logos, no watermark, no sound effects, no card border.")


def color_name(hexcode):
    r, g, b = (int(hexcode[i:i + 2], 16) for i in (1, 3, 5))
    return min(COLOR_NAMES, key=lambda n: sum((a - c) ** 2 for a, c in zip(COLOR_NAMES[n], (r, g, b))))


def pose_for(card):
    hand = {"R": "right-handed", "L": "left-handed", "S": "switch-hitting"}
    bats, throws = card["bt"].split("/")
    if card["pos"] in ("SP", "RP"):
        return (f"A {hand.get(throws, '')} pitcher in a long powerful stride, throwing arm extended forward "
                f"at the moment of release, glove arm tucked, intense focus.")
    return (f"A {hand.get(bats, '')} batter at the end of a powerful swing, bat whipped over the shoulder, "
            f"eyes following the ball flying far away.")


def workflow(prompt, seed, lora=None):
    g = {
        "1": {"class_type": "UNETLoader", "inputs": {"unet_name": "z_image_turbo_bf16.safetensors", "weight_dtype": "default"}},
        "2": {"class_type": "CLIPLoader", "inputs": {"clip_name": "qwen_3_4b_fp8_mixed.safetensors", "type": "lumina2"}},
        "3": {"class_type": "VAELoader", "inputs": {"vae_name": "ae.safetensors"}},
        "4": {"class_type": "ModelSamplingAuraFlow", "inputs": {"model": ["1", 0], "shift": 3}},
        "5": {"class_type": "CLIPTextEncode", "inputs": {"text": prompt, "clip": ["2", 0]}},
        "6": {"class_type": "ConditioningZeroOut", "inputs": {"conditioning": ["5", 0]}},
        "7": {"class_type": "EmptySD3LatentImage", "inputs": {"width": W, "height": H, "batch_size": 1}},
        "8": {"class_type": "KSampler", "inputs": {"model": ["4", 0], "seed": seed, "steps": 8, "cfg": 1.0,
                                                  "sampler_name": "res_multistep", "scheduler": "simple",
                                                  "positive": ["5", 0], "negative": ["6", 0],
                                                  "latent_image": ["7", 0], "denoise": 1.0}},
        "9": {"class_type": "VAEDecode", "inputs": {"samples": ["8", 0], "vae": ["3", 0]}},
        "10": {"class_type": "SaveImage", "inputs": {"images": ["9", 0], "filename_prefix": "mdp"}},
    }
    if lora:
        g["11"] = {"class_type": "LoraLoaderModelOnly", "inputs": {"model": ["1", 0], "lora_name": lora, "strength_model": 1.0}}
        g["4"]["inputs"]["model"] = ["11", 0]
    return g


def call(path, data=None):
    req = urllib.request.Request(SERVER + path, data=json.dumps(data).encode() if data else None,
                                 headers={"Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=60) as r:
        return r.read()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("slug")
    ap.add_argument("-n", type=int, default=2, help="畫幾張")
    ap.add_argument("--pose", help="自訂動作描述（英文），不填就依守位自動產生")
    ap.add_argument("--lora", help="ComfyUI models/loras/ 裡的風格 LoRA 檔名")
    args = ap.parse_args()
    cards = json.loads((ROOT / "data" / "cards.json").read_text(encoding="utf-8"))["cards"]
    card = next(c for c in cards if c["slug"] == args.slug)
    prompt = STYLE.format(who="A professional baseball player", pose=args.pose or pose_for(card),
                          c1=color_name(card["primary"]), c2=color_name(card["secondary"]), num=card["number"] or "")
    out_dir = ROOT / "art-local" / args.slug
    out_dir.mkdir(parents=True, exist_ok=True)
    (out_dir / "prompt.txt").write_text(prompt + "\n", encoding="utf-8")
    for _ in range(args.n):
        seed = random.randrange(2 ** 32)
        t0 = time.time()
        pid = json.loads(call("/prompt", {"prompt": workflow(prompt, seed, args.lora)}))["prompt_id"]
        while True:
            hist = json.loads(call(f"/history/{pid}"))
            if pid in hist:
                break
            time.sleep(1)
        info = hist[pid]["outputs"]["10"]["images"][0]
        png = call("/view?" + urllib.parse.urlencode({"filename": info["filename"], "subfolder": info["subfolder"], "type": "output"}))
        path = out_dir / f"zimg-{seed}.png"
        path.write_bytes(png)
        print(f"{path.relative_to(ROOT)}  {time.time() - t0:.1f}s")


if __name__ == "__main__":
    main()
