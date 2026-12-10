// 知識問答＋每日挑戰（GAME_DESIGN.md §6）：每日挑戰、連勝挑戰、快問快答、闖關「2026 球季之路」
import { app } from "./app.js";
import { today, save, addCoins, giftPack, toggleFav } from "./store.js";
import { playOpening, downloadCard } from "./pack.js";
import { DIVISIONS } from "./teams.js";
import { makeGen, rng, fold } from "./quizgen.js";
import * as sfx from "./sfx.js";
import { $, coins, toast } from "./ui.js";

// 獎勵（§6.2，草案）：沒有每天上限
export const DAILY_BASE = 300, DAILY_PER = 60, DAILY_PERFECT = 300;   // 2026-12-10 再調高約 2.5 倍（使用者：賺錢太慢，想一直開卡包）
export const STREAK_PER = 15, STREAK_EVERY = 5, STREAK_BONUS = 50;
export const FAST_PER = 6, FAST_TIME = 60, FAST_PENALTY = 3;
const TIME = { choice: 20, clue: 45, order: 30, estimate: 30 };   // 每題秒數
const DIFF = { 1: "簡單", 2: "中等", 3: "困難" };
const MODE = { daily: "每日挑戰", streak: "連勝挑戰", fast: "快問快答", camp: "闖關" };

// ── 闖關（§6.6）：30 隊自由選；難度看已經過了幾關（每 5 關升一級，最多 6 級）；30 隊都過才開季後賽 ──
const POST = [["wc", "外卡", 750], ["ds", "分區系列賽", 1000], ["cs", "聯盟冠軍賽", 1250], ["ws", "世界大賽", 2000]];
const PLAN = { 1: [1, 1, 1, 2, 2], 2: [1, 1, 1, 2, 2], 3: [1, 2, 2, 2, 3], 4: [1, 2, 2, 2, 3], 5: [2, 2, 3, 3, 3], 6: [2, 2, 3, 3, 3], ps: [2, 3, 3, 3, 3] };
const camp = () => app.state.camp;
const clearedTeams = () => DIVISIONS.flatMap(([, l]) => l).filter((a) => (camp().stars[a] || 0) > 0).length;
const campLevel = () => Math.min(6, 1 + Math.floor(clearedTeams() / 5));
const isPost = (id) => POST.some(([k]) => k === id);
const postUnlocked = (id) => clearedTeams() >= 30 && POST.findIndex(([k]) => k === id) <= POST.filter(([k]) => (camp().stars[k] || 0) > 0).length;
const firstPay = (lv) => 125 + 60 * (lv - 1);
const STAR_LV = 25, STAR_POST = 125, THREE = 125, THREE_POST = 250;   // 闖關金幣（§6.6，2026-12-10 調高約 2.5 倍）
const starStr = (n) => "★".repeat(n) + "☆".repeat(3 - n);
let campView = false;

let D = null;          // data/quiz-2026.json
let gen = null;
let S = null;          // 目前這一局
let timer = null;

export function initQuiz() {
  $("#quizRoot").addEventListener("click", (e) => {
    const b = e.target.closest("[data-start]");
    if (!b || b.disabled) return;
    const v = b.dataset.start;
    if (v === "camp") { campView = true; return renderCamp(); }
    if (v === "home") { campView = false; return renderQuiz(); }
    start(v);
  });
}

const Q = () => app.state.quiz;
export function quizDoneToday() {
  const d = app.state?.quiz?.daily;
  return !!d && d.date === today() && d.done;
}

async function ensureGen() {
  if (!D) D = await (await fetch("data/quiz-2026.json")).json();
  const owned = new Set(app.state.cards.map((c) => c.pid));
  gen = makeGen(D, app.CARDS.filter((c) => owned.has(c.id)));
}

export function renderQuiz() {
  if (S) return;   // 正在答題：畫面由這一局自己管
  if (campView) return renderCamp();
  const q = Q(), d = q.daily, isToday = d.date === today();
  const cs = Object.values(camp().stars).reduce((a, b) => a + b, 0);
  const dailyState = !isToday || (!d.done && !d.idx) ? '<b class="todo">今天還沒做</b>'
    : d.done ? `<b class="ok">今天答對 ${d.res.filter(Boolean).length}/10，拿到 ${d.coins} 金幣</b>`
    : `<b class="todo">做到第 ${d.idx + 1} 題，繼續</b>`;
  $("#quizRoot").innerHTML = `<div class="qz-home">
    <h2>知識問答 <small class="hint">題目全部來自 2026 大聯盟真實數據</small></h2>
    <div class="qz-modes">
      <button class="qz-mode daily ${isToday && d.done ? "done" : ""}" data-start="daily" ${isToday && d.done ? "disabled" : ""}>
        <span class="qm-ico">📅</span><span class="qm-name">每日挑戰</span>
        <span class="qm-desc">每天 10 題、題目固定，由簡單到困難</span>${dailyState}
        <span class="qm-pay">答完 ${coins(DAILY_BASE, 14)}，每答對 ＋${DAILY_PER}，全對再 ＋${DAILY_PERFECT}</span></button>
      <button class="qz-mode" data-start="streak">
        <span class="qm-ico">🔥</span><span class="qm-name">連勝挑戰</span>
        <span class="qm-desc">一直答到錯為止，越後面越難</span><b>最高紀錄 ${q.best.streak} 連勝</b>
        <span class="qm-pay">每答對 ${coins(STREAK_PER, 14)}，每連對 ${STREAK_EVERY} 題再 ＋${STREAK_BONUS}</span></button>
      <button class="qz-mode" data-start="fast">
        <span class="qm-ico">⚡</span><span class="qm-name">快問快答</span>
        <span class="qm-desc">${FAST_TIME} 秒內答越多越好，答錯扣 ${FAST_PENALTY} 秒</span><b>最高紀錄 ${q.best.fast} 題</b>
        <span class="qm-pay">每答對 ${coins(FAST_PER, 14)}</span></button>
      <button class="qz-mode camp" data-start="camp">
        <span class="qm-ico">🏟️</span><span class="qm-name">闖關：2026 球季之路</span>
        <span class="qm-desc">一關一支球隊、5 題都跟那一隊有關，答對 3 題過關</span><b>已過 ${clearedTeams()}/30 隊 · ★ ${cs}</b>
        <span class="qm-pay">第一次過關、拿到新星星都有金幣，世界大賽三星送限量包</span></button>
    </div>
    <p class="hint">每日挑戰每天半夜 12 點換題。連勝挑戰和快問快答可以一直玩，沒有每天的金幣上限。</p>
  </div>`;
}

// 闖關：選關畫面
function renderCamp() {
  const lv = campLevel(), n = clearedTeams(), st = camp().stars;
  const toNext = lv < 6 ? 5 * lv - n : 0;
  const tile = (a) => {
    const t = gen?.T?.[a];
    const k = st[a] || 0;
    return `<button class="camp-team ${k ? "done" : ""} ${k === 3 ? "full" : ""}" data-start="stage:${a}" style="--tc:${t?.color || "#445"}">
      <b>${t?.zh || a}</b><span class="camp-stars">${k ? starStr(k) : "未過關"}</span></button>`;
  };
  const html = () => `<div class="camp">
    <div class="qz-top"><button class="back-btn" data-start="home"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>問答</button><span class="qz-mode-name">闖關：2026 球季之路</span></div>
    <div class="camp-sum"><div><b>${n}</b>/30 隊</div><div>★ <b>${Object.values(st).reduce((a, b) => a + b, 0)}</b></div>
      <div>難度 <b>第 ${lv} 級</b><small>${lv < 6 ? `再過 ${toNext} 關升級` : "最高難度"}</small></div></div>
    <p class="hint">每關 5 題、都跟那一隊有關，答對 3 題過關（3 題 ★、4 題 ★★、全對 ★★★）。30 隊隨便選；難度看你已經過了幾關，重打舊關也照現在的難度。
      現在第一次過關 ＋${firstPay(lv)}、每顆新星星 ＋${STAR_LV * lv}、第一次三星 ＋${THREE}。</p>
    ${DIVISIONS.map(([d, list]) => `<h3 class="camp-div">${d} <small>${list.filter((a) => st[a]).length}/5</small></h3>
      <div class="camp-teams">${list.map(tile).join("")}</div>`).join("")}
    <h3 class="camp-div">季後賽 <small>${n >= 30 ? "整個聯盟混合出題、最難" : "30 隊都過關後開放"}</small></h3>
    <div class="camp-teams post">${POST.map(([k, name, pay]) => {
      const ok = postUnlocked(k), s2 = st[k] || 0;
      return `<button class="camp-team post ${s2 ? "done" : ""} ${ok ? "" : "lock"}" data-start="stage:${k}" ${ok ? "" : "disabled"}>
        <b>${ok ? "" : "🔒 "}${name}</b><span class="camp-stars">${s2 ? starStr(s2) : `過關 ＋${pay}`}</span></button>`;
    }).join("")}</div>
    <p class="hint">世界大賽拿到三星，再送 1 包限量包！</p>
  </div>`;
  $("#quizRoot").innerHTML = html();
  if (!gen) ensureGen().then(() => { if (campView && !S) $("#quizRoot").innerHTML = html(); });
}

// ── 開一局 ──
async function start(mode) {
  await ensureGen();
  const q = Q();
  S = { mode, i: 0, right: 0, coins: 0, streak: 0, list: null, r: rng((Math.random() * 2 ** 32) >>> 0) };
  if (mode.startsWith("stage:")) {
    const id = mode.slice(6);
    if (isPost(id) && !postUnlocked(id)) { S = null; return renderCamp(); }
    const lv = isPost(id) ? "ps" : campLevel();
    Object.assign(S, { mode: "camp", stage: id, level: lv, mult: lv === "ps" ? 0.7 : lv >= 5 ? 0.8 : 1,
      name: isPost(id) ? POST.find(([k]) => k === id)[1] : gen.T[id].zh });
    S.list = gen.stage(isPost(id) ? null : id, PLAN[lv], (Math.random() * 2 ** 32) >>> 0, isPost(id) ? id : null);
  }
  if (mode === "daily") {
    if (q.daily.date !== today()) q.daily = { date: today(), idx: 0, res: [], done: false, coins: 0 };
    if (q.daily.done) { S = null; return renderQuiz(); }
    S.list = gen.daily(today());
    S.i = q.daily.idx;
    S.right = q.daily.res.filter(Boolean).length;
    save(app.state);
  }
  if (mode === "fast") {
    S.end = performance.now() + FAST_TIME * 1000;
    fastClock();
  }
  next();
}

// 不重出：最近答過的、今天每日挑戰的題目
function avoidSet() {
  S.dailyKeys ??= gen.daily(today()).map((q) => q.key);
  return new Set([...Q().recent, ...S.dailyKeys]);
}
function remember(key) {
  const rec = Q().recent;
  rec.push(key);
  if (rec.length > 200) rec.splice(0, rec.length - 200);
}

function next() {
  let q;
  if (S.mode === "daily" || S.mode === "camp") {
    if (S.i >= S.list.length) return finish();
    q = S.list[S.i];
  } else if (S.mode === "streak") {
    const n = S.streak;
    const want = n < 5 ? 1 : n < 12 ? (S.r() < 0.25 ? 1 : 2) : (S.r() < 0.5 ? 3 : 2);
    q = gen.one(S.r, want, { avoid: avoidSet() });
  } else {
    q = gen.one(S.r, S.r() < 0.6 ? 1 : 2, { fast: true, avoid: avoidSet() });
  }
  if (!q) return finish();
  S.q = q;
  if (S.mode !== "daily" && S.mode !== "camp") remember(q.key);
  show(q);
}

// ── 畫一題 ──
function show(q) {
  const root = $("#quizRoot");
  const prog = S.mode === "daily" ? `${S.i + 1} / ${S.list.length}` : S.mode === "camp" ? `${S.name} ${S.i + 1} / ${S.list.length} · 答對 ${S.right}`
    : S.mode === "streak" ? `${S.streak} 連勝中` : `答對 ${S.right} 題`;
  root.innerHTML = `<div class="qz-play mode-${S.mode}">
    <div class="qz-top"><button class="link" id="qzQuit">✕ 離開</button>
      <span class="qz-mode-name">${MODE[S.mode]}</span><span class="qz-prog">${prog}</span>
      <span class="qz-earn">${S.mode === "daily" || S.mode === "camp" ? "" : `＋${S.coins}`}</span></div>
    <div class="qz-timer"><i id="qzBar"></i><span id="qzSec"></span></div>
    <div class="qz-card">
      <div class="qz-diff d${q.diff}">${"★".repeat(q.diff)}${"☆".repeat(3 - q.diff)} ${DIFF[q.diff]}</div>
      <h3 class="qz-q">${q.q}</h3>
      <div class="qz-body" id="qzBody"></div>
      <div class="qz-fb hidden" id="qzFb"></div>
    </div></div>`;
  $("#qzQuit").onclick = quit;
  const body = $("#qzBody");
  S.answered = false;
  if (q.type === "choice") renderChoice(q, body);
  else if (q.type === "estimate") renderEstimate(q, body);
  else if (q.type === "order") renderOrder(q, body);
  else if (q.type === "clue") renderClue(q, body);
  if (S.mode !== "fast") questionClock(Math.round((TIME[q.type] || 20) * (S.mult || 1)));
}

function renderChoice(q, body) {
  body.innerHTML = `<div class="qz-opts ${q.options.length === 2 ? "two" : ""} ${q.swatch ? "swatch" : ""}">${q.options.map((o, i) =>
    q.swatch ? `<button class="qz-opt sw" data-i="${i}" style="--c:${o}" aria-label="顏色 ${i + 1}"></button>`
      : `<button class="qz-opt" data-i="${i}">${o}</button>`).join("")}</div>`;
  body.querySelectorAll(".qz-opt").forEach((b) => b.addEventListener("click", () => {
    if (S.answered) return;
    const ok = +b.dataset.i === q.answer;
    b.classList.add(ok ? "right" : "wrong");
    body.querySelectorAll(".qz-opt")[q.answer].classList.add("right");
    body.querySelectorAll(".qz-opt").forEach((x) => { x.disabled = true; });
    answer(ok);
  }));
}

function renderEstimate(q, body) {
  const mid = Math.round((q.min + q.max) / 2);
  body.innerHTML = `<div class="qz-est">
    <div class="qz-est-val"><b id="qzEstV">${mid}</b> ${q.unit}</div>
    <input type="range" id="qzEst" min="${q.min}" max="${q.max}" step="${q.step}" value="${mid}">
    <div class="qz-est-range"><span>${q.min}</span><span>${q.max}</span></div>
    <div class="qz-est-btns"><button class="btn ghost small" data-d="-1">－1</button><button class="btn big" id="qzEstOk">確定</button><button class="btn ghost small" data-d="1">＋1</button></div>
    <p class="hint">差 ${q.tol} 以內算答對</p></div>`;
  const inp = $("#qzEst"), out = $("#qzEstV");
  const set = (v) => { inp.value = Math.min(q.max, Math.max(q.min, v)); out.textContent = inp.value; };
  inp.addEventListener("input", () => set(+inp.value));
  body.querySelectorAll("[data-d]").forEach((b) => b.addEventListener("click", () => set(+inp.value + +b.dataset.d)));
  $("#qzEstOk").addEventListener("click", () => {
    if (S.answered) return;
    const v = +inp.value, ok = Math.abs(v - q.value) <= q.tol;
    body.querySelectorAll("button, input").forEach((x) => { x.disabled = true; });
    out.parentElement.insertAdjacentHTML("afterend", `<div class="qz-est-ans">答案 <b>${q.value}</b> ${q.unit}，你猜 ${v}（差 ${Math.abs(v - q.value)}）</div>`);
    answer(ok);
  });
}

function renderOrder(q, body) {
  const picked = [];
  body.innerHTML = `<p class="hint">依序點選：第 1 個點${q.how === "由低到高" ? "最低" : "最多（最高）"}的，點錯可以再點一次取消</p>
    <div class="qz-order">${q.items.map((n, i) => `<button class="qz-ord" data-i="${i}"><span class="rk"></span>${n}</button>`).join("")}</div>
    <div class="row"><button class="btn ghost small" id="qzOrdReset">重排</button><button class="btn" id="qzOrdOk" disabled>確定</button></div>`;
  const paint = () => {
    body.querySelectorAll(".qz-ord").forEach((b) => {
      const k = picked.indexOf(+b.dataset.i);
      b.classList.toggle("on", k >= 0);
      b.querySelector(".rk").textContent = k >= 0 ? k + 1 : "";
    });
    $("#qzOrdOk").disabled = picked.length !== q.items.length;
  };
  body.querySelectorAll(".qz-ord").forEach((b) => b.addEventListener("click", () => {
    if (S.answered) return;
    const i = +b.dataset.i, k = picked.indexOf(i);
    if (k >= 0) picked.splice(k); else picked.push(i);
    paint();
  }));
  $("#qzOrdReset").onclick = () => { if (!S.answered) { picked.length = 0; paint(); } };
  $("#qzOrdOk").onclick = () => {
    if (S.answered) return;
    const ok = picked.every((v, k) => v === q.order[k]);
    body.querySelectorAll(".qz-ord").forEach((b) => {
      const i = +b.dataset.i;
      b.classList.add(picked.indexOf(i) === q.order.indexOf(i) ? "right" : "wrong");
      b.querySelector(".rk").textContent = `${picked.indexOf(i) + 1}→${q.order.indexOf(i) + 1}`;
    });
    body.querySelectorAll("button").forEach((x) => { x.disabled = true; });
    answer(ok);
  };
}

// 線索題：一條一條開，猜錯自動開下一條；5 條開完還沒猜中＝答錯
function renderClue(q, body) {
  let shown = 1;
  const wrongs = new Set();
  const draw = () => {
    body.innerHTML = `<ol class="qz-clues">${q.clues.map((c, i) => `<li class="${i < shown ? "on" : ""}">${i < shown ? c : "？？？"}</li>`).join("")}</ol>
      <div class="qz-clue-n">線索 ${shown} / ${q.clues.length}</div>
      ${q.pick === "four" ? `<div class="qz-opts">${q.options.map((o, i) =>
        `<button class="qz-opt ${wrongs.has(o) ? "wrong" : ""}" data-i="${i}" ${wrongs.has(o) ? "disabled" : ""}>${o}</button>`).join("")}</div>`
        : q.suggest === "team" ? `<div class="qz-teams">${gen.teamNames.map((t) =>
          `<button class="qz-opt small ${wrongs.has(t) ? "wrong" : ""}" data-t="${t}" ${wrongs.has(t) ? "disabled" : ""}>${t}</button>`).join("")}</div>`
        : `<div class="qz-input"><input id="qzName" placeholder="輸入球員名字（英文，打 2 個字母以上）" autocomplete="off" autocapitalize="off" spellcheck="false">
            <div class="qz-sug" id="qzSug"></div>${wrongs.size ? `<p class="hint">猜過：${[...wrongs].join("、")}</p>` : ""}</div>`}
      ${shown < q.clues.length ? '<button class="btn ghost small" id="qzMore">再給我一條線索</button>' : ""}`;
    body.querySelector("#qzMore")?.addEventListener("click", () => { if (!S.answered) { shown++; draw(); } });
    body.querySelectorAll(".qz-opt[data-i]").forEach((b) => b.addEventListener("click", () => guess(q.options[+b.dataset.i])));
    body.querySelectorAll(".qz-opt[data-t]").forEach((b) => b.addEventListener("click", () => guess(b.dataset.t)));
    const inp = body.querySelector("#qzName");
    if (inp) {
      const sug = body.querySelector("#qzSug");
      inp.addEventListener("input", () => {
        const t = fold(inp.value.trim());
        const list = t.length < 2 ? [] : gen.names.filter((x) => fold(x.n).includes(t)).slice(0, 6);
        sug.innerHTML = list.map((x) => `<button class="qz-s" data-n="${x.n}">${x.n} <small>${gen.T[x.t].zh}</small></button>`).join("");
        sug.querySelectorAll(".qz-s").forEach((b) => b.addEventListener("click", () => guess(b.dataset.n)));
      });
      if (matchMedia("(hover: hover)").matches) inp.focus();
    }
  };
  const guess = (name) => {
    if (S.answered) return;
    if (name === q.answer) {
      body.querySelectorAll("button, input").forEach((x) => { x.disabled = true; });
      body.insertAdjacentHTML("beforeend", `<div class="qz-clue-ok">✓ ${name}！只用了 ${shown} 條線索</div>`);
      return answer(true);
    }
    wrongs.add(name);
    sfx.quizWrong();
    if (shown >= q.clues.length) {
      shown = q.clues.length;
      draw();
      body.querySelectorAll("button, input").forEach((x) => { x.disabled = true; });
      return answer(false);
    }
    shown++;
    draw();
  };
  draw();
}

// ── 計時 ──
function stopClock() { if (timer) cancelAnimationFrame(timer); timer = null; }
function questionClock(sec) {
  stopClock();
  const end = performance.now() + sec * 1000;
  let lastTick = 99;
  const step = () => {
    const left = Math.max(0, end - performance.now());
    const bar = $("#qzBar"), lbl = $("#qzSec");
    if (!bar || S?.answered) return;
    bar.style.width = `${(left / (sec * 1000)) * 100}%`;
    bar.classList.toggle("low", left < 5000);
    lbl.textContent = `${Math.ceil(left / 1000)} 秒`;
    if (left < 4000 && Math.ceil(left / 1000) !== lastTick) { lastTick = Math.ceil(left / 1000); sfx.tick(); }
    if (left <= 0) {
      $("#qzBody").querySelectorAll("button, input").forEach((x) => { x.disabled = true; });
      if (S.q.type === "choice") $("#qzBody").querySelectorAll(".qz-opt")[S.q.answer]?.classList.add("right");
      return answer(false, "時間到！");
    }
    timer = requestAnimationFrame(step);
  };
  timer = requestAnimationFrame(step);
}
function fastClock() {
  const step = () => {
    if (!S || S.mode !== "fast") return;
    const left = Math.max(0, S.end - performance.now());
    const bar = $("#qzBar"), lbl = $("#qzSec");
    if (bar) { bar.style.width = `${(left / (FAST_TIME * 1000)) * 100}%`; bar.classList.toggle("low", left < 10000); lbl.textContent = `${Math.ceil(left / 1000)} 秒`; }
    if (left <= 0) return finish();
    S.fastTimer = requestAnimationFrame(step);
  };
  S.fastTimer = requestAnimationFrame(step);
}

// ── 答完一題 ──
function answer(ok, why = "") {
  if (S.answered) return;
  S.answered = true;
  stopClock();
  ok ? sfx.quizRight() : sfx.quizWrong();
  const q = S.q;
  if (ok) S.right++;
  if (S.mode === "fast") {
    if (!ok) S.end -= FAST_PENALTY * 1000;
    const card = $(".qz-card");
    card.classList.add(ok ? "flash-ok" : "flash-no");
    setTimeout(() => { if (S && S.mode === "fast") next(); }, ok ? 380 : 650);
    return;
  }
  if (S.mode === "daily") {
    const d = Q().daily;
    d.res[S.i] = ok;
    d.idx = S.i + 1;
    save(app.state);
  }
  let gain = 0;
  if (S.mode === "streak") {
    if (ok) {
      S.streak++;
      gain = STREAK_PER + (S.streak % STREAK_EVERY === 0 ? STREAK_BONUS : 0);
      S.coins += gain;
      addCoins(app.state, gain);
      app.refresh();
    }
  }
  const fb = $("#qzFb");
  const last = S.mode === "daily" || S.mode === "camp" ? S.i + 1 >= S.list.length : S.mode === "streak" && !ok;
  fb.innerHTML = `<div class="qz-res ${ok ? "ok" : "no"}">${ok ? "✓ 答對了！" : `✗ ${why || "答錯了"}`}
      ${gain ? `<span class="qz-gain">＋${coins(gain, 14)}</span>` : ""}</div>
    <p class="qz-exp">${q.explain}</p>
    <button class="btn big" id="qzNext">${last ? "看結果" : "下一題"}</button>`;
  fb.classList.remove("hidden");
  fb.scrollIntoView({ behavior: "smooth", block: "nearest" });
  $("#qzNext").onclick = () => {
    if (S.mode === "streak" && !ok) return finish();
    S.i++;
    next();
  };
}

// ── 結算 ──
function finish() {
  stopClock();
  if (!S) return;
  if (S.fastTimer) cancelAnimationFrame(S.fastTimer);
  const q = Q(), mode = S.mode;
  let gain = 0, lines = [], best = false, title = "", gift = null;
  const stage = S.stage;
  if (mode === "camp") {
    // 闖關結算（§6.6）：答對 3/4/5 題＝1/2/3 星；第一次過關、新的星星、第一次三星才給金幣
    const right = S.right, stars = right >= 5 ? 3 : right >= 4 ? 2 : right >= 3 ? 1 : 0;
    const prev = camp().stars[stage] || 0, post = POST.find(([k]) => k === stage);
    const lv = S.level, starPay = post ? STAR_POST : STAR_LV * lv;
    if (stars && !prev) { const p = post ? post[2] : firstPay(lv); gain += p; lines.push(`第一次過關 ＋${p}`); }
    if (stars > prev) { gain += (stars - prev) * starPay; lines.push(`新星星 ×${stars - prev} ＋${(stars - prev) * starPay}`); }
    if (stars === 3 && prev < 3) { const b = post ? THREE_POST : THREE; gain += b; lines.push(`第一次三星 ＋${b}`); }
    if (!lines.length) lines.push(stars ? `跟之前一樣 ${stars} 星，重打只有拿到新星星才給金幣` : "要答對 3 題才過關");
    camp().stars[stage] = Math.max(prev, stars);
    if (gain) addCoins(app.state, gain);
    if (stage === "ws" && stars === 3 && !camp().gift) { camp().gift = true; gift = giftPack(app.state, app.CARDS, "limited"); lines.push("🎁 送你 1 包限量包！"); }
    title = stars ? `${S.name} 過關！<span class="qz-end-stars">${starStr(stars)}</span>` : `${S.name}：答對 ${right}/5，還差一點`;
    S.right = right;
  } else if (mode === "daily") {
    const d = q.daily;
    const right = d.res.filter(Boolean).length, n = S.list.length;
    gain = DAILY_BASE + DAILY_PER * right + (right === n ? DAILY_PERFECT : 0);
    lines = [`答完 ＋${DAILY_BASE}`, `答對 ${right} 題 ＋${DAILY_PER * right}`, ...(right === n ? [`全對 ＋${DAILY_PERFECT}`] : [])];
    d.done = true;
    d.coins = gain;
    if (right === n) app.state.ach.n.daily++;   // 隱藏成就：每日挑戰全對幾天
    addCoins(app.state, gain);
    S.right = right;
  } else if (mode === "streak") {
    gain = S.coins;   // 已經一題一題加過了
    if (S.streak > q.best.streak) { q.best.streak = S.streak; best = true; }
    lines = [`${S.streak} 連勝`];
  } else {
    gain = FAST_PER * S.right;
    addCoins(app.state, gain);
    if (S.right > q.best.fast) { q.best.fast = S.right; best = true; }
    lines = [`答對 ${S.right} 題 ＋${gain}`];
  }
  save(app.state);
  title ||= mode === "daily" ? `今天答對 ${S.right} / ${S.list.length}` : mode === "streak" ? `${S.streak} 連勝` : `${FAST_TIME} 秒答對 ${S.right} 題`;
  S = null;
  app.refresh();
  $("#quizRoot").innerHTML = `<div class="qz-end">
    <div class="qz-end-mode">${MODE[mode]}</div>
    <h2>${title}</h2>
    ${best ? '<div class="qz-best">🏆 新紀錄！</div>' : ""}
    <div class="qz-end-coins">${coins(gain, 26)}</div>
    <p class="hint">${lines.join(" · ")}</p>
    <div class="row qz-end-btns">
      ${mode === "daily" ? "" : `<button class="btn" data-start="${mode === "camp" ? `stage:${stage}` : mode}">${mode === "camp" ? "再打一次" : "再玩一次"}</button>`}
      ${mode === "camp" ? '<button class="btn ghost" data-start="camp">回選關</button>' : ""}
      <button class="btn ${mode === "daily" ? "" : "ghost"}" id="qzShop">去卡店買卡包</button>
      ${mode === "camp" ? "" : '<button class="btn ghost" id="qzHome">回問答</button>'}</div>
  </div>`;
  $("#qzShop").onclick = () => app.show("shop");
  $("#qzHome")?.addEventListener("click", () => { campView = false; renderQuiz(); });
  if (gain) toast(`＋${coins(gain, 16)} 金幣`);
  if (gift) setTimeout(() => playOpening(gift, { onDownload: downloadCard, onFav: (inst) => !!toggleFav(app.state, inst.serial)?.fav }).then(() => app.refresh()), 900);
}

function quit() {
  if (!S) return;
  const msg = S.mode === "daily" ? "離開後，今天的每日挑戰會停在這一題，之後可以回來繼續（這一題重新計時）。"
    : S.mode === "camp" ? "離開就放棄這一關（不算星星），之後可以再打。"
    : S.mode === "streak" ? "離開就結束這一局，已經拿到的金幣會留著。" : "離開就結束這一局，答對的題數照算金幣。";
  if (!confirm(msg)) return;
  stopClock();
  if (S.mode === "daily" || S.mode === "camp") { S = null; app.refresh(); return renderQuiz(); }
  finish();
}
