// 開包動畫（GAME_DESIGN.md §7）：卡包晃動 → 撕開 → 卡片升起 → 發光預告稀有度 → 翻牌 → 特效
import { renderCard } from "./card.js";
import * as sfx from "./sfx.js";

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const $ = (s) => document.querySelector(s);
const SKY = { day: "白天", dusk: "黃昏", night: "夜間" };
const MARK = { COMMON: "COMMON", RARE: "★ RARE", LEGEND: "★★★ LEGEND" };

// ── 粒子特效 ──
const fx = { parts: [], running: false };
function fxCanvas() {
  const c = $("#fx");
  if (c.width !== innerWidth) { c.width = innerWidth; c.height = innerHeight; }
  return c;
}
export function burst(x, y, colors, n = 80, power = 12, kind = "spark") {
  fxCanvas();
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, v = power * (0.35 + Math.random());
    fx.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - power * 0.3, life: 1,
      decay: 0.008 + Math.random() * 0.012, size: kind === "paper" ? 5 + Math.random() * 6 : 2 + Math.random() * 3,
      color: colors[i % colors.length], rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.4, kind });
  }
  if (!fx.running) { fx.running = true; requestAnimationFrame(step); }
}
function step() {
  const c = fxCanvas(), g = c.getContext("2d");
  g.clearRect(0, 0, c.width, c.height);
  fx.parts = fx.parts.filter((p) => p.life > 0);
  for (const p of fx.parts) {
    p.x += p.vx; p.y += p.vy; p.vy += p.kind === "paper" ? 0.18 : 0.12; p.vx *= 0.985; p.life -= p.decay; p.rot += p.vr;
    g.globalAlpha = Math.max(p.life, 0);
    g.fillStyle = p.color;
    if (p.kind === "paper") {
      g.save(); g.translate(p.x, p.y); g.rotate(p.rot); g.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2); g.restore();
    } else {
      g.shadowBlur = 12; g.shadowColor = p.color;
      g.beginPath(); g.arc(p.x, p.y, p.size, 0, Math.PI * 2); g.fill(); g.shadowBlur = 0;
    }
  }
  g.globalAlpha = 1;
  if (fx.parts.length) requestAnimationFrame(step); else fx.running = false;
}

// ── 卡片元件 ──
// 滑鼠移動或手指按住拖曳 → 卡片跟著傾斜、光紋跟著動；放開彈回
export function attachTilt(el) {
  let touch = false, startX = 0, startY = 0, dragged = false;
  const tilt = (e) => {
    const r = el.getBoundingClientRect();
    const px = Math.min(Math.max((e.clientX - r.left) / r.width, 0), 1);
    const py = Math.min(Math.max((e.clientY - r.top) / r.height, 0), 1);
    const k = touch ? 1.7 : 1;  // 手機上翻得明顯一點
    el.style.transform = `rotateY(${(px - 0.5) * 18 * k}deg) rotateX(${(0.5 - py) * 14 * k}deg)`;
    const foil = el.querySelector(".foil");
    if (foil) { foil.style.setProperty("--mx", `${px * 100}%`); foil.style.setProperty("--my", `${py * 100}%`); }
  };
  const release = () => {
    if (!touch) return;
    touch = false;
    el.classList.remove("touching");
    el.classList.add("springback");
    el.style.transform = "";
    setTimeout(() => el.classList.remove("springback"), 500);
  };
  el.addEventListener("pointerdown", (e) => {
    if (e.pointerType === "mouse" || el.classList.contains("emerge")) return;
    touch = true; dragged = false; startX = e.clientX; startY = e.clientY;
    el.classList.remove("springback");
    el.classList.add("touching");
    el.setPointerCapture?.(e.pointerId);
    tilt(e);
  });
  el.addEventListener("pointermove", (e) => {
    if (el.classList.contains("emerge")) return;
    if (e.pointerType !== "mouse") {
      if (!touch) return;
      if (Math.hypot(e.clientX - startX, e.clientY - startY) > 10) dragged = true;
    }
    tilt(e);
  });
  // 手機瀏覽器有時不理 touch-action（卡片是 3D 元素），直接擋掉卡片上的捲動；結果牆要能上下捲，不擋
  el.addEventListener("touchmove", (e) => { if (!el.closest(".results")) e.preventDefault(); }, { passive: false });
  el.addEventListener("pointerup", release);
  el.addEventListener("pointercancel", release);
  el.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") el.style.transform = ""; });
  // 手指拖過再放開不算點擊（不會誤翻牌或下載）
  el.addEventListener("click", (e) => { if (dragged) { dragged = false; e.stopImmediatePropagation(); } }, true);
}

// toggle：二刀流卡片上加「看投手／看打者」小按鈕（目前顯示哪一面記在 el.dataset.role，下載照這面）
export function makeCard3d(card, inst, { flipped = false, scale = 1, role = "B", toggle = false, onRole = null } = {}) {
  const el = document.createElement("div");
  el.className = `card3d ${inst.rarity}` + (flipped ? " flipped" : "");
  el.dataset.role = role;
  el.innerHTML = `<div class="flipper"><div class="face back"></div>
    <div class="face front"><div class="foil ${inst.rarity}" style="--h:${inst.foil.hue}"></div></div></div>`;
  const front = el.querySelector(".face.front");
  const ready = renderCard(card, inst, scale, null, role).then((cv) => front.prepend(cv));
  attachTilt(el);
  if (toggle && card.pitch) {
    const b = document.createElement("button");
    b.className = "role-btn";
    b.textContent = "⇄";
    const label = () => { b.title = b.ariaLabel = el.dataset.role === "P" ? "看打者" : "看投手"; };
    label();
    // 不要觸發卡片本身的傾斜、翻牌、下載
    for (const ev of ["pointerdown", "pointerup", "touchmove", "click"]) b.addEventListener(ev, (e) => e.stopPropagation());
    b.addEventListener("click", async () => {
      const r = el.dataset.role === "P" ? "B" : "P";
      el.dataset.role = r;
      label();
      const cv = await renderCard(card, inst, scale, null, r);
      if (el.dataset.role === r) front.querySelector("canvas").replaceWith(cv);
      onRole?.(r);
    });
    el.append(b);
  }
  return { el, ready };
}

export async function downloadCard(card, inst, role = "B") {
  const cv = await renderCard(card, inst, 1, null, role);
  const blob = await new Promise((r) => cv.toBlob(r, "image/png"));
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `${card.slug}${role === "P" && card.pitch ? "-pitcher" : ""}-No${String(inst.serial).padStart(4, "0")}-${inst.rarity.toLowerCase()}.png`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

function button(label, cls = "btn") {
  const b = document.createElement("button");
  b.className = cls;
  b.textContent = label;
  return b;
}
// 等使用者按下其中一個元素，回傳對應的 key
function choose(map) {
  return new Promise((res) => {
    for (const [key, el] of Object.entries(map)) el.addEventListener("click", () => res(key), { once: true });
  });
}
function packEl() {
  const p = document.createElement("div");
  p.className = "pack idle";
  p.innerHTML = `<div class="pack-body"><div class="pack-emblem">◆</div>
    <div class="pack-title">DIAMOND<br>PACKS</div><div class="pack-sub">2026 SEASON · 1 PLAYER CARD</div></div>
    <div class="pack-mouth"></div><div class="strip keep"></div>
    <div class="torn-wrap"><div class="strip torn"></div></div>
    <div class="tear-guide"><span class="finger">👆</span>沿著虛線滑過去，撕開卡包</div>`;
  return p;
}

// ── 撕卡包：手指／滑鼠在卡包上左右滑，封條跟著一段一段撕開 ──
function tearPack(pack) {
  return new Promise((resolve) => {
    const keep = pack.querySelector(".strip.keep");
    const wrap = pack.querySelector(".torn-wrap");
    const torn = wrap.querySelector(".strip");
    const mouth = pack.querySelector(".pack-mouth");
    const guide = pack.querySelector(".tear-guide");
    // 每包的撕裂邊緣都不一樣：下緣與撕裂口的鋸齒
    const N = 50;
    const jag = Array.from({ length: N + 1 }, () => 100 - Math.random() * 22);
    const front = [Math.random() * 3, Math.random() * 3, Math.random() * 3].map((v, i) => (i % 2 ? -v : v));
    let p = 0, dir = 0, lastX = 0, lastT = 0, acc = 0, down = false, moved = 0, done = false, lastBit = 0;

    function draw() {
      const P = Math.min(p, 1) * 100;
      const fx = (d) => (dir < 0 ? 100 - (P + d) : P + d);        // 撕裂口的 x（%）
      const ex = (i) => (dir < 0 ? 100 - (i / N) * 100 : (i / N) * 100); // 沿下緣的 x
      const frontPts = [`${fx(0)}% 0%`, `${fx(front[0])}% 33%`, `${fx(front[1])}% 66%`, `${fx(front[2])}% ${jag[Math.round(P / 2)]}%`];
      const edge = [];
      for (let i = Math.round((P / 100) * N); i >= 0; i--) edge.push(`${ex(i)}% ${jag[i]}%`);
      const far = dir < 0 ? "100%" : "0%", near = dir < 0 ? "0%" : "100%";
      torn.style.clipPath = `polygon(${far} 0%, ${frontPts.join(",")}, ${edge.join(",")})`;
      const edgeK = [];
      for (let i = Math.round((P / 100) * N); i <= N; i++) edgeK.push(`${ex(i)}% ${jag[i]}%`);
      keep.style.clipPath = `polygon(${frontPts.join(",")}, ${edgeK.join(",")}, ${near} 0%)`;
      mouth.style.clipPath = dir < 0 ? `inset(0 0 0 ${100 - P}%)` : `inset(0 ${100 - P}% 0 0)`;
      wrap.style.transformOrigin = `${fx(0)}% 100%`;
      const lift = Math.min(p, 1);
      wrap.style.transform = `translateY(${-lift * 14}px) rotate(${dir * (lift * 16 + (lift > 0 ? 2 : 0))}deg)`;
    }

    function bits(x, y, n) {
      burst(x, y, ["#f3e6c4", "#e8d6a8", "#c9a45a", "#ffffff"], n, 4, "paper");
    }

    function finish() {
      if (done) return;
      done = true;
      sfx.tearStop();
      sfx.rip();
      const t0 = performance.now(), p0 = p;
      const anim = (t) => {
        p = p0 + (1 - p0) * Math.min((t - t0) / 140, 1);
        draw();
        if (p < 1) return requestAnimationFrame(anim);
        const r = pack.getBoundingClientRect();
        bits(dir < 0 ? r.left : r.right, r.top + r.height * 0.1, 40);
        wrap.classList.add("flyoff");
        wrap.style.transform = `translate(${dir * 240}px, -300px) rotate(${dir * 70}deg)`;
        pack.classList.remove("grab");
        resolve();
      };
      requestAnimationFrame(anim);
    }

    pack.addEventListener("pointerdown", (e) => {
      if (done) return;
      down = true; moved = 0;
      lastX = e.clientX; lastT = e.timeStamp;
      pack.setPointerCapture(e.pointerId);
      pack.classList.remove("idle");
      pack.classList.add("grab");
      sfx.tearStart();
    });
    pack.addEventListener("pointermove", (e) => {
      if (!down || done) return;
      const dx = e.clientX - lastX, dt = Math.max(e.timeStamp - lastT, 1);
      lastX = e.clientX; lastT = e.timeStamp;
      moved += Math.abs(dx);
      if (!dir) {
        acc += dx;
        if (Math.abs(acc) < 6) return;
        dir = Math.sign(acc);
        pack.classList.add("tearing");
      }
      const w = pack.getBoundingClientRect().width;
      const step = (dx * dir) / w;
      if (step > 0) {
        p += step * 1.05;
        draw();
        sfx.tearLevel((Math.abs(dx) / dt) * 0.9);
        if (e.timeStamp - lastBit > 35) {
          lastBit = e.timeStamp;
          const r = pack.getBoundingClientRect();
          const x = r.left + (dir < 0 ? 1 - Math.min(p, 1) : Math.min(p, 1)) * r.width;
          bits(x, r.top + r.height * 0.12, 3);
        }
        if (p >= 0.9) finish();
      } else {
        sfx.tearLevel(0);
      }
    });
    const up = () => {
      if (!down) return;
      down = false;
      sfx.tearStop();
      pack.classList.remove("grab");
      if (moved < 8 && !done) {  // 只點一下：提示要用滑的
        guide.classList.remove("nudge");
        void guide.offsetWidth;
        guide.classList.add("nudge");
        pack.classList.add("idle");
      }
    };
    pack.addEventListener("pointerup", up);
    pack.addEventListener("pointercancel", up);
  });
}
function centerOf(el) {
  const r = el.getBoundingClientRect();
  return [r.left + r.width / 2, r.top + r.height / 2, r];
}

async function revealEffects(overlay, el, card, rarity) {
  const [x, y, r] = centerOf(el);
  if (rarity === "LEGEND") {
    overlay.classList.add("legend", "quake");
    burst(x, y, ["#fff3b0", "#f2c94c", "#ffd66b", "#fff"], 220, 20);
    await wait(250);
    burst(x, r.top, ["#f2c94c", "#fff"], 120, 14);
    setTimeout(() => overlay.classList.remove("quake"), 600);
  } else if (rarity === "RARE") {
    burst(x, y, ["#ffffff", "#bcd0ff", "#ffc4ec", "#c4fff1"], 140, 15);
  } else {
    burst(x, y, [card.primary, card.secondary, "#f3ead6"], 60, 10, "paper");
  }
}

// 主流程：逐包開，或按「全部翻開」直接看結果牆
export async function playOpening(results, { onDownload } = {}) {
  const overlay = $("#opening"), stage = $("#stage"), ui = $("#openUi");
  overlay.classList.remove("hidden", "legend");
  let i = 0;
  for (; i < results.length; i++) {
    const { card, inst, isNew } = results[i];
    const rest = results.length - i;
    stage.innerHTML = ""; ui.innerHTML = "";
    overlay.classList.remove("legend");

    // 1. 卡包：滑過去撕開
    const pack = packEl();
    stage.append(pack);
    const allBtn = button(`全部翻開（剩 ${rest} 包）`, "btn ghost");
    const hint = document.createElement("div");
    hint.className = "hint";
    hint.textContent = results.length > 1 ? `第 ${i + 1} / ${results.length} 包` : "";
    const row = document.createElement("div"); row.className = "row";
    if (rest > 1) row.append(allBtn);
    ui.append(hint, row);
    const torn = tearPack(pack).then(() => "torn");
    if ((await Promise.race([torn, choose({ all: allBtn })])) === "all") break;
    ui.innerHTML = "";

    // 2. 卡片從開口滑出來，卡包掉下去
    const { el, ready } = makeCard3d(card, inst, { toggle: true });
    el.classList.add("emerge", `glow-${inst.rarity}`);
    el.style.zIndex = 1;
    stage.append(el);
    el.addEventListener("animationend", (e) => { if (e.animationName === "emerge") el.classList.remove("emerge"); });
    await wait(650);
    pack.classList.add("drop");
    await wait(700);
    pack.remove();

    // 3. 發光預告
    if (inst.rarity === "LEGEND") { overlay.classList.add("quake"); setTimeout(() => overlay.classList.remove("quake"), 600); }
    el.classList.add("waiting");
    const tap = document.createElement("div"); tap.className = "tap-hint"; tap.textContent = "點卡片翻開";
    ui.append(tap);
    await ready;
    await choose({ card: el });
    ui.innerHTML = "";

    // 4. 翻牌＋特效
    el.classList.remove("waiting");
    el.classList.add("flipped");
    sfx.reveal(inst.rarity);
    await wait(320);
    el.classList.remove(`glow-${inst.rarity}`);
    await revealEffects(overlay, el, card, inst.rarity);
    await wait(500);
    el.classList.add("live");

    const title = document.createElement("div");
    title.className = "reveal-title";
    title.innerHTML = `${card.name} <span class="r-${inst.rarity}">${MARK[inst.rarity]}</span>` +
      (isNew ? '<span class="badge-new">NEW</span>' : "");
    const sub = document.createElement("div");
    sub.className = "hint";
    sub.textContent = `No.${String(inst.serial).padStart(4, "0")} · ${card.team} ${card.pos} · ${SKY[inst.sky]}` +
      (card.art.length ? "" : " · 插畫繪製中");
    const r2 = document.createElement("div"); r2.className = "row";
    const dl = button("下載這張", "btn ghost");
    const next = button(rest > 1 ? "下一包" : "完成");
    const all2 = button(`全部翻開（剩 ${rest - 1} 包）`, "btn ghost");
    r2.append(dl, next);
    if (rest > 1) r2.append(all2);
    ui.append(title, sub, r2);
    dl.addEventListener("click", () => onDownload?.(card, inst, el.dataset.role));
    const act = await choose({ next, all: all2 });
    if (act === "all") { i++; break; }
  }

  // 結果牆（按了「全部翻開」才會有剩下的）
  const remaining = results.slice(i);
  if (remaining.length) {
    stage.innerHTML = ""; ui.innerHTML = "";
    overlay.classList.remove("legend");
    const wall = document.createElement("div");
    wall.className = "results";
    stage.append(wall);
    const items = remaining.map(({ card, inst, isNew }) => {
      const cell = document.createElement("div"); cell.className = "cell";
      const { el, ready } = makeCard3d(card, inst, { scale: 0.5, toggle: true });
      el.classList.add(`glow-${inst.rarity}`);
      const tag = document.createElement("div"); tag.className = "tag";
      tag.innerHTML = `${card.name}${isNew ? ' <span class="badge-new">NEW</span>' : ""}`;
      cell.append(el, tag);
      wall.append(cell);
      el.addEventListener("click", () => onDownload?.(card, inst, el.dataset.role));
      el.title = "點一下下載這張";
      return { el, ready, card, inst };
    });
    await Promise.all(items.map((it) => it.ready));
    for (const it of items) {
      await wait(it.inst.rarity === "COMMON" ? 140 : 420);
      it.el.classList.remove(`glow-${it.inst.rarity}`);
      it.el.classList.add("flipped", "live");
      if (it.inst.rarity !== "COMMON") {
        const [x, y] = centerOf(it.el);
        burst(x, y, it.inst.rarity === "LEGEND" ? ["#f2c94c", "#fff3b0"] : ["#fff", "#bcd0ff", "#ffc4ec"],
          it.inst.rarity === "LEGEND" ? 120 : 50, it.inst.rarity === "LEGEND" ? 14 : 9);
      }
    }
    const counts = { COMMON: 0, RARE: 0, LEGEND: 0 };
    remaining.forEach((r) => counts[r.inst.rarity]++);
    const sum = document.createElement("div"); sum.className = "hint";
    sum.textContent = `${remaining.length} 張：COMMON ${counts.COMMON} · RARE ${counts.RARE} · LEGEND ${counts.LEGEND}（點卡片可下載）`;
    const done = button("完成");
    ui.append(sum, done);
    await choose({ done });
  }
  overlay.classList.add("hidden");
  overlay.classList.remove("legend");
  stage.innerHTML = ""; ui.innerHTML = "";
}
