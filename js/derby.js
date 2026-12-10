// 全壘打大賽（GAME_DESIGN.md §12.1）：球場頁的子頁面，選卡、紀錄；打擊畫面在 derbyplay.js
import { app } from "./app.js";
import { RANK, TIER, save } from "./store.js";
import { dexThumb } from "./dex.js";
import { zh } from "./teams.js";
import * as R from "./derbyrules.js";
import { playDerby, preloadDerbyArt } from "./derbyplay.js";
import { $, modal, shortName, coins } from "./ui.js";

const isPitcher = (c) => c.pos === "SP" || c.pos === "RP";
const D = () => app.state.derby;

// 每位球員用擁有的最好那張（等級最高、同等級流水號小的）；except＝不能用的那張（大谷不能自己投給自己打）
function bestInst(pid, except = 0) {
  return app.state.cards.filter((c) => c.pid === pid && c.serial !== except)
    .sort((a, b) => RANK[b.rarity] - RANK[a.rarity] || a.serial - b.serial)[0];
}
function hitters() {
  const owned = new Set(app.state.cards.map((c) => c.pid));
  return app.CARDS.filter((c) => owned.has(c.id) && !isPitcher(c)).map((card) => {
    const inst = bestInst(card.id), r = R.batterRating(card);
    return { card, inst, r, mult: R.MULT[inst.rarity], score: R.MULT[inst.rarity] * (0.5 + r.pw + 0.5 * r.ct) };
  }).sort((a, b) => b.score - a.score);
}
function pitchers(exceptSerial) {
  const owned = new Set(app.state.cards.map((c) => c.pid));
  return app.CARDS.filter((c) => owned.has(c.id) && (isPitcher(c) || c.pos === "TWP")).map((card) => {
    const inst = bestInst(card.id, exceptSerial);
    if (!inst) return null;
    const r = R.pitcherRating(card);
    return { card, inst, r, bonus: R.PMULT[inst.rarity], score: R.PMULT[inst.rarity] * 2 + r.ctl };
  }).filter(Boolean).sort((a, b) => b.score - a.score);
}
// 目前選的打者、投手（選過的卡賣掉了就換成最強的）；投手 null＝發球機
function current() {
  const hs = hitters();
  if (!hs.length) return null;
  const last = D().last;
  const h = hs.find((x) => x.card.id === last.b) || hs[0];
  const ps = pitchers(h.inst.serial);
  const p = last.p === 0 ? null : ps.find((x) => x.card.id === last.p) || ps[0] || null;   // 沒選過或選的賣掉了：用最好的投手
  return { h, p };
}

const bar = (v) => `<i class="bar">${Array.from({ length: 5 }, (_, i) => `<i class="${i < 1 + Math.round(v * 4) ? "on" : ""}"></i>`).join("")}</i>`;
const hitterLines = (r) => `<span class="st">力量 ${bar(r.pw)} <small>${r.hr} 轟</small></span>
  <span class="st">準度 ${bar(r.ct)} <small>OPS ${String(r.ops.toFixed(3)).replace(/^0/, "")}</small></span>`;
const pitcherLines = (r) => `<span class="st">控球 ${bar(r.ctl)} <small>WHIP ${r.whip.toFixed(2)}</small></span>
  <span class="st">壞球 <small>約 ${Math.round(R.ballRate(r) * 100)}%</small></span>`;
const recOf = (pid) => D().per[pid];

function paint(el, card, inst, role) {
  dexThumb(card, inst, role).then((cv) => {
    const copy = document.createElement("canvas");
    copy.width = cv.width; copy.height = cv.height;
    copy.getContext("2d").drawImage(cv, 0, 0);
    el.replaceChildren(copy);
  });
}

export function initDerby() {
  $("#parkRoot").addEventListener("click", (e) => {
    const b = e.target.closest("[data-act]");
    if (!b) return;
    const a = b.dataset.act;
    if (a === "pickB") pickHitter();
    if (a === "pickP") pickPitcher();
    if (a === "play") play(!D().tut);
    if (a === "practice") play(true, false);
    if (a === "shop") app.show("shop");
  });
}

function play(practice = false, thenGame = true) {
  const cur = current();
  if (!cur) return;
  const { h, p } = cur;
  playDerby({
    bCard: h.card, bInst: h.inst, pCard: p?.card, pInst: p?.inst, practice, thenGame: practice && thenGame,
    onClose: (action) => {
      renderDerby();
      if (action === "change") pickHitter();
    },
  });
}

// 球場首頁按鈕上的一行狀態
export function derbySummary() {
  const d = D();
  return d.plays ? `最佳 ${d.best.hr} 轟 · 累計 ${d.hr} 轟 · 玩過 ${d.plays} 局` : "還沒玩過";
}

export function renderDerby() {
  const root = $("#parkRoot");
  const cur = current();
  const d = D();
  const head = `<div class="qz-top"><button class="back-btn" data-park="home"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>球場</button><span class="qz-mode-name">全壘打大賽</span></div>`;
  if (!cur) {
    root.innerHTML = `${head}<div class="dby-box"><p>你還沒有打者卡，先去卡店開包吧！</p><p><button class="btn" data-act="shop">去卡店</button></p></div>`;
    return;
  }
  const { h, p } = cur;
  preloadDerbyArt();   // 先把球場插畫載起來，按開始時就不用等
  const mult = R.multOf(h.inst.rarity, p?.inst.rarity);
  const rec = recOf(h.card.id);
  const nm = (pid) => (app.byId.get(pid) ? shortName(app.byId.get(pid).name) : "");
  const top = Object.entries(d.per).filter(([pid]) => app.byId.has(+pid)).sort((a, b) => b[1][0] - a[1][0] || b[1][1] - a[1][1]).slice(0, 10);
  root.innerHTML = `${head}
    <div class="dby-box">
      <div class="dby-title"><div><b>全壘打大賽</b>
        <small>看準時機點螢幕揮棒。10 個出局數，打成全壘打不算出局，打越多金幣越多</small></div></div>
      <div class="dby-sel">
        <button class="dby-slot" data-act="pickB"><div class="th" id="thB"></div>
          <div class="info"><small class="role">打者</small><b>${h.card.name}</b>
            <span class="r-${h.inst.rarity}">${TIER[h.inst.rarity].zh} ×${R.MULT[h.inst.rarity]}</span>${hitterLines(h.r)}
            ${rec ? `<small class="rec">最佳 ${rec[0]} 轟 · 最遠 ${rec[1]} ft</small>` : ""}</div><span class="chg">換</span></button>
        <button class="dby-slot" data-act="pickP"><div class="th ${p ? "" : "machine"}" id="thP">${p ? "" : "🤖"}</div>
          <div class="info"><small class="role">餵球投手</small><b>${p ? p.card.name : "發球機"}</b>
            ${p ? `<span class="r-${p.inst.rarity}">${TIER[p.inst.rarity].zh} ＋${p.bonus}</span>${pitcherLines(p.r)}`
              : `<span class="hint">不加倍率</span><span class="st">壞球 <small>約 ${Math.round(R.ballRate(null) * 100)}%</small></span>`}</div><span class="chg">換</span></button>
      </div>
      <div class="dby-mult">金幣倍率 <b>×${mult}</b>
        <small>打者 ${TIER[h.inst.rarity].zh} ×${R.MULT[h.inst.rarity]}${p ? ` ＋ 投手 ${TIER[p.inst.rarity].zh} ＋${p.bonus}` : ""}</small></div>
      <div class="dby-go"><button class="btn big" data-act="play">開始</button>
        <button class="btn ghost" data-act="practice">練習 3 球</button></div>
      <p class="hint">每支全壘打 ${coins(R.PAY.hr, 14)}，${R.PAY.longFt} ft 以上 ＋${R.PAY.long}，連續第 ${R.PAY.streakFrom} 支起每支 ＋${R.PAY.streak}，再乘上倍率。
        力量看 2026 全壘打數、準度看 OPS，越高越好打；稀有度只影響金幣。沒有每天上限。</p>
    </div>
    <div class="dby-box dby-recs">
      <h3>紀錄</h3>
      <div class="dby-stat">
        <div><b>${d.best.hr}</b><small>一局最多全壘打</small><em>${nm(d.best.hrPid)}</em></div>
        <div><b>${d.best.ft || "—"}</b><small>最遠（ft）</small><em>${nm(d.best.ftPid)}</em></div>
        <div><b>${d.hr}</b><small>累計全壘打</small></div>
        <div><b>${d.plays}</b><small>玩過幾局</small></div>
      </div>
      ${top.length ? `<table class="dby-tbl"><thead><tr><th>打者</th><th>最多</th><th>最遠</th></tr></thead><tbody>
        ${top.map(([pid, [n, ft]]) => `<tr><td>${app.byId.get(+pid).name}</td><td>${n} 轟</td><td>${ft || "—"} ft</td></tr>`).join("")}</tbody></table>`
        : `<p class="hint">還沒有紀錄，打一局看看吧！</p>`}
    </div>`;
  paint($("#thB"), h.card, h.inst, "B");
  if (p) paint($("#thP"), p.card, p.inst, p.card.pos === "TWP" ? "P" : "B");
}

// ── 選卡視窗 ──
function picker(title, note, items, selId, onPick, extra = "") {
  const m = modal(`<h3>${title}</h3><p class="hint">${note}</p>
    <div class="dby-list">${extra}${items.map((x) => `<button class="dby-opt ${x.card.id === selId ? "sel" : ""}" data-pid="${x.card.id}">
      <div class="th"></div><div class="info">${x.html}</div></button>`).join("")}</div>
    <div class="sticky-act"><button class="btn ghost" id="no">取消</button></div>`, "dby-pick-box");
  m.el.querySelector("#no").onclick = m.close;
  const io = new IntersectionObserver((ents) => {
    for (const en of ents) {
      if (!en.isIntersecting) continue;
      io.unobserve(en.target);
      const x = items.find((i) => i.card.id === +en.target.dataset.pid);
      paint(en.target.querySelector(".th"), x.card, x.inst, x.role);
    }
  }, { root: m.el.querySelector(".modal-box"), rootMargin: "200px" });
  m.el.querySelectorAll(".dby-opt[data-pid]:not([data-pid=\"0\"])").forEach((b) => io.observe(b));   // 發球機沒有縮圖
  m.el.querySelector(".dby-list").addEventListener("click", (e) => {
    const b = e.target.closest(".dby-opt");
    if (!b) return;
    io.disconnect();
    m.close();
    onPick(b.dataset.pid === "0" ? 0 : +b.dataset.pid);
  });
}

function pickHitter() {
  const cur = current();
  const items = hitters().map((x) => {
    const rec = recOf(x.card.id);
    return { ...x, role: "B", html: `<b>${x.card.name}</b><small>${zh(x.card.team)} · ${x.card.pos}</small>
      <span class="r-${x.inst.rarity}">${TIER[x.inst.rarity].zh} ×${x.mult}</span>${hitterLines(x.r)}
      ${rec ? `<small class="rec">最佳 ${rec[0]} 轟 · ${rec[1]} ft</small>` : ""}` };
  });
  picker("選打者", "力量看 2026 全壘打數、準度看 OPS，越高越好打；稀有度越高金幣倍率越高。每位球員用你最好的那張。",
    items, cur?.h.card.id, (pid) => { D().last.b = pid; save(app.state); renderDerby(); });
}

function pickPitcher() {
  const cur = current();
  if (!cur) return;
  const items = pitchers(cur.h.inst.serial).map((x) => ({ ...x, role: x.card.pos === "TWP" ? "P" : "B",
    html: `<b>${x.card.name}</b><small>${zh(x.card.team)} · ${x.card.pos === "TWP" ? "二刀流" : x.card.pos}</small>
      <span class="r-${x.inst.rarity}">${TIER[x.inst.rarity].zh} ＋${x.bonus}</span>${pitcherLines(x.r)}` }));
  const machine = `<button class="dby-opt ${cur.p ? "" : "sel"}" data-pid="0"><div class="th machine">🤖</div>
    <div class="info"><b>發球機</b><small>不用投手卡</small><span class="hint">不加倍率</span>
    <span class="st">壞球 <small>約 ${Math.round(R.ballRate(null) * 100)}%</small></span></div></button>`;
  picker("選餵球投手", "控球看 2026 WHIP（越低越好），控球好壞球就少；投手卡的稀有度會讓金幣倍率再加一點。",
    items, cur.p?.card.id, (pid) => { D().last.p = pid; save(app.state); renderDerby(); }, machine);
}
