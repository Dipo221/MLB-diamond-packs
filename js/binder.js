// 卡冊（GAME_DESIGN.md §4.8）：3×3 九宮格、很多頁、每一頁自己選樣式（A 皮革活頁夾／B 米色剪貼簿／C 深色展示框）
import { app } from "./app.js";
import { renderCard } from "./card.js";
import { dexThumb, openDetail } from "./dex.js";
import { RANK, TIER, newPage, save } from "./store.js";
import { TEAM_ORDER, zh } from "./teams.js";
import { $, modal, confirmBox, toast, shortName } from "./ui.js";

export const STYLES = { A: "皮革活頁夾", B: "米色剪貼簿", C: "深色展示框" };
let at = 0, editing = false, picked = -1;   // 目前第幾頁、編輯模式、編輯時選中要移動的格子

const pages = () => app.state.binder;
const instOf = (serial) => app.state.cards.find((c) => c.serial === serial);
const plateName = (card) => card.name.replace(/ (Jr\.|Sr\.|II|III)$/, "").split(" ").slice(-1)[0].toUpperCase();
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

export function initBinder() {
  const root = $("#view-binder");
  root.addEventListener("click", onClick);
  root.addEventListener("change", (e) => {
    if (e.target.id === "bdTitle") { pages()[at].t = e.target.value.trim().slice(0, 20) || "我的卡冊"; save(app.state); }
  });
  // 手機左右滑換頁（編輯模式不滑，避免跟點選衝突）
  let x0 = null, y0 = 0;
  root.addEventListener("touchstart", (e) => { if (!editing && e.target.closest(".bd-page")) { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; } }, { passive: true });
  root.addEventListener("touchend", (e) => {
    if (x0 === null) return;
    const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0;
    x0 = null;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) go(dx < 0 ? 1 : -1);
  }, { passive: true });
}

function go(d) {
  const n = Math.min(Math.max(at + d, 0), pages().length - 1);
  if (n === at) return;
  at = n; picked = -1;
  renderBinder();
}

export function renderBinder() {
  const P = pages();
  at = Math.min(at, P.length - 1);
  const pg = P[at];
  // 卡被賣掉、或存檔裡有不存在的流水號：清成空格
  pg.c = pg.c.map((x) => (x && instOf(x) ? x : 0));
  const root = $("#view-binder");
  root.className = `view active bd-${pg.s}${editing ? " editing" : ""}`;
  const slot = (serial, i) => {
    const inst = serial && instOf(serial), card = inst && app.byId.get(inst.pid);
    const sel = i === picked ? " picked" : "";
    if (!card) {
      const inner = `<div class="bd-slot empty${sel}" data-i="${i}"><span>＋</span></div>`;
      return pg.s === "C" ? `<div class="bd-cell e">${inner}<div class="bd-plate">—</div></div>` : inner;
    }
    const corners = pg.s === "B" ? '<i class="cn c1"></i><i class="cn c2"></i><i class="cn c3"></i><i class="cn c4"></i>' : "";
    const inner = `<div class="bd-slot${sel}" data-i="${i}" data-serial="${serial}">${corners}
      ${editing ? `<button class="bd-x" data-x="${i}" aria-label="拿掉">✕</button>` : ""}</div>`;
    return pg.s === "C" ? `<div class="bd-cell">${inner}<div class="bd-plate">${esc(plateName(card))}</div></div>` : inner;
  };
  const title = editing ? `<input id="bdTitle" maxlength="20" value="${esc(pg.t)}" aria-label="這一頁的標題">` : `<span>${esc(pg.t)}</span>`;
  root.innerHTML = `<div class="bd-top">
      <button class="btn ghost small" data-act="back">◀ 圖鑑</button>
      <span class="bd-sp"></span>
      <button class="btn ghost small ${editing ? "on" : ""}" data-act="edit">${editing ? "✓ 完成" : "✎ 編輯"}</button>
      <button class="btn ghost small" data-act="dl">⬇ 下載</button></div>
    <div class="bd-styles">${Object.entries(STYLES).map(([k, v]) => `<button data-style="${k}" class="${pg.s === k ? "on" : ""}">${v}</button>`).join("")}</div>
    <div class="bd-page">
      ${pg.s === "A" ? '<div class="bd-rings"><i></i><i></i><i></i><i></i></div>' : ""}
      <div class="bd-title">${title}${pg.s === "B" ? `<small>第 ${at + 1} 頁</small>` : ""}</div>
      <div class="bd-grid">${pg.c.map(slot).join("")}</div>
    </div>
    ${editing ? `<p class="hint bd-tip">${picked >= 0 ? "再點一格，就把這張卡移過去（跟那一格交換）" : "點空格放卡；點一張卡再點另一格可以換位置"}</p>` : ""}
    <div class="bd-nav">
      <button class="btn ghost small" data-act="prev" ${at ? "" : "disabled"}>◀</button>
      <span>${at + 1} / ${P.length}</span>
      <button class="btn ghost small" data-act="next" ${at < P.length - 1 ? "" : "disabled"}>▶</button>
      <button class="btn ghost small" data-act="add">＋ 新增一頁</button>
      ${editing ? '<button class="btn ghost small danger-txt" data-act="del">刪除這一頁</button>' : ""}
    </div>`;
  for (const el of root.querySelectorAll(".bd-slot[data-serial]")) {
    const inst = instOf(+el.dataset.serial), card = app.byId.get(inst.pid);
    dexThumb(card, inst, "B").then((cv) => {
      const copy = document.createElement("canvas");
      copy.width = cv.width; copy.height = cv.height;
      copy.getContext("2d").drawImage(cv, 0, 0);
      el.prepend(copy);
    });
  }
}

async function onClick(e) {
  const P = pages(), pg = P[at];
  const t = e.target;
  const act = t.closest("[data-act]")?.dataset.act;
  if (t.closest("[data-style]")) {
    pg.s = t.closest("[data-style]").dataset.style;
    save(app.state);
    return renderBinder();
  }
  if (t.closest("[data-x]")) {
    pg.c[+t.closest("[data-x]").dataset.x] = 0;
    picked = -1;
    save(app.state);
    return renderBinder();
  }
  if (act === "back") { editing = false; picked = -1; return app.show("dex"); }
  if (act === "edit") { editing = !editing; picked = -1; return renderBinder(); }
  if (act === "prev") return go(-1);
  if (act === "next") return go(1);
  if (act === "add") {
    P.splice(at + 1, 0, newPage(`我的卡冊 ${P.length + 1}`));
    at++; picked = -1;
    save(app.state);
    return renderBinder();
  }
  if (act === "del") {
    const n = pg.c.filter(Boolean).length;
    if (n && !(await confirmBox("刪除這一頁？", `<p>「${esc(pg.t)}」裡的 ${n} 張卡會拿出卡冊（卡片還在你的收藏裡）。</p>`, "刪除", true))) return;
    P.splice(at, 1);
    if (!P.length) P.push(newPage());
    at = Math.max(0, at - 1);
    save(app.state);
    return renderBinder();
  }
  if (act === "dl") return downloadPage(pg, at);
  const slotEl = t.closest(".bd-slot");
  if (!slotEl) return;
  const i = +slotEl.dataset.i;
  if (editing) {
    if (picked >= 0) {   // 交換（可以移到空格）
      if (picked !== i) [pg.c[picked], pg.c[i]] = [pg.c[i], pg.c[picked]];
      picked = -1;
      save(app.state);
      return renderBinder();
    }
    if (pg.c[i]) { picked = i; return renderBinder(); }
    return pickCard(i);
  }
  if (!pg.c[i]) return pickCard(i);
  const inst = instOf(pg.c[i]), card = app.byId.get(inst.pid);
  openDetail(card, app.state.cards.filter((c) => c.pid === card.id), inst);
}

// 挑一張卡放進第 i 格：只列還沒放進卡冊的卡
function pickCard(i) {
  const { state, byId } = app;
  const used = new Set(pages().flatMap((p) => p.c).filter(Boolean));
  const free = state.cards.filter((c) => !used.has(c.serial) && byId.has(c.pid));
  if (!free.length) {
    toast(state.cards.length ? "你的卡都已經放進卡冊了" : "還沒有卡，先去卡店開包吧");
    return;
  }
  const teams = TEAM_ORDER.filter((a) => free.some((c) => byId.get(c.pid).team === a));
  const m = modal(`<h3>放一張卡</h3>
    <div class="bd-pick-bar"><select id="bdTeam"><option value="">全部球隊</option>${teams.map((a) => `<option value="${a}">${zh(a)}</option>`).join("")}</select>
      <span class="hint" id="bdN"></span></div>
    <div class="bd-pick" id="bdPick"></div>
    <div class="sticky-act"><button class="btn ghost" id="no">取消</button></div>`, "bd-pick-box");
  m.el.querySelector("#no").onclick = m.close;
  const grid = m.el.querySelector("#bdPick");
  // 縮圖捲到才畫，卡很多也不會卡
  const io = new IntersectionObserver((ents) => {
    for (const en of ents) {
      if (!en.isIntersecting) continue;
      io.unobserve(en.target);
      const inst = state.cards.find((c) => c.serial === +en.target.dataset.serial);
      dexThumb(byId.get(inst.pid), inst, "B").then((cv) => {
        const copy = document.createElement("canvas");
        copy.width = cv.width; copy.height = cv.height;
        copy.getContext("2d").drawImage(cv, 0, 0);
        en.target.prepend(copy);
      });
    }
  }, { root: m.el.querySelector(".modal-box"), rootMargin: "200px" });
  const draw = () => {
    const team = m.el.querySelector("#bdTeam").value;
    const list = free.filter((c) => !team || byId.get(c.pid).team === team)
      .sort((a, b) => RANK[b.rarity] - RANK[a.rarity] || b.serial - a.serial);
    m.el.querySelector("#bdN").textContent = `${list.length} 張`;
    grid.innerHTML = list.map((c) => `<button class="bd-pk" data-serial="${c.serial}">
      <small class="r-${c.rarity}">${shortName(byId.get(c.pid).name)} · ${TIER[c.rarity].zh}</small></button>`).join("");
    grid.querySelectorAll(".bd-pk").forEach((b) => io.observe(b));
  };
  m.el.querySelector("#bdTeam").addEventListener("change", draw);
  grid.addEventListener("click", (e) => {
    const b = e.target.closest(".bd-pk");
    if (!b) return;
    pages()[at].c[i] = +b.dataset.serial;
    save(state);
    io.disconnect();
    m.close();
    renderBinder();
  });
  draw();
}

// ── 下載整頁（§4.8）：照這一頁的樣式畫成一張 PNG ──
const CW = 375, CH = 525;   // 一張卡（原尺寸的一半）
function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}
async function downloadPage(pg, idx) {
  toast("正在產生圖片…", 1200);
  const s = pg.s, gap = s === "A" ? 26 : s === "B" ? 40 : 34, pad = s === "A" ? 70 : 60;
  const plateH = s === "C" ? 54 : 0, titleH = 130;
  const left = s === "A" ? pad + 50 : pad;
  const W = left + pad + CW * 3 + gap * 2 + (s === "A" ? 36 : 0);
  const H = titleH + pad + (CH + plateH) * 3 + gap * 2 + pad + 40;
  const cv = document.createElement("canvas");
  cv.width = W; cv.height = H;
  const ctx = cv.getContext("2d");
  const cards = await Promise.all(pg.c.map((x) => {
    const inst = x && instOf(x);
    return inst ? renderCard(app.byId.get(inst.pid), inst, 0.5).then((c) => ({ c, inst })) : null;
  }));

  // 底色
  if (s === "A") {
    const g = ctx.createRadialGradient(W * 0.3, H * 0.2, 50, W * 0.5, H * 0.5, W);
    g.addColorStop(0, "#6b4329"); g.addColorStop(1, "#3a2213");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  } else if (s === "B") {
    ctx.fillStyle = "#efe3c6"; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "rgba(120,90,50,.09)";
    for (let y = 0; y < H; y += 12) for (let x = (y / 12) % 2 ? 6 : 0; x < W; x += 12) ctx.fillRect(x, y, 2, 2);
  } else {
    const g = ctx.createRadialGradient(W / 2, 0, 50, W / 2, H * 0.4, H);
    g.addColorStop(0, "#2c3550"); g.addColorStop(1, "#0d1018");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }
  // 標題
  ctx.textAlign = "center";
  ctx.fillStyle = s === "A" ? "#f3e3c9" : s === "B" ? "#6b2e1e" : "#f2c94c";
  ctx.font = `64px "Alfa Slab One", "Noto Sans CJK TC", "Noto Sans TC", sans-serif`;
  ctx.save();
  ctx.translate(W / 2, titleH - 30);
  if (s === "B") ctx.rotate(-0.025);
  ctx.fillText(pg.t, 0, 0);
  ctx.restore();
  // A：白色卡頁和活頁環
  const gx = left, gy = titleH + pad / 2;
  if (s === "A") {
    ctx.fillStyle = "rgba(240,243,247,.93)";
    rr(ctx, gx - 24, gy - 24, CW * 3 + gap * 2 + 48, CH * 3 + gap * 2 + 48, 14); ctx.fill();
    for (let k = 0; k < 4; k++) {
      const y = gy + (CH * 3 + gap * 2) * (k + 0.5) / 4;
      const g = ctx.createLinearGradient(0, y - 14, 0, y + 14);
      g.addColorStop(0, "#f4f4f4"); g.addColorStop(0.6, "#9a9a9a"); g.addColorStop(1, "#ddd");
      ctx.fillStyle = g; rr(ctx, gx - 80, y - 14, 76, 28, 14); ctx.fill();
    }
  }
  for (let i = 0; i < 9; i++) {
    const x = gx + (i % 3) * (CW + gap), y = gy + Math.floor(i / 3) * (CH + plateH + gap);
    const it = cards[i];
    ctx.save();
    if (s === "B" && it) {
      ctx.translate(x + CW / 2, y + CH / 2);
      ctx.rotate([-0.028, 0.017, -0.01][i % 3]);
      ctx.translate(-x - CW / 2, -y - CH / 2);
    }
    if (s === "A") {   // 卡套
      ctx.fillStyle = "rgba(200,210,222,.5)"; rr(ctx, x - 10, y - 10, CW + 20, CH + 20, 8); ctx.fill();
      ctx.strokeStyle = "rgba(120,135,150,.6)"; ctx.lineWidth = 2; ctx.stroke();
    }
    if (s === "C") {   // 凹框
      ctx.fillStyle = "#07090d"; rr(ctx, x - 10, y - 10, CW + 20, CH + 20, 12); ctx.fill();
      ctx.strokeStyle = "#3a4458"; ctx.lineWidth = 2; ctx.stroke();
    }
    if (it) {
      if (s !== "C") { ctx.shadowColor = "rgba(40,25,10,.4)"; ctx.shadowBlur = 14; ctx.shadowOffsetY = 6; }
      ctx.drawImage(it.c, x, y, CW, CH);
      ctx.shadowColor = "transparent";
    } else {
      ctx.strokeStyle = s === "B" ? "rgba(107,46,30,.35)" : s === "A" ? "rgba(120,135,150,.6)" : "#2c3440";
      ctx.setLineDash([14, 10]); ctx.lineWidth = 3;
      rr(ctx, x + 6, y + 6, CW - 12, CH - 12, 10); ctx.stroke();
      ctx.setLineDash([]);
    }
    if (s === "A") {   // 卡套反光、上緣
      const g = ctx.createLinearGradient(x, y, x + CW, y + CH);
      g.addColorStop(0.3, "rgba(255,255,255,0)"); g.addColorStop(0.38, "rgba(255,255,255,.45)"); g.addColorStop(0.46, "rgba(255,255,255,0)");
      ctx.fillStyle = g; ctx.fillRect(x - 10, y - 10, CW + 20, CH + 20);
      ctx.fillStyle = "rgba(255,255,255,.45)"; ctx.fillRect(x - 10, y - 10, CW + 20, 18);
    }
    if (s === "B" && it) {   // 相角
      ctx.fillStyle = "#1d1a17";
      const k = 56, o = 8;
      for (const [cx, cy, dx, dy] of [[x - o, y - o, 1, 1], [x + CW + o, y - o, -1, 1], [x - o, y + CH + o, 1, -1], [x + CW + o, y + CH + o, -1, -1]]) {
        ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + dx * k, cy); ctx.lineTo(cx, cy + dy * k); ctx.closePath(); ctx.fill();
      }
    }
    if (s === "C") {   // 打光、名牌
      const g = ctx.createRadialGradient(x + CW / 2, y - 40, 10, x + CW / 2, y, CH);
      g.addColorStop(0, "rgba(255,240,200,.18)"); g.addColorStop(1, "rgba(255,240,200,0)");
      ctx.fillStyle = g; ctx.fillRect(x - 10, y - 10, CW + 20, CH + 20);
      const name = it ? plateName(app.byId.get(it.inst.pid)) : "—";
      ctx.font = `26px "Oswald", sans-serif`;
      const tw = Math.min(CW, ctx.measureText(name).width + 40);
      const pg2 = ctx.createLinearGradient(0, y + CH + 18, 0, y + CH + 52);
      pg2.addColorStop(0, it ? "#e8c766" : "#222a38"); pg2.addColorStop(1, it ? "#a8822a" : "#222a38");
      ctx.fillStyle = pg2; rr(ctx, x + CW / 2 - tw / 2, y + CH + 18, tw, 34, 4); ctx.fill();
      ctx.fillStyle = it ? "#2b1d05" : "#4a556b"; ctx.textAlign = "center";
      ctx.fillText(name, x + CW / 2, y + CH + 45, CW - 20);
    }
    ctx.restore();
  }
  ctx.textAlign = "right";
  ctx.font = `22px "Oswald", sans-serif`;
  ctx.fillStyle = s === "B" ? "rgba(107,46,30,.6)" : "rgba(255,255,255,.4)";
  ctx.fillText(`MLB DIAMOND PACKS · PAGE ${idx + 1}`, W - pad, H - 30);

  const blob = await new Promise((r) => cv.toBlob(r, "image/png"));
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `binder-${pg.t.replace(/[\\/:*?"<>|\s]+/g, "_")}-p${idx + 1}.png`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
