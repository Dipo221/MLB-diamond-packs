#!/usr/bin/env python3
"""列出插畫進度：哪些球員還沒有正式插畫（暫用的也算沒有），依卡池順序。

用法：python3 scripts/art_todo.py
每一位會附上畫圖要用的資料（隊色、背號、打投、守位），以及 data/uniforms.txt 的整套制服（球衣、球褲、襪子）、data/player_notes.txt 的個人特色，給 AGENTS.md §5 用。
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def load_uniforms():
    """data/uniforms.txt → {隊伍: (球衣, 球褲, 襪子)}（使用者確認過的代表性制服）"""
    out = {}
    for line in (ROOT / "data" / "uniforms.txt").read_text(encoding="utf-8").splitlines():
        if line.strip() and not line.startswith("#"):
            team, jersey, pants, socks = line.split("\t")
            out[team] = (jersey, pants, socks)
    return out


cards = json.loads((ROOT / "data" / "cards.json").read_text(encoding="utf-8"))["cards"]
done = [c for c in cards if c["art"] and not c["provisional"]]
todo = [c for c in cards if not c["art"] or c["provisional"]]
# HW12 的三位（暫用圖）排最前面
todo.sort(key=lambda c: not c["provisional"])
uni = load_uniforms()
notes = {}
for line in (ROOT / "data" / "player_notes.txt").read_text(encoding="utf-8").splitlines():
    if line.strip() and not line.startswith("#"):
        slug, note = line.split("\t", 1)
        notes[slug] = note
pending = (ROOT / "art" / "修改清單.md").read_text(encoding="utf-8").split("## 已完成")[0].count("- [ ]")
if pending:
    print(f"⚠ art/修改清單.md 有 {pending} 項待修改，先處理那些再畫新的球員。\n")
print(f"插畫進度：{len(done)} / {len(cards)} 位有正式插畫，還差 {len(todo)} 位\n")
for i, c in enumerate(todo, 1):
    note = "（目前是 HW12 暫用圖）" if c["provisional"] else ""
    print(f"{i:>2}. {c['slug']:<24} {c['name']}  {c['team']} {c['pos']}  #{c['number']}  B/T {c['bt']}  "
          f"主色 {c['primary']} 副色 {c['secondary']}{note}")
    u = uni.get(c["team"])
    print("      制服：" + ("; ".join(u) if u else "（data/uniforms.txt 沒有這隊，先問使用者）"))
    if c["slug"] in notes:
        print("      個人特色（一定要畫）：" + notes[c["slug"]])
