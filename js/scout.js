// 球探任務（GAME_DESIGN.md §12.2）：球場頁的子頁面。派 3 張卡出去，時間到領金幣，運氣好帶回卡包。
// 規則和數字在 scoutrules.js
import { app } from "./app.js";
import { RANK, TIER, PACK, save, addCoins, giftPack, today, rand, scoutSerials, toggleFav } from "./store.js";
import { dexThumb } from "./dex.js";
import { zh } from "./teams.js";
import { MULT } from "./derbyrules.js";
import * as S from "./scoutrules.js";
import { playOpening, downloadCard } from "./pack.js";
import * as sfx from "./sfx.js";
import { $, $$, modal, coins, confirmBox, toast } from "./ui.js";

const SC = () => app.state.scout;
const cond = (key) => S.condOf(key, zh);
const pct = (p) => `${Math.round(p * 100)}%`;
const pad = (n) => String(n).padStart(2, "0");
function fmtLeft(ms) {
  const s = Math.max(0, Math.ceil(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60);
  return h ? `${h}:${pad(m)}:${pad(s % 60)}` : `${m}:${pad(s % 60)}`;
}

// 換日就產生今天的任務板（存起來，之後新球員上線也不會讓今天的任務變掉）
function board() {
  const sc = SC();
  if (sc.date !== today()) {
    sc.date = today();
    sc.board = S.makeBoard(sc.date, app.CARDS, zh);
    save(app.state);
  }
  return sc;
}
const done = (run, now = Date.now()) => now >= run.end;
export const readyCount = () => (app.state?.scout?.runs || []).filter((r) => done(r)).length;

// 一個任務（派出去的）：3 張卡的稀有度、符合條件幾張、金幣、帶回卡包的機率
function teamOf(serials) {
  return serials.map((s) => app.state.cards.find((c) => c.serial === s)).filter(Boolean);
}
function evalTeam(key, h, insts) {
  const c = cond(key), rs = insts.map((i) => i.rarity);
  const matches = insts.filter((i) => app.byId.get(i.pid) && c.ok(app.byId.get(i.pid))).length;
  return { rs, matches, pay: S.payOf(h, rs, matches), chance: S.giftChance(h, rs), odds: S.giftOdds(rs) };
}

export function scoutSummary() {
  const sc = board(), ready = readyCount(), running = sc.runs.length - ready, left = sc.board.filter((m) => !m.used).length;
  if (ready) return { cls: "ready", text: `球探回來了！${ready} 個任務可以領取` };
  if (running) return { cls: "", text: `${running} 個任務進行中${left ? ` · 今天還有 ${left} 個任務` : ""}` };
  return left ? { cls: "todo", text: `今天還有 ${left} 個任務可以派` } : { cls: "ok", text: "今天的任務都做完了，明天再來" };
}

// 主頁「今日任務」用：回來幾個、空位、今天還沒派的任務、最快多久回來（毫秒）
export function scoutStatus() {
  const sc = board(), now = Date.now(), ready = readyCount();
  const running = sc.runs.filter((r) => !done(r, now));
  return { ready, free: S.SLOTS - sc.runs.length, left: sc.board.filter((m) => !m.used).length,
    next: running.length ? Math.min(...running.map((r) => r.end)) - now : 0 };
}

// 選單「球場」的紅點（球探回來了）；主頁的今日任務另外顯示
export function updateScoutBadge() {
  const n = readyCount();
  $$('nav button[data-view="park"]').forEach((b) => b.classList.toggle("dot", n > 0));
}

export function initScout() {
  $("#parkRoot").addEventListener("click", (e) => {
    const b = e.target.closest("[data-sc]");
    if (!b) return;
    const v = b.dataset.sc, i = v.indexOf(":"), act = i < 0 ? v : v.slice(0, i), arg = i < 0 ? "" : v.slice(i + 1);
    if (act === "send") pickTeam(arg);
    if (act === "recall") recall(arg);
    if (act === "claim") claim([arg]);
    if (act === "claimAll") claim(SC().runs.filter((r) => done(r)).map((r) => r.id));
  });
  // 每秒更新倒數；有任務剛好回來就整頁重畫、更新提示
  let lastReady = -1, lastDate = today();
  setInterval(() => {
    if (!app.state) return;
    const n = readyCount();
    const onPage = !!$("#parkRoot .sc") && $("#view-park").classList.contains("active");
    if (n !== lastReady || lastDate !== today()) {
      const changed = lastReady !== -1;
      lastReady = n; lastDate = today();
      updateScoutBadge();
      if (changed && onPage) return renderScout();
    }
    if (!onPage) return;
    const now = Date.now();
    $$("#parkRoot [data-end]").forEach((el) => {
      const end = +el.dataset.end, start = +el.dataset.start;
      el.querySelector(".sc-left").textContent = `還有 ${fmtLeft(end - now)}`;
      el.querySelector(".sc-bar i").style.width = `${Math.min(100, ((now - start) / (end - start)) * 100)}%`;
    });
  }, 1000);
}

// ── 畫面 ──
function paint(el, inst) {
  const card = app.byId.get(inst.pid);
  if (!card) return;
  dexThumb(card, inst, "B").then((cv) => {
    const copy = document.createElement("canvas");
    copy.width = cv.width; copy.height = cv.height;
    copy.getContext("2d").drawImage(cv, 0, 0);
    el.replaceChildren(copy);
  });
}
const packNames = (odds) => odds.map(([t]) => PACK[t].name).join("、");

function runCard(run, now) {
  const c = cond(run.key), insts = teamOf(run.serials), ev = evalTeam(run.key, run.h, insts), ok = done(run, now);
  return `<div class="sc-card run ${ok ? "back" : ""}" ${ok ? "" : `data-end="${run.end}" data-start="${run.start}"`}>
    <div class="sc-head"><b>${c?.title || "球探任務"}</b><span class="sc-h">${run.h} 小時</span></div>
    <div class="sc-cond">加成 <i>${c?.cond || ""}</i> 符合 ${ev.matches}/3${ev.matches === 3 ? " · 金幣 ×2" : ""}</div>
    <div class="sc-thumbs">${insts.map((i) => `<div class="th" data-serial="${i.serial}"></div>`).join("")}</div>
    ${ok ? "" : `<div class="sc-bar"><i style="width:${Math.min(100, ((now - run.start) / (run.end - run.start)) * 100)}%"></i></div>`}
    <div class="sc-foot"><span class="sc-left">${ok ? "回來了！" : `還有 ${fmtLeft(run.end - now)}`}</span>
      <span>${coins(ev.pay, 15)} <small>卡包 ${pct(ev.chance)}</small></span></div>
    ${ok ? `<button class="btn" data-sc="claim:${run.id}">領取</button>` : `<button class="link sc-recall" data-sc="recall:${run.id}">提早召回</button>`}
  </div>`;
}
function missionCard(m, full) {
  const c = cond(m.key);
  return `<div class="sc-card">
    <div class="sc-head"><b>${c.title}</b><span class="sc-h">${m.h} 小時</span></div>
    <p class="sc-desc">${c.desc}</p>
    <div class="sc-cond">加成 <i>${c.cond}</i></div>
    <div class="sc-foot"><span>基本 ${coins(S.BASE[m.h], 15)}</span><span><small>3 張都符合 ×2 · 卡包 ${pct(S.GIFT[m.h])} 起</small></span></div>
    <button class="btn" data-sc="send:${m.id}" ${full ? "disabled" : ""}>${full ? "派遣欄滿了" : "派遣"}</button>
  </div>`;
}

export function renderScout() {
  const sc = board(), now = Date.now();
  const runs = sc.runs.slice().sort((a, b) => a.end - b.end), ready = runs.filter((r) => done(r, now)).length;
  const open = sc.board.filter((m) => !m.used), full = sc.runs.length >= S.SLOTS;
  $("#parkRoot").innerHTML = `<div class="sc">
    <div class="qz-top"><button class="back-btn" data-park="home"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>球場</button><span class="qz-mode-name">球探任務</span></div>
    <div class="camp-sum"><div>派遣欄<b>${sc.runs.length}/${S.SLOTS}</b></div><div>今天剩下<b>${open.length}</b>個任務</div>
      <div>可以領取<b>${ready}</b>個<small>${ready > 1 ? "" : "半夜 12 點換新任務"}</small></div></div>
    ${ready > 1 ? `<p><button class="btn" data-sc="claimAll">全部領取（${ready} 個）</button></p>` : ""}
    <h3 class="camp-div">派出去的球探</h3>
    ${runs.length ? `<div class="sc-list">${runs.map((r) => runCard(r, now)).join("")}</div>` : `<p class="hint">還沒有派球探出去，從下面挑一個任務吧。</p>`}
    <h3 class="camp-div">今天的任務 <small>${open.length}/${sc.board.length}</small></h3>
    ${open.length ? `<div class="sc-list">${open.map((m) => missionCard(m, full)).join("")}</div>` : `<p class="hint">今天的任務都派完了，明天半夜 12 點換一批新的。</p>`}
    <p class="hint">每個任務派 3 張卡。金幣＝基本 × 3 張的稀有度倍率平均（COMMON ×1、RARE ×1.2、LEGEND ×1.5、翡翠 ×1.8、黑金 ×2.2、1/1 ×3）×（1 ＋ 符合條件的張數 ÷ 3）。
      領取時有機會帶回卡包：派越稀有的卡、任務越長，機率越高、卡包越好。派出去的卡不能賣，其他地方照常可以用；關掉網頁時間也會繼續算。</p>
  </div>`;
  $$("#parkRoot .sc-thumbs .th").forEach((el) => {
    const inst = app.state.cards.find((c) => c.serial === +el.dataset.serial);
    if (inst) paint(el, inst);
  });
  updateScoutBadge();
}

// ── 派遣：選 3 張卡（每位球員一張，已經派出去的不能選）──
function candidates(key) {
  const away = scoutSerials(app.state), c = cond(key), best = new Map();
  for (const inst of app.state.cards) {
    if (away.has(inst.serial) || !app.byId.has(inst.pid)) continue;
    const b = best.get(inst.pid);
    if (!b || RANK[inst.rarity] > RANK[b.rarity] || (RANK[inst.rarity] === RANK[b.rarity] && inst.serial < b.serial)) best.set(inst.pid, inst);
  }
  return [...best.values()].map((inst) => ({ inst, card: app.byId.get(inst.pid), ok: c.ok(app.byId.get(inst.pid)) }))
    .sort((a, b) => b.ok - a.ok || RANK[b.inst.rarity] - RANK[a.inst.rarity] || a.card.name.localeCompare(b.card.name));
}

function pickTeam(mid) {
  const sc = board(), m = sc.board.find((x) => x.id === mid && !x.used);
  if (!m || sc.runs.length >= S.SLOTS) return renderScout();
  const c = cond(m.key), list = candidates(m.key);
  const sel = new Set(list.slice(0, S.TEAM_SIZE).map((x) => x.inst.serial));   // 預設就是自動派的結果
  const md = modal(`<h3>派遣：${c.title}</h3>
    <p class="hint">${m.h} 小時 · 加成條件 <b class="sc-ci">${c.cond}</b>。挑 3 位球員（每位用一張），符合條件的排在前面。</p>
    <div class="sc-pick-top"><div class="sc-sel"></div><div class="sc-est"></div></div>
    <div class="dby-list sc-opts">${list.map((x) => `<button class="dby-opt sc-opt" data-serial="${x.inst.serial}">
      <div class="th"></div><div class="info"><b>${x.card.name}</b><small>${zh(x.card.team)} · ${x.card.pos}</small>
      <span><span class="r-${x.inst.rarity}">${TIER[x.inst.rarity].zh} ×${MULT[x.inst.rarity]}</span>${x.ok ? ' <i class="sc-ok">符合</i>' : ""}</span></div><i class="tick">✓</i></button>`).join("")}</div>
    ${list.length < S.TEAM_SIZE ? `<p class="warn">可以派的球員不到 3 位（已經派出去的卡不能再派）。</p>` : ""}
    <div class="sticky-act"><button class="btn" id="go">出發</button><button class="btn ghost" id="auto">自動派</button><button class="btn ghost" id="no">取消</button></div>`, "dby-pick-box");
  const el = md.el;
  const upd = () => {
    const insts = list.filter((x) => sel.has(x.inst.serial)).map((x) => x.inst);
    el.querySelectorAll(".sc-opt").forEach((b) => b.classList.toggle("on", sel.has(+b.dataset.serial)));
    el.querySelector(".sc-sel").innerHTML = Array.from({ length: S.TEAM_SIZE }, (_, i) => {
      const x = insts[i] && list.find((y) => y.inst === insts[i]);
      return `<span class="sc-slot ${x ? "on" : ""}">${x ? `${x.card.name.split(" ").slice(-1)[0]}${x.ok ? " ✓" : ""}` : "空位"}</span>`;
    }).join("");
    if (insts.length) {
      const ev = evalTeam(m.key, m.h, insts);
      el.querySelector(".sc-est").innerHTML = `預計 ${coins(ev.pay)}${insts.length < S.TEAM_SIZE ? "（還沒選滿）" : ""}
        <small>符合 ${ev.matches}/3 · 帶回卡包 ${pct(ev.chance)}（${packNames(ev.odds)}）</small>`;
    } else el.querySelector(".sc-est").innerHTML = `<small>還沒選卡</small>`;
    el.querySelector("#go").disabled = insts.length !== S.TEAM_SIZE;
  };
  const io = new IntersectionObserver((ents) => {
    for (const en of ents) {
      if (!en.isIntersecting) continue;
      io.unobserve(en.target);
      paint(en.target.querySelector(".th"), list.find((x) => x.inst.serial === +en.target.dataset.serial).inst);
    }
  }, { root: el.querySelector(".modal-box"), rootMargin: "200px" });
  el.querySelectorAll(".sc-opt").forEach((b) => io.observe(b));
  el.querySelector(".sc-opts").addEventListener("click", (e) => {
    const b = e.target.closest(".sc-opt");
    if (!b) return;
    const s = +b.dataset.serial;
    if (sel.has(s)) sel.delete(s);
    else if (sel.size < S.TEAM_SIZE) sel.add(s);
    else toast("最多派 3 位，先點掉一位");
    upd();
  });
  el.querySelector("#auto").onclick = () => { sel.clear(); list.slice(0, S.TEAM_SIZE).forEach((x) => sel.add(x.inst.serial)); upd(); };
  const close = () => { io.disconnect(); md.close(); };
  el.querySelector("#no").onclick = close;
  el.querySelector("#go").onclick = () => {
    if (sel.size !== S.TEAM_SIZE || SC().runs.length >= S.SLOTS || m.used) return;
    const away = scoutSerials(app.state);
    if ([...sel].some((s) => away.has(s) || !app.state.cards.some((c) => c.serial === s))) { close(); return renderScout(); }
    const start = Date.now();
    SC().runs.push({ id: m.id, key: m.key, h: m.h, date: SC().date, serials: [...sel], start, end: start + m.h * 3600e3 });
    m.used = true;
    save(app.state);
    close();
    sfx.whoosh();
    toast(`🔭 球探出發了！${m.h} 小時後回來`);
    renderScout();
  };
  upd();
}

async function recall(id) {
  const sc = SC(), run = sc.runs.find((r) => r.id === id);
  if (!run || done(run)) return renderScout();
  const back = run.date === sc.date;
  const ok = await confirmBox("提早召回？", `<p>卡片會回來，但<b>不會拿到金幣</b>。${back ? "這個任務會留在任務板上，可以重派。" : "這是之前的任務，召回後就沒了。"}</p>`, "召回", true);
  if (!ok) return;
  sc.runs = sc.runs.filter((r) => r !== run);
  const m = sc.board.find((x) => x.id === id);
  if (m && back) m.used = false;
  save(app.state);
  renderScout();
}

// 領取：先把金幣、卡包寫進存檔再演出（中途重新整理也不會掉）
function claim(ids) {
  const sc = SC(), runs = sc.runs.filter((r) => ids.includes(r.id) && done(r));
  if (!runs.length) return renderScout();
  let total = 0;
  const lines = [], gifts = [], kinds = [];
  for (const run of runs) {
    const ev = evalTeam(run.key, run.h, teamOf(run.serials)), g = S.rollGift(run.h, ev.rs, rand);
    total += ev.pay;
    lines.push(`<li><b>${cond(run.key)?.title || "球探任務"}</b> ${coins(ev.pay, 14)}${ev.matches ? ` <small>符合 ${ev.matches}/3</small>` : ""}${g ? ` 🎁 ${PACK[g].name}` : ""}</li>`);
    if (g) { gifts.push(...giftPack(app.state, app.CARDS, g)); kinds.push(PACK[g].name); }
    // 隱藏成就的計數：完成次數、3 張全符合、帶回卡包
    const an = app.state.ach.n;
    an.scout++;
    if (ev.matches === S.TEAM_SIZE) an.fit++;
    if (g) an.gift++;
  }
  sc.runs = sc.runs.filter((r) => !runs.includes(r));
  addCoins(app.state, total);
  save(app.state);
  sfx.coinIn();
  app.refresh();
  const md = modal(`<div class="sc-claim"><h3>🔭 球探回來了！</h3>
    <ul class="sc-claim-list">${lines.join("")}</ul>
    <p class="sc-claim-sum">＋${coins(total, 22)}</p>
    ${gifts.length ? `<p class="sc-gift">🎁 還帶回 ${kinds.length === 1 ? `1 包${kinds[0]}` : `${kinds.length} 包卡包（${kinds.join("、")}）`}！</p>` : ""}
    <p><button class="btn big" id="ok">${gifts.length ? "打開卡包" : "好"}</button></p></div>`);
  let shown = false;
  const finish = () => {
    if (shown) return;
    shown = true;
    md.close();
    if (gifts.length) playOpening(gifts, { onDownload: downloadCard, onFav: (inst) => !!toggleFav(app.state, inst.serial)?.fav }).then(() => app.refresh());
  };
  md.el.querySelector("#ok").onclick = finish;
  md.el.addEventListener("click", (e) => { if (e.target === md.el) finish(); });
}
