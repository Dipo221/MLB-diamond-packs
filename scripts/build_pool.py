#!/usr/bin/env python3
"""從 data/league-2026.json 選出卡池，存成 data/pool.json。

選法（寫在 GAME_DESIGN.md §3）：
0. data/pool_swap.txt：使用者指定的換人（舊球員移出、新球員加入）。
1. 一定收：data/pool_must.txt 列的球員（HW12 已有插畫的 Judge／Skenes／Ohtani 等）。
2. 每隊 WAR 最高的 1 位（30 位，保證每隊都有代表）。
3. 守位保底：每個守位至少 MIN_POS 位、SP 至少 MIN_SP 位、RP 至少 MIN_RP 位，不夠就補該守位 WAR 最高的。
4. 剩下的名額依 WAR 由高到低補滿 SIZE。

擴充（2026-12-05 使用者決定，GAME_DESIGN.md §3.1）：
5. 已經在 data/pool.json 的球員全部保留（抽到的卡不會消失），每隊再依 WAR 由高到低補到 --per-team 位。
6. 依 WAR 排名分球員星等：前 1/3「明星」、中間「主力」、後 1/3「角色」（開卡先擲星等，見 store.js）；pool_must.txt 的球員固定當明星。

用法：python3 scripts/build_pool.py [--per-team 5]      （保留現有卡池往上加）
      python3 scripts/build_pool.py --rebuild [--size 50]（照規則 1～4 從頭選，會換掉現有球員，小心）
"""
import argparse
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
MIN_POS = {"C": 3, "1B": 3, "2B": 3, "3B": 3, "SS": 3, "LF": 3, "CF": 3, "RF": 3}
MIN_SP, MIN_RP = 10, 4


def main_pos(p):
    """卡面上顯示的主守位：守備場數最多的位置；投手看 SP/RP；沒有守備就是 DH。"""
    if "SP" in p["pos"] and "DH" in p["pos"]:
        return "TWP"
    g = p.get("pos_games") or {}
    if g and p.get("bat", {}).get("PA", 0) >= 100:
        return max(g, key=g.get)
    for k in ("SP", "RP"):
        if k in p["pos"]:
            return k
    return max(g, key=g.get) if g else "DH"


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--size", type=int, default=50)
    ap.add_argument("--per-team", type=int, default=5)
    ap.add_argument("--rebuild", action="store_true")
    args = ap.parse_args()
    size = args.size
    lg = json.loads((ROOT / "data" / "league-2026.json").read_text(encoding="utf-8"))
    players = [p for p in lg["players"].values() if p.get("team")]
    for p in players:
        p["main"] = main_pos(p)

    must_file = ROOT / "data" / "pool_must.txt"
    must = [l.strip() for l in must_file.read_text(encoding="utf-8").splitlines()
            if l.strip() and not l.startswith("#")] if must_file.exists() else []
    by_name = {p["name"]: p for p in players}
    chosen = {}

    def names(fn):  # 一行一個球員名字，# 開頭是註解
        f = ROOT / "data" / fn
        return [l.split("#")[0].strip() for l in f.read_text(encoding="utf-8").splitlines()
                if l.split("#")[0].strip()] if f.exists() else []
    swaps = [l.split("->") for l in names("pool_swap.txt")]  # 「舊球員 -> 新球員」：使用者指定換人（新球員照 WAR 分星等）
    drop = {by_name[o.strip()]["id"] for o, _ in swaps}

    def add(p, why):
        if p["id"] not in chosen and p["id"] not in drop:
            chosen[p["id"]] = (p, why)

    by_id = {p["id"]: p for p in players}
    pool_file = ROOT / "data" / "pool.json"
    if pool_file.exists() and not args.rebuild:  # 現有卡池全部保留
        for e in json.loads(pool_file.read_text(encoding="utf-8"))["players"]:
            add(by_id[e["id"]], e.get("why", "原有"))
        size = len(chosen)  # 不再依 WAR 補滿，只做每隊補人
    for n in must:
        add(by_name[n], "一定收")
    for _, n in swaps:
        add(by_name[n.strip()], "使用者指定")
    for abbr in sorted({p["team"] for p in players}):
        add(max((p for p in players if p["team"] == abbr), key=lambda p: p["war"]), "球隊代表")

    ranked = sorted(players, key=lambda p: -p["war"])
    need = dict(MIN_POS, SP=MIN_SP, RP=MIN_RP)
    for pos, n in need.items():
        have = sum(1 for p, _ in chosen.values() if p["main"] == pos)
        for p in ranked:
            if have >= n:
                break
            if p["main"] == pos and p["id"] not in chosen:
                add(p, f"{pos} 保底")
                have += 1
    for p in ranked:
        if len(chosen) >= size:
            break
        add(p, "WAR 補滿")
    if not args.rebuild:  # 每隊補到 per_team 位
        for abbr in sorted({p["team"] for p in players}):
            n = sum(1 for p, _ in chosen.values() if p["team"] == abbr)
            for p in sorted((p for p in players if p["team"] == abbr), key=lambda p: -p["war"]):
                if n >= args.per_team:
                    break
                if p["id"] not in chosen:
                    add(p, "每隊補人")
                    n += 1

    pool = []
    ordered = sorted(chosen.values(), key=lambda pw: (-pw[0]["war"], pw[0]["id"]))
    third = len(ordered) / 3
    for k, (p, why) in enumerate(ordered):
        tier = "STAR" if k < third else "CORE" if k < 2 * third else "ROLE"  # 明星／主力／角色
        if p["name"] in must:  # pool_must.txt 的球員固定當明星（使用者決定：Judge 2026 WAR 只有 2.0 也算明星）
            tier = "STAR"
        pool.append({"id": p["id"], "slug": p["slug"], "name": p["name"], "team": p["team"],
                     "pos": p["main"], "war": p["war"], "tier": tier, "why": why})
    out = {"season": lg["season"], "size": len(pool), "players": pool}
    (ROOT / "data" / "pool.json").write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding="utf-8")
    from collections import Counter
    print(f"卡池 {len(pool)} 位；守位分布：", dict(Counter(p["pos"] for p in pool)))
    print("星等：", dict(Counter(p["tier"] for p in pool)), " 每隊：", sorted(Counter(p["team"] for p in pool).values()))
    for p in pool:
        print(f"  {p['name']:<24}{p['team']:<5}{p['pos']:<4}WAR {p['war']:>4}  {p['tier']:<5}{p['why']}")


if __name__ == "__main__":
    main()
