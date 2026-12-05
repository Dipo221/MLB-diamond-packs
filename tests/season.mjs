// 球季挑戰的預估勝場：接手某隊的真實賽程、對手派那天的真實先發（GAME_DESIGN.md §6.6）
// 用法：node tests/season.mjs [接手球隊=NYY] [每種隊伍跑幾季=5]
import { readFileSync } from "node:fs";
import { buildSide, playGame, POSITIONS } from "../js/sim.js";
const data = JSON.parse(readFileSync(new URL("../data/battle-2026.json", import.meta.url)));
const sea = JSON.parse(readFileSync(new URL("../data/season-2026.json", import.meta.url)));
for (const [pid, p] of Object.entries(sea.players)) data.players[pid] = { ...data.players[pid], ...p };
import { setTierSizes, pickCard } from "../js/store.js";
import { webcrypto } from "node:crypto";
globalThis.crypto ??= webcrypto;  // store.js 的亂數用瀏覽器的 crypto（Node 18 沒有全域的）
const allCards = JSON.parse(readFileSync(new URL("../data/cards.json", import.meta.url))).cards;
setTierSizes(allCards);
const cards = allCards.filter((c) => c.art.length);  // 跟遊戲一樣：有插畫的才上線
const TEAM = process.argv[2] || "NYY", N = +(process.argv[3] || 5);

const empty = () => ({ name: "我", abbr: "MY", lineup: POSITIONS.map((pos) => ({ pos, empty: true })), rot: [null, null, null, null, null], pen: [null, null, null] });
function season(spec) {
  let w = 0, rot = 0;
  for (const s of sea.teams[TEAM].series) for (const gi of s.games) {
    const g = sea.games[gi], home = g[2] === TEAM, abbr = home ? g[1] : g[2], sp = home ? g[7] : g[8];
    const opp = buildSide(data, { name: abbr, abbr, lineup: (home ? g[5] : g[6]).map(([pid, pos]) => ({ pid, pos, rarity: "COMMON" })),
      sp: { pid: sp, rarity: "COMMON" }, pen: data.teams[abbr].bullpen.filter((x) => x !== sp).map((pid) => ({ pid, rarity: "COMMON" })) });
    const me = buildSide(data, { ...spec, sp: spec.rot[rot++ % 5] });
    const r = home ? playGame(data, opp, me, { log: false }) : playGame(data, me, opp, { log: false });
    w += r.winner === (home ? 1 : 0);
  }
  return w;
}
function row(label, spec) {
  const t0 = Date.now();
  const ws = Array.from({ length: N }, () => season(spec));
  console.log(label.padEnd(24), `平均 ${(ws.reduce((a, b) => a + b) / N).toFixed(1)} 勝`, `（${Math.min(...ws)}～${Math.max(...ws)}）`,
    `每季 ${((Date.now() - t0) / N / 1000).toFixed(2)} 秒`);
}
console.log(`接手 ${TEAM}（真實 ${data.teams[TEAM].w}-${data.teams[TEAM].l}），每種隊伍 ${N} 季`);
row("全部臨時球員", empty());
for (let k = 0; k < 3; k++) {  // 隨機 10 張
  const spec = empty();
  for (const c of Array.from({ length: 10 }, () => pickCard(cards))) {
    if (["SP", "TWP"].includes(c.pos)) { const i = spec.rot.findIndex((x) => !x); if (i >= 0) { spec.rot[i] = { pid: c.id, rarity: "COMMON" }; continue; } }
    if (c.pos === "RP") { const i = spec.pen.findIndex((x) => !x); if (i >= 0) spec.pen[i] = { pid: c.id, rarity: "COMMON" }; continue; }
    const slot = spec.lineup.find((s) => s.empty && c.eligible.includes(s.pos));
    if (slot) Object.assign(slot, { pid: c.id, rarity: "COMMON", empty: false });
  }
  row(`開局 10 張（第 ${k + 1} 次）`, spec);
}
const full = empty();
for (const s of full.lineup) {
  const best = cards.filter((c) => c.eligible.includes(s.pos) && !full.lineup.some((x) => x.pid === c.id)).sort((a, b) => b.war - a.war)[0];
  if (best) Object.assign(s, { pid: best.id, rarity: "COMMON", empty: false });
}
full.rot = cards.filter((c) => c.pos === "SP").sort((a, b) => b.war - a.war).slice(0, 5).map((c) => ({ pid: c.id, rarity: "COMMON" }));
full.pen = cards.filter((c) => c.pos === "RP").sort((a, b) => b.war - a.war).slice(0, 3).map((c) => ({ pid: c.id, rarity: "COMMON" }));
row("卡池全明星（COMMON）", full);
const legend = structuredClone(full);
for (const x of [...legend.lineup, ...legend.rot, ...legend.pen]) x.rarity = "LEGEND";
row("卡池全明星（全 LEGEND）", legend);
