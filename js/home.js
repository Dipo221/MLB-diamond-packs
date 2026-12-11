// 主頁（GAME_DESIGN.md §11）：記分板、我的王牌卡、今日任務、收集進度、最近開到的卡；三種風格在設定裡選
import { app } from "./app.js";
import { RANK, TIER, TIERS, save, isLimited } from "./store.js";
import { makeCard3d } from "./pack.js";
import { bestOf, dexThumb, openDetail } from "./dex.js";
import { quizDoneToday } from "./quiz.js";
import { scoutStatus } from "./scout.js";
import { setParkView } from "./park.js";
import { ACH, gotCount, unclaimed } from "./ach.js";
import { today } from "./store.js";
import { tutorial } from "./tutorial.js";
import { edLabel } from "./store.js";
import { $, modal, shortName } from "./ui.js";

// 王牌卡下面的名牌：A 的「── MY ACE ──」＋名字旁邊放稀有度徽章（2026-12-11 使用者從比較圖選的）
function aceCap(card, ace) {
  if (!card) return `<div class="ac-empty">開卡包收集球員，最好的那張會放在這裡</div>`;
  const ed = edLabel(ace);
  return `<span class="ac-kicker">MY ACE</span>
    <div class="ac-line"><b class="ac-name">${card.name}</b><i class="ac-tier t-${ace.rarity}"><span class="r-${ace.rarity}">${TIER[ace.rarity].zh}</span>${ed ? ` ${ed}` : ""}</i></div>
    <button class="ace-btn" data-h="ace"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h13l-3-3M20 16H7l3 3"/></svg>換一張</button>`;
}

// 主頁風格：存在這支手機（跟音效開關一樣），不放存檔
export const HOME_STYLES = [
  { id: "A", name: "球員休息室" },
  { id: "B", name: "球場大螢幕" },
  { id: "C", name: "收藏家的桌子" },
];
export const homeStyle = () => (HOME_STYLES.some((s) => s.id === localStorage.getItem("mdp-home-style"))
  ? localStorage.getItem("mdp-home-style") : "B");
export const setHomeStyle = (id) => localStorage.setItem("mdp-home-style", id);

let aceEl = null, aceKey = "";

export function initHome() {
  $("#homeRoot").addEventListener("click", (e) => {
    const b = e.target.closest("[data-h]");
    if (!b) return;
    const v = b.dataset.h;
    if (v === "settings") app.show("settings");
    else if (v === "ace") pickAce();
    else if (v === "quiz") app.show("quiz");
    else if (v === "scout") { setParkView("scout"); app.show("park"); }
    else if (v === "free") app.show("shop");
    else if (v === "ach") app.show("ach");
    else if (v.startsWith("card:")) {
      const serial = +v.slice(5), inst = app.state.cards.find((c) => c.serial === serial), card = inst && app.byId.get(inst.pid);
      if (card) openDetail(card, app.state.cards.filter((c) => c.pid === card.id), inst);
    }
  });
  // 球探倒數：主頁開著時每秒更新今日任務
  setInterval(() => { if ($("#view-home").classList.contains("active")) renderTasks(true); }, 1000);
}

// 王牌卡：玩家選的那張；沒選、或那張賣掉了，就用最稀有的那張
function aceInst() {
  // 只挑卡池裡還有的球員（更新數據後被擠掉的球員，卡還在存檔裡，但畫不出來，主頁會整個出錯）
  const mine = app.state.cards.filter((c) => app.byId.has(c.pid));
  return mine.find((c) => c.serial === app.state.ace) || bestOf(mine);
}

export function renderHome() {
  const { state, CARDS } = app;
  const style = homeStyle();
  const owned = new Set(state.cards.map((c) => c.pid));
  const got = CARDS.filter((c) => owned.has(c.id)).length;
  const ace = aceInst(), card = ace && app.byId.get(ace.pid);
  const root = $("#homeRoot");
  root.innerHTML = `<div class="home theme-${style}">
    <div class="home-art"></div>
    <button class="home-gear" data-h="settings" aria-label="設定" title="設定">⚙</button>
    <div class="home-scene">
      <div class="hb-board">
        <div><span>收集</span><b>${got}/${CARDS.length}</b></div>
        <div><span>卡片</span><b>${state.cards.length}</b></div>
        <div><span>連勝最佳</span><b>${state.quiz?.best?.streak ?? 0}</b></div>
        <div><span>全壘打最佳</span><b>${state.derby?.best?.hr ?? 0}</b></div>
      </div>
      <div class="hb-ace" id="homeAce"></div>
      <div class="hb-cap">${aceCap(card, ace)}</div>
    </div>
    <div class="home-body">
      <h3>今日任務</h3><div class="ht-list" id="homeTasks"></div>
      <h3>收集進度</h3>${progress(state, got, CARDS.length)}
      ${state.cards.length ? `<h3>最近開到的卡</h3><div class="hr-strip" id="homeRecent"></div>` : ""}
    </div>
  </div>`;
  renderTasks();
  // 王牌卡：同一張就沿用（不要每次刷新都重畫、閃一下）
  const key = ace ? `${ace.serial}|${ace.rarity}|${ace.art}` : "";
  if (ace && (key !== aceKey || !aceEl)) {
    aceEl = makeCard3d(card, ace, { flipped: true, scale: 0.6 }).el;
    aceEl.addEventListener("click", () => {   // 手指拖過（轉卡片）不算點擊，attachTilt 會擋掉
      openDetail(card, state.cards.filter((c) => c.pid === card.id), ace);
    });
    aceKey = key;
  }
  if (ace) $("#homeAce").append(aceEl);
  // 最近開到的卡（最新的在左邊）
  const strip = $("#homeRecent");
  if (strip) {
    for (const inst of state.cards.slice().sort((a, b) => b.serial - a.serial).slice(0, 8)) {
      const c = app.byId.get(inst.pid);
      if (!c) continue;
      const b = document.createElement("button");
      b.className = `hr-card ${inst.rarity}`;
      b.dataset.h = `card:${inst.serial}`;
      b.title = c.name;
      strip.append(b);
      dexThumb(c, inst, "B").then((cv) => {
        const copy = document.createElement("canvas");
        copy.width = cv.width; copy.height = cv.height;
        copy.getContext("2d").drawImage(cv, 0, 0);
        b.append(copy);
      });
    }
  }
}

function progress(state, got, total) {
  const cnt = {};
  state.cards.forEach((i) => { cnt[i.rarity] = (cnt[i.rarity] || 0) + 1; });
  const pct = total ? (got / total) * 100 : 0;
  const rows = TIERS.filter((t) => cnt[t.id] || !isLimited(t.id))
    .map((t) => `<li class="r-${t.id}">${t.zh}<b>${cnt[t.id] || 0}</b></li>`).join("");
  const ready = unclaimed().length;
  return `<div class="hp-box">
    <div class="hp-ring" style="--p:${pct}%"><div><b>${got}</b><small>/ ${total}</small></div></div>
    <ul>${rows}</ul>
    <button class="hp-ach ${ready ? "ready" : ""}" data-h="ach">🏆 隱藏成就
      <span>${ready ? `${ready} 個獎勵可以領 ` : ""}${gotCount()} / ${ACH.length} ›</span></button></div>`;
}

const mmss = (ms) => {
  const s = Math.max(0, Math.ceil(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60);
  return h ? `${h}:${String(m).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}` : `${m}:${String(s % 60).padStart(2, "0")}`;
};

// 今日任務：只放今天真的要做的事；都做完寫「無今日任務」
function renderTasks(tick = false) {
  const el = $("#homeTasks");
  if (!el) return;
  const { state } = app;
  const tiles = [];
  // 每日挑戰
  const d = state.quiz?.daily;
  if (!quizDoneToday()) {
    const mid = d && d.date === today() && d.idx > 0;
    tiles.push({ h: "quiz", ico: "📅", t: "每日挑戰", s: mid ? `答到第 ${d.idx + 1} 題，繼續答` : "還沒做，最多 1200", hot: true });
  }
  // 球探任務
  const sc = scoutStatus();
  if (sc.ready) tiles.push({ h: "scout", ico: "🔭", t: "球探任務", s: `${sc.ready} 個回來了，可以領`, hot: true });
  else if (sc.free > 0 && sc.left > 0) tiles.push({ h: "scout", ico: "🔭", t: "球探任務", s: `還有 ${sc.free} 個位置可以派` });
  else if (sc.next > 0) tiles.push({ h: "scout", ico: "🔭", t: "球探任務", s: `最快 ${mmss(sc.next)} 後回來`, wait: true });
  // 免費卡包
  if (state.freePacks > 0) tiles.push({ h: "free", ico: "🎁", t: "免費卡包", s: `還有 ${state.freePacks} 包沒開`, hot: true });
  // 成就獎勵
  const ready = unclaimed().length;
  if (ready) tiles.push({ h: "ach", ico: "🏆", t: "成就獎勵", s: `有 ${ready} 個可以領`, hot: true });
  const html = tiles.length
    ? tiles.map((x) => `<button class="ht ${x.hot ? "hot" : ""} ${x.wait ? "wait" : ""}" data-h="${x.h}">
        <em>${x.ico}</em><span><b>${x.t}</b><small>${x.s}</small></span></button>`).join("")
    : `<p class="ht-none">無今日任務</p>`;
  if (el.innerHTML !== html) { el.innerHTML = html; if (tick) tutorial("home"); }   // 每秒更新時格子換了：引導的小框重新對準
}

// 換王牌卡：列出全部的卡（最稀有的在前面）
function pickAce() {
  const { state } = app;
  const cur = aceInst();
  const list = state.cards.slice().sort((a, b) => RANK[b.rarity] - RANK[a.rarity] || b.serial - a.serial);
  const m = modal(`<h3>選一張當王牌卡</h3><div class="ace-pick"></div>
    <p><button class="btn ghost" id="no">取消</button></p>`, "wide");
  const grid = m.el.querySelector(".ace-pick");
  for (const inst of list) {
    const c = app.byId.get(inst.pid);
    if (!c) continue;
    const b = document.createElement("button");
    b.className = `ap-item ${inst.serial === cur?.serial ? "on" : ""}`;
    b.innerHTML = `<small>${shortName(c.name)}</small>`;
    b.addEventListener("click", () => { state.ace = inst.serial; save(state); m.close(); renderHome(); });
    grid.append(b);
    dexThumb(c, inst, "B").then((cv) => {
      const copy = document.createElement("canvas");
      copy.width = cv.width; copy.height = cv.height;
      copy.getContext("2d").drawImage(cv, 0, 0);
      b.prepend(copy);
    });
  }
  m.el.querySelector("#no").onclick = m.close;
}
