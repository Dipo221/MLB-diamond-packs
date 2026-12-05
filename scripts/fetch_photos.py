"""抓球員本人照片（只拿來給 AI 參考臉），存到 art/_reference/photos/<slug>.jpg。

做法：用 MLB 球員編號查 Wikidata（屬性 P3541），拿它登記的照片（P18，存在維基共享資源、自由授權）。
用編號查，不會抓到同名的別人。照片有版權標示，記在 art/_reference/photos/_sources.json；整個資料夾不上傳。

用法：python3 scripts/fetch_photos.py [slug ...] [--force]
- 不給 slug 就抓卡池全部；已經有照片的（例如使用者自己放的）跳過，除非 --force。
- 抓完要有人看過：臉不清楚、拍太遠的照片沒用，移到 _unusable/，再請使用者找。
"""
import argparse
import json
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DIR = ROOT / "art" / "_reference" / "photos"
SOURCES = DIR / "_sources.json"
UA = {"User-Agent": "mlb-diamond-packs/1.0 (personal hobby project)"}


def get(url, accept=None, tries=5):
    h = dict(UA)
    if accept:
        h["Accept"] = accept
    for k in range(tries):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=h), timeout=60) as r:
                return r.read()
        except urllib.error.HTTPError as e:
            if e.code != 429 or k == tries - 1:
                raise
            wait = int(e.headers.get("Retry-After") or 0) or 10 * (k + 1)  # 被限速就照它說的等
            print(f"  被限速，等 {wait} 秒…")
            time.sleep(wait)


def wikidata_images(mlb_ids):
    ids = " ".join(f'"{i}"' for i in mlb_ids)
    q = f"SELECT ?mlb ?img WHERE {{ VALUES ?mlb {{ {ids} }} ?item wdt:P3541 ?mlb . ?item wdt:P18 ?img }}"
    url = "https://query.wikidata.org/sparql?" + urllib.parse.urlencode({"query": q, "format": "json"})
    rows = json.loads(get(url, "application/sparql-results+json"))["results"]["bindings"]
    out = {}
    for r in rows:  # 一位有好幾張就留第一張
        out.setdefault(r["mlb"]["value"], urllib.parse.unquote(r["img"]["value"].split("/")[-1]))
    return out


def commons_info(filename):
    url = "https://commons.wikimedia.org/w/api.php?" + urllib.parse.urlencode({
        "action": "query", "titles": f"File:{filename}", "prop": "imageinfo", "format": "json",
        "iiprop": "url|extmetadata", "iiurlwidth": 1000})
    page = next(iter(json.loads(get(url))["query"]["pages"].values()))
    ii = page["imageinfo"][0]
    md = ii.get("extmetadata", {})
    return {
        "file": filename,
        "page": ii.get("descriptionurl"),
        "license": md.get("LicenseShortName", {}).get("value", ""),
        "author": md.get("Artist", {}).get("value", ""),  # 原文（可能含 HTML）
        "thumb": ii.get("thumburl") or ii["url"],
    }


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("slugs", nargs="*")
    ap.add_argument("--force", action="store_true")
    args = ap.parse_args()
    cards = json.loads((ROOT / "data" / "cards.json").read_text(encoding="utf-8"))["cards"]
    if args.slugs:
        cards = [c for c in cards if c["slug"] in args.slugs]
    DIR.mkdir(parents=True, exist_ok=True)
    sources = json.loads(SOURCES.read_text(encoding="utf-8")) if SOURCES.exists() else {}
    found = wikidata_images([c["id"] for c in cards])
    got, skip, none = [], [], []
    for c in cards:
        slug = c["slug"]
        have = [p for p in DIR.glob(f"{slug}.*")] + [p for p in (DIR / "_unusable").glob(f"{slug}.*")]  # 看過不能用的也不重抓
        if have and not args.force:
            skip.append(slug)
            continue
        fn = found.get(str(c["id"]))
        if not fn:
            none.append(slug)
            continue
        info = commons_info(fn)
        data = get(info.pop("thumb"))
        (DIR / f"{slug}.jpg").write_bytes(data)
        sources[slug] = info
        SOURCES.write_text(json.dumps(sources, ensure_ascii=False, indent=1), encoding="utf-8")  # 中途斷掉也不會白抓
        got.append(slug)
        time.sleep(3)  # 對維基客氣一點，太快會被限速
    SOURCES.write_text(json.dumps(sources, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"抓到 {len(got)} 位：" + "、".join(got))
    print(f"已經有照片、跳過 {len(skip)} 位：" + "、".join(skip))
    print(f"Wikidata 沒有照片 {len(none)} 位（請使用者找）：" + "、".join(none))


if __name__ == "__main__":
    main()
