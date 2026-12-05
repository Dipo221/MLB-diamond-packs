// 新手隊（全部臨時球員、或混幾位卡池明星）對各難度的預估勝率
import { readFileSync } from "node:fs";
import { estimate, POSITIONS } from "../js/sim.js";
const data = JSON.parse(readFileSync(process.argv[2] || new URL("../data/battle-2026.json", import.meta.url)));
import { setTierSizes, pickCard } from "../js/store.js";
import { webcrypto } from "node:crypto";
globalThis.crypto ??= webcrypto;  // store.js 的亂數用瀏覽器的 crypto（Node 18 沒有全域的）
const allCards = JSON.parse(readFileSync(new URL("../data/cards.json", import.meta.url))).cards;
setTierSizes(allCards);
const cards = allCards.filter((c) => c.art.length);  // 跟遊戲一樣：有插畫的才上線
const empty = { name: "我的隊伍", abbr: "ME", lineup: POSITIONS.map((pos) => ({ pos, empty: true })), sp: null, pen: [null, null, null] };
const tiers = [1, 2, 3, 4, 5].map((t) => Object.values(data.teams).filter((x) => x.tier === t).map((x) => x.abbr));
function row(label, spec) {
  const ws = tiers.map((ab) => ab.reduce((s, a) => s + estimate(data, spec, a, 200).win, 0) / ab.length);
  console.log(label.padEnd(26), ws.map((w, i) => `★${i + 1} ${(w * 100).toFixed(0)}%`).join("  "));
}
row("全部臨時球員", empty);
// 隨機抽 10 張卡、放進能放的位置
for (let k = 0; k < 3; k++) {
  const spec = structuredClone(empty);
  const pulls = Array.from({ length: 10 }, () => pickCard(cards));
  for (const c of pulls) {
    if (["SP", "TWP"].includes(c.pos) && !spec.sp) { spec.sp = { pid: c.id, rarity: "COMMON" }; continue; }
    if (c.pos === "RP") { const i = spec.pen.findIndex((x) => !x); if (i >= 0) spec.pen[i] = { pid: c.id, rarity: "COMMON" }; continue; }
    const slot = spec.lineup.find((s) => s.empty && (c.eligible.includes(s.pos)));
    if (slot) Object.assign(slot, { pid: c.id, rarity: "COMMON", empty: false });
  }
  row(`開局 10 張（第 ${k + 1} 次）`, spec);
}
// 全明星：卡池每個守位最強
const full = structuredClone(empty);
for (const s of full.lineup) {
  const best = cards.filter((c) => c.eligible.includes(s.pos) && !full.lineup.some((x) => x.pid === c.id)).sort((a, b) => b.war - a.war)[0];
  if (best) Object.assign(s, { pid: best.id, rarity: "COMMON", empty: false });
}
const sps = cards.filter((c) => c.pos === "SP").sort((a, b) => b.war - a.war);
const rps = cards.filter((c) => c.pos === "RP").sort((a, b) => b.war - a.war);
full.sp = { pid: sps[0].id, rarity: "COMMON" }; full.pen = rps.slice(0, 3).map((c) => ({ pid: c.id, rarity: "COMMON" }));
row("卡池全明星（COMMON）", full);
const legend = structuredClone(full);
for (const x of [...legend.lineup, legend.sp, ...legend.pen]) x.rarity = "LEGEND";
row("卡池全明星（全 LEGEND）", legend);
