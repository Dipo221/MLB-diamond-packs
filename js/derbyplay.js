// 全壘打大賽的打擊畫面（GAME_DESIGN.md §12.1）：捕手視角，canvas 畫球場、投手（或發球機）、球、打者。
// 點螢幕任何地方揮棒（pointerdown 那一刻算，不等放開）；電腦也可以按空白鍵。
import { app } from "./app.js";
import { addCoins, save } from "./store.js";
import * as R from "./derbyrules.js";
import * as sfx from "./sfx.js";
import { confirmBox, coinIcon, shortName } from "./ui.js";

const now = () => performance.now();
const rnd = Math.random;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const lerp = (a, b, t) => a + (b - a) * t;
const easeOut = (t) => 1 - (1 - t) ** 3;

const CALL = {
  hr: "全壘打！", fly: "深遠飛球，接殺出局", foul: "界外球，出局", ground: "滾地球，出局", miss: "揮空，出局",
  chase: "追打壞球，出局", looking: "好球沒揮，出局", ball: "壞球，不算",
};
const SHOW = { hr: 2300, fly: 1800, ball: 950 };   // 結果停留多久（其他 1250）
const CONTACT = new Set(["hr", "fly", "foul", "ground", "chase"]);
// 全壘打的光尾（LEGEND 以上）和煙火顏色
const TRAIL = { LEGEND: "242,201,76", EMERALD: "95,240,164", BLACKGOLD: "246,215,122", ONEOFONE: "rainbow" };
const FIRE = {
  COMMON: ["#fff4d6", "#ffd66b"], RARE: ["#dfe8ff", "#9fb8ff", "#ffffff"], LEGEND: ["#f2c94c", "#fff1b0", "#e8a417"],
  EMERALD: ["#5ff0a4", "#c8ffe2", "#2fbf7a"], BLACKGOLD: ["#f6d77a", "#ffffff", "#b8902a"], ONEOFONE: ["#ff8fe0", "#8fd3ff", "#fff08f", "#9fffb0"],
};

function shade(hex, f) {   // f<0 變暗、f>0 變亮
  const n = parseInt(hex.slice(1), 16), ch = [n >> 16, (n >> 8) & 255, n & 255];
  return `rgb(${ch.map((c) => Math.round(f < 0 ? c * (1 + f) : c + (255 - c) * f)).join(",")})`;
}
const hands = (card) => (card?.bt || "R/R").split("/");
// 打者用哪一邊打：左右開弓就站在投手的另一邊（發球機當右投）
function batSide(bCard, pCard) {
  const b = hands(bCard)[0];
  if (b !== "S") return b === "L" ? "L" : "R";
  return (pCard ? hands(pCard)[1] : "R") === "L" ? "R" : "L";
}

/**
 * 開一局。o：{ bCard, bInst, pCard, pInst, practice（true＝練習 3 球）, thenGame（練習完直接正式開始）, onClose(action) }
 * onClose 的 action："again" 再來一局、"change" 換卡、"leave" 離開、"game" 練習完要正式開始
 */
export function playDerby(o) {
  const { state } = app;
  const b = R.batterRating(o.bCard);
  const p = o.pCard ? R.pitcherRating(o.pCard) : null;
  const mult = R.multOf(o.bInst.rarity, o.pInst?.rarity);
  const side = batSide(o.bCard, o.pCard);                 // 打者站哪邊
  const throwH = o.pCard ? hands(o.pCard)[1] : null;      // 投手哪隻手投；null＝發球機
  const tc = o.bCard.primary, pc1 = o.pCard?.primary || "#7d8794", pc2 = o.pCard?.secondary || "#c9d1db";

  const el = document.createElement("div");
  el.className = "overlay dby-play";
  el.innerHTML = `<canvas></canvas>
    <div class="dby-hud">
      <button class="dby-x" aria-label="結束">✕</button>
      <div class="dby-who"><b>${shortName(o.bCard.name)}</b><small>${o.pCard ? `投手 ${shortName(o.pCard.name)}` : "發球機"}</small></div>
      <div class="dby-score"><span class="dby-hr"><b>0</b><small>全壘打</small></span>
        <span class="dby-coin">${coinIcon(16)}<b>0</b><small>×${mult}</small></span></div>
    </div>
    <div class="dby-outs"></div>
    <div class="dby-call"><b></b><small></small></div>
    <div class="dby-tip"></div>
    <div class="dby-end hidden"></div>`;
  document.body.append(el);
  const cv = el.querySelector("canvas"), ctx = cv.getContext("2d");
  const $ = (s) => el.querySelector(s);

  // ── 畫面配置 ──
  let W, H, dpr, sw, cx, hy, wallB, my, py, D, zw, zh, zcY, rb, bg;
  const sz = (z) => 1 / (1 + Math.max(z, -0.3) * D);
  const yG = (z) => hy + (py - hy) * sz(z);
  const proj = (X, Y, z) => { const s = sz(z); return [cx + X * s, yG(z) - Y * s, s]; };
  function layout() {
    W = el.clientWidth; H = el.clientHeight;
    dpr = Math.min(2, devicePixelRatio || 1);
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    sw = Math.min(W, H * 0.75);
    cx = W / 2; hy = H * 0.36; wallB = H * 0.4; my = H * 0.535; py = H * 0.93;
    D = (py - hy) / (my - hy) - 1;
    zw = sw * 0.3; zh = sw * 0.34; zcY = H * 0.735;
    rb = zw * 0.085;
    bg = drawBackground();
  }

  // ── 背景（只在大小改變時畫一次）──
  function drawBackground() {
    const c = document.createElement("canvas");
    c.width = cv.width; c.height = cv.height;
    const g = c.getContext("2d");
    g.scale(dpr, dpr);
    // 夜空
    let gr = g.createLinearGradient(0, 0, 0, hy);
    gr.addColorStop(0, "#050b18"); gr.addColorStop(1, "#18305a");
    g.fillStyle = gr; g.fillRect(0, 0, W, hy);
    for (let i = 0; i < 40; i++) {
      g.fillStyle = `rgba(255,255,255,${0.2 + rnd() * 0.5})`;
      g.fillRect(rnd() * W, rnd() * hy * 0.5, 1.2, 1.2);
    }
    // 燈架
    for (const x of [W * 0.1, W * 0.9]) {
      const ly = hy - H * 0.27;
      const glow = g.createRadialGradient(x, ly, 0, x, ly, sw * 0.32);
      glow.addColorStop(0, "rgba(255,248,220,.55)"); glow.addColorStop(1, "rgba(255,248,220,0)");
      g.fillStyle = glow; g.fillRect(x - sw * 0.32, ly - sw * 0.32, sw * 0.64, sw * 0.64);
      g.fillStyle = "#2a3346"; g.fillRect(x - 1.5, ly, 3, hy - ly);
      g.fillStyle = "#fffbe8";
      for (let r = 0; r < 3; r++) for (let k = 0; k < 5; k++) g.fillRect(x - sw * 0.05 + k * sw * 0.022, ly - sw * 0.03 + r * sw * 0.014, sw * 0.016, sw * 0.009);
    }
    // 看台＋觀眾
    const st = hy - H * 0.13;
    gr = g.createLinearGradient(0, st, 0, hy);
    gr.addColorStop(0, "#151c2b"); gr.addColorStop(1, "#253047");
    g.fillStyle = gr; g.fillRect(0, st, W, hy - st);
    for (let i = 0; i < W * 1.6; i++) {
      g.fillStyle = `hsla(${rnd() * 360},40%,${50 + rnd() * 30}%,${0.15 + rnd() * 0.25})`;
      g.fillRect(rnd() * W, st + rnd() * (hy - st), 2, 2);
    }
    for (let y = st + 6; y < hy; y += 7) { g.fillStyle = "rgba(0,0,0,.18)"; g.fillRect(0, y, W, 1); }
    // 外野牆
    g.fillStyle = "#1d4a33"; g.fillRect(0, hy, W, wallB - hy);
    g.fillStyle = "#e8c547"; g.fillRect(0, hy, W, 2);
    g.fillStyle = "rgba(0,0,0,.25)"; g.fillRect(0, wallB - 3, W, 3);
    // 草地（割草條紋往遠處收）
    gr = g.createLinearGradient(0, wallB, 0, H);
    gr.addColorStop(0, "#2b6438"); gr.addColorStop(1, "#3f8d4b");
    g.fillStyle = gr; g.fillRect(0, wallB, W, H - wallB);
    for (let k = -8; k <= 8; k += 2) {
      g.fillStyle = "rgba(255,255,255,.045)";
      g.beginPath();
      g.moveTo(cx + k * sw * 0.045, wallB); g.lineTo(cx + (k + 1) * sw * 0.045, wallB);
      g.lineTo(cx + (k + 1) * sw * 0.42, H); g.lineTo(cx + k * sw * 0.42, H);
      g.fill();
    }
    // 內野紅土：壘包後面的弧＋內野草皮的菱形
    const b1 = [cx + sw * 0.5, yG(1.05)], b2 = [cx, yG(2.1)], b3 = [cx - sw * 0.5, yG(1.05)], home = [cx, py];
    g.fillStyle = "#a8683d";
    g.beginPath();
    g.moveTo(cx - sw * 1.1, H);
    g.lineTo(cx - sw * 0.68, yG(1.05) + H * 0.01);
    g.quadraticCurveTo(cx, yG(3.4) - H * 0.02, cx + sw * 0.68, yG(1.05) + H * 0.01);
    g.lineTo(cx + sw * 1.1, H);
    g.fill();
    g.fillStyle = "#3a8a47";
    g.beginPath();
    g.moveTo(home[0], home[1] - H * 0.05); g.lineTo(b1[0] - sw * 0.07, b1[1]); g.lineTo(b2[0], b2[1] + H * 0.012); g.lineTo(b3[0] + sw * 0.07, b3[1]);
    g.closePath(); g.fill();
    // 邊線
    g.strokeStyle = "rgba(255,255,255,.75)"; g.lineWidth = 2;
    g.beginPath();
    g.moveTo(cx - zw * 0.5, py - 2); g.lineTo(cx - sw * 1.6, wallB);
    g.moveTo(cx + zw * 0.5, py - 2); g.lineTo(cx + sw * 1.6, wallB);
    g.stroke();
    // 壘包
    g.fillStyle = "#f4f1e8";
    for (const [x, y] of [b1, b2, b3]) {
      const s = sw * 0.02;
      g.beginPath(); g.moveTo(x, y - s * 0.45); g.lineTo(x + s, y); g.lineTo(x, y + s * 0.45); g.lineTo(x - s, y); g.fill();
    }
    // 投手丘
    g.fillStyle = "#b5734a";
    g.beginPath(); g.ellipse(cx, my, sw * 0.11, H * 0.022, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#f4f1e8"; g.fillRect(cx - sw * 0.02, my - 2, sw * 0.04, 3);
    // 本壘附近的紅土、打擊區、本壘板
    g.fillStyle = "#a8683d";
    g.beginPath(); g.ellipse(cx, py, sw * 0.42, H * 0.075, 0, 0, Math.PI * 2); g.fill();
    g.strokeStyle = "rgba(255,255,255,.6)"; g.lineWidth = 1.5;
    for (const s of [-1, 1]) g.strokeRect(cx + s * zw * 0.62 - (s < 0 ? zw * 0.6 : 0), py - H * 0.035, zw * 0.6, H * 0.06);
    g.fillStyle = "#f7f5ee";
    g.beginPath();
    g.moveTo(cx - zw * 0.5, py - H * 0.012); g.lineTo(cx + zw * 0.5, py - H * 0.012); g.lineTo(cx + zw * 0.5, py);
    g.lineTo(cx, py + H * 0.014); g.lineTo(cx - zw * 0.5, py); g.closePath(); g.fill();
    // 四周壓暗
    gr = g.createRadialGradient(cx, H * 0.6, H * 0.3, cx, H * 0.6, H * 0.9);
    gr.addColorStop(0, "rgba(0,0,0,0)"); gr.addColorStop(1, "rgba(0,0,0,.45)");
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    return c;
  }

  // ── 投手（正面）或發球機 ──
  // k：0～1 投球動作（1＝放球），f：放球後的跟進 0～1
  function drawPitcher(k, f) {
    const h = Math.min(H * 0.17, sw * 0.36), x0 = cx, y0 = my;
    if (!throwH) {   // 發球機
      const w = sw * 0.1;
      ctx.strokeStyle = "#5b6472"; ctx.lineWidth = 3; ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(x0, y0 - h * 0.25); ctx.lineTo(x0 - w * 0.6, y0);
      ctx.moveTo(x0, y0 - h * 0.25); ctx.lineTo(x0 + w * 0.6, y0);
      ctx.moveTo(x0, y0 - h * 0.25); ctx.lineTo(x0, y0 + 2);
      ctx.stroke();
      ctx.fillStyle = "#8a94a3"; ctx.beginPath(); ctx.roundRect(x0 - w / 2, y0 - h * 0.5, w, h * 0.27, 4); ctx.fill();
      ctx.fillStyle = "#1a1f27"; ctx.beginPath(); ctx.arc(x0, y0 - h * 0.37, w * 0.17, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#c9d1db"; ctx.lineWidth = 2;
      const a = now() / 60;
      ctx.beginPath(); ctx.arc(x0, y0 - h * 0.37, w * 0.13, a, a + 4); ctx.stroke();
      ctx.fillStyle = k >= 0.97 || f > 0 ? "#5ff0a4" : "#5a2b2b";
      ctx.beginPath(); ctx.arc(x0 + w * 0.36, y0 - h * 0.45, 2.5, 0, Math.PI * 2); ctx.fill();
      return;
    }
    const s = throwH === "R" ? -1 : 1;   // 投球手在畫面哪一邊（右投在左邊）
    const arm = shade(pc1, -0.3);
    const P = (dx, dy) => [x0 + dx * h, y0 + dy * h];
    const line = (pts, w, col) => {
      ctx.strokeStyle = col; ctx.lineWidth = w * h; ctx.lineCap = "round"; ctx.lineJoin = "round";
      ctx.beginPath(); ctx.moveTo(...P(...pts[0])); for (const q of pts.slice(1)) ctx.lineTo(...P(...q)); ctx.stroke();
    };
    const kick = clamp((k - 0.45) / 0.3, 0, 1) * (1 - clamp((k - 0.8) / 0.2, 0, 1));   // 抬腿
    const stride = clamp((k - 0.78) / 0.22, 0, 1) + f;                               // 跨步、放球、跟進
    const drop = Math.min(stride, 1) * 0.06;
    // 腳：軸心腳（投球手那邊）、跨出去的腳（手套那邊）
    line([[s * 0.07, -0.45 + drop], [s * 0.09, -0.22], [s * 0.1, 0]], 0.075, "#e9e6dd");
    const gk = [-s * (0.07 + 0.06 * kick), -0.45 + drop - 0.2 * kick + 0.0];
    line([[-s * 0.06, -0.45 + drop], gk, [-s * (0.1 + 0.05 * Math.min(stride, 1)), -0.25 * kick + 0.02 * Math.min(stride, 1)]], 0.075, "#e9e6dd");
    // 身體
    ctx.fillStyle = pc1;
    ctx.beginPath();
    ctx.moveTo(...P(-0.15, -0.79 + drop)); ctx.lineTo(...P(0.15, -0.79 + drop)); ctx.lineTo(...P(0.11, -0.45 + drop)); ctx.lineTo(...P(-0.11, -0.45 + drop));
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#1a1f27"; ctx.fillRect(...P(-0.11, -0.47 + drop), 0.22 * h, 0.03 * h);
    ctx.fillStyle = pc2; ctx.fillRect(...P(-0.012, -0.78 + drop), 0.024 * h, 0.3 * h);
    // 手套那隻手
    const glove = k < 0.78 ? [-s * 0.02, -0.66 + drop] : [-s * (0.12 + 0.06 * Math.min(stride, 1)), -0.6 + drop + 0.12 * f];
    line([[-s * 0.15, -0.76 + drop], [-s * 0.14, -0.64 + drop], glove], 0.055, arm);
    ctx.fillStyle = "#6b3f1f"; ctx.beginPath(); ctx.arc(...P(...glove), 0.05 * h, 0, Math.PI * 2); ctx.fill();
    // 投球手：舉到後上方 → 放球（最高點）→ 跟進往下
    let hand;
    if (k < 0.78) hand = [s * 0.0, -0.64 + drop];
    else if (f <= 0) { const t = clamp((k - 0.78) / 0.22, 0, 1); hand = [s * (0.12 + 0.12 * Math.sin(t * Math.PI)), -0.6 - 0.42 * t + drop]; }
    else hand = [s * (0.2 - 0.35 * f), -1.02 + 0.6 * f + drop];
    line([[s * 0.15, -0.76 + drop], [s * 0.22, -0.82 + drop + (hand[1] + 0.7) * 0.4], hand], 0.055, arm);
    // 頭、帽子
    ctx.fillStyle = "#b8896a"; ctx.beginPath(); ctx.arc(...P(0, -0.88 + drop), 0.068 * h, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = shade(pc1, -0.2);
    ctx.beginPath(); ctx.arc(...P(0, -0.9 + drop), 0.07 * h, Math.PI, 0); ctx.fill();
    ctx.fillStyle = pc2; ctx.fillRect(...P(-0.085, -0.905 + drop), 0.17 * h, 0.022 * h);
    ctx.fillStyle = "rgba(0,0,0,.35)"; ctx.fillRect(...P(-0.06, -0.882 + drop), 0.12 * h, 0.03 * h);
  }
  // 放球點（世界座標，z＝1）
  function releasePoint() {
    const s1 = sz(1);
    if (!throwH) return [0, (H * 0.062) / s1];
    const h = Math.min(H * 0.17, sw * 0.36);
    return [((throwH === "R" ? -1 : 1) * 0.12 * h) / s1, (h * 0.96) / s1];
  }

  // ── 打者（剪影，站在本壘旁邊）＋球棒 ──
  // 本地座標：u 往本壘那邊為正、v 往上為正，單位是打者身高；右打站在畫面左邊
  function drawBatter(sp) {
    const m = side === "R" ? 1 : -1;
    const Hb = zh / 0.43, fx = cx - m * zw * 1.22, fy = py + H * 0.012;
    const Q = (u, v) => [fx + m * u * Hb, fy - v * Hb];
    const ink = "#0b0f16";
    const limb = (pts, w, col = ink) => {
      ctx.strokeStyle = col; ctx.lineWidth = w * Hb; ctx.lineCap = "round"; ctx.lineJoin = "round";
      ctx.beginPath(); ctx.moveTo(...Q(...pts[0])); for (const q of pts.slice(1)) ctx.lineTo(...Q(...q)); ctx.stroke();
    };
    const t = clamp(sp, 0, 1);
    const s1 = easeOut(Math.min(t / 0.45, 1)), s2 = Math.max(0, (t - 0.45) / 0.55);
    const turn = s1 * 0.05;   // 揮棒時身體往本壘轉一點
    // 腳
    limb([[-0.13, 0], [-0.13, 0.26], [-0.05 + turn, 0.5]], 0.085);
    limb([[0.16 + 0.04 * s1, 0], [0.13 + 0.03 * s1, 0.26], [0.06 + turn, 0.5]], 0.085);
    // 身體
    ctx.fillStyle = ink;
    ctx.beginPath();
    ctx.moveTo(...Q(-0.09 + turn, 0.48)); ctx.lineTo(...Q(0.1 + turn, 0.48));
    ctx.lineTo(...Q(0.15 + turn, 0.77)); ctx.quadraticCurveTo(...Q(0.02 + turn, 0.81), ...Q(-0.12 + turn, 0.77));
    ctx.closePath(); ctx.fill();
    // 頭＋頭盔（隊色，護耳朝捕手）
    const hx = 0.03 + turn * 1.4, hv = 0.875;
    ctx.beginPath(); ctx.arc(...Q(hx, hv - 0.02), 0.06 * Hb, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = tc;
    ctx.beginPath(); ctx.arc(...Q(hx, hv), 0.068 * Hb, Math.PI, 0); ctx.fill();
    ctx.beginPath(); ctx.ellipse(...Q(hx - 0.04, hv - 0.025), 0.035 * Hb, 0.04 * Hb, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(...Q(hx - 0.02, hv + 0.003).map((x, i) => x - (i === 0 && m < 0 ? 0.11 * Hb : 0)), 0.11 * Hb, 0.016 * Hb);
    ctx.fillStyle = "rgba(255,255,255,.35)";
    ctx.beginPath(); ctx.arc(...Q(hx - 0.02, hv + 0.035), 0.018 * Hb, 0, Math.PI * 2); ctx.fill();
    // 雙手：預備（後肩旁）→ 掃過好球帶 → 收棒（前肩上方）
    const H0 = [-0.05, 0.83], H1 = [0.24, 0.6], H2 = [0.1, 0.86];
    const hand = t <= 0.45 ? [lerp(H0[0], H1[0], s1), lerp(H0[1], H1[1], s1)] : [lerp(H1[0], H2[0], s2), lerp(H1[1], H2[1], s2)];
    limb([[-0.1 + turn, 0.76], hand], 0.05);
    limb([[0.12 + turn, 0.76], hand], 0.05);
    // 球棒：角度從 u 軸算、往上為正；預備時往上偏後，掃過時水平指向本壘，收棒時繞到身後（往畫面裡縮短）
    let ang, len = 0.45;
    if (t <= 0.45) ang = lerp(112, 0, s1);
    else { ang = lerp(0, 165, s2); len *= 1 - 0.55 * Math.sin(Math.min(s2 * 1.4, 1) * Math.PI / 2) + 0.25 * s2; }
    const a = (ang * Math.PI) / 180;
    const end = [hand[0] + Math.cos(a) * len, hand[1] + Math.sin(a) * len];
    const [x1, y1] = Q(...hand), [x2, y2] = Q(...end);
    const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
    const w1 = 0.011 * Hb, w2 = 0.026 * Hb;
    if (t > 0.15 && t < 0.62) {   // 揮棒的殘影
      ctx.fillStyle = "rgba(255,255,255,.14)";
      const pa = Math.max(0, t - 0.12), ap = (lerp(112, 0, easeOut(Math.min(pa / 0.45, 1))) * Math.PI) / 180;
      const hp = [lerp(H0[0], H1[0], easeOut(Math.min(pa / 0.45, 1))), lerp(H0[1], H1[1], easeOut(Math.min(pa / 0.45, 1)))];
      const [x3, y3] = Q(hp[0] + Math.cos(ap) * 0.45, hp[1] + Math.sin(ap) * 0.45);
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineTo(x3, y3); ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = "#d8b583";
    ctx.beginPath();
    ctx.moveTo(x1 + nx * w1, y1 + ny * w1); ctx.lineTo(x2 + nx * w2, y2 + ny * w2);
    ctx.arc(x2, y2, w2, Math.atan2(ny, nx), Math.atan2(ny, nx) + Math.PI, true);
    ctx.lineTo(x1 - nx * w1, y1 - ny * w1); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "rgba(50,30,8,.7)"; ctx.lineWidth = 1; ctx.stroke();
    // 手套（握把那裡）
    ctx.fillStyle = tc;
    ctx.beginPath(); ctx.arc(x1, y1, 0.024 * Hb, 0, Math.PI * 2); ctx.fill();
  }

  function drawBall(x, y, r, alpha = 1) {
    ctx.globalAlpha = alpha;
    ctx.fillStyle = "#fbfaf4";
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "rgba(0,0,0,.45)"; ctx.lineWidth = Math.max(1, r * 0.12); ctx.stroke();
    if (r > 4) {
      ctx.strokeStyle = "#c8312b"; ctx.lineWidth = Math.max(1, r * 0.12);
      ctx.beginPath(); ctx.arc(x - r * 0.9, y, r * 0.7, -0.9, 0.9); ctx.stroke();
      ctx.beginPath(); ctx.arc(x + r * 0.9, y, r * 0.7, Math.PI - 0.9, Math.PI + 0.9); ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  // ── 一局的狀態 ──
  let mode = o.practice ? "practice" : "game";
  let G, P = null, practiceLeft = 3, swingAt = -1e9, paused = false, over = false, raf = 0, last = now();
  let particles = [], trail = [], tipUntil = 0;
  const before = { per: [...(state.derby.per[o.bCard.id] || [0, 0])], hr: state.derby.best.hr, ft: state.derby.best.ft };
  const resetRound = () => { G = { outs: 0, hr: 0, streak: 0, coins: 0, best: 0, n: 0 }; hud(); };

  function hud() {
    $(".dby-hr b").textContent = G.hr;
    $(".dby-coin b").textContent = G.coins;
    $(".dby-outs").innerHTML = mode === "practice" ? `<span class="pr">練習 ${4 - practiceLeft}/3</span>`
      : `<span>出局</span>${Array.from({ length: R.OUTS }, (_, i) => `<i class="${i < G.outs ? "on" : ""}"></i>`).join("")}`;
  }
  function call(main, sub = "", cls = "") {
    const c = $(".dby-call");
    c.className = `dby-call show ${cls}`;
    c.querySelector("b").textContent = main;
    c.querySelector("small").textContent = sub;
  }
  const hideCall = () => { $(".dby-call").className = "dby-call"; };
  function tip(text, ms = 0) {
    $(".dby-tip").textContent = text;
    $(".dby-tip").classList.toggle("show", !!text);
    tipUntil = ms ? now() + ms : 0;
  }

  function newPitch(delay = 500) {
    const lv = mode === "practice" ? 0 : R.levelOf(G.hr);
    const pc = R.nextPitch(lv, p, rnd);
    if (mode === "practice") Object.assign(pc, { type: "FF", ball: false, T: R.flightOf(0), zx: 0, zy: 0, mph: 92 });
    const t0 = now() + delay;
    const [X0, Y0] = releasePoint();
    const Xt = pc.zx * zw / 2, Yt = (py - zcY) + pc.zy * zh / 2;
    const arc = { FF: 0.012, CH: 0.03, CU: 0.11 }[pc.type] * H;
    const brk = pc.type === "CU" ? (throwH === "L" ? -1 : 1) * 0.3 * zw : 0;
    P = { ...pc, t0, tRel: t0 + pc.windup, X0, Y0, Xt, Yt, arc, brk, res: null };
    P.tArr = P.tRel + P.T;
    P.ideal = P.tArr + R.LAG;
    P.giveUp = P.ideal + R.giveUpAfter(b, pc.lv);
    trail = [];
    hideCall();
  }
  // 飛行中的球（t＝0 出手、1 到本壘；超過 1 是往捕手去）
  // 遠近：讓球在畫面上用比較穩定的速度變大（比真實的透視好抓時機），z 由想要的縮放倒推
  const zOf = (t) => {
    const s1 = sz(1), s = t <= 1 ? s1 + (1 - s1) * t ** 1.25 : 1 + (1 - s1) * 1.25 * (t - 1);
    return (1 / s - 1) / D;
  };
  function ballAt(t) {
    const X = lerp(P.X0, P.Xt, t) + P.brk * t * t;
    const Y = lerp(P.Y0, P.Yt, t) + P.arc * 4 * t * (1 - t);
    return proj(X, Y, zOf(t));
  }

  function onSwing(ts) {
    if (!P || P.res || paused || over) return;
    if (ts < P.tRel) return;   // 還沒放球：不算
    swingAt = ts;
    sfx.whoosh();
    resolve(ts - P.ideal);
    if (mode === "game" && G.n <= 2) tip("");
  }

  function resolve(e) {
    const res = R.judge(P, e, b, rnd);
    P.res = res; P.e = e;
    const t = now();
    if (CONTACT.has(res.kind)) {
      P.hitAt = Math.max(t + 80, P.tArr - 10);
      const pull = side === "R" ? -1 : 1;
      const w = R.windows(b, P.lv);
      P.dir = clamp(clamp(-(e ?? 0) / w.good, -1.2, 1.2) * pull * 0.8 + (rnd() - 0.5) * (res.kind === "hr" ? 0.9 : 0.35), -1.1, 1.1);
      P.callAt = P.hitAt;
    } else {
      P.callAt = t;
    }
    P.nextAt = P.callAt + (SHOW[res.kind] ?? 1250);
    G.n++;
    if (mode === "game") {
      if (res.out) { G.outs++; G.streak = 0; }
      if (res.kind === "hr") {
        const lv0 = R.levelOf(G.hr);
        G.hr++; G.streak++;
        const c = R.payFor(res.ft, G.streak, mult);
        G.coins += c;
        G.best = Math.max(G.best, res.ft);
        const d = state.derby, per = (d.per[o.bCard.id] ||= [0, 0]);
        d.hr++;
        per[0] = Math.max(per[0], G.hr); per[1] = Math.max(per[1], res.ft);
        if (G.hr > d.best.hr) Object.assign(d.best, { hr: G.hr, hrPid: o.bCard.id });
        if (res.ft > d.best.ft) Object.assign(d.best, { ft: res.ft, ftPid: o.bCard.id });
        addCoins(state, c);   // 打出來當下就存
        document.getElementById("coinCount").textContent = state.coins.toLocaleString();
        P.pay = c;
        if (R.levelOf(G.hr) > lv0) P.levelUp = R.levelOf(G.hr);
      }
    }
  }

  function timingText(e) {
    if (e == null) return "";
    const w = R.windows(b, P.lv);
    if (Math.abs(e) <= w.perfect) return "完美時機！";
    const s = (Math.abs(e) / 1000).toFixed(2);
    return e < 0 ? `早了 ${s} 秒` : `晚了 ${s} 秒`;
  }
  function showCall() {
    const r = P.res, pitch = `${R.PITCHES[P.type].zh} ${P.mph} mph`;
    const timing = timingText(P.e);
    if (r.kind === "hr") {
      call(r.perfect ? "完美！全壘打！" : "全壘打！", [timing, pitch].filter(Boolean).join(" · "), "hr");
      sfx.cheer(r.perfect || r.ft >= R.PAY.longFt);
      navigator.vibrate?.([30, 50, 60]);
    } else {
      call(CALL[r.kind], [r.kind === "fly" ? `${r.ft} ft` : "", timing, pitch].filter(Boolean).join(" · "), r.out ? "out" : "ok");
    }
    if (CONTACT.has(r.kind)) { sfx.batCrack(!!r.perfect); if (r.kind !== "hr") navigator.vibrate?.(15); }
    if (P.levelUp) tip(`第 ${P.levelUp} 級：球速變快、變化球變多了！`, 2200);
    hud();
  }

  // ── 每一格 ──
  function frame() {
    raf = requestAnimationFrame(frame);
    const t = now();
    if (t - last > 400 && P && !P.res && !paused) newPitch(600);   // 切到別的分頁回來：這一球重投，不算
    last = t;
    if (tipUntil && t > tipUntil) tip("");
    if (!paused && !over && P) {
      if (!P.res && t > P.giveUp) resolve(null);
      if (P.res && !P.called && t >= P.callAt) { P.called = true; showCall(); }
      if (P.res && !P.mitt && !CONTACT.has(P.res.kind) && t > P.tArr + P.T * 0.2) { P.mitt = true; sfx.mitt(); }
      if (P.res && t >= P.nextAt) next();
    }
    draw(t);
  }

  function next() {
    if (mode === "practice") {
      practiceLeft--;
      hud();
      if (practiceLeft <= 0) return endPractice();
      return newPitch();
    }
    if (G.outs >= R.OUTS) return endRound();
    newPitch();
  }

  function draw(t) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.drawImage(bg, 0, 0, W, H);
    // 投手
    let k = 0, f = 0;
    if (P) {
      k = clamp((t - P.t0) / (P.tRel - P.t0), 0, 1);
      f = t > P.tRel ? clamp((t - P.tRel) / 350, 0, 1) : 0;
    }
    drawPitcher(k, f);
    // 好球帶（淡淡的框）
    ctx.strokeStyle = "rgba(255,255,255,.22)"; ctx.lineWidth = 1.5; ctx.setLineDash([6, 5]);
    ctx.strokeRect(cx - zw / 2, zcY - zh / 2, zw, zh);
    ctx.setLineDash([]);
    // 球
    if (P && t >= P.tRel) {
      const hitting = P.res && P.hitAt && t >= P.hitAt;
      if (!hitting) {
        const ft = (t - P.tRel) / P.T;
        if (ft <= 1.25) {
          const [x, y, s] = ballAt(ft);
          const [sx, sy] = proj(lerp(P.X0, P.Xt, ft), 0, zOf(ft));
          ctx.fillStyle = "rgba(0,0,0,.28)";
          ctx.beginPath(); ctx.ellipse(sx, sy, rb * s * 1.1, rb * s * 0.35, 0, 0, Math.PI * 2); ctx.fill();
          drawBall(x, y, Math.max(1.5, rb * s), ft > 1.1 ? clamp((1.25 - ft) / 0.15, 0, 1) : 1);
        }
        // 練習的提示圈：縮到跟球一樣大的那一刻揮棒
        if (mode === "practice" && !P.res) {
          const left = P.ideal - t, span = P.ideal - P.tRel;
          if (left > -80) {
            const [x, y] = ballAt(1);
            const r = rb + Math.max(0, left / span) * rb * 4;
            const w = R.windows(b, 0);
            ctx.strokeStyle = Math.abs(left) <= w.perfect ? "#f2c94c" : "rgba(255,255,255,.85)";
            ctx.lineWidth = 3;
            ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
          }
        }
      } else drawHit(t);
    }
    const sp = (t - swingAt) / 210;
    drawBatter(sp > 5 ? 0 : sp);   // 收棒停一下再回到預備姿勢
    drawParticles();
  }

  // 擊出去的球：螢幕上的曲線（全壘打飛進看台、飛球落在外野、界外往旁邊、滾地往內野）
  function drawHit(t) {
    const r = P.res;
    if (!P.path) {
      const tc0 = clamp((P.hitAt - P.tRel) / P.T, 0.92, 1.04);
      const [x0, y0] = ballAt(tc0);
      const d = P.dir;
      let E, C, dur, r1;
      if (r.kind === "hr") {
        const hi = clamp((r.ft - 340) / 150, 0, 1);
        E = [cx + d * W * 0.3, hy - H * (0.04 + 0.1 * hi)]; C = [lerp(x0, E[0], 0.5), H * (0.02 - 0.08 * hi)]; dur = 1500; r1 = 0.14;
      } else if (r.kind === "fly") {
        E = [cx + d * W * 0.26, wallB + H * 0.05]; C = [lerp(x0, E[0], 0.5), H * 0.02]; dur = 1500; r1 = 0.22;
      } else if (r.kind === "foul") {
        const s = Math.sign(d || 1);
        E = [cx + s * W * 0.75, H * 0.2]; C = [cx + s * W * 0.3, H * 0.35]; dur = 650; r1 = 0.5;
      } else {
        E = [cx + d * W * 0.2, my + H * 0.02]; C = [lerp(x0, E[0], 0.5), lerp(y0, E[1], 0.5)]; dur = 700; r1 = 0.3;
      }
      P.path = { x0, y0, E, C, dur, r1 };
    }
    const { x0, y0, E, C, dur, r1 } = P.path;
    const u = clamp((t - P.hitAt) / dur, 0, 1), v = r.kind === "ground" || r.kind === "chase" ? u : easeOut(u);
    const x = (1 - v) ** 2 * x0 + 2 * (1 - v) * v * C[0] + v * v * E[0];
    let y = (1 - v) ** 2 * y0 + 2 * (1 - v) * v * C[1] + v * v * E[1];
    if (r.kind === "ground" || r.kind === "chase") y -= Math.abs(Math.sin(u * Math.PI * 3)) * H * 0.03 * (1 - u);
    const rad = rb * lerp(1, r1, v);
    // 全壘打的光尾（打者卡 LEGEND 以上）
    const tr = TRAIL[o.bInst.rarity];
    if (r.kind === "hr" && tr) {
      trail.push([x, y]);
      if (trail.length > 26) trail.shift();
      for (let i = 1; i < trail.length; i++) {
        const a = i / trail.length;
        ctx.strokeStyle = tr === "rainbow" ? `hsla(${(i * 14 + t / 4) % 360},90%,65%,${a * 0.8})` : `rgba(${tr},${a * 0.8})`;
        ctx.lineWidth = Math.max(rad * 1.6, rb * 0.7) * a;
        ctx.lineCap = "round";
        ctx.beginPath(); ctx.moveTo(...trail[i - 1]); ctx.lineTo(...trail[i]); ctx.stroke();
      }
    }
    if (u < 1 || r.kind !== "foul") drawBall(x, y, Math.max(1.5, rad), r.kind === "foul" ? 1 - u : 1);
    // 距離
    if (r.ft && u < 1.2) {
      ctx.font = `700 ${Math.round(sw * 0.07)}px Oswald, sans-serif`;
      ctx.textAlign = "center"; ctx.fillStyle = r.kind === "hr" ? "#ffe08a" : "#e9e4d8";
      ctx.strokeStyle = "rgba(0,0,0,.6)"; ctx.lineWidth = 4;
      const txt = `${Math.round(r.ft * easeOut(u))} ft`;
      ctx.strokeText(txt, cx, hy - H * 0.05); ctx.fillText(txt, cx, hy - H * 0.05);
    }
    if (r.kind === "hr" && u >= 1 && !P.boom) { P.boom = true; fireworks(E[0], E[1]); }
  }

  function fireworks(x, y) {
    const cols = FIRE[o.bInst.rarity] || FIRE.COMMON;
    const n = 36 + 10 * (R.MULT[o.bInst.rarity] || 1);
    for (let i = 0; i < n; i++) {
      const a = rnd() * Math.PI * 2, v = (1.5 + rnd() * 3.5) * sw / 400;
      particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1, life: 1, col: cols[i % cols.length] });
    }
  }
  function drawParticles() {
    for (const q of particles) {
      q.x += q.vx; q.y += q.vy; q.vy += 0.05; q.life -= 0.018;
      ctx.globalAlpha = Math.max(0, q.life);
      ctx.fillStyle = q.col;
      ctx.fillRect(q.x - 1.5, q.y - 1.5, 3, 3);
    }
    ctx.globalAlpha = 1;
    particles = particles.filter((q) => q.life > 0);
  }

  // ── 練習結束、一局結束 ──
  function endPractice() {
    over = true;
    state.derby.tut = true;
    save(state);
    if (o.thenGame) {
      call("練習結束，正式開始！", "10 個出局數，打越多全壘打越好", "ok");
      setTimeout(() => { if (!el.isConnected) return; mode = "game"; over = false; resetRound(); tip("點螢幕任何地方揮棒"); newPitch(900); }, 1600);
      return;
    }
    panel(`<h3>練習結束</h3><p>抓到手感了嗎？正式比賽沒有提示圈。</p>
      <div class="dby-btns"><button class="btn" data-a="game">開始正式比賽</button><button class="btn ghost" data-a="practice">再練一次</button><button class="btn ghost" data-a="leave">離開</button></div>`);
  }

  function endRound(quit = false) {
    over = true;
    const d = state.derby;
    if (G.n > 0) d.plays++;
    save(state);
    const per = d.per[o.bCard.id] || [0, 0];
    const news = [];
    if (G.hr > 0 && G.hr > before.hr) news.push("全部打者的最多全壘打");
    else if (G.hr > 0 && G.hr > before.per[0]) news.push(`${shortName(o.bCard.name)} 的最多全壘打`);
    if (G.best > before.ft) news.push("最遠距離");
    else if (G.best > before.per[1]) news.push(`${shortName(o.bCard.name)} 的最遠距離`);
    panel(`<h3>${quit ? "提早結束" : "本局結束"}</h3>
      <div class="dby-big"><b>${G.hr}</b> 支全壘打</div>
      <p>最遠 <b>${G.best || "—"}</b>${G.best ? " ft" : ""} · 拿到 ${coinIcon(16)}<b>${G.coins}</b> <small class="hint">（×${mult}）</small></p>
      ${news.length ? `<p class="dby-new">🎉 新紀錄：${news.join("、")}</p>` : `<p class="hint">${shortName(o.bCard.name)} 的最佳：${per[0]} 轟 · 最遠 ${per[1] || "—"} ft</p>`}
      <div class="dby-btns"><button class="btn" data-a="again">再來一局</button><button class="btn ghost" data-a="change">換卡</button><button class="btn ghost" data-a="leave">離開</button></div>`);
    app.refresh();
  }

  function panel(html) {
    hideCall(); tip("");
    const box = $(".dby-end");
    box.innerHTML = `<div class="dby-panel">${html}</div>`;
    box.classList.remove("hidden");
  }

  function close(action) {
    cancelAnimationFrame(raf);
    removeEventListener("resize", layout);
    removeEventListener("keydown", onKey);
    el.remove();
    o.onClose?.(action);
  }

  async function quit() {
    if (paused) return;   // 確認視窗已經開著
    if (over) return close("leave");
    if (mode === "practice") return close("leave");
    paused = true;
    const ok = await confirmBox("結束這一局？", "<p>已經拿到的金幣會保留。</p>", "結束");
    paused = false;
    if (!el.isConnected) return;
    if (ok) return endRound(true);
    if (P && !P.res) newPitch(700);   // 回來重投這一球
  }

  // ── 輸入 ──
  const stamp = (e) => {
    const t = now(), ts = e.timeStamp;
    return ts > t - 1000 && ts <= t + 5 ? ts : t;   // 用手指碰到的那一刻
  };
  el.addEventListener("pointerdown", (e) => {
    // ✕ 和結算畫面的按鈕交給 click（手指放開才算，不然確認視窗一跳出來就被同一下點掉）
    if (e.target.closest(".dby-x, [data-a]")) return;
    if (e.target.closest(".dby-end:not(.hidden)")) return;
    e.preventDefault();
    onSwing(stamp(e));
  });
  el.addEventListener("click", (e) => {
    if (e.target.closest(".dby-x")) return quit();
    const btn = e.target.closest("[data-a]");
    if (!btn) return;
    const a = btn.dataset.a;
    if (a === "again" || a === "game") {
      $(".dby-end").classList.add("hidden");
      mode = "game"; over = false; resetRound(); tip("點螢幕任何地方揮棒"); newPitch(800);
      Object.assign(before, { per: [...(state.derby.per[o.bCard.id] || [0, 0])], hr: state.derby.best.hr, ft: state.derby.best.ft });
    } else if (a === "practice") {
      $(".dby-end").classList.add("hidden");
      mode = "practice"; over = false; practiceLeft = 3; resetRound(); tip("圓圈縮到跟球一樣大的時候點螢幕"); newPitch(800);
    } else close(a);
  });
  el.addEventListener("contextmenu", (e) => e.preventDefault());
  function onKey(e) {
    if (e.repeat) return;
    if (e.code === "Space" || e.key === " ") { e.preventDefault(); if ($(".dby-end").classList.contains("hidden")) onSwing(stamp(e)); }
    if (e.key === "Escape") quit();
  }
  addEventListener("keydown", onKey);
  addEventListener("resize", layout);

  // 自動測試用（網址有 ?dbytest 才開）：讀目前這一球的時間，遊戲本身不會用到
  if (location.search.includes("dbytest")) window.__dby = { get P() { return P; }, get G() { return G; }, get mode() { return mode; } };
  layout();
  resetRound();
  if (mode === "practice") tip("練習 3 球：圓圈縮到跟球一樣大的時候點螢幕");
  else tip("點螢幕任何地方揮棒");
  newPitch(900);
  raf = requestAnimationFrame(frame);
}
