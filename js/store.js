// 存檔、亂數、開卡（GAME_DESIGN.md §1、§4.1、§9）
const KEY = "mdp-save-v1";
export const START_PACKS = 10;
export const DAILY_PACKS = 3;
export const RARITIES = [  // 機率由稀有到普通累加
  { id: "LEGEND", p: 0.05, boost: 0.10 },
  { id: "RARE", p: 0.25, boost: 0.05 },
  { id: "COMMON", p: 0.70, boost: 0 },
];
const SKIES = ["day", "dusk", "night"];

export function rand() {
  const a = new Uint32Array(1);
  crypto.getRandomValues(a);
  return a[0] / 2 ** 32;
}
const randInt = (n) => Math.floor(rand() * n);
export const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

export const SP_SLOTS = ["SP", "SP2", "SP3", "SP4", "SP5"];  // 5 人輪值（"SP" 是第 1 號，沿用舊存檔的格子名）
const SLOTS = ["C", "1B", "2B", "3B", "SS", "LF", "CF", "RF", "DH", ...SP_SLOTS, "RP1", "RP2", "RP3"];
export const HITTER_SLOTS = SLOTS.slice(0, 9);

// 舊存檔補上新欄位（組隊、戰績、球季）
function migrate(s) {
  s.team ??= { slots: {}, order: [...HITTER_SLOTS] };
  for (const k of SLOTS) if (!(k in s.team.slots)) s.team.slots[k] = null;
  s.beaten ??= {};
  s.battleDay ??= { date: today(), packs: 0 };
  s.season ??= null;                                   // 進行中的球季（GAME_DESIGN.md §6.6）
  s.seasonRec ??= { milestones: [], badges: {}, history: [] };
  s.shards ??= 0;                                      // 鑽石碎片（GAME_DESIGN.md §4.5）
  s.pity ??= 0;                                        // 連續幾包沒開到明星（保底，GAME_DESIGN.md §3.1）
  return s;
}

// 球季挑戰獎勵（GAME_DESIGN.md §6.6）：都只有第一次達成才給
export const SEASON_MILESTONES = [
  { w: 81, packs: 1, label: "81 勝（勝率五成）" },
  { w: 90, packs: 1, label: "90 勝" },
  { w: 100, packs: 2, label: "100 勝" },
  { w: 104, packs: 2, label: "104 勝（超過 2026 最佳 MIL 103 勝）" },
  { w: 110, packs: 2, label: "110 勝" },
  { w: 117, packs: 3, label: "117 勝（超過大聯盟紀錄 116 勝）" },
  { w: 125, packs: 3, label: "125 勝" },
  { w: 130, packs: 5, label: "130 勝" },
];
export const SEASON_BADGE_PACKS = 1;
// 勝場達到新的里程碑：發卡包，回傳這次新達成的
export function seasonMilestones(state, wins) {
  const got = SEASON_MILESTONES.filter((m) => wins >= m.w && !state.seasonRec.milestones.includes(m.w));
  for (const m of got) { state.seasonRec.milestones.push(m.w); state.packs += m.packs; }
  return got;
}
// 季末：勝場比這隊真實戰績多，第一次拿到這隊的徽章
export function seasonBadge(state, abbr, wins, realWins) {
  const rec = state.seasonRec.badges[abbr];
  const first = wins > realWins && !(rec && rec.beat);
  state.seasonRec.badges[abbr] = { best: Math.max(wins, rec ? rec.best : 0), beat: (rec && rec.beat) || wins > realWins };
  if (first) state.packs += SEASON_BADGE_PACKS;
  return first;
}

export function load() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    if (s && s.v === 1) return migrate(s);
  } catch (e) { /* 壞掉的存檔就重開 */ }
  return migrate({ v: 1, packs: START_PACKS, nextSerial: 1, cards: [], lastDaily: today(), created: today() });
}

// 系列賽獎勵（GAME_DESIGN.md §6.4）：第一次擊敗＝難度獎勵＋首勝加送；之後再贏每次 1 包，每天最多 BATTLE_DAILY_CAP 包
export const TIER_REWARD = { 1: [1, 1], 2: [1, 1], 3: [2, 1], 4: [2, 2], 5: [3, 2] };
export const BATTLE_DAILY_CAP = 5;
export function seriesReward(state, abbr, tier) {
  if (state.battleDay.date !== today()) state.battleDay = { date: today(), packs: 0 };
  const first = !state.beaten[abbr];
  let packs;
  if (first) packs = TIER_REWARD[tier][0] + TIER_REWARD[tier][1];
  else packs = Math.min(1, BATTLE_DAILY_CAP - state.battleDay.packs);
  packs = Math.max(packs, 0);
  if (!first) state.battleDay.packs += packs;
  state.beaten[abbr] = (state.beaten[abbr] || 0) + 1;
  state.packs += packs;
  save(state);
  return { packs, first };
}

export function save(s) {
  localStorage.setItem(KEY, JSON.stringify(s));
}

export function rollRarity() {
  const r = rand();
  let acc = 0;
  for (const t of RARITIES) {
    acc += t.p;
    if (r < acc) return t.id;
  }
  return "COMMON";
}

function makeInstance(card, serial, rarity) {
  const finals = card.provisional ? [] : card.art;
  return {
    serial,
    pid: card.id,
    rarity,
    artSeed: randInt(1e6),
    art: finals.length ? finals[randInt(finals.length)] : null,  // 正式插畫才鎖定
    sky: SKIES[randInt(3)],
    foil: { angle: -25 - randInt(40), hue: randInt(360) },
    date: today(),
  };
}

// 動畫預覽：不扣卡包、不存檔。rarity = "MIX" 時照正常機率擲
export function demoPulls(cards, n, rarity) {
  const withArt = cards.filter((c) => c.art.length);
  const src = rarity !== "MIX" && withArt.length ? withArt : cards;
  return Array.from({ length: n }, () => {
    const card = src[randInt(src.length)];
    return { card, inst: makeInstance(card, 0, rarity === "MIX" ? rollRarity() : rarity), isNew: false };
  });
}

// 球員星等（GAME_DESIGN.md §3.1）：開卡先擲星等再從那一等平均抽。
// 每位球員的權重＝星等機率 ÷ 整個卡池（含還沒畫好的）那一等的人數，
// 所以還有球員沒上線時，已上線的人不會因為同等人少就被抽爆；全部畫好時剛好是 10%／30%／60%。
export const TIER_ODDS = { STAR: 0.10, CORE: 0.30, ROLE: 0.60 };
export const STAR_PITY = 10;  // 每 10 包內保底一位明星（2026-12-05 使用者決定）
let tierSize = {};
export function setTierSizes(allCards) {
  tierSize = {};
  for (const c of allCards) tierSize[c.tier] = (tierSize[c.tier] || 0) + 1;
}
const weight = (c) => (TIER_ODDS[c.tier] ?? 0.1) / (tierSize[c.tier] || 1);
export function pickCard(cards) {
  const total = cards.reduce((s, c) => s + weight(c), 0);
  let r = rand() * total;
  for (const c of cards) {
    r -= weight(c);
    if (r < 0) return c;
  }
  return cards[cards.length - 1];
}

// 開 n 包：先寫進存檔再播動畫，中途重新整理也不會掉卡
export function openPacks(state, cards, n) {
  const out = [];
  const owned = new Set(state.cards.map((c) => c.pid));
  const stars = cards.filter((c) => c.tier === "STAR");
  for (let i = 0; i < n && state.packs > 0; i++) {
    // 保底：前面連續 STAR_PITY−1 包都沒有明星，這包一定是明星（不管一次開幾包都一樣算）
    const pity = state.pity >= STAR_PITY - 1 && stars.length > 0;
    const card = pity ? stars[randInt(stars.length)] : pickCard(cards);
    state.pity = card.tier === "STAR" ? 0 : state.pity + 1;
    const inst = makeInstance(card, state.nextSerial++, rollRarity());
    state.packs--;
    state.cards.push(inst);
    out.push({ inst, card, isNew: !owned.has(card.id) });
    owned.add(card.id);
  }
  save(state);
  return out;
}

// 以前抽到、當時還沒有正式插畫的卡：正式插畫出現後鎖定一張。
// 鎖定的插畫檔不在了（例如重畫後副檔名從 .jpeg 變 .png）也重新鎖定，免得圖鑑去重把同一張圖當成兩個版本
export function lockNewArt(state, byId) {
  let changed = false;
  for (const inst of state.cards) {
    const card = byId.get(inst.pid);
    if (card && !card.provisional && card.art.length && (!inst.art || !card.art.includes(inst.art))) {
      inst.art = card.art[inst.artSeed % card.art.length];
      changed = true;
    }
  }
  if (changed) save(state);
}

export function claimDaily(state) {
  if (state.lastDaily === today()) return 0;
  state.lastDaily = today();
  state.packs += DAILY_PACKS;
  save(state);
  return DAILY_PACKS;
}

// ── 鑽石碎片（GAME_DESIGN.md §4.5）──
export const SHARD_VALUE = { COMMON: 1, RARE: 3, LEGEND: 10 };   // 分解拿到
export const SHARD_PACK = 5;                                     // 換一包
export const SHARD_UPGRADE = { COMMON: 15, RARE: 40 };           // 升到下一級
export const SHARD_CRAFT = 30;                                   // 指定兌換還沒有的球員
const NEXT = { COMMON: "RARE", RARE: "LEGEND" };

// 排在隊伍 17 格裡的卡（球季挑戰也用這 17 格）
export function teamSerials(state) {
  return new Set(Object.values(state.team.slots).filter((v) => v != null));
}

// 不能分解的原因；可以分解回傳 null
export function lockReason(state, inst) {
  if (inst.fav) return "已收藏（♥）";
  if (teamSerials(state).has(inst.serial)) return "在隊伍裡";
  if (state.cards.filter((c) => c.pid === inst.pid).length < 2) return "這位球員的最後一張";
  return null;
}

// 分解：檢查全部可以才動手（每位球員至少留 1 張、隊伍裡的不動）
export function disassemble(state, serials) {
  const kill = new Set(serials);
  const team = teamSerials(state);
  const left = new Map();
  for (const c of state.cards) if (!kill.has(c.serial)) left.set(c.pid, (left.get(c.pid) || 0) + 1);
  const gone = state.cards.filter((c) => kill.has(c.serial));
  if (gone.some((c) => c.fav || team.has(c.serial) || !left.get(c.pid))) return null;
  const got = gone.reduce((s, c) => s + SHARD_VALUE[c.rarity], 0);
  state.cards = state.cards.filter((c) => !kill.has(c.serial));
  state.shards += got;
  save(state);
  return { n: gone.length, got };
}

// 一鍵分解：同球員＋同稀有度＋同插畫版本才算重複；每組留 1 張（隊伍裡、收藏的全留，否則留流水號最小的）
export function extraCopies(state) {
  const team = teamSerials(state);
  const keepIt = (c) => c.fav || team.has(c.serial);
  const groups = new Map();
  for (const c of state.cards) {
    const k = `${c.pid}|${c.rarity}|${c.art ?? "none"}`;  // 還沒有插畫的算同一版
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(c);
  }
  const out = [];
  for (const list of groups.values()) {
    const keep = list.some(keepIt) ? null : list.reduce((a, b) => (a.serial < b.serial ? a : b));
    out.push(...list.filter((c) => c !== keep && !keepIt(c)));
  }
  return out.sort((a, b) => a.serial - b.serial);
}

export function toggleFav(state, serial) {
  const inst = state.cards.find((c) => c.serial === serial);
  if (!inst) return;
  if (inst.fav) delete inst.fav; else inst.fav = true;
  save(state);
  return inst;
}

export function shardsToPack(state) {
  if (state.shards < SHARD_PACK) return false;
  state.shards -= SHARD_PACK;
  state.packs++;
  save(state);
  return true;
}

// 升級：同一張卡只換稀有度，其他都不變
export function upgradeCard(state, serial) {
  const inst = state.cards.find((c) => c.serial === serial);
  const cost = inst && SHARD_UPGRADE[inst.rarity];
  if (!cost || state.shards < cost) return null;
  state.shards -= cost;
  inst.rarity = NEXT[inst.rarity];
  save(state);
  return inst;
}

// 指定兌換：只能換還沒有的球員，拿到一張 COMMON
// 隨機兌換：從還沒有的球員裡隨機一位（GAME_DESIGN.md §4.5，2026-12-05 指定改隨機）
export function craftRandom(state, cards) {
  const owned = new Set(state.cards.map((c) => c.pid));
  const left = cards.filter((c) => !owned.has(c.id));
  if (!left.length || state.shards < SHARD_CRAFT) return null;
  const card = left[Math.floor(Math.random() * left.length)];
  const inst = craftCard(state, card);
  return inst ? { card, inst } : null;
}
export function craftCard(state, card) {
  if (state.shards < SHARD_CRAFT || state.cards.some((c) => c.pid === card.id)) return null;
  state.shards -= SHARD_CRAFT;
  const inst = makeInstance(card, state.nextSerial++, "COMMON");
  state.cards.push(inst);
  save(state);
  return inst;
}
