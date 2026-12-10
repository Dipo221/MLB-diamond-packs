// 隱藏成就（GAME_DESIGN.md §4.9）：達成才顯示內容，到成就頁按「領取」拿金幣或卡包
import { app } from "./app.js";
import { PACK, save, addCoins, giftPack, toggleFav, today } from "./store.js";
import { playOpening, downloadCard } from "./pack.js";
import { TEAM_ORDER } from "./teams.js";
import * as sfx from "./sfx.js";
import { $, $$, modal, toast, coins } from "./ui.js";

const POST = ["wc", "ds", "cs", "ws"];   // 闖關季後賽 4 關（quiz.js 的 POST）
const CAT = { col: "📖", rare: "💎", pack: "🎴", quiz: "❓", derby: "⚾", scout: "🔭", etc: "💰" };

// 清單（順序就是成就頁上達成後的排法）。reward：coins 金幣、packs 卡包種類 → 包數
export const ACH = [
  { id: "firstStar", cat: "col", name: "第一位明星", desc: "擁有一位明星球員", stars: 1, reward: { coins: 200 },
    test: (x) => x.revealed.some((c) => app.byId.get(c.pid)?.tier === "STAR") },
  { id: "team3", cat: "col", name: "同隊三人", desc: "同一隊集到 3 位", stars: 1, reward: { coins: 300 },
    test: (x) => [...x.perTeam.values()].some((n) => n >= 3) },
  { id: "dex50", cat: "col", name: "半本圖鑑", desc: "圖鑑 50 位", stars: 2, reward: { coins: 800 }, test: (x) => x.owned.size >= 50 },
  { id: "dex100", cat: "col", name: "百人圖鑑", desc: "圖鑑 100 位", stars: 3, reward: { packs: { legend: 1 } }, test: (x) => x.owned.size >= 100 },
  { id: "teamFull", cat: "col", name: "整隊到齊", desc: "同一隊 5 位全部集到", stars: 3, reward: { packs: { legend: 1 } },
    test: (x) => TEAM_ORDER.some((t) => x.poolOf(t) >= 5 && (x.perTeam.get(t) || 0) >= x.poolOf(t)) },
  { id: "dexAll", cat: "col", name: "圖鑑全滿", desc: "圖鑑點亮全部已上線的球員", stars: 4, reward: { packs: { limited: 1 } },
    test: (x) => app.CARDS.length > 0 && app.CARDS.every((c) => x.owned.has(c.id)) },
  { id: "sky3", cat: "col", name: "日夜不停", desc: "同一位球員白天、黃昏、夜晚三種天空都有", stars: 2, reward: { coins: 500 },
    test: (x) => [...x.perPid.values()].some((l) => ["day", "dusk", "night"].every((s) => l.some((i) => i.sky === s))) },
  { id: "tier3", cat: "col", name: "三階到齊", desc: "同一位球員 COMMON、RARE、LEGEND 都有", stars: 3, reward: { packs: { legend: 1 } },
    test: (x) => [...x.perPid.values()].some((l) => ["COMMON", "RARE", "LEGEND"].every((r) => l.some((i) => i.rarity === r))) },
  { id: "emerald", cat: "rare", name: "翡翠入手", desc: "開出第一張限量·翡翠", stars: 2, reward: { coins: 1000 }, test: (x) => x.hasTier("EMERALD") },
  { id: "blackgold", cat: "rare", name: "黑金入手", desc: "開出第一張限量·黑金", stars: 3, reward: { packs: { limited: 1 } }, test: (x) => x.hasTier("BLACKGOLD") },
  { id: "oneofone", cat: "rare", name: "獨一無二", desc: "開出唯一 1/1", stars: 4, reward: { coins: 5000, packs: { limited: 1 } }, test: (x) => x.hasTier("ONEOFONE") },
  { id: "cards500", cat: "pack", name: "開包達人", desc: "累計開出 500 張卡（含賣掉的）", stars: 2, reward: { packs: { rare: 3 } }, test: (x) => x.opened >= 500 },
  { id: "dailyPerfect", cat: "quiz", name: "每日滿分", desc: "每日挑戰第一次全對", stars: 1, reward: { coins: 300 }, test: (x) => x.n.daily >= 1 },
  { id: "daily7", cat: "quiz", name: "一週滿分", desc: "每日挑戰累計全對 7 天", stars: 3, reward: { packs: { legend: 1 } }, test: (x) => x.n.daily >= 7 },
  { id: "streak20", cat: "quiz", name: "連對 20", desc: "連勝挑戰連對 20 題", stars: 2, reward: { coins: 800 }, test: (x) => x.s.quiz.best.streak >= 20 },
  { id: "streak50", cat: "quiz", name: "連對 50", desc: "連勝挑戰連對 50 題", stars: 4, reward: { packs: { limited: 1 } }, test: (x) => x.s.quiz.best.streak >= 50 },
  { id: "campAll", cat: "quiz", name: "球季制霸", desc: "闖關全部關卡三星", stars: 3, reward: { packs: { legend: 1 } },
    test: (x) => [...TEAM_ORDER, ...POST].every((k) => x.s.camp.stars[k] === 3) },
  { id: "hr10", cat: "derby", name: "十轟", desc: "全壘打大賽一局 10 轟", stars: 2, reward: { coins: 500 }, test: (x) => x.s.derby.best.hr >= 10 },
  { id: "hr15", cat: "derby", name: "十五轟", desc: "全壘打大賽一局 15 轟", stars: 3, reward: { packs: { legend: 1 } }, test: (x) => x.s.derby.best.hr >= 15 },
  { id: "ft480", cat: "derby", name: "場外飛彈", desc: "全壘打大賽打出 480 呎以上", stars: 2, reward: { coins: 500 }, test: (x) => x.s.derby.best.ft >= 480 },
  { id: "hr200", cat: "derby", name: "兩百轟", desc: "全壘打大賽累計 200 轟", stars: 3, reward: { packs: { legend: 1 } }, test: (x) => x.s.derby.hr >= 200 },
  { id: "scout1", cat: "scout", name: "初次回報", desc: "第一次領取球探任務", stars: 1, reward: { coins: 100 }, test: (x) => x.n.scout >= 1 },
  { id: "scoutFit", cat: "scout", name: "完美人選", desc: "球探任務派出的 3 張全部符合條件", stars: 1, reward: { coins: 200 }, test: (x) => x.n.fit >= 1 },
  { id: "scoutGift", cat: "scout", name: "意外收穫", desc: "球探帶回卡包", stars: 2, reward: { coins: 300 }, test: (x) => x.n.gift >= 1 },
  { id: "scout50", cat: "scout", name: "資深球探", desc: "球探任務累計完成 50 次", stars: 3, reward: { packs: { rare: 3 } }, test: (x) => x.n.scout >= 50 },
  { id: "rich", cat: "etc", name: "十萬富翁", desc: "累計賺到 10 萬金幣", stars: 4, reward: { packs: { limited: 1 } }, test: (x) => x.s.earned >= 100000 },
];
const BY_ID = new Map(ACH.map((a) => [a.id, a]));

export const rewardText = (r) => [r.coins ? `${r.coins.toLocaleString()} 金幣` : "",
  ...Object.entries(r.packs || {}).map(([t, n]) => `${PACK[t].name}${n > 1 ? ` ×${n}` : ""}`)].filter(Boolean).join("＋");
const starStr = (n) => "★".repeat(n);
// 一堆成就的獎勵加起來（成就頁「還能拿到」用）
function sumRewards(list) {
  const out = { coins: 0, packs: {} };
  for (const a of list) {
    out.coins += a.reward.coins || 0;
    for (const [t, n] of Object.entries(a.reward.packs || {})) out.packs[t] = (out.packs[t] || 0) + n;
  }
  return out;
}

const A = () => app.state.ach;
export const gotCount = () => Object.keys(A().got).length;
export const unclaimed = () => Object.keys(A().got).filter((id) => !A().claimed[id] && BY_ID.has(id));

// 正在開卡包、打全壘打大賽時先不檢查（不要在卡片翻開前就跳「解開成就」爆雷）
const busy = () => !$("#opening").classList.contains("hidden") || !!$(".dby-play");

// 檢查有沒有新達成的；startup＝剛打開遊戲（存檔裡的限量卡發行紀錄也算，補算以前賣掉的）
export function checkAch(startup = false) {
  const s = app.state;
  if (!s || (!startup && busy())) return [];
  // 開卡包動畫播完才算「看過」：還沒翻開的卡先不算（pack.js 的 playOpening 播完會更新 app.seenUpTo）
  if (startup || app.seenUpTo == null) app.seenUpTo = s.nextSerial - 1;
  const revealed = s.cards.filter((c) => c.serial <= app.seenUpTo);
  const owned = new Set(revealed.map((c) => c.pid));
  const perTeam = new Map(), perPid = new Map(), pool = new Map();
  for (const pid of owned) { const t = app.byId.get(pid)?.team; if (t) perTeam.set(t, (perTeam.get(t) || 0) + 1); }
  for (const c of revealed) { if (!perPid.has(c.pid)) perPid.set(c.pid, []); perPid.get(c.pid).push(c); }
  for (const c of app.DATA.cards) pool.set(c.team, (pool.get(c.team) || 0) + 1);
  const ed = Object.keys(s.ed || {});
  const x = { s, n: A().n, revealed, owned, perTeam, perPid, poolOf: (t) => pool.get(t) || 0,
    opened: Math.min(app.seenUpTo, s.nextSerial - 1),
    hasTier: (r) => revealed.some((c) => c.rarity === r) || (startup && ed.some((k) => k.endsWith(`|${r}`))) };
  const fresh = ACH.filter((a) => !A().got[a.id] && a.test(x));
  if (!fresh.length) return [];
  for (const a of fresh) A().got[a.id] = today();
  save(s);
  toast(`🏆 解開${fresh.length > 1 ? ` ${fresh.length} 個` : ""}新成就！<small>到主頁的「隱藏成就」領獎勵</small>`, 3200);
  return fresh;
}

// 選單「主頁」的紅點：有獎勵還沒領
export function updateAchBadge() {
  const n = app.state ? unclaimed().length : 0;
  $$('nav button[data-view="home"]').forEach((b) => b.classList.toggle("dot", n > 0));
}

export function initAch() {
  $("#achRoot").addEventListener("click", (e) => {
    const b = e.target.closest("[data-a]");
    if (!b) return;
    const v = b.dataset.a;
    if (v === "back") app.show("home");
    else if (v === "all") claim(unclaimed());
    else claim([v]);
  });
}

export function renderAch() {
  const got = A().got, ready = unclaimed();
  const done = ACH.filter((a) => got[a.id] && A().claimed[a.id]);
  const hidden = ACH.filter((a) => !got[a.id]).sort((a, b) => a.stars - b.stars);
  const item = (a, state) => `<div class="ach-item ${state}"><em>${CAT[a.cat]}</em><div><b>${a.name}</b><span class="ach-st">${starStr(a.stars)}</span>
        <small>${a.desc}</small><span class="ach-rw">🎁 ${rewardText(a.reward)}</span></div>
        ${state === "ready" ? `<button class="btn small" data-a="${a.id}">領取</button>` : `<span class="ach-done">✓ 已領取<br>${got[a.id].slice(5).replace("-", "/")}</span>`}</div>`;
  $("#achRoot").innerHTML = `<div class="ach">
    <div class="qz-top"><button class="back-btn" data-a="back"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>主頁</button>
      <span class="qz-mode-name">🏆 隱藏成就</span></div>
    <div class="ach-sum"><div>已達成 <b>${gotCount()}</b> / ${ACH.length}</div>
      ${ready.length > 1 ? `<button class="btn" data-a="all">全部領取（${ready.length}）</button>` : ""}</div>
    <p class="hint">沒達成的只看得到難度（★ 越多越難）和獎勵。達成了到這裡按「領取」拿獎勵。</p>
    <div class="ach-list">${[...ACH.filter((a) => ready.includes(a.id)).map((a) => item(a, "ready")),
      ...done.map((a) => item(a, "claimed"))].join("")}</div>
    ${hidden.length ? `<h3 class="ach-h">還沒達成 <small>${hidden.length} 個</small></h3>
      <p class="ach-left">還能拿到：${rewardText(sumRewards(hidden))}</p>
      <div class="ach-locked">${hidden.map((a) => `<div><b>？？？</b><span class="ach-st">${starStr(a.stars)}</span>
        <span class="ach-rw">🎁 ${rewardText(a.reward).replace("＋", "<br>＋")}</span></div>`).join("")}</div>` : ""}
  </div>`;
}

// 領獎勵：金幣直接加，卡包領完一起開
function claim(ids) {
  const s = app.state, list = ids.map((id) => BY_ID.get(id)).filter((a) => a && s.ach.got[a.id] && !s.ach.claimed[a.id]);
  if (!list.length) return;
  let total = 0;
  const packs = [];
  for (const a of list) {
    s.ach.claimed[a.id] = true;
    total += a.reward.coins || 0;
    for (const [t, n] of Object.entries(a.reward.packs || {})) for (let i = 0; i < n; i++) packs.push(t);
  }
  if (total) addCoins(s, total);
  const gifts = packs.flatMap((t) => giftPack(s, app.CARDS, t));
  save(s);
  if (total) sfx.coinIn();
  app.refresh();
  const names = {};
  packs.forEach((t) => { names[t] = (names[t] || 0) + 1; });
  const md = modal(`<div class="sc-claim"><h3>🏆 ${list.length > 1 ? `領取 ${list.length} 個成就獎勵` : list[0].name}</h3>
    ${total ? `<p class="sc-claim-sum">＋${coins(total, 22)}</p>` : ""}
    ${gifts.length ? `<p class="sc-gift">🎁 ${Object.entries(names).map(([t, n]) => `${PACK[t].name}${n > 1 ? ` ×${n}` : ""}`).join("、")}</p>` : ""}
    <p><button class="btn big" id="ok">${gifts.length ? "打開卡包" : "好"}</button></p></div>`);
  let shown = false;
  const finish = () => {
    if (shown) return;
    shown = true;
    md.close();
    if (gifts.length) playOpening(gifts, { onDownload: downloadCard, onFav: (inst) => !!toggleFav(s, inst.serial)?.fav }).then(() => app.refresh());
  };
  md.el.querySelector("#ok").onclick = finish;
  md.el.addEventListener("click", (e) => { if (e.target === md.el) finish(); });
}
