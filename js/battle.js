// 組隊＋挑戰真實球隊＋系列賽（GAME_DESIGN.md §6）
import { buildSide, opponentSpec, playGame, estimate, teamBonuses } from "./sim.js";
import { save, seriesReward, HITTER_SLOTS, SP_SLOTS, TIER_REWARD, BATTLE_DAILY_CAP, today } from "./store.js";
import { renderSeason } from "./season.js";
import { renderCard, asRole } from "./card.js";

const $ = (s, el = document) => el.querySelector(s);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const RANK = { LEGEND: 3, RARE: 2, COMMON: 1 };
export const STAR = { COMMON: "", RARE: "★", LEGEND: "★★★" };
const SLOT_LABEL = { RP1: "終結者", RP2: "布局", RP3: "中繼", SP: "先發1", SP2: "先發2", SP3: "先發3", SP4: "先發4", SP5: "先發5", DH: "DH" };
// 球場上卡片的中心位置（%）：卡片比較大，所以位置比真實守位稍微拉開
const FIELD_POS = { C: [50, 88], "1B": [80, 60], "2B": [65, 41], SS: [35, 41], "3B": [20, 60],
  LF: [17, 21], CF: [50, 14], RF: [83, 21], SP: [50, 63] };
const EV = { SO: "三振", BB: "保送", HBP: "觸身球", "1B": "一壘安打", "2B": "二壘安打", "3B": "三壘安打",
  HR: "全壘打！", OUT: "出局", SF: "高飛犧牲打", DP: "雙殺打", E: "失誤上壘" };
const ME = { name: "我的隊伍", abbr: "MY" };

let S, CARDS, byId, DATA = null, onChange = () => {};
let tab = "team";

export function initBattle(ctx) {
  ({ state: S, cards: CARDS, byId } = ctx);
  onChange = ctx.onChange || onChange;
}
export function setState(s) { S = s; }

export async function data() {
  if (!DATA) DATA = await (await fetch("data/battle-2026.json")).json();
  return DATA;
}
export const state = () => S;
export const notify = () => onChange();

// ── 小工具 ──
const inst = (serial) => S.cards.find((c) => c.serial === serial) || null;
function entry(slot) {
  const i = S.team.slots[slot] != null ? inst(S.team.slots[slot]) : null;
  return i ? { inst: i, card: byId.get(i.pid) } : null;
}
export function shortName(name) {
  const p = name.split(" ");
  const last = p[p.length - 1];
  return ["Jr.", "Sr.", "II", "III"].includes(last) && p.length > 2 ? `${p[p.length - 2]} ${last}` : last;
}
export const pname = (pid) => (DATA.players[pid] ? shortName(DATA.players[pid].name) : "?");
function runValue(pid) {  // 類 wOBA，用來自動排打序
  const b = DATA.players[pid]?.bat;
  if (!b) return 0;
  return 0.69 * b.BB + 0.72 * b.HBP + 0.88 * b["1B"] + 1.25 * b["2B"] + 1.58 * b["3B"] + 2.03 * b.HR;
}
const isSP = (slot) => slot.startsWith("SP");
function canPlay(card, slot) {
  if (isSP(slot)) return card.eligible.includes("SP");
  if (slot.startsWith("RP")) return card.eligible.includes("RP");  // 牛棚只放後援（§6.1，2026-12-05）
  if (slot === "DH") return card.eligible.includes("DH");
  return card.eligible.includes(slot);
}
// 同一位球員只能在一個格子；二刀流可以同時 DH（或守備位置）＋SP
function conflict(card, slot) {
  for (const [k, serial] of Object.entries(S.team.slots)) {
    if (k === slot || serial == null) continue;
    const i = inst(serial);
    if (!i || i.pid !== card.id) continue;
    const twoWay = card.pos === "TWP" && isSP(k) !== isSP(slot) && !k.startsWith("RP") && !slot.startsWith("RP");
    if (!twoWay) return k;
  }
  return null;
}
function ownedPlayers() {
  const m = new Map();
  for (const i of S.cards) {
    if (!m.has(i.pid)) m.set(i.pid, []);
    m.get(i.pid).push(i);
  }
  for (const list of m.values()) list.sort((a, b) => RANK[b.rarity] - RANK[a.rarity] || a.serial - b.serial);
  return m;
}
// 投手格（先發、牛棚）裡的二刀流顯示投手面
const roleOf = (slot) => (slot && (SP_SLOTS.includes(slot) || slot.startsWith("RP")) ? "P" : "B");
function statLine(card, role = "B") {
  return asRole(card, role).stats.map(([k, v]) => `${k} ${v}`).slice(0, 3).join(" · ");
}

// gameNo：第幾場（從 0 算），決定由輪值第幾號先發
// 隊伍加成的說明框：有成組才列出，沒有就提示怎麼拿
function teamBonusBox() {
  const g = Object.entries(myTeamBonus()).sort((a, b) => b[1].bonus - a[1].bonus || b[1].n - a[1].n);
  const pct = (x) => `${(x * 100).toFixed(1).replace(/\.0$/, "")}%`;
  return `<div class="strength team-bonus"><h4>隊伍加成</h4>${g.length
    ? `<ul>${g.map(([abbr, x]) => `<li><b>${abbr}</b> ${x.n} 位 → 每位 ＋${pct(x.bonus)}${x.bonus >= 0.05 ? "（已封頂）" : ""}</li>`).join("")}</ul>`
    : ""}<p class="hint">同一隊 2 位以上就有加成：COMMON 1 點、RARE 2 點、LEGEND 3 點，每點 ＋0.5%，最多 ＋5%，和稀有度加成相加。</p></div>`;
}

// 隊伍加成：看 17 格全部（GAME_DESIGN.md §6.7）
export function myTeamBonus() {
  const members = Object.keys(S.team.slots).map(entry).filter(Boolean)
    .map((e) => ({ team: e.card.team, pid: e.card.id, rarity: e.inst.rarity }));
  return teamBonuses(members);
}
export function mySpec(gameNo = 0) {
  const sp = entry(SP_SLOTS[gameNo % SP_SLOTS.length]);
  const tb = myTeamBonus();
  const one = (e, extra = {}) => ({ pid: e.card.id, rarity: e.inst.rarity, tb: tb[e.card.team]?.bonus || 0, ...extra });
  return {
    ...ME,
    lineup: S.team.order.map((slot) => {
      const e = entry(slot);
      return e ? one(e, { pos: slot }) : { pos: slot, empty: true };
    }),
    sp: sp ? one(sp) : null,
    pen: ["RP1", "RP2", "RP3"].map((k) => { const e = entry(k); return e && e.card && canPlay(e.card, k) ? one(e) : null; }),
  };
}

// ── 畫面 ──
export function goTab(t) { tab = t; renderBattle(); }
export async function renderBattle() {
  await data();
  // 收藏裡已經不存在的卡（例如重新開始）就從隊伍拿掉
  for (const [k, v] of Object.entries(S.team.slots)) if (v != null && !inst(v)) S.team.slots[k] = null;
  // 規則改過（例如牛棚不能放先發）：不符合的格子清空，由電腦補
  let fixed = false;
  for (const k of Object.keys(S.team.slots)) {
    const e = entry(k);
    if (e && e.card && !canPlay(e.card, k)) { S.team.slots[k] = null; fixed = true; }
  }
  if (fixed) save(S);
  const root = $("#view-battle");
  root.innerHTML = `<div class="bt-tabs">
      <button data-bt="team" class="${tab === "team" ? "active" : ""}">我的隊伍</button>
      <button data-bt="map" class="${tab === "map" ? "active" : ""}">挑戰球隊</button>
      <button data-bt="season" class="${tab === "season" ? "active" : ""}">球季挑戰</button></div>
    <div id="btBody"></div>`;
  root.querySelectorAll("[data-bt]").forEach((b) => b.addEventListener("click", () => { tab = b.dataset.bt; renderBattle(); }));
  if (tab === "team") renderTeam($("#btBody"));
  else if (tab === "map") renderMap($("#btBody"));
  else await renderSeason($("#btBody"));
}

// 格子裡直接放你的球員卡（canvas 縮圖，畫好後由 paintCards 填上）
function chip(slot) {
  const e = entry(slot);
  const label = SLOT_LABEL[slot] || slot;
  if (!e) return `<div class="pcard empty" data-slot="${slot}"><b class="tag">${label}</b><div class="ph">電腦補</div></div>`;
  const { card, inst: i } = e;
  return `<div class="pcard ${i.rarity}" data-slot="${slot}" title="${card.name} · ${statLine(card, roleOf(slot))}">
    <b class="tag">${label}</b><canvas data-serial="${i.serial}" width="180" height="252"></canvas>
    <span class="nm">${shortName(card.name)}</span></div>`;
}
const thumbs = new Map();
function paintCards(el, role = null) {
  el.querySelectorAll("canvas[data-serial]").forEach((cv) => {
    const i = inst(+cv.dataset.serial);
    const card = i && byId.get(i.pid);
    if (!card) return;
    const r = role ?? roleOf(cv.closest("[data-slot]")?.dataset.slot);
    const key = `${i.serial}|${i.art}|${i.rarity}|${r}`;
    if (!thumbs.has(key)) thumbs.set(key, renderCard(card, i, 0.24, null, r));
    thumbs.get(key).then((src) => cv.getContext("2d").drawImage(src, 0, 0, cv.width, cv.height));
  });
}

function renderTeam(el) {
  const filled = Object.values(S.team.slots).filter((v) => v != null).length;
  el.innerHTML = `
    <div class="team-wrap">
      <div>
        <div class="field">${Object.entries(FIELD_POS).map(([slot, [x, y]]) =>
          `<div class="spot" style="left:${x}%;top:${y}%">${chip(slot)}</div>`).join("")}</div>
        <div class="bench"><div><h4>指定打擊</h4>${chip("DH")}</div>
          <div><h4>牛棚</h4><div class="pen">${chip("RP1")}${chip("RP2")}${chip("RP3")}</div></div>
          <div><h4>先發輪值 <small class="hint">先發1 在投手丘上；每場輪下一位</small></h4><div class="pen">${SP_SLOTS.slice(1).map(chip).join("")}</div></div></div>
      </div>
      <div class="team-side">
        <h3>打序 <small class="hint">${filled}/${Object.keys(S.team.slots).length} 格有球員，其餘每場由電腦補臨時球員</small></h3>
        <ol class="order">${S.team.order.map((slot, i) => {
          const e = entry(slot);
          return `<li><span class="pos">${slot}</span><span class="who">${e ? `${STAR[e.inst.rarity]} ${e.card.name}` : '<i class="hint">電腦補</i>'}</span>
            <button data-up="${i}" ${i === 0 ? "disabled" : ""}>▲</button><button data-down="${i}" ${i === 8 ? "disabled" : ""}>▼</button></li>`;
        }).join("")}</ol>
        <div class="row"><button class="btn" id="autoTeam">自動組隊</button>
          <button class="btn ghost" id="autoOrder">自動排打序</button>
          <button class="btn ghost" id="clearTeam">清空</button></div>
        ${teamBonusBox()}
        <div class="strength" id="strength"><span class="hint">計算預估勝率中…</span></div>
      </div>
    </div>`;
  paintCards(el);
  el.querySelectorAll(".pcard").forEach((c) => c.addEventListener("click", () => openPicker(c.dataset.slot)));
  el.querySelectorAll("[data-up],[data-down]").forEach((b) => b.addEventListener("click", () => {
    const i = +(b.dataset.up ?? b.dataset.down), j = b.dataset.up != null ? i - 1 : i + 1;
    [S.team.order[i], S.team.order[j]] = [S.team.order[j], S.team.order[i]];
    save(S); renderTeam(el);
  }));
  $("#autoTeam", el).addEventListener("click", () => { autoTeam(); autoOrder(); save(S); renderTeam(el); });
  $("#autoOrder", el).addEventListener("click", () => { autoOrder(); save(S); renderTeam(el); });
  $("#clearTeam", el).addEventListener("click", () => {
    for (const k of Object.keys(S.team.slots)) S.team.slots[k] = null;
    save(S); renderTeam(el);
  });
  setTimeout(() => showStrength($("#strength", el)), 30);
}

function rotationSpecs() {
  const specs = SP_SLOTS.map((_, i) => mySpec(i));
  return (i) => specs[i % specs.length];
}
function showStrength(box) {
  const spec = rotationSpecs();
  const tiers = [1, 2, 3, 4, 5].map((t) => Object.values(DATA.teams).filter((x) => x.tier === t).map((x) => x.abbr));
  const ws = tiers.map((list) => list.reduce((s, a) => s + estimate(DATA, spec, a, 40).win, 0) / list.length);
  box.innerHTML = `<h4>預估單場勝率（依難度）</h4>` + ws.map((w, i) =>
    `<div class="bar-row"><span>${"★".repeat(i + 1)}</span><div class="bar"><i style="width:${w * 100}%"></i></div><b>${Math.round(w * 100)}%</b></div>`).join("") +
    `<p class="hint">每格模擬 240 場的估計，會有幾 % 的誤差。</p>`;
}

function autoTeam() {
  const owned = ownedPlayers();
  const players = [...owned.entries()].map(([pid, list]) => ({ card: byId.get(pid), best: list[0] }))
    .filter((p) => p.card);
  const value = (p) => p.card.war + (RANK[p.best.rarity] - 1) * 1.5;
  for (const k of Object.keys(S.team.slots)) S.team.slots[k] = null;
  const order = [...SP_SLOTS, "RP1", "RP2", "RP3", "C", "SS", "CF", "2B", "3B", "RF", "LF", "1B", "DH"];
  for (const slot of order) {
    const cands = players.filter((p) => canPlay(p.card, slot) && !conflict(p.card, slot))
      .sort((a, b) => {  // 牛棚優先用真正的後援投手
        if (slot.startsWith("RP")) return (b.card.pos === "RP") - (a.card.pos === "RP") || value(b) - value(a);
        return value(b) - value(a);
      });
    if (cands.length) S.team.slots[slot] = cands[0].best.serial;
  }
}
function autoOrder() {
  S.team.order.sort((a, b) => {
    const ea = entry(a), eb = entry(b);
    return (eb ? runValue(eb.card.id) : 0.25) - (ea ? runValue(ea.card.id) : 0.25);
  });
}

// ── 選球員（卡片格子：同球員＋同稀有度＋同插畫只顯示一張，標 ×N）──
function openPicker(slot) {
  const owned = ownedPlayers();
  const cur = S.team.slots[slot];
  const inTeam = new Set(Object.values(S.team.slots).filter((v) => v != null));
  const tiles = [];
  let hidden = 0;  // 已經排在其他格的球員不列出（二刀流的 DH／守備＋先發不算衝突，照樣列出）
  for (const [pid, insts] of owned) {
    const card = byId.get(pid);
    if (!card || !canPlay(card, slot)) continue;
    if (conflict(card, slot)) { hidden++; continue; }
    const groups = new Map();
    for (const i of insts) {
      const k = `${i.rarity}|${i.art ?? "none"}`;
      if (!groups.has(k)) groups.set(k, []);
      groups.get(k).push(i);
    }
    for (const list of groups.values()) {
      // 代表卡：已經在這格的 → 在隊伍其他格的 → 收藏的 → 編號最小
      const pick = list.find((i) => i.serial === cur) || list.find((i) => inTeam.has(i.serial)) || list.find((i) => i.fav) || list[0];
      tiles.push({ card, inst: pick, n: list.length });
    }
  }
  tiles.sort((a, b) => b.card.war - a.card.war || a.card.id - b.card.id || RANK[b.inst.rarity] - RANK[a.inst.rarity]);
  const ver = (card, i) => (card.art.length > 1 && i.art ? ` · 版本 ${card.art.indexOf(i.art) + 1}` : "");
  const N = tiles.length;
  let idx = Math.max(0, tiles.findIndex((t) => t.inst.serial === cur));
  const m = modal(`<div class="pk-head"><h3>選擇 ${SLOT_LABEL[slot] || slot}</h3>
      ${N ? `<span class="pk-idx" id="pkIdx"></span><button class="btn small ghost" id="pkAll">全部</button>` : ""}</div>
    ${N ? `<div class="pk-stage" id="pkStage">
        <button class="pk-nav" id="pkPrev" aria-label="上一張">◀</button>
        <div class="pk-deck" id="pkDeck">${tiles.map(({ inst: i }, k) =>
          `<div class="pk-card ${i.rarity}" data-k="${k}"><canvas width="450" height="630"></canvas></div>`).join("")}</div>
        <button class="pk-nav" id="pkNext" aria-label="下一張">▶</button></div>
      <div class="pk-info" id="pkInfo"></div>
      <p class="hint pk-tip">左右滑動換下一張${hidden ? `<span class="pk-hidden"> · 已排在其他格的 ${hidden} 位不列出</span>` : ""}</p>
      <div class="pk-grid hidden" id="pkGrid">${tiles.map(({ card, inst: i, n }, k) => {
        const isCur = i.serial === cur;
        return `<button class="pk-tile ${i.rarity} ${isCur ? "sel" : ""}" data-k="${k}">
          ${isCur ? '<i class="pk-flag">目前</i>' : ""}${n > 1 ? `<i class="pk-n">×${n}</i>` : ""}
          <canvas data-serial="${i.serial}" width="180" height="252"></canvas>
          <b>${STAR[i.rarity]}${STAR[i.rarity] ? " " : ""}${shortName(card.name)}</b>
          <small>${card.team} · ${card.pos}</small></button>`;
      }).join("")}</div>`
    : `<p class="hint">${hidden ? "可以放這個位置的球員都已經排在其他格了；要換位置，先把他從原本的格子清空。" : "還沒有可以放這個位置的球員，多開幾包吧！"}</p>`}
    <div class="row sticky-act">${N ? '<button class="btn" id="pkOk">選這張</button>' : ""}
      <button class="btn ghost" id="pkClear">清空（電腦補）</button><button class="btn ghost" id="pkClose">取消</button></div>`);
  m.el.querySelector(".modal-box").classList.add("pk-box");
  const onKey = (e) => {
    if (!m.el.isConnected) return removeEventListener("keydown", onKey);
    if (e.key === "ArrowLeft") go(idx - 1);
    else if (e.key === "ArrowRight") go(idx + 1);
    else if (e.key === "Escape") m.close();
  };
  const close = () => { removeEventListener("keydown", onKey); m.close(); };
  $("#pkClear", m.el).addEventListener("click", () => { S.team.slots[slot] = null; save(S); close(); renderBattle(); });
  $("#pkClose", m.el).addEventListener("click", close);
  if (!N) return;
  addEventListener("keydown", onKey);

  const deck = $("#pkDeck", m.el), els = [...deck.children];
  const painted = new Set();
  const paintBig = (k) => {
    if (k < 0 || k >= N || painted.has(k)) return;
    painted.add(k);
    const { card, inst: i } = tiles[k];
    const key = `${i.serial}|${i.art}|${i.rarity}|${roleOf(slot)}`;
    if (!bigThumbs.has(key)) bigThumbs.set(key, renderCard(card, i, 0.6, null, roleOf(slot)));
    bigThumbs.get(key).then((src) => els[k].querySelector("canvas").getContext("2d").drawImage(src, 0, 0, 450, 630));
  };
  const layout = () => {
    els.forEach((el, k) => {
      const d = k - idx;
      el.dataset.d = d < 0 ? "gone" : d > 3 ? "far" : d;
      el.style.zIndex = N - k;
    });
    for (let k = idx - 1; k <= idx + 3; k++) paintBig(k);
    const { card, inst: i, n } = tiles[idx];
    const isCur = i.serial === cur;
    $("#pkIdx", m.el).textContent = `${idx + 1} / ${N}`;
    $("#pkInfo", m.el).innerHTML = `<div class="pk-name ${i.rarity}">${STAR[i.rarity]}${STAR[i.rarity] ? " " : ""}${card.name}</div>
      <div class="pk-sub">${card.team} · ${card.pos}${ver(card, i)}${n > 1 ? ` · 有 ${n} 張` : ""}</div>
      <div class="pk-st">${statLine(card, roleOf(slot))}</div>
      ${isCur ? '<div class="pk-note cur">目前就在這一格</div>' : ""}`;
    const ok = $("#pkOk", m.el);
    ok.disabled = isCur;
    ok.textContent = isCur ? "目前就是這張" : "選這張";
    $("#pkPrev", m.el).disabled = idx === 0;
    $("#pkNext", m.el).disabled = idx === N - 1;
  };
  function go(k) {
    if (k < 0 || k >= N || k === idx) return;
    idx = k; layout();
  }
  $("#pkPrev", m.el).addEventListener("click", () => go(idx - 1));
  $("#pkNext", m.el).addEventListener("click", () => go(idx + 1));
  $("#pkOk", m.el).addEventListener("click", () => {
    const serial = tiles[idx].inst.serial, card = tiles[idx].card;
    const where = conflict(card, slot);
    if (where) S.team.slots[where] = null;
    S.team.slots[slot] = serial;
    save(S); close(); renderBattle();
  });

  // 全部（格子）⇄ 疊卡
  let gridPainted = false;
  const showGrid = (on) => {
    $("#pkGrid", m.el).classList.toggle("hidden", !on);
    for (const id of ["#pkStage", "#pkInfo", "#pkOk"]) $(id, m.el).classList.toggle("hidden", on);
    m.el.querySelector(".pk-tip").classList.toggle("hidden", on);
    $("#pkAll", m.el).textContent = on ? "疊卡" : "全部";
    $("#pkIdx", m.el).classList.toggle("hidden", on);
    if (on && !gridPainted) { gridPainted = true; paintCards($("#pkGrid", m.el), roleOf(slot)); }
  };
  $("#pkAll", m.el).addEventListener("click", () => showGrid($("#pkGrid", m.el).classList.contains("hidden")));
  m.el.querySelectorAll(".pk-tile").forEach((b) => b.addEventListener("click", () => {
    idx = +b.dataset.k; showGrid(false); layout();
  }));

  // 手指／滑鼠拖曳：往左滑下一張、往右滑上一張
  let sx = null, sy = 0, dx = 0, t0 = 0;
  deck.addEventListener("pointerdown", (e) => {
    sx = e.clientX; sy = e.clientY; dx = 0; t0 = performance.now();
    deck.setPointerCapture?.(e.pointerId);
    els[idx].classList.add("drag");
  });
  deck.addEventListener("pointermove", (e) => {
    if (sx === null) return;
    dx = e.clientX - sx;
    const edge = (dx > 0 && idx === 0) || (dx < 0 && idx === N - 1);
    const x = edge ? dx * 0.3 : dx;
    els[idx].style.transform = `translateX(${x}px) rotate(${x * 0.06}deg)`;
  });
  const end = () => {
    if (sx === null) return;
    sx = null;
    const top = els[idx];
    top.classList.remove("drag");
    top.style.transform = "";
    const fast = Math.abs(dx) / Math.max(1, performance.now() - t0) > 0.5;
    if (Math.abs(dx) > 60 || (fast && Math.abs(dx) > 20)) go(dx < 0 ? idx + 1 : idx - 1);
  };
  deck.addEventListener("pointerup", end);
  deck.addEventListener("pointercancel", end);
  deck.addEventListener("touchmove", (e) => e.preventDefault(), { passive: false });
  layout();
}
const bigThumbs = new Map();

export function modal(html) {
  const ov = document.createElement("div");
  ov.className = "overlay modal";
  ov.innerHTML = `<div class="modal-box">${html}</div>`;
  document.body.append(ov);
  const close = () => ov.remove();
  ov.addEventListener("click", (e) => { if (e.target === ov) close(); });
  return { el: ov, close };
}

// ── 挑戰地圖 ──
function renderMap(el) {
  const beatenN = Object.keys(S.beaten).length;
  const day = S.battleDay.date === today() ? S.battleDay.packs : 0;
  el.innerHTML = `<p class="hint">已擊敗 ${beatenN} / 30 隊 · 第一次擊敗有額外獎勵；之後再贏每次 1 包（今天還能拿 ${BATTLE_DAILY_CAP - day} 包）</p>` +
    [5, 4, 3, 2, 1].map((t) => `<div class="tier"><div class="tier-h">${"★".repeat(t)}<small>首勝 ${TIER_REWARD[t][0] + TIER_REWARD[t][1]} 包</small></div>
      <div class="teams">${Object.values(DATA.teams).filter((x) => x.tier === t).sort((a, b) => b.w - a.w).map((x) =>
        `<button class="team-tile ${S.beaten[x.abbr] ? "beaten" : ""}" data-abbr="${x.abbr}" style="--tc:${x.primary};--tc2:${x.secondary}">
          <b>${x.abbr}</b><span>${x.name}</span><small>${x.w}-${x.l}</small>${S.beaten[x.abbr] ? `<i>✓ ×${S.beaten[x.abbr]}</i>` : ""}</button>`).join("")}</div></div>`).join("");
  el.querySelectorAll(".team-tile").forEach((b) => b.addEventListener("click", () => preview(b.dataset.abbr)));
}

function preview(abbr) {
  const t = DATA.teams[abbr];
  const spec = mySpec();
  const est = estimate(DATA, rotationSpecs(), abbr, 300);
  const p = est.win, series = p * p * (3 - 2 * p);
  const first = !S.beaten[abbr];
  const reward = first ? `首勝獎勵 ${TIER_REWARD[t.tier][0] + TIER_REWARD[t.tier][1]} 包` : "再贏一次 1 包（每天上限 " + BATTLE_DAILY_CAP + " 包）";
  const m = modal(`<h3>挑戰 ${t.name} <small class="hint">${"★".repeat(t.tier)} · 2026 戰績 ${t.w}-${t.l}</small></h3>
    <div class="vs">
      <div><h4>我的隊伍</h4><ol>${spec.lineup.map((s) => `<li><span class="pos">${s.pos}</span>${s.pid ? `${STAR[s.rarity]} ${DATA.players[s.pid].name}` : '<i class="hint">電腦補（每場隨機）</i>'}</li>`).join("")}</ol>
        <p>先發：${[0, 1, 2].map((g) => { const x = mySpec(g).sp; return `第 ${g + 1} 戰 ${x ? pname(x.pid) : "電腦補"}`; }).join("、")}<br>牛棚：${spec.pen.map((x) => (x ? pname(x.pid) : "電腦補")).join("、")}</p></div>
      <div><h4>${t.abbr} <small class="hint">${DATA.lineupSource === "real" ? "2026 最常用的先發打線" : "依成績排的打線"}</small></h4><ol>${t.lineup.map((s) => `<li><span class="pos">${s.pos}</span>${DATA.players[s.id].name} <small class="hint">${DATA.players[s.id].line}${s.starts ? ` · 先發 ${s.starts} 場` : ""}</small></li>`).join("")}</ol>
        <p>先發：第 1 戰 ${pname(t.rotation[0])}、第 2 戰 ${pname(t.rotation[1])}、第 3 戰 ${pname(t.rotation[2])}<br>牛棚：${t.bullpen.map(pname).join("、")}</p></div>
    </div>
    <p>預估單場勝率 <b>${Math.round(p * 100)}%</b> · 系列賽（3 戰 2 勝）<b>${Math.round(series * 100)}%</b> · 平均比分 ${est.rf.toFixed(1)} : ${est.ra.toFixed(1)}</p>
    <p class="hint">${reward}</p>
    <div class="row sticky-act"><button class="btn big" id="playBtn">開打！</button><button class="btn ghost" id="cancelBtn">取消</button></div>`);
  $("#cancelBtn", m.el).addEventListener("click", () => m.close());
  $("#playBtn", m.el).addEventListener("click", () => { m.close(); playSeries(abbr); });
}

// ── 系列賽 ──
async function playSeries(abbr) {
  const t = DATA.teams[abbr];
  const ov = document.createElement("div");
  ov.className = "overlay series";
  document.body.append(ov);
  const wins = [0, 0];  // [我, 對手]
  let g = 0;
  while (wins[0] < 2 && wins[1] < 2) {
    const home = g !== 1;  // 第 1、3 戰主場
    const me = buildSide(DATA, mySpec(g));
    const opp = buildSide(DATA, opponentSpec(DATA, abbr, g));
    const game = home ? playGame(DATA, opp, me) : playGame(DATA, me, opp);
    const mine = home ? 1 : 0;
    await showGame(ov, game, { mine, t, g, wins, sides: home ? [opp, me] : [me, opp] });
    wins[game.winner === mine ? 0 : 1]++;
    g++;
    if (wins[0] < 2 && wins[1] < 2) await nextButton(ov, `下一戰（系列賽 ${wins[0]}-${wins[1]}）`);
  }
  const won = wins[0] === 2;
  const r = won ? seriesReward(S, abbr, t.tier) : null;
  onChange();
  ov.querySelector(".sr-ctrl").innerHTML = "";
  const res = document.createElement("div");
  res.className = `sr-result ${won ? "win" : "lose"}`;
  res.innerHTML = won
    ? `<h2>系列賽勝利！ ${wins[0]}-${wins[1]}</h2><p>${r.first ? `第一次擊敗 ${t.name}！` : `再次擊敗 ${t.name}`}</p>
       <p class="big">${r.packs ? `獲得 ${r.packs} 包卡包` : "今天的對戰獎勵已經拿滿了"}</p>`
    : `<h2>系列賽落敗 ${wins[0]}-${wins[1]}</h2><p>強化隊伍後再來挑戰 ${t.name}！</p>`;
  const row = document.createElement("div"); row.className = "row";
  const back = Object.assign(document.createElement("button"), { className: "btn", textContent: "回到地圖" });
  const packs = Object.assign(document.createElement("button"), { className: "btn ghost", textContent: "去開卡包" });
  row.append(back, ...(won && r.packs ? [packs] : []));
  res.append(row);
  ov.querySelector(".sr-main").append(res);
  await new Promise((resolve) => {
    back.addEventListener("click", resolve);
    packs.addEventListener("click", () => { location.hash = "packs"; document.querySelector('nav button[data-view="packs"]').click(); resolve(); });
  });
  ov.remove();
  if (location.hash !== "#packs") renderBattle();
}

export function nextButton(ov, label) {
  return new Promise((resolve) => {
    const ctrl = ov.querySelector(".sr-ctrl");
    ctrl.innerHTML = "";
    const b = Object.assign(document.createElement("button"), { className: "btn big", textContent: label });
    b.addEventListener("click", resolve);
    ctrl.append(b);
  });
}

function ipStr(outs) { return `${Math.floor(outs / 3)}.${outs % 3}`; }

// head：比賽上方的說明（球季挑戰用）；沒給就是挑戰地圖的系列賽
export async function showGame(ov, game, { mine, t, g, wins, sides, head }) {
  const names = sides.map((s) => (s.abbr === "MY" ? "我的隊伍" : s.abbr));
  const maxInn = Math.max(9, game.lineScore[0].length);
  ov.innerHTML = `<div class="sr-main">
    <div class="sr-head">${head || `第 ${g + 1} 戰 · ${mine === 1 ? "主場" : "客場"} · 系列賽 ${wins[0]}-${wins[1]} <span class="hint">vs ${t.name}</span>`}</div>
    <table class="linescore"><tr><th></th>${Array.from({ length: maxInn }, (_, i) => `<th data-col="${i}" class="${i >= 9 ? "ext" : ""}">${i + 1}</th>`).join("")}<th>R</th><th>H</th></tr>
      ${[0, 1].map((k) => `<tr class="${k === mine ? "me" : ""}"><td>${names[k]}</td>${Array.from({ length: maxInn }, (_, i) =>
        `<td data-c="${k}-${i}" data-col="${i}" class="${i >= 9 ? "ext" : ""}"></td>`).join("")}<td class="r" data-r="${k}">0</td><td data-h="${k}">0</td></tr>`).join("")}</table>
    <div class="sr-live">
      <div class="mini-diamond"><i class="b1"></i><i class="b2"></i><i class="b3"></i></div>
      <div class="outs">出局 <span></span></div>
      <div class="matchup"></div>
    </div>
    <div class="sr-feed"></div>
    <div class="sr-ctrl"><button class="btn ghost" id="fast">快轉 ×4</button><button class="btn ghost" id="skip">直接看結果</button></div>
  </div>`;
  let speed = 1, skip = false;
  $("#fast", ov).addEventListener("click", (e) => { speed = speed === 1 ? 4 : 1; e.target.textContent = speed === 1 ? "快轉 ×4" : "正常速度"; });
  $("#skip", ov).addEventListener("click", () => { skip = true; });
  const feed = $(".sr-feed", ov);
  const runs = [[], []], hits = [0, 0];
  for (const p of game.plays) {
    const bt = p.half;
    runs[bt][p.inning - 1] = (runs[bt][p.inning - 1] || 0) + p.runs;
    if (["1B", "2B", "3B", "HR"].includes(p.ev)) hits[bt]++;
    if (!skip) {
      if (p.inning > 9) ov.querySelectorAll(`[data-col="${p.inning - 1}"]`).forEach((c) => c.classList.remove("ext"));
      const cell = $(`[data-c="${bt}-${p.inning - 1}"]`, ov);
      if (cell) cell.textContent = runs[bt][p.inning - 1];
      $(`[data-r="${bt}"]`, ov).textContent = p.score[bt];
      $(`[data-h="${bt}"]`, ov).textContent = hits[bt];
      ["b1", "b2", "b3"].forEach((c, i) => $(`.mini-diamond .${c}`, ov).classList.toggle("on", p.bases[i]));
      $(".outs span", ov).textContent = "●".repeat(p.outs) + "○".repeat(3 - p.outs);
      $(".matchup", ov).innerHTML = `${p.half ? "▼" : "▲"}${p.inning} ${pname(p.batter)} <span class="hint">vs</span> ${pname(p.pitcher)}`;
      const big = p.ev === "HR" || p.runs > 0;
      const line = document.createElement("div");
      line.className = `play ${bt === mine ? "mine" : ""} ${p.ev === "HR" ? "hr" : ""} ${p.runs ? "score" : ""}`;
      line.innerHTML = `<span class="inn">${p.half ? "▼" : "▲"}${p.inning}</span> ${pname(p.batter)} ${EV[p.ev]}` +
        (p.runs ? ` <b>+${p.runs}</b> <span class="sc">${names[0]} ${p.score[0]} : ${p.score[1]} ${names[1]}</span>` : "");
      feed.prepend(line);
      if (feed.children.length > 60) feed.lastChild.remove();
      if (p.ev === "HR") { ov.classList.remove("flash"); void ov.offsetWidth; ov.classList.add("flash"); }
      const d = p.ev === "HR" ? 900 : big ? 520 : ["SO", "OUT", "DP", "SF"].includes(p.ev) ? 110 : 260;
      await wait(d / speed);
    }
  }
  // 最後把整場結果填滿
  ov.querySelectorAll(".ext").forEach((c) => c.classList.remove("ext"));
  $(".sr-live", ov).style.display = "none";
  game.lineScore.forEach((row, k) => row.forEach((v, i) => { const c = $(`[data-c="${k}-${i}"]`, ov); if (c) c.textContent = v; }));
  [0, 1].forEach((k) => { $(`[data-r="${k}"]`, ov).textContent = game.score[k]; $(`[data-h="${k}"]`, ov).textContent = game.hits[k]; });
  const won = game.winner === mine;
  feed.innerHTML = `<div class="final ${won ? "win" : "lose"}">${won ? "勝利！" : "落敗"} ${names[0]} ${game.score[0]} : ${game.score[1]} ${names[1]}` +
    (game.innings > 9 ? `（延長 ${game.innings} 局）` : "") + `</div>` + boxScore(game, mine);
  $(".sr-ctrl", ov).innerHTML = "";
}

function boxScore(game, mine) {
  const b = game.box[mine], o = game.box[1 - mine];
  const tag = (x) => (x.temp ? ' <small class="hint">臨時</small>' : x.rarity && x.rarity !== "COMMON" ? ` <small class="r ${x.rarity}">${STAR[x.rarity]}</small>` : "");
  const star = b.bat.slice().sort((x, y) => (y.H + y.HR * 2 + y.RBI) - (x.H + x.HR * 2 + x.RBI))[0];
  return `<div class="box"><h4>我的隊伍 · 打擊</h4><table><tr><th>#</th><th>球員</th><th>守位</th><th>AB</th><th>H</th><th>HR</th><th>RBI</th><th>BB</th><th>SO</th></tr>
    ${b.bat.map((x, i) => `<tr><td>${i + 1}</td><td>${pname(x.pid)}${tag(x)}</td><td>${x.pos}</td><td>${x.AB}</td><td>${x.H}</td><td>${x.HR}</td><td>${x.RBI}</td><td>${x.BB}</td><td>${x.SO}</td></tr>`).join("")}</table>
    <h4>我的隊伍 · 投球</h4><table><tr><th>投手</th><th>IP</th><th>H</th><th>R</th><th>BB</th><th>SO</th></tr>
    ${b.pit.map((x) => `<tr><td>${pname(x.pid)}${tag(x)}</td><td>${ipStr(x.outs)}</td><td>${x.H}</td><td>${x.R}</td><td>${x.BB}</td><td>${x.SO}</td></tr>`).join("")}</table>
    <h4>對手投手</h4><table><tr><th>投手</th><th>IP</th><th>H</th><th>R</th><th>BB</th><th>SO</th></tr>
    ${o.pit.map((x) => `<tr><td>${pname(x.pid)}${tag(x)}</td><td>${ipStr(x.outs)}</td><td>${x.H}</td><td>${x.R}</td><td>${x.BB}</td><td>${x.SO}</td></tr>`).join("")}</table>
    ${star && (star.H || star.RBI) ? `<p class="hint">本場最佳打者：${pname(star.pid)}（${star.H} 安${star.HR ? ` ${star.HR} 轟` : ""}${star.RBI ? ` ${star.RBI} 打點` : ""}）</p>` : ""}</div>`;
}
