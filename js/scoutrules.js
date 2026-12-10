// 球探任務的規則（GAME_DESIGN.md §12.2）：每天的任務板、加成條件、金幣、帶回卡包。
// 不碰畫面，node 也能直接 import（模擬調數字用）。
import { MULT, statOf } from "./derbyrules.js";
import { rng, hashStr } from "./quizgen.js";
import { DIVISIONS, divisionOf } from "./teams.js";

export const SLOTS = 3;                          // 同時最多跑幾個任務
export const HOURS = [1, 1, 4, 4, 8, 8];         // 每天 6 個任務的長度
export const BASE = { 1: 40, 4: 100, 8: 160 };   // 基本金幣
export const GIFT = { 1: 0.03, 4: 0.08, 8: 0.15 };   // 帶回卡包的基本機率（再乘稀有度倍率平均）
export const TEAM_SIZE = 3;
const MIN_POOL = { team: 3 };                    // 條件至少要有幾位已上線球員符合才出（球隊 3 位，其他 6 位）

// 帶回哪一種卡包：看派出去最稀有的那張
export const GIFT_TABLE = {
  COMMON: [["normal", 1]],
  RARE: [["normal", 0.8], ["rare", 0.2]],
  LEGEND: [["normal", 0.6], ["rare", 0.3], ["legend", 0.1]],
  LIMITED: [["normal", 0.5], ["rare", 0.3], ["legend", 0.15], ["limited", 0.05]],
};
const RANK = { COMMON: 1, RARE: 2, LEGEND: 3, EMERALD: 4, BLACKGOLD: 5, ONEOFONE: 6 };

const isP = (c) => c.pos === "SP" || c.pos === "RP" || c.pos === "TWP";
const isH = (c) => !(c.pos === "SP" || c.pos === "RP");          // 二刀流兩邊都算
const bats = (c) => (c.bt || "").split("/")[0];
const throws = (c) => (c.bt || "").split("/")[1];
const IF = new Set(["1B", "2B", "3B", "SS"]), OF = new Set(["LF", "CF", "RF"]);

// 加成條件：key → { 標題, 說明, 條件文字, 符不符合 }
function conds(zh) {
  const out = [];
  for (const [div, teams] of DIVISIONS) {
    for (const t of teams) out.push({ key: `team:${t}`, kind: "team", title: `${zh(t)}主場考察`, desc: `去${zh(t)}的主場看比賽`, cond: `${zh(t)}球員`, ok: (c) => c.team === t });
    out.push({ key: `div:${div}`, kind: "div", title: `${div}巡迴`, desc: `跑遍${div}五隊的球場`, cond: `${div}球員`, ok: (c) => divisionOf(c.team) === div });
  }
  out.push(
    { key: "pos:C", kind: "pos", title: "找好捕手", desc: "看看哪個捕手配球、阻殺最穩", cond: "捕手", ok: (c) => c.pos === "C" },
    { key: "pos:IF", kind: "pos", title: "內野守備觀察", desc: "看內野手的守備範圍和傳球", cond: "內野手", ok: (c) => IF.has(c.pos) },
    { key: "pos:OF", kind: "pos", title: "外野手測試", desc: "看外野手的腳程和臂力", cond: "外野手", ok: (c) => OF.has(c.pos) },
    { key: "pos:SP", kind: "pos", title: "先發輪值評估", desc: "看先發投手能不能吃局數", cond: "先發投手", ok: (c) => c.pos === "SP" || c.pos === "TWP" },
    { key: "hand:LB", kind: "hand", title: "研究左打者", desc: "找左打（含左右開弓）的好打者", cond: "左打者", ok: (c) => isH(c) && (bats(c) === "L" || bats(c) === "S") },
    { key: "hand:LP", kind: "hand", title: "研究左投", desc: "找好用的左投手", cond: "左投手", ok: (c) => isP(c) && throws(c) === "L" },
    { key: "stat:HR", kind: "stat", title: "找強打者", desc: "找全壘打打得多的打者", cond: "25 轟以上", ok: (c) => isH(c) && (statOf(c.stats, "HR") ?? 0) >= 25 },
    { key: "stat:SO", kind: "stat", title: "找三振型投手", desc: "找三振很多的投手", cond: "三振 150 以上", ok: (c) => isP(c) && (statOf(c.stats, "SO") ?? 0) >= 150 },
    { key: "stat:STAR", kind: "stat", title: "明星球探", desc: "跟著明星球員看他們怎麼準備比賽", cond: "明星球員", ok: (c) => c.tier === "STAR" },
  );
  return out;
}
let CONDS = null, ZH = null;
export function condOf(key, zh) {
  if (!CONDS || ZH !== zh) { CONDS = new Map(conds(zh).map((x) => [x.key, x])); ZH = zh; }
  return CONDS.get(key);
}

// 某一天的任務板：用日期當種子；先抽種類（球隊、分區、守位、左右、數據）再抽條件，每種最多 2 個、不重複；
// 條件要有夠多已上線的球員符合
export function makeBoard(date, cards, zh) {
  const r = rng(hashStr(`scout:${date}`));
  condOf("", zh);
  const pool = [...CONDS.values()].filter((x) => cards.filter(x.ok).length >= (MIN_POOL[x.kind] ?? 6));
  const KINDS = [...new Set(pool.map((x) => x.kind))];
  const used = new Set(), kinds = {};
  const out = [];
  for (const h of HOURS) {
    for (let tries = 0; tries < 200; tries++) {
      const kind = KINDS[Math.floor(r() * KINDS.length)], list = pool.filter((x) => x.kind === kind);
      const x = list[Math.floor(r() * list.length)];
      if (!x || used.has(x.key) || (kinds[x.kind] || 0) >= 2) continue;
      used.add(x.key); kinds[x.kind] = (kinds[x.kind] || 0) + 1;
      out.push({ id: `${date}:${out.length}`, key: x.key, h });
      break;
    }
  }
  return out;
}

// 派 3 張卡的金幣：基本 × 稀有度倍率平均 ×（1 ＋ 符合的張數 ÷ 3）
export const avgMult = (rarities) => rarities.reduce((s, x) => s + MULT[x], 0) / Math.max(1, rarities.length);
export function payOf(h, rarities, matches) {
  return Math.round(BASE[h] * avgMult(rarities) * (1 + matches / TEAM_SIZE));
}
export const giftChance = (h, rarities) => Math.min(0.45, GIFT[h] * avgMult(rarities));
export function giftOdds(rarities) {
  const top = Math.max(...rarities.map((x) => RANK[x]));
  return GIFT_TABLE[top >= 4 ? "LIMITED" : top === 3 ? "LEGEND" : top === 2 ? "RARE" : "COMMON"];
}
// 領取時擲一次：回傳卡包種類或 null
export function rollGift(h, rarities, rand = Math.random) {
  if (rand() >= giftChance(h, rarities)) return null;
  let x = rand();
  for (const [type, p] of giftOdds(rarities)) { x -= p; if (x < 0) return type; }
  return "normal";
}
