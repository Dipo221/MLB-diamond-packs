// 存檔、亂數、開卡、卡店（GAME_DESIGN.md §3.1、§4.1、§4.3、§5、§9）
const KEY = "mdp-save-v2";          // 2026-12-07 改版後的新存檔；舊的 v1 不沿用
export const START_PACKS = 10;      // 開局送的免費一般包
export const START_COINS = 300;     // 開局送的金幣（§11.1）

// ── 稀有度階梯（§4.3）：由低到高，越往下越稀有；limit＝每位球員最多幾張（限量卡）──
export const TIERS = [
  { id: "COMMON", p: 0.68, sell: 10, mark: "COMMON", zh: "COMMON" },
  { id: "RARE", p: 0.25, sell: 40, mark: "★ RARE", zh: "RARE" },
  { id: "LEGEND", p: 0.05, sell: 200, mark: "★★★ LEGEND", zh: "LEGEND" },
  { id: "EMERALD", p: 0.016, sell: 600, limit: 99, mark: "EMERALD", zh: "限量·翡翠" },
  { id: "BLACKGOLD", p: 0.0035, sell: 2500, limit: 10, mark: "BLACK GOLD", zh: "限量·黑金" },
  { id: "ONEOFONE", p: 0.0005, sell: 8000, limit: 1, mark: "1 OF 1", zh: "唯一" },
];
export const TIER = Object.fromEntries(TIERS.map((t) => [t.id, t]));
export const RANK = Object.fromEntries(TIERS.map((t, i) => [t.id, i + 1]));
export const isLimited = (r) => !!TIER[r]?.limit;
// 卡上印的限量編號：03/10、37/99、1/1
export const edLabel = (inst) => {
  const t = TIER[inst.rarity];
  if (!t?.limit || !inst.ed) return "";
  const w = String(t.limit).length;
  return `${String(inst.ed).padStart(w, "0")}/${t.limit}`;
};

// ── 卡包（§5.2）──
export const PACKS = [
  { id: "normal", name: "一般包", price: 100, floor: "COMMON", desc: "照一般機率開出各種等級" },
  { id: "rare", name: "稀有包", price: 300, floor: "RARE", desc: "保底 RARE：一定開出 RARE 以上" },
  { id: "legend", name: "傳奇包", price: 1000, floor: "LEGEND", desc: "保底 LEGEND：一定開出 LEGEND 以上" },
  { id: "limited", name: "限量包", price: 3000, floor: "EMERALD", desc: "保底限量卡：翡翠、黑金或 1/1" },
  { id: "rookie", name: "新人包", floor: "COMMON", rookie: true, daily: 5, desc: "保證開出你還沒有的球員" },
];
export const PACK = Object.fromEntries(PACKS.map((p) => [p.id, p]));
export const ROOKIE_BASE = 200, ROOKIE_STEP = 6;   // 新人包＝200＋6×已擁有人數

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

// 新存檔＋補上之後才加的欄位
function migrate(s) {
  s.coins ??= 0;
  s.freePacks ??= 0;
  s.pity ??= 0;              // 連續幾包沒開到明星（§3.1）
  s.ed ??= {};               // 限量卡已經發出幾張："pid|TIER" → 張數（賣掉也不回收）
  if (!s.tiers) {            // 開到過的等級（§4.3 卡片等級頁：沒開過的不給看卡面）；舊存檔用現有的卡＋限量發卡紀錄補上
    s.tiers = {};
    (s.cards || []).forEach((c) => { s.tiers[c.rarity] = 1; });
    Object.keys(s.ed).forEach((k) => { s.tiers[k.split("|")[1]] = 1; });
  }
  s.rookie ??= { date: "", n: 0 };   // 新人包今天買了幾包
  s.earned ??= 0;            // 累計賺到的金幣（成就、統計用）
  s.quiz ??= {};             // 知識問答（§6）
  s.quiz.daily ??= { date: "", idx: 0, res: [], done: false, coins: 0 };
  s.quiz.best ??= { streak: 0, fast: 0 };
  s.quiz.recent ??= [];      // 最近答過的題目（不重出）
  s.tut ??= {};              // 新手引導看過哪幾步（§11.1）
  if (!s.tut.v2) {           // 2026-12-11 新版引導：舊版走完或跳過的存檔，新的全部當作看過
    if (s.tut.buy || s.tut.skip) for (const id of ["welcome", "free", "open", "ace", "quiz", "buy", "tipDex", "tipPark", "tipScout", "tipAch"]) s.tut[id] = 1;
    s.tut.v2 = 1;
  }
  s.camp ??= { stars: {}, gift: false };   // 闖關（§6.6）：每關最高幾顆星；世界大賽三星的限量包送過了沒
  s.binder ??= [newPage()];  // 卡冊（§4.8）：每一頁 { t 標題, s 樣式, c 9 格流水號（0＝空）}
  // 全壘打大賽（§12.1）：玩過幾局、累計全壘打、最佳紀錄、每位打者 [最多轟, 最遠 ft]、上次選的打者／投手（0＝發球機）、練習過沒
  s.derby ??= { plays: 0, hr: 0, best: { hr: 0, ft: 0 }, per: {}, last: { b: 0, p: null }, tut: false };
  // 球探任務（§12.2）：今天的任務板（date 那天產生、存起來）、派出去的任務（跨天也留著，領了才拿掉）
  s.scout ??= { date: "", board: [], runs: [] };
  // 隱藏成就（§4.9）：got 達成日期、claimed 領過了、n 存檔裡原本沒有的計數（從上線後開始算）
  if (!s.ach) {
    s.ach = { got: {}, claimed: {}, n: { daily: 0, scout: 0, fit: 0, gift: 0 } };
    const d = s.quiz.daily;   // 今天的每日挑戰已經全對，就先算 1 天
    if (d.done && d.res.length && d.res.every(Boolean)) s.ach.n.daily = 1;
  }
  return s;
}
// 卡冊的一頁（§4.8）：新的一頁預設 B 米色剪貼簿
export const newPage = (t = "我的卡冊") => ({ t, s: "B", c: Array(9).fill(0) });

function fresh() {
  return migrate({ v: 2, coins: START_COINS, freePacks: START_PACKS, nextSerial: 1, cards: [], created: today() });
}

export function load() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    if (s && s.v === 2) return migrate(s);
  } catch (e) { /* 壞掉的存檔就重開 */ }
  return fresh();
}
export function save(s) {
  localStorage.setItem(KEY, JSON.stringify(s));
}
export function reset() {
  localStorage.removeItem(KEY);
  const s = fresh();
  save(s);
  return s;
}
export function importState(obj) {
  if (!obj || obj.v !== 2 || !Array.isArray(obj.cards)) throw new Error("不是這個版本的存檔（改版前的舊存檔不能匯入）");
  localStorage.setItem(KEY, JSON.stringify(obj));
  return load();
}

// ── 稀有度 ──
// 這包可以開出的等級和機率（保底 floor 以上，比例照一般機率）
export function packOdds(floor = "COMMON") {
  const list = TIERS.filter((t) => RANK[t.id] >= RANK[floor]);
  const sum = list.reduce((s, t) => s + t.p, 0);
  return list.map((t) => ({ id: t.id, p: t.p / sum }));
}
export function rollRarity(floor = "COMMON") {
  const odds = packOdds(floor);
  let r = rand();
  for (const t of odds) {
    r -= t.p;
    if (r < 0) return t.id;
  }
  return odds[0].id;
}
// 限量卡：這位球員這一階發完了就降一階（§4.3）；回傳 { rarity, ed }
function issue(state, pid, rarity) {
  while (isLimited(rarity) && (state.ed[`${pid}|${rarity}`] || 0) >= TIER[rarity].limit) {
    rarity = TIERS[RANK[rarity] - 2].id;
  }
  if (!isLimited(rarity)) return { rarity };
  const k = `${pid}|${rarity}`;
  state.ed[k] = (state.ed[k] || 0) + 1;
  return { rarity, ed: state.ed[k] };
}

function makeInstance(card, serial, rarity, ed) {
  const finals = card.provisional ? [] : card.art;
  const inst = {
    serial,
    pid: card.id,
    rarity,
    artSeed: randInt(1e6),
    art: finals.length ? finals[randInt(finals.length)] : null,  // 正式插畫才鎖定
    sky: SKIES[randInt(3)],
    foil: { angle: -25 - randInt(40), hue: randInt(360) },
    date: today(),
  };
  if (ed) inst.ed = ed;
  return inst;
}

// ── 球員星等（§3.1）：先擲星等再從那一等平均抽 ──
// 每位球員的權重＝星等機率 ÷ 整個卡池（含還沒畫好的）那一等的人數，上線途中比例也不會亂
export const TIER_ODDS = { STAR: 0.10, CORE: 0.30, ROLE: 0.60 };
export const STAR_PITY = 10;  // 每 10 包內保底一位明星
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

export const ownedPids = (state) => new Set(state.cards.map((c) => c.pid));
export const rookiePrice = (state) => ROOKIE_BASE + ROOKIE_STEP * ownedPids(state).size;
export function rookieLeft(state) {
  return PACK.rookie.daily - (state.rookie.date === today() ? state.rookie.n : 0);
}
// 這包現在多少錢（新人包會隨擁有人數變貴）
export const priceOf = (state, type) => (PACK[type].rookie ? rookiePrice(state) : PACK[type].price);

// 現在能不能買 n 包；不能就回傳原因
export function cantBuy(state, cards, type, n = 1) {
  const p = PACK[type];
  if (p.rookie) {
    const owned = ownedPids(state);
    if (!cards.some((c) => !owned.has(c.id))) return "你已經擁有全部球員了";
    if (rookieLeft(state) < n) return `新人包每天最多 ${p.daily} 包，明天再來`;
    if (n > 1) return "新人包一次買一包";
  }
  if (state.coins < priceOf(state, type) * n) return "金幣不夠";
  return null;
}

// 開一張卡（已經付過錢）
function draw(state, cards, type, owned, stars) {
  const p = PACK[type];
  let card;
  if (p.rookie) {
    card = pickCard(cards.filter((c) => !owned.has(c.id)));   // 新人包不算保底包數
  } else {
    // 保底：前面連續 STAR_PITY−1 包都沒有明星，這包一定是明星（不管一次開幾包都一樣算）
    const pity = state.pity >= STAR_PITY - 1 && stars.length > 0;
    card = pity ? stars[randInt(stars.length)] : pickCard(cards);
    state.pity = card.tier === "STAR" ? 0 : state.pity + 1;
  }
  const { rarity, ed } = issue(state, card.id, rollRarity(p.floor));
  const inst = makeInstance(card, state.nextSerial++, rarity, ed);
  state.cards.push(inst);
  const isNew = !owned.has(card.id);
  owned.add(card.id);
  return { inst, card, isNew, pack: type };
}

// 買卡包並開出來：先寫進存檔再播動畫，中途重新整理也不會掉卡
export function buyPacks(state, cards, type, n = 1) {
  if (cantBuy(state, cards, type, n)) return null;
  const owned = ownedPids(state);
  const stars = cards.filter((c) => c.tier === "STAR");
  const out = [];
  for (let i = 0; i < n; i++) {
    const price = priceOf(state, type);
    state.coins -= price;
    if (PACK[type].rookie) {
      if (state.rookie.date !== today()) state.rookie = { date: today(), n: 0 };
      state.rookie.n++;
    }
    out.push({ ...draw(state, cards, type, owned, stars), price });
  }
  save(state);
  return out;
}
// 開局送的免費卡包（一般包）
export function openFree(state, cards, n) {
  const owned = ownedPids(state);
  const stars = cards.filter((c) => c.tier === "STAR");
  const out = [];
  for (let i = 0; i < n && state.freePacks > 0; i++) {
    state.freePacks--;
    out.push(draw(state, cards, "normal", owned, stars));
  }
  save(state);
  return out;
}

// 獎勵送的卡包（不用付錢，例如闖關世界大賽三星送的限量包）
export function giftPack(state, cards, type) {
  const owned = ownedPids(state);
  const stars = cards.filter((c) => c.tier === "STAR");
  const res = [draw(state, cards, type, owned, stars)];
  save(state);
  return res;
}

export function addCoins(state, n) {
  state.coins += n;
  state.earned += n;
  save(state);
}

// 以前抽到、當時還沒有正式插畫的卡：正式插畫出現後鎖定一張。
// 鎖定的插畫檔不在了（例如重畫後副檔名變了）也重新鎖定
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

// ── 賣卡（§5.1）──
export const sellPrice = (inst) => TIER[inst.rarity].sell;

// 派去球探任務的卡（§12.2）：不能賣、不能同時派兩個任務
export const scoutSerials = (state) => new Set((state.scout?.runs || []).flatMap((r) => r.serials));

// 不能賣的原因；可以賣回傳 null
export function sellReason(state, inst) {
  if (inst.fav) return "已收藏（♥）";
  if (scoutSerials(state).has(inst.serial)) return "正在出球探任務";
  if (state.cards.filter((c) => c.pid === inst.pid).length < 2) return "這位球員的最後一張";
  return null;
}

// 賣卡：檢查全部可以才動手（收藏的不賣、每位球員至少留 1 張）
export function sellCards(state, serials) {
  const kill = new Set(serials);
  const left = new Map();
  for (const c of state.cards) if (!kill.has(c.serial)) left.set(c.pid, (left.get(c.pid) || 0) + 1);
  const gone = state.cards.filter((c) => kill.has(c.serial));
  const away = scoutSerials(state);
  if (!gone.length || gone.some((c) => c.fav || !left.get(c.pid) || away.has(c.serial))) return null;
  const got = gone.reduce((s, c) => s + sellPrice(c), 0);
  state.cards = state.cards.filter((c) => !kill.has(c.serial));
  for (const pg of state.binder) pg.c = pg.c.map((x) => (kill.has(x) ? 0 : x));   // 賣掉的卡從卡冊拿掉
  state.coins += got;
  save(state);
  return { n: gone.length, got };
}

// 一鍵賣重複卡：每位球員每個插畫版本各留最好的一張（等級最高、同等級留流水號最小的）；
// 收藏的不列、限量卡不列（編號不回收，要賣請在卡片詳細一張一張賣）
export function extraCopies(state) {
  const groups = new Map(), away = scoutSerials(state);
  for (const c of state.cards) {
    const k = `${c.pid}|${c.art ?? "none"}`;
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(c);
  }
  const out = [];
  for (const list of groups.values()) {
    const best = list.reduce((a, b) => (RANK[b.rarity] > RANK[a.rarity] || (RANK[b.rarity] === RANK[a.rarity] && b.serial < a.serial) ? b : a));
    out.push(...list.filter((c) => c !== best && !c.fav && !isLimited(c.rarity) && !away.has(c.serial)));   // 出球探任務的不列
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
