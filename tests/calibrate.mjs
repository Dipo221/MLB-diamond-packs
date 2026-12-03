// 校準：30 隊互打，看模擬的每場得分是否接近真實聯盟平均、模擬勝率是否和真實戰績相關
// 用法：node tests/calibrate.mjs [每組對戰場數]
import { readFileSync } from "node:fs";
import { buildSide, opponentSpec, playGame } from "../js/sim.js";
const data = JSON.parse(readFileSync(new URL("../data/battle-2026.json", import.meta.url)));
const N = +(process.argv[2] || 20);
const abbrs = Object.keys(data.teams);
const rec = Object.fromEntries(abbrs.map((a) => [a, { w: 0, l: 0, rs: 0 }]));
let runs = 0, games = 0, innings = 0, extra = 0;
for (const a of abbrs) for (const h of abbrs) {
  if (a === h) continue;
  for (let i = 0; i < N; i++) {
    const g = playGame(data, buildSide(data, opponentSpec(data, a, i)), buildSide(data, opponentSpec(data, h, i + 1)), { log: false });
    const win = g.winner === 0 ? a : h, lose = g.winner === 0 ? h : a;
    rec[win].w++; rec[lose].l++; rec[a].rs += g.score[0]; rec[h].rs += g.score[1];
    runs += g.score[0] + g.score[1]; games++; innings += g.innings; if (g.innings > 9) extra++;
  }
}
const xs = [], ys = [];
for (const a of abbrs) { const t = data.teams[a]; xs.push(t.w / (t.w + t.l)); ys.push(rec[a].w / (rec[a].w + rec[a].l)); }
const mean = (v) => v.reduce((s, x) => s + x, 0) / v.length;
const mx = mean(xs), my = mean(ys);
const r = xs.reduce((s, x, i) => s + (x - mx) * (ys[i] - my), 0) /
  Math.sqrt(xs.reduce((s, x) => s + (x - mx) ** 2, 0) * ys.reduce((s, y) => s + (y - my) ** 2, 0));
console.log(`場數 ${games}；模擬每隊每場得分 ${(runs / games / 2).toFixed(2)}（真實 ${data.leagueRunsPerGame}）；延長賽 ${(extra / games * 100).toFixed(1)}%`);
console.log(`模擬勝率 vs 真實勝率 相關係數 r = ${r.toFixed(2)}；模擬勝率範圍 ${Math.min(...ys).toFixed(3)}～${Math.max(...ys).toFixed(3)}`);
const sorted = abbrs.map((a, i) => [a, xs[i], ys[i]]).sort((p, q) => q[2] - p[2]);
console.log(sorted.map(([a, x, y]) => `${a} ${y.toFixed(3)}(真${x.toFixed(3)})`).join("  "));
