// 全壘打大賽的打擊畫面（GAME_DESIGN.md §12.1）：捕手視角。
// 外野看台和大螢幕是插畫（art/_park/），球場、投手、打者、球用 canvas 畫成同一種漫畫風（黑色描邊＋平塗＋網點）。
// 點螢幕任何地方揮棒（pointerdown 那一刻算，不等放開）；電腦也可以按空白鍵。
import { app } from "./app.js";
import { addCoins, save, TIER } from "./store.js";
import { dexThumb } from "./dex.js";
import { zh as teamZh } from "./teams.js";
import * as R from "./derbyrules.js";
import * as sfx from "./sfx.js";
import { confirmBox, coinIcon, shortName } from "./ui.js";

const now = () => performance.now();
const rnd = Math.random;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const lerp = (a, b, t) => a + (b - a) * t;
const easeOut = (t) => 1 - (1 - t) ** 3;
const smooth = (t) => t * t * (3 - 2 * t);
const INK = "#10131a";

const CALL = {
  hr: "全壘打！", fly: "深遠飛球，接殺出局", line: "平飛球，被接殺", pop: "內野高飛，出局", foul: "界外球，出局", ground: "滾地球，出局", miss: "揮空，出局",
  chase: "追打壞球，出局", looking: "好球沒揮，出局", ball: "壞球，不算",
};
const SHOW = { hr: 2700, fly: 1800, line: 1400, pop: 1600, ball: 950 };   // 結果停留多久（其他 1250）
const CONTACT = new Set(["hr", "fly", "line", "pop", "foul", "ground", "chase"]);
const FAR = new Set(["hr", "fly", "line"]);   // 大螢幕會跑距離的
const STOP = { perfect: 110, hr: 70, other: 45 };  // 擊中瞬間停一下（毫秒）
// 全壘打的光尾（LEGEND 以上有顏色，其他是淡淡的白線）和煙火顏色
const TRAIL = { LEGEND: "242,201,76", EMERALD: "95,240,164", BLACKGOLD: "246,215,122", ONEOFONE: "rainbow" };
const FIRE = {
  COMMON: ["#fff4d6", "#ffd66b", "#ff8f6b"], RARE: ["#dfe8ff", "#9fb8ff", "#ffffff"], LEGEND: ["#f2c94c", "#fff1b0", "#e8a417"],
  EMERALD: ["#5ff0a4", "#c8ffe2", "#2fbf7a"], BLACKGOLD: ["#f6d77a", "#ffffff", "#b8902a"], ONEOFONE: ["#ff8fe0", "#8fd3ff", "#fff08f", "#9fffb0"],
};

// 球場插畫（Gemini 畫的，提示詞和量好的位置在 art/_park/README.md）。數字是原圖的像素位置
const STADIUM = {
  src: "art/_park/stadium-night.jpg", w: 1584, h: 672, sky: "#031832",
  wall: 606,        // 外野牆下緣（正中間）→ 對齊畫面上的 wallB
  track: 618,       // 警戒區下緣
  board: 104,       // 大螢幕外框上緣：放在出局數那條的下面
  screen: [617, 114, 966, 277],   // 大螢幕的螢幕（左、上、右、下）
  stands: [255, 492],             // 看台（上、下）
  edge: 590,        // 兩側到大螢幕前的寬度（寬螢幕往左右接圖用這段）
};
let stadium = null;
export function preloadDerbyArt() {
  if (!stadium) { stadium = new Image(); stadium.decoding = "async"; stadium.src = STADIUM.src; }
  return stadium;
}
const ready = (im) => !!im && im.complete && im.naturalWidth > 0;

const rgbOf = (c) => (c.startsWith("#") ? ((n) => [n >> 16, (n >> 8) & 255, n & 255])(parseInt(c.slice(1), 16)) : c.match(/\d+/g).slice(0, 3).map(Number));
function shade(col, f) {   // f<0 變暗、f>0 變亮；col 可以是 #rrggbb 或 rgb(...)
  return `rgb(${rgbOf(col).map((c) => Math.round(f < 0 ? c * (1 + f) : c + (255 - c) * f)).join(",")})`;
}
const lum = (hex) => { const n = parseInt(hex.slice(1), 16); return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255; };
const hands = (card) => (card?.bt || "R/R").split("/");
// 打者用哪一邊打：左右開弓就站在投手的另一邊（發球機當右投）
function batSide(bCard, pCard) {
  const b = hands(bCard)[0];
  if (b !== "S") return b === "L" ? "L" : "R";
  return (pCard ? hands(pCard)[1] : "R") === "L" ? "R" : "L";
}

// ── 每位球員在畫面上的樣子：球隊顏色、背號、背後的名字；球棒、手套、高襪由球員 id 固定挑一種 ──
const PART = new Set(["de", "la", "del", "van", "von", "der", "di", "da", "dos", "le"]);
function backName(name) {   // 球衣背後印的姓：De La Cruz、Witt Jr. 這種照實印
  const w = name.split(/\s+/);
  const suf = w.length > 2 && /^(jr\.?|sr\.?|ii|iii|iv)$/i.test(w.at(-1)) ? w.pop() : "";
  let j = w.length - 1;
  while (j > 1 && PART.has(w[j - 1].toLowerCase())) j--;
  return [...w.slice(j), suf].filter(Boolean).join(" ").toUpperCase();
}
function hash(n) {
  let x = (n ^ 0x9e3779b9) >>> 0;
  x = Math.imul(x ^ (x >>> 16), 0x45d9f3b) >>> 0;
  x = Math.imul(x ^ (x >>> 16), 0x45d9f3b) >>> 0;
  return (x ^ (x >>> 16)) >>> 0;
}
const BATS = [["#dcb77c", "#dcb77c"], ["#2b2521", "#2b2521"], ["#8d5631", "#8d5631"], ["#2b2521", "#dcb77c"], ["#ece4d0", "#ece4d0"]];   // [棒身, 握把]
const GLOVES = ["#7a4a24", "#2b2522", "#b07a3e", "#8c2f2a", "#22324d"];
function lookOf(card) {
  const h = hash(card.id), jersey = card.primary || "#33415c", trim = card.secondary || "#c9d1db";
  return {
    jersey, trim, sleeve: shade(jersey, -0.28), text: lum(jersey) > 0.6 ? trim : "#f7f4ea",
    num: String(card.number ?? ""), name: backName(card.name), team: card.team,
    socks: h % 3 === 0, bat: BATS[h % BATS.length], glove: GLOVES[(h >>> 4) % GLOVES.length],
    kick: 0.8 + ((h >>> 8) % 35) / 100,   // 投手抬腿高低
  };
}
const copyCanvas = (cv) => {
  const c = document.createElement("canvas");
  c.width = cv.width; c.height = cv.height;
  c.getContext("2d").drawImage(cv, 0, 0);
  return c;
};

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
  const BL = lookOf(o.bCard), PL = o.pCard ? lookOf(o.pCard) : null;
  const BW = 0.94 + 0.12 * b.pw;                          // 長打型的打者壯一點
  const img = preloadDerbyArt();
  const art = new Image();                                // 大螢幕上播的打者插畫
  art.src = o.bInst.art || o.bCard.art?.[0] || "";
  const tierTag = (inst) => `<span class="r-${inst.rarity}">${TIER[inst.rarity].zh}</span>`;

  const el = document.createElement("div");
  el.className = "overlay dby-play";
  el.innerHTML = `<canvas></canvas>
    <div class="dby-hud">
      <button class="dby-x" aria-label="結束">✕</button>
      <span class="dby-th"></span>
      <div class="dby-who"><b>${shortName(o.bCard.name)}</b><small>${o.pCard ? `投手 ${shortName(o.pCard.name)}` : "發球機"}</small></div>
      <div class="dby-score"><span class="dby-hr"><b>0</b><small>全壘打</small></span>
        <span class="dby-coin">${coinIcon(16)}<b>0</b><small>×${mult}</small></span></div>
    </div>
    <div class="dby-outs"></div>
    <div class="dby-call"><b></b><small></small></div>
    <div class="dby-tip"></div>
    <div class="dby-intro">
      <div class="dby-vs">
        <div class="side b"><div class="th"></div><small class="role">打者</small><b>${o.bCard.name}</b>
          <small>${teamZh(o.bCard.team)} · ${tierTag(o.bInst)} ×${R.MULT[o.bInst.rarity]}</small></div>
        <i class="vs">VS</i>
        <div class="side p"><div class="th ${o.pCard ? "" : "machine"}">${o.pCard ? "" : "🤖"}</div><small class="role">${o.pCard ? "投手" : "餵球"}</small>
          <b>${o.pCard ? o.pCard.name : "發球機"}</b>
          <small>${o.pCard ? `${teamZh(o.pCard.team)} · ${tierTag(o.pInst)} ＋${R.PMULT[o.pInst.rarity]}` : "不加倍率"}</small></div>
      </div>
      <p class="dby-im">金幣倍率 <b>×${mult}</b></p>
      <small class="dby-skip">點一下開始</small>
    </div>
    <div class="dby-end hidden"></div>`;
  document.body.append(el);
  const cv = el.querySelector("canvas"), ctx = cv.getContext("2d");
  const $ = (s) => el.querySelector(s);
  let bThumb = null;   // 打者卡的小圖（結算畫面也用）
  dexThumb(o.bCard, o.bInst, "B").then((c) => {
    bThumb = c;
    $(".dby-intro .b .th")?.replaceChildren(copyCanvas(c));
    $(".dby-th")?.replaceChildren(copyCanvas(c));
  });
  if (o.pCard) dexThumb(o.pCard, o.pInst, o.pCard.pos === "TWP" ? "P" : "B").then((c) => $(".dby-intro .p .th")?.replaceChildren(copyCanvas(c)));

  // ── 畫面配置 ──
  let W, H, dpr, sw, cx, hy, wallB, my, py, D, zw, zh, zcY, rb, bg, ik = 0.45, ix = 0, iy = 0;
  let artTh = null, led = null, cam = { z: 1, fx: 0, fy: 0, sx: 0, sy: 0 };
  const sz = (z) => 1 / (1 + Math.max(z, -0.3) * D);
  const yG = (z) => hy + (py - hy) * sz(z);
  const proj = (X, Y, z) => { const s = sz(z); return [cx + X * s, yG(z) - Y * s, s]; };
  const IMG = (x, y) => [ix + x * ik, iy + y * ik];   // 插畫原圖的像素 → 畫面座標
  const stands = () => (ready(img) ? [IMG(0, STADIUM.stands[0])[1], IMG(0, STADIUM.stands[1])[1]] : [hy - H * 0.13, hy]);
  function layout() {
    W = el.clientWidth; H = el.clientHeight;
    dpr = Math.min(2, devicePixelRatio || 1);
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    sw = Math.min(W, H * 0.75);
    cx = W / 2; hy = H * 0.36; wallB = H * 0.4; my = H * 0.535; py = H * 0.93;
    D = (py - hy) / (my - hy) - 1;
    zw = sw * 0.3; zh = sw * 0.34; zcY = H * 0.735;
    rb = zw * 0.085;
    // 插畫：外野牆下緣對齊 wallB，大螢幕的上緣剛好在出局數那條下面
    const ob = $(".dby-outs").getBoundingClientRect();
    const top = (ob.height ? ob.bottom - el.getBoundingClientRect().top : 90) + 8;
    ik = clamp((wallB - top) / (STADIUM.wall - STADIUM.board), 0.2, 1.4);
    ix = cx - (STADIUM.w * ik) / 2; iy = wallB - STADIUM.wall * ik;
    artTh = null; led = null;
    bg = drawBackground();
  }

  // ── 背景（只在大小改變、插畫載好時畫一次）──
  function drawBackground() {
    const c = document.createElement("canvas");
    c.width = cv.width; c.height = cv.height;
    const g = c.getContext("2d");
    g.scale(dpr, dpr);
    if (ready(img)) drawStadium(g); else drawStadiumPlain(g);
    drawField(g);
    return c;
  }
  function drawStadium(g) {
    const iw = STADIUM.w * ik, ih = STADIUM.h * ik;
    g.fillStyle = STADIUM.sky; g.fillRect(0, 0, W, Math.max(0, iy) + 4);   // 畫面比插畫高：上面補夜空
    g.drawImage(img, ix, iy, iw, ih);
    // 寬螢幕：左右不夠的地方，用插畫兩側（沒有大螢幕的那段）一正一反接下去，接縫是鏡像所以看不出來
    const E = STADIUM.edge, ew = E * ik;
    const strip = (src0, x, flip) => {
      g.save();
      if (flip) { g.translate(x + ew, 0); g.scale(-1, 1); x = 0; }
      g.drawImage(img, src0, 0, E, STADIUM.h, x, iy, ew, ih);
      g.restore();
    };
    for (let k = 1; ix - (k - 1) * ew > 0; k++) strip(0, ix - k * ew, k % 2 === 1);
    for (let k = 1; ix + iw + (k - 1) * ew < W; k++) strip(STADIUM.w - E, ix + iw + (k - 1) * ew, k % 2 === 1);
    if (iy > 0) {
      const gr = g.createLinearGradient(0, iy, 0, iy + 10);
      gr.addColorStop(0, STADIUM.sky); gr.addColorStop(1, "rgba(3,24,50,0)");
      g.fillStyle = gr; g.fillRect(0, iy, W, 10);
    }
  }
  // 插畫還沒載好（或載不到）時用的簡單看台
  function drawStadiumPlain(g) {
    let gr = g.createLinearGradient(0, 0, 0, hy);
    gr.addColorStop(0, "#050b18"); gr.addColorStop(1, "#18305a");
    g.fillStyle = gr; g.fillRect(0, 0, W, hy);
    const st = hy - H * 0.13;
    gr = g.createLinearGradient(0, st, 0, hy);
    gr.addColorStop(0, "#151c2b"); gr.addColorStop(1, "#253047");
    g.fillStyle = gr; g.fillRect(0, st, W, hy - st);
    for (let i = 0; i < W * 1.6; i++) {
      g.fillStyle = `hsla(${rnd() * 360},40%,${50 + rnd() * 30}%,${0.15 + rnd() * 0.25})`;
      g.fillRect(rnd() * W, st + rnd() * (hy - st), 2, 2);
    }
    g.fillStyle = "#1d4a33"; g.fillRect(0, hy, W, wallB - hy);
    g.fillStyle = "#e8c547"; g.fillRect(0, hy, W, 2);
  }
  // 網點（漫畫印刷的小黑點）
  function dots(g, alpha, step = 5, r = 0.75) {
    const c = document.createElement("canvas");
    c.width = c.height = Math.max(2, Math.round(step * dpr));
    const q = c.getContext("2d");
    q.fillStyle = `rgba(0,0,0,${alpha})`;
    q.beginPath(); q.arc(c.width / 2, c.height / 2, r * dpr, 0, Math.PI * 2); q.fill();
    const pat = g.createPattern(c, "repeat");
    pat.setTransform?.(new DOMMatrix().scale(1 / dpr));
    return pat;
  }
  function drawField(g) {
    const ink = (lw = 2) => { g.strokeStyle = INK; g.lineWidth = lw; g.lineJoin = "round"; g.lineCap = "round"; };
    const trackH = Math.max(3, (STADIUM.track - STADIUM.wall) * ik), gy = wallB + trackH;
    // 警戒區、外野草地（遠處接插畫的暗綠，越靠近本壘被燈照得越亮）
    g.fillStyle = "#95453a"; g.fillRect(0, wallB - 1, W, trackH + 1);
    let gr = g.createLinearGradient(0, gy, 0, H);
    gr.addColorStop(0, "#425f30"); gr.addColorStop(0.3, "#4e7f3b"); gr.addColorStop(1, "#3e763a");
    g.fillStyle = gr; g.fillRect(0, gy, W, H - gy);
    ink(1.5); g.beginPath(); g.moveTo(0, gy); g.lineTo(W, gy); g.stroke();
    // 割草紋：放射條紋＋遠近橫帶，疊起來像棋盤格
    g.fillStyle = "rgba(255,255,255,.05)";
    for (let k = -11; k <= 11; k += 2) {
      g.beginPath();
      g.moveTo(cx + k * sw * 0.045, gy); g.lineTo(cx + (k + 1) * sw * 0.045, gy);
      g.lineTo(cx + (k + 1) * sw * 0.42, H); g.lineTo(cx + k * sw * 0.42, H);
      g.fill();
    }
    g.fillStyle = "rgba(0,0,0,.07)";
    const zs = [1.6, 2.1, 2.7, 3.4, 4.2, 5.2, 6.4, 8, 10];
    for (let i = 0; i + 1 < zs.length; i += 2) {
      const y0 = Math.max(gy, yG(zs[i + 1])), y1 = yG(zs[i]);
      if (y1 > y0) g.fillRect(0, y0, W, y1 - y0);
    }
    // 內野紅土（壘包後面的弧）
    const b1 = [cx + sw * 0.5, yG(1.05)], b2 = [cx, yG(2.1)], b3 = [cx - sw * 0.5, yG(1.05)], home = [cx, py];
    g.fillStyle = "#b5683f";
    g.beginPath();
    g.moveTo(cx - sw * 1.1, H + 4);
    g.lineTo(cx - sw * 0.68, yG(1.05) + H * 0.01);
    g.quadraticCurveTo(cx, yG(3.4) - H * 0.02, cx + sw * 0.68, yG(1.05) + H * 0.01);
    g.lineTo(cx + sw * 1.1, H + 4);
    g.fill(); ink(2); g.stroke();
    // 內野草皮
    g.fillStyle = "#4f8c44";
    g.beginPath();
    g.moveTo(home[0], home[1] - H * 0.05); g.lineTo(b1[0] - sw * 0.07, b1[1]); g.lineTo(b2[0], b2[1] + H * 0.012); g.lineTo(b3[0] + sw * 0.07, b3[1]);
    g.closePath(); g.fill(); ink(2); g.stroke();
    // 本壘附近的紅土
    g.fillStyle = "#b5683f";
    g.beginPath(); g.ellipse(cx, py, sw * 0.42, H * 0.075, 0, 0, Math.PI * 2); g.fill(); ink(2); g.stroke();
    // 投手丘
    g.fillStyle = "#c27a4f";
    g.beginPath(); g.ellipse(cx, my, sw * 0.11, H * 0.022, 0, 0, Math.PI * 2); g.fill(); ink(1.5); g.stroke();
    // 網點質感（草地、紅土）
    g.fillStyle = dots(g, 0.16); g.fillRect(0, gy, W, H - gy);
    // 燈光：內野中間亮、四周暗
    gr = g.createRadialGradient(cx, lerp(my, py, 0.35), 0, cx, lerp(my, py, 0.35), sw * 0.9);
    gr.addColorStop(0, "rgba(255,240,205,.13)"); gr.addColorStop(1, "rgba(255,240,205,0)");
    g.fillStyle = gr; g.fillRect(0, gy, W, H - gy);
    // 邊線
    g.strokeStyle = "rgba(255,255,255,.8)"; g.lineWidth = 2;
    g.beginPath();
    g.moveTo(cx - zw * 0.5, py - 2); g.lineTo(cx - sw * 1.6, gy);
    g.moveTo(cx + zw * 0.5, py - 2); g.lineTo(cx + sw * 1.6, gy);
    g.stroke();
    // 壘包
    for (const [x, y] of [b1, b2, b3]) {
      const s = sw * 0.02;
      g.fillStyle = "#f4f1e8";
      g.beginPath(); g.moveTo(x, y - s * 0.45); g.lineTo(x + s, y); g.lineTo(x, y + s * 0.45); g.lineTo(x - s, y); g.closePath();
      g.fill(); ink(1.2); g.stroke();
    }
    g.fillStyle = "#f4f1e8"; g.fillRect(cx - sw * 0.02, my - 2, sw * 0.04, 3);
    // 打擊區、本壘板
    g.strokeStyle = "rgba(255,255,255,.7)"; g.lineWidth = 1.8;
    for (const s of [-1, 1]) g.strokeRect(cx + s * zw * 0.62 - (s < 0 ? zw * 0.6 : 0), py - H * 0.035, zw * 0.6, H * 0.06);
    g.fillStyle = "#f7f5ee";
    g.beginPath();
    g.moveTo(cx - zw * 0.5, py - H * 0.012); g.lineTo(cx + zw * 0.5, py - H * 0.012); g.lineTo(cx + zw * 0.5, py);
    g.lineTo(cx, py + H * 0.014); g.lineTo(cx - zw * 0.5, py); g.closePath(); g.fill(); ink(1.5); g.stroke();
    // 四周壓暗
    gr = g.createRadialGradient(cx, H * 0.6, H * 0.3, cx, H * 0.6, H * 0.95);
    gr.addColorStop(0, "rgba(0,0,0,0)"); gr.addColorStop(1, "rgba(0,0,0,.42)");
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
  }

  // ── 中外野大螢幕：平常播打者插畫、名字、背號、這局的全壘打數；擊出去時顯示距離、全壘打時閃 HOME RUN ──
  function fitText(txt, x, y, maxW) {
    const w = ctx.measureText(txt).width;
    if (w <= maxW) return ctx.fillText(txt, x, y);
    ctx.save(); ctx.translate(x, y); ctx.scale(maxW / w, 1); ctx.fillText(txt, 0, 0); ctx.restore();
  }
  function boardArt(w, h) {   // 插畫縮成大螢幕左邊那塊（先縮好，不用每一格都從大圖縮）
    const k = dpr * 1.6, c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k));
    const g = c.getContext("2d");
    const iw = art.naturalWidth, ih = art.naturalHeight, ar = w / h;
    const cw = Math.min(iw, ih * ar), ch = cw / ar;
    g.drawImage(art, (iw - cw) / 2, (ih - ch) * 0.25, cw, ch, 0, 0, c.width, c.height);
    const gr = g.createLinearGradient(c.width * 0.72, 0, c.width, 0);
    gr.addColorStop(0, "rgba(7,17,31,0)"); gr.addColorStop(1, "rgba(7,17,31,1)");
    g.fillStyle = gr; g.fillRect(0, 0, c.width, c.height);
    return c;
  }
  function ledPattern() {
    const s = 3, c = document.createElement("canvas");
    c.width = c.height = Math.max(2, Math.round(s * dpr));
    const g = c.getContext("2d"), l = Math.max(1, Math.round(dpr * 0.7));
    g.fillStyle = "rgba(0,0,0,.4)";
    g.fillRect(0, c.height - l, c.width, l); g.fillRect(c.width - l, 0, l, c.height);
    const pat = ctx.createPattern(c, "repeat");
    pat.setTransform?.(new DOMMatrix().scale(1 / dpr));
    return pat;
  }
  function drawBoard(t) {
    if (!ready(img)) return;
    const [x0, y0] = IMG(STADIUM.screen[0], STADIUM.screen[1]), [x1, y1] = IMG(STADIUM.screen[2], STADIUM.screen[3]);
    const w = x1 - x0, h = y1 - y0, mx = x0 + w / 2;
    ctx.save();
    ctx.beginPath(); ctx.rect(x0, y0, w, h); ctx.clip();
    ctx.fillStyle = "#07111f"; ctx.fillRect(x0, y0, w, h);
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    const r = P?.res, hit = r && P.path && t >= P.hitAt && FAR.has(r.kind);
    if (hit) {
      const u = clamp((t - P.hitAt - P.stop) / P.path.dur, 0, 1);
      if (r.kind === "hr" && u >= 1) {
        const on = Math.floor((t - P.hitAt) / 200) % 2 === 0;
        ctx.fillStyle = on ? "#ffe08a" : "#ffffff";
        ctx.font = `700 ${h * 0.42}px Oswald, sans-serif`;
        fitText("HOME RUN!", mx, y0 + h * 0.4, w * 0.92);
        ctx.fillStyle = "#fff"; ctx.font = `700 ${h * 0.22}px Oswald, sans-serif`;
        ctx.fillText(`${r.ft} FT`, mx, y0 + h * 0.8);
      } else {
        ctx.fillStyle = r.kind === "hr" ? "#ffe08a" : "#e9e4d8";
        ctx.font = `700 ${h * 0.5}px Oswald, sans-serif`;
        ctx.fillText(`${Math.round(r.ft * easeOut(u))} FT`, mx, y0 + h * 0.53);
      }
    } else {
      const aw = h * 1.05;
      if (!artTh && ready(art)) artTh = boardArt(aw, h);
      if (artTh) ctx.drawImage(artTh, x0, y0, aw, h);
      const rx = x0 + aw * 0.92, rw = x1 - rx, tx = rx + rw / 2;
      ctx.fillStyle = "#fff"; ctx.font = `700 ${h * 0.2}px Oswald, sans-serif`;
      fitText(BL.name, tx, y0 + h * 0.2, rw * 0.9);
      ctx.fillStyle = "#9fb3cc"; ctx.font = `500 ${h * 0.14}px Oswald, sans-serif`;
      fitText(`${BL.num ? `#${BL.num} · ` : ""}${BL.team}`, tx, y0 + h * 0.41, rw * 0.9);
      ctx.fillStyle = "#ffe08a"; ctx.font = `700 ${h * 0.32}px Oswald, sans-serif`;
      fitText(mode === "practice" ? "PRACTICE" : `${G.hr} HR`, tx, y0 + h * 0.72, rw * 0.9);
    }
    if (!led) led = ledPattern();
    ctx.fillStyle = led; ctx.fillRect(x0, y0, w, h);
    ctx.restore();
  }

  // ── 投手（正面）或發球機 ──
  // k：0～1 投球動作（1＝放球），f：放球後的跟進 0～1
  function drawPitcher(k, f) {
    const h = Math.min(H * 0.17, sw * 0.36), x0 = cx, y0 = my, ow = Math.max(1.2, h * 0.012);
    ctx.fillStyle = "rgba(0,0,0,.32)";
    ctx.beginPath(); ctx.ellipse(x0, y0 + h * 0.012, h * 0.2, h * 0.035, 0, 0, Math.PI * 2); ctx.fill();
    const P2 = (dx, dy) => [x0 + dx * h, y0 + dy * h];
    const tube = (pts, w, col) => {   // 描黑邊的粗線（手腳）
      ctx.lineCap = "round"; ctx.lineJoin = "round";
      for (const [c, lw] of [[INK, w * h + ow * 2], [col, w * h]]) {
        ctx.strokeStyle = c; ctx.lineWidth = lw;
        ctx.beginPath(); ctx.moveTo(...P2(...pts[0])); for (const q of pts.slice(1)) ctx.lineTo(...P2(...q)); ctx.stroke();
      }
    };
    const blob = (pt, rx, ry, col) => {
      ctx.fillStyle = col; ctx.strokeStyle = INK; ctx.lineWidth = ow;
      ctx.beginPath(); ctx.ellipse(...P2(...pt), rx * h, ry * h, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    };
    if (!throwH) {   // 發球機
      const w = sw * 0.1;
      tube([[0, -0.25], [-0.6 * w / h, 0]], 0.025, "#6b7482");
      tube([[0, -0.25], [0.6 * w / h, 0]], 0.025, "#6b7482");
      tube([[0, -0.25], [0, 0]], 0.025, "#6b7482");
      const gr = ctx.createLinearGradient(x0 - w / 2, 0, x0 + w / 2, 0);
      gr.addColorStop(0, "#c3cbd6"); gr.addColorStop(1, "#7d8796");
      ctx.fillStyle = gr; ctx.strokeStyle = INK; ctx.lineWidth = ow;
      ctx.beginPath(); ctx.roundRect(x0 - w / 2, y0 - h * 0.5, w, h * 0.27, 4); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#1a1f27"; ctx.beginPath(); ctx.arc(x0, y0 - h * 0.37, w * 0.17, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = "#e3e8ee"; ctx.lineWidth = 2;
      const a = now() / 60;
      ctx.beginPath(); ctx.arc(x0, y0 - h * 0.37, w * 0.12, a, a + 4); ctx.stroke();
      ctx.fillStyle = k >= 0.97 || f > 0 ? "#5ff0a4" : "#a33b3b";
      ctx.beginPath(); ctx.arc(x0 + w * 0.36, y0 - h * 0.45, 2.5, 0, Math.PI * 2); ctx.fill();
      return;
    }
    const L = PL, s = throwH === "R" ? -1 : 1;   // 投球手在畫面哪一邊（右投在左邊）
    const PANTS = "#ece9df";
    const kick = clamp((k - 0.45) / 0.3, 0, 1) * (1 - clamp((k - 0.8) / 0.2, 0, 1)) * L.kick;   // 抬腿
    const stride = clamp((k - 0.78) / 0.22, 0, 1) + f, st1 = Math.min(stride, 1);           // 跨步、放球、跟進
    const drop = st1 * 0.06;
    // 腳：軸心腳（投球手那邊）、跨出去的腳（手套那邊）；小腿是球隊顏色的長襪
    const pk = [s * 0.09, -0.22], pf = [s * 0.1, 0];
    tube([[s * 0.07, -0.45 + drop], pk, pf], 0.075, PANTS);
    tube([[lerp(pk[0], pf[0], 0.45), lerp(pk[1], pf[1], 0.45)], pf], 0.068, L.jersey);
    blob([pf[0] + s * 0.02, 0.005], 0.05, 0.022, "#16181d");
    const gk = [-s * (0.07 + 0.06 * kick), -0.45 + drop - 0.2 * kick];
    const gf = [-s * (0.1 + 0.05 * st1), -0.25 * kick + 0.02 * st1];
    tube([[-s * 0.06, -0.45 + drop], gk, gf], 0.075, PANTS);
    tube([[lerp(gk[0], gf[0], 0.45), lerp(gk[1], gf[1], 0.45)], gf], 0.068, L.jersey);
    blob([gf[0] - s * 0.02, gf[1] + 0.005], 0.05, 0.022, "#16181d");
    // 身體：球衣、胸前印隊名和背號、右邊一塊陰影
    const torso = () => {
      ctx.beginPath();
      ctx.moveTo(...P2(-0.15, -0.79 + drop)); ctx.lineTo(...P2(0.15, -0.79 + drop)); ctx.lineTo(...P2(0.115, -0.45 + drop)); ctx.lineTo(...P2(-0.115, -0.45 + drop));
      ctx.closePath();
    };
    torso(); ctx.fillStyle = L.jersey; ctx.fill();
    ctx.save(); torso(); ctx.clip();
    ctx.fillStyle = "rgba(0,0,0,.3)"; ctx.fillRect(...P2(0.06, -0.8 + drop), 0.12 * h, 0.36 * h);
    ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.lineJoin = "round";
    ctx.font = `700 ${0.072 * h}px Oswald, sans-serif`;
    ctx.lineWidth = Math.max(1.5, 0.014 * h); ctx.strokeStyle = INK;
    ctx.strokeText(L.team, ...P2(0, -0.705 + drop)); ctx.fillStyle = L.text; ctx.fillText(L.team, ...P2(0, -0.705 + drop));
    if (L.num) {
      ctx.font = `700 ${0.06 * h}px Oswald, sans-serif`;
      ctx.fillStyle = L.trim; ctx.fillText(L.num, ...P2(-0.07, -0.6 + drop));
    }
    ctx.restore();
    torso(); ctx.strokeStyle = INK; ctx.lineWidth = ow; ctx.stroke();
    ctx.fillStyle = "#16181d"; ctx.fillRect(...P2(-0.115, -0.475 + drop), 0.23 * h, 0.032 * h);
    // 手套那隻手
    const glove = k < 0.78 ? [-s * 0.02, -0.66 + drop] : [-s * (0.12 + 0.06 * st1), -0.6 + drop + 0.12 * f];
    tube([[-s * 0.15, -0.76 + drop], [-s * 0.14, -0.64 + drop], glove], 0.055, L.sleeve);
    blob(glove, 0.058, 0.062, L.glove);
    // 投球手：舉到後上方 → 放球（最高點）→ 跟進往下；放球前手上有球
    let hand;
    if (k < 0.78) hand = [s * 0.0, -0.64 + drop];
    else if (f <= 0) { const t = clamp((k - 0.78) / 0.22, 0, 1); hand = [s * (0.12 + 0.12 * Math.sin(t * Math.PI)), -0.6 - 0.42 * t + drop]; }
    else hand = [s * (0.2 - 0.35 * f), -1.02 + 0.6 * f + drop];
    tube([[s * 0.15, -0.76 + drop], [s * 0.22, -0.82 + drop + (hand[1] + 0.7) * 0.4], hand], 0.055, L.sleeve);
    if (k >= 0.78 && f <= 0) blob(hand, 0.03, 0.03, "#fbfaf4");
    // 頭、帽子（帽簷下的黑影）
    blob([0, -0.88 + drop], 0.066, 0.07, "#b98a6c");
    ctx.fillStyle = L.jersey; ctx.strokeStyle = INK; ctx.lineWidth = ow;
    ctx.beginPath(); ctx.arc(...P2(0, -0.9 + drop), 0.07 * h, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = INK; ctx.fillRect(...P2(-0.062, -0.895 + drop), 0.124 * h, 0.036 * h);
    ctx.fillStyle = shade(L.jersey, -0.25);
    ctx.beginPath(); ctx.ellipse(...P2(0, -0.9 + drop), 0.092 * h, 0.018 * h, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
  // 放球點（世界座標，z＝1）
  function releasePoint() {
    const s1 = sz(1);
    if (!throwH) return [0, (H * 0.062) / s1];
    const h = Math.min(H * 0.17, sw * 0.36);
    return [((throwH === "R" ? -1 : 1) * 0.12 * h) / s1, (h * 0.96) / s1];
  }

  // ── 打者（背面，站在本壘旁邊）＋球棒 ──
  // 本地座標：u 往本壘那邊為正、v 往上為正，單位是打者身高；右打站在畫面左邊
  // 球衣是球隊顏色，背後印名字（弧形）和背號；揮棒轉身時字會被壓扁
  function drawBatter(sp) {
    const m = side === "R" ? 1 : -1, L = BL, bw = BW;
    const Hb = zh / 0.43, fx = cx - m * zw * 1.08, fy = py + H * 0.012;   // 腳的位置（再往外，抬起的手肘會被手機螢幕切掉）
    const Q = (u, v) => [fx + m * u * Hb, fy - v * Hb];
    const ow = Math.max(1.5, Hb * 0.0075), off = Hb * 0.022;
    const t = clamp(sp, 0, 1);
    const s1 = easeOut(Math.min(t / 0.45, 1)), s2 = Math.max(0, (t - 0.45) / 0.55);
    const turn = s1 * 0.05;   // 揮棒時身體往本壘轉一點
    const poly = (pts) => { ctx.beginPath(); pts.forEach((q, i) => ctx[i ? "lineTo" : "moveTo"](...Q(...q))); ctx.closePath(); };
    // 一塊身體：平塗＋右下的暗面（同一形狀往左上挪一點蓋上亮色）＋黑色描邊
    const part = (pts, fill, dark = shade(fill, -0.42)) => {
      ctx.save(); poly(pts); ctx.clip();
      ctx.fillStyle = dark; ctx.fill();
      ctx.translate(-off, -off * 0.8); poly(pts); ctx.fillStyle = fill; ctx.fill();
      ctx.restore();
      poly(pts); ctx.strokeStyle = INK; ctx.lineWidth = ow; ctx.lineJoin = "round"; ctx.stroke();
    };
    const strip = (pts, ws) => {   // 粗細會變的肢體：折線＋每一點的寬度 → 多邊形
      const A = [], B = [];
      pts.forEach((q, i) => {
        const a = pts[Math.max(0, i - 1)], c = pts[Math.min(pts.length - 1, i + 1)];
        let dx = c[0] - a[0], dy = c[1] - a[1];
        const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l;
        const w = ws[i] / 2;
        A.push([q[0] - dy * w, q[1] + dx * w]); B.push([q[0] + dy * w, q[1] - dx * w]);
      });
      return [...A, ...B.reverse()];
    };
    const mixP = (a, c, k) => [lerp(a[0], c[0], k), lerp(a[1], c[1], k)];
    const path3 = (a, b2, c) => (t <= 0.45 ? mixP(a, b2, s1) : mixP(b2, c, s2));   // 預備 → 擊球 → 收棒
    // 影子
    ctx.fillStyle = "rgba(0,0,0,.33)";
    ctx.beginPath(); ctx.ellipse(...Q(0.01, 0.005), 0.27 * Hb, 0.045 * Hb, 0, 0, Math.PI * 2); ctx.fill();
    // 腳（白褲、球隊色長襪、釘鞋）
    const legs = [
      [[-0.07 * bw + turn * 0.3, 0.5], [-0.13, 0.27], [-0.135, 0.05]],
      [[0.075 * bw + turn * 0.6, 0.5], [0.13 + 0.03 * s1, 0.27], [0.16 + 0.045 * s1, 0.05]],
    ];
    for (const lg of legs) {
      part(strip(lg, [0.12 * bw, 0.088, 0.07]), "#efece2", "#bdb8aa");
      if (L.socks) part(strip([mixP(lg[1], lg[2], 0.5), lg[2]], [0.081, 0.071]), L.jersey);
      const [fu] = lg[2];
      ctx.fillStyle = "#15171c"; ctx.strokeStyle = INK; ctx.lineWidth = ow;
      ctx.beginPath(); ctx.ellipse(...Q(fu + 0.015, 0.03), 0.062 * Hb, 0.032 * Hb, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = L.trim;
      ctx.beginPath(); ctx.ellipse(...Q(fu + 0.02, 0.036), 0.03 * Hb, 0.008 * Hb, 0, 0, Math.PI * 2); ctx.fill();
    }
    // 手（參考主審視角的照片）：預備時雙手舉在頭旁邊、離本壘遠的那一側，球棒往後上方斜；
    // 上面那隻手的手肘抬高、朝離本壘遠的那邊，下面那隻手斜過胸前握在下面
    // → 掃過好球帶（球棒指向本壘）→ 收棒時手到靠本壘那側的肩膀上方、球棒繞到身後；手肘跟著動
    const HP = [[-0.06, 0.84], [0.24, 0.6], [0.1, 0.86]], ANG0 = 120;
    const hand = path3(...HP);   // 下面那隻手（握在握把尾端）
    // 球棒：角度從 u 軸算、往上為正；預備時往後上方斜，掃過時水平指向本壘，收棒時繞到身後（往畫面裡縮短）
    let ang, len = 0.45;
    if (t <= 0.45) ang = lerp(ANG0, 0, s1);
    else { ang = lerp(0, 165, s2); len *= 1 - 0.55 * Math.sin(Math.min(s2 * 1.4, 1) * Math.PI / 2) + 0.25 * s2; }
    const ar = (ang * Math.PI) / 180;
    const end = [hand[0] + Math.cos(ar) * len, hand[1] + Math.sin(ar) * len];
    const grip = (0.05 * len) / 0.45;
    const handTop = [hand[0] + Math.cos(ar) * grip, hand[1] + Math.sin(ar) * grip];   // 上面那隻手
    const eTop = path3([-0.25, 0.76], [0.03, 0.62], [-0.06, 0.78]);   // 上手的手肘：預備時抬高往外，擊球時收在身邊
    const eBot = path3([0.05, 0.69], [0.2, 0.66], [0.22, 0.8]);       // 下手的手肘：預備時斜過胸前，擊球時往本壘伸直
    const ST = [-0.13 * bw + turn, 0.765], SB = [0.135 * bw + turn, 0.765];   // 上手的肩膀（離本壘遠）、下手的肩膀（靠本壘）
    // 下面那隻手大半在身體前面被擋住，先畫
    part(strip([SB, eBot, hand], [0.075, 0.062, 0.05]), L.sleeve);
    part(strip([SB, mixP(SB, eBot, 0.5)], [0.088, 0.078]), L.jersey);
    // 身體（球衣背面）
    const curve = (a, c, e, n = 5) => Array.from({ length: n }, (_, i) => {   // 二次曲線上的點（圓圓的肩膀）
      const k = (i + 1) / n;
      return [(1 - k) ** 2 * a[0] + 2 * (1 - k) * k * c[0] + k * k * e[0], (1 - k) ** 2 * a[1] + 2 * (1 - k) * k * c[1] + k * k * e[1]];
    });
    const T = [[-0.1 * bw + turn, 0.49], [0.105 * bw + turn, 0.49], [0.13 * bw + turn, 0.62], [0.162 * bw + turn, 0.725],
      ...curve([0.162 * bw + turn, 0.725], [0.172 * bw + turn, 0.805], [0.055 + turn * 1.3, 0.805]),
      [-0.045 + turn * 1.3, 0.805],
      ...curve([-0.045 + turn * 1.3, 0.805], [-0.168 * bw + turn, 0.805], [-0.157 * bw + turn, 0.725]),
      [-0.125 * bw + turn, 0.62]];
    part(T, L.jersey);
    // 背號、名字（壓在球衣上，不超出身體）
    ctx.save(); poly(T); ctx.clip();
    const [nx, ny] = Q(0.005 + turn * 1.15, 0.615);
    ctx.translate(nx, ny); ctx.scale(1 - 0.45 * s1, 1);
    ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.lineJoin = "round";
    if (L.num) {
      ctx.font = `700 ${0.13 * Hb}px Oswald, sans-serif`;
      ctx.lineWidth = 0.022 * Hb; ctx.strokeStyle = INK; ctx.strokeText(L.num, 0, 0);
      ctx.lineWidth = 0.011 * Hb; ctx.strokeStyle = L.trim; ctx.strokeText(L.num, 0, 0);
      ctx.fillStyle = L.text; ctx.fillText(L.num, 0, 0);
    }
    const fs = 0.037 * Hb;
    ctx.font = `700 ${fs}px Oswald, sans-serif`;
    const chars = [...L.name], gap = fs * 0.1;
    const cw = chars.map((ch) => ctx.measureText(ch).width + gap);
    const total = cw.reduce((x, y) => x + y, 0) - gap, sc = Math.min(1, (0.21 * Hb * bw) / total);
    const Rr = 0.5 * Hb, cy = -0.11 * Hb + Rr;   // 名字排成往上拱的弧
    let a = -(total * sc) / 2 / Rr;
    for (let i = 0; i < chars.length; i++) {
      const w = cw[i] * sc;
      ctx.save(); ctx.translate(0, cy); ctx.rotate(a + (w - gap * sc) / 2 / Rr); ctx.translate(0, -Rr); ctx.scale(sc, 1);
      ctx.lineWidth = Math.max(1.5, 0.008 * Hb); ctx.strokeStyle = INK; ctx.strokeText(chars[i], 0, 0);
      ctx.fillStyle = L.text; ctx.fillText(chars[i], 0, 0);
      ctx.restore();
      a += w / Rr;
    }
    ctx.restore();
    // 皮帶
    part([[-0.102 * bw + turn, 0.468], [0.106 * bw + turn, 0.468], [0.108 * bw + turn, 0.502], [-0.104 * bw + turn, 0.502]], "#17191f", "#17191f");
    // 上面那隻手（短袖＋長袖內衣），從背後看得到
    part(strip([ST, eTop, handTop], [0.078, 0.064, 0.05]), L.sleeve);
    part(strip([ST, mixP(ST, eTop, 0.5)], [0.09, 0.08]), L.jersey);
    // 脖子（黑影）、頭盔（隊色、亮面反光、帽簷朝本壘）
    const hx = 0.03 + turn * 1.4, hv = 0.875;
    poly([[hx - 0.035, 0.795], [hx + 0.035, 0.795], [hx + 0.03, 0.85], [hx - 0.03, 0.85]]); ctx.fillStyle = INK; ctx.fill();
    part([[hx + 0.035, 0.866], [hx + 0.118, 0.858], [hx + 0.112, 0.838], [hx + 0.04, 0.836]], shade(L.jersey, -0.3));
    const [hX, hY] = Q(hx, hv);
    const helmet = () => { ctx.beginPath(); ctx.ellipse(hX, hY, 0.075 * Hb, 0.07 * Hb, 0, 0, Math.PI * 2); };
    ctx.save(); helmet(); ctx.clip();
    ctx.fillStyle = shade(L.jersey, -0.42); ctx.fill();
    ctx.translate(-off, -off * 0.8); helmet(); ctx.fillStyle = L.jersey; ctx.fill();
    ctx.restore();
    helmet(); ctx.strokeStyle = INK; ctx.lineWidth = ow; ctx.stroke();
    ctx.fillStyle = "rgba(255,255,255,.6)";
    ctx.beginPath(); ctx.ellipse(hX - 0.03 * Hb, hY - 0.032 * Hb, 0.024 * Hb, 0.011 * Hb, -0.55, 0, Math.PI * 2); ctx.fill();
    // 球棒
    const [x1, y1] = Q(...hand), [x2, y2] = Q(...end);
    const dx = x2 - x1, dy = y2 - y1, BLn = Math.hypot(dx, dy) || 1, nx2 = -dy / BLn, ny2 = dx / BLn;
    const w1 = 0.011 * Hb, w2 = 0.027 * Hb;
    if (t > 0.15 && t < 0.62) {   // 揮棒的殘影
      ctx.fillStyle = "rgba(255,255,255,.16)";
      const pa = Math.max(0, t - 0.12), e = easeOut(Math.min(pa / 0.45, 1)), ap = (lerp(ANG0, 0, e) * Math.PI) / 180;
      const hp = mixP(HP[0], HP[1], e);
      const [x3, y3] = Q(hp[0] + Math.cos(ap) * 0.45, hp[1] + Math.sin(ap) * 0.45);
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineTo(x3, y3); ctx.closePath(); ctx.fill();
    }
    const bat = (wa, wb, xa, ya, xb, yb) => {
      ctx.beginPath();
      ctx.moveTo(xa + nx2 * wa, ya + ny2 * wa); ctx.lineTo(xb + nx2 * wb, yb + ny2 * wb);
      ctx.arc(xb, yb, wb, Math.atan2(ny2, nx2), Math.atan2(ny2, nx2) + Math.PI, true);
      ctx.lineTo(xa - nx2 * wa, ya - ny2 * wa); ctx.closePath();
    };
    bat(w1, w2, x1, y1, x2, y2); ctx.fillStyle = L.bat[0]; ctx.fill();
    if (L.bat[1] !== L.bat[0]) {   // 雙色球棒：握把那段另一個顏色
      const xm = lerp(x1, x2, 0.42), ym = lerp(y1, y2, 0.42);
      bat(w1, lerp(w1, w2, 0.42), x1, y1, xm, ym); ctx.fillStyle = L.bat[1]; ctx.fill();
    }
    bat(w1, w2, x1, y1, x2, y2); ctx.strokeStyle = INK; ctx.lineWidth = ow * 0.8; ctx.stroke();
    ctx.strokeStyle = "rgba(255,255,255,.35)"; ctx.lineWidth = Math.max(1, w2 * 0.25);
    ctx.beginPath(); ctx.moveTo(lerp(x1, x2, 0.5) + nx2 * w2 * 0.35, lerp(y1, y2, 0.5) + ny2 * w2 * 0.35); ctx.lineTo(x2 + nx2 * w2 * 0.4, y2 + ny2 * w2 * 0.4); ctx.stroke();
    // 打擊手套（球隊第二色）
    ctx.fillStyle = L.trim; ctx.strokeStyle = INK; ctx.lineWidth = ow;
    for (const h2 of [hand, handTop]) {   // 下手先、上手後（上手壓在上面）
      ctx.beginPath(); ctx.arc(...Q(...h2), 0.026 * Hb, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
  }

  function drawBall(x, y, r, alpha = 1) {
    ctx.globalAlpha = alpha;
    ctx.fillStyle = "#fbfaf4";
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "rgba(0,0,0,.55)"; ctx.lineWidth = Math.max(1, r * 0.14); ctx.stroke();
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
  let particles = [], trail = [], flashes = [], tipUntil = 0, shownCoins = 0, intro = true;
  // 自動校正（GAME_DESIGN §12.1）：這支手機上玩家揮速球的平均早晚，理想時刻往那邊挪
  let cal = clamp(+localStorage.getItem("mdp-derby-cal") || 0, -R.CAL.max, R.CAL.max);
  const before = { per: [...(state.derby.per[o.bCard.id] || [0, 0])], hr: state.derby.best.hr, ft: state.derby.best.ft };
  const resetRound = () => { G = { outs: 0, hr: 0, streak: 0, coins: 0, best: 0, n: 0 }; shownCoins = 0; hud(); };

  function hud() {
    $(".dby-hr b").textContent = G.hr;
    $(".dby-coin b").textContent = shownCoins;
    // 出局數那條：還剩幾個出局（棒球）；連續全壘打 2 支以上在最後面加 🔥（第 3 支起有加成，會發亮）
    const stk = mode === "game" && G.streak >= 2 ? `<b class="stk ${G.streak >= R.PAY.streakFrom ? "hot" : ""}">🔥連${G.streak}</b>` : "";
    $(".dby-outs").innerHTML = mode === "practice" ? `<span class="pr">練習 ${4 - practiceLeft}/3</span>`
      : `<span>出局</span>${Array.from({ length: R.OUTS }, (_, i) => `<i class="${i < G.outs ? "on" : ""}"></i>`).join("")}${stk}`;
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
    P = { ...pc, t0, tRel: t0 + pc.windup, X0, Y0, Xt, Yt, arc, brk, res: null, stop: 0 };
    P.tArr = P.tRel + P.T;
    P.ideal = P.tArr + R.LAG + cal;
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
    const e = ts - P.ideal;
    resolve(e);
    if (P.type === "FF" && !P.ball && Math.abs(e) < R.CAL.within) {
      cal = R.calStep(cal, e);
      localStorage.setItem("mdp-derby-cal", String(Math.round(cal)));
    }
    if (mode === "game" && G.n <= 2) tip("");
  }

  function resolve(e) {
    const res = R.judge(P, e, b, rnd);
    P.res = res; P.e = e;
    const t = now();
    if (CONTACT.has(res.kind)) {
      P.hitAt = Math.max(t + 80, P.tArr - 10);
      P.stop = res.perfect ? STOP.perfect : res.kind === "hr" ? STOP.hr : STOP.other;
      P.shake = res.perfect ? 7 : res.kind === "hr" ? 4 : res.kind === "fly" || res.kind === "line" ? 2 : 0;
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
        addCoins(state, c);   // 打出來當下就存（畫面上的金幣等球落地飛過去才加）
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
      call(CALL[r.kind], [r.ft ? `${r.ft} ft` : "", timing, pitch].filter(Boolean).join(" · "), r.out ? "out" : "ok");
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

  // 鏡頭：全壘打時往球落下的看台推近，結束前拉回來；擊中時震一下
  function camera(t) {
    let z = 1, fx = W / 2, fy = H / 2, sx = 0, sy = 0;
    if (P?.res?.kind === "hr" && P.path && t > P.hitAt) {
      const cin = clamp((t - P.hitAt - P.stop) / (P.path.dur * 0.85), 0, 1);
      const cout = clamp((t - (P.nextAt - 750)) / 600, 0, 1);
      const c = smooth(cin) * (1 - smooth(cout));
      z = 1 + 0.42 * c;
      fx = lerp(W / 2, P.path.E[0], c); fy = lerp(H / 2, P.path.E[1] + H * 0.1, c);
    }
    if (P?.shake && P.hitAt && t > P.hitAt && t < P.hitAt + 260) {
      const q = (1 - (t - P.hitAt) / 260) ** 2;
      sx = (rnd() - 0.5) * 2 * P.shake * q; sy = (rnd() - 0.5) * 2 * P.shake * q;
      z += 0.03 * q;   // 稍微放大，震的時候邊邊不會露黑
    }
    const hw = W / 2 / z, hh = H / 2 / z;
    return { z, fx: clamp(fx, hw, W - hw), fy: clamp(fy, hh, H - hh), sx, sy };
  }
  const toScreen = (x, y) => [(x - cam.fx) * cam.z + W / 2 + cam.sx, (y - cam.fy) * cam.z + H / 2 + cam.sy];

  function draw(t) {
    cam = camera(t);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = "#000"; ctx.fillRect(0, 0, W, H);
    ctx.setTransform(dpr * cam.z, 0, 0, dpr * cam.z, dpr * (W / 2 - cam.fx * cam.z + cam.sx), dpr * (H / 2 - cam.fy * cam.z + cam.sy));
    ctx.drawImage(bg, 0, 0, W, H);
    drawBoard(t);
    drawFlashes(t);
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
    drawImpact(t);
    drawParticles();
    // 完美擊球：整個畫面白光一閃
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (P?.res?.perfect && P.hitAt && t > P.hitAt && t < P.hitAt + 180) {
      ctx.fillStyle = `rgba(255,250,230,${0.5 * (1 - (t - P.hitAt) / 180)})`;
      ctx.fillRect(0, 0, W, H);
    }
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
        const hi = clamp((r.ft - 340) / 150, 0, 1), [s0, s1] = stands();
        E = [cx + d * W * 0.3, lerp(s1 - (s1 - s0) * 0.15, s0 + (s1 - s0) * 0.12, hi)];
        C = [lerp(x0, E[0], 0.5), H * (0.02 - 0.08 * hi)]; dur = 1500; r1 = 0.16;
      } else if (r.kind === "fly") {
        E = [cx + d * W * 0.26, wallB + H * 0.05]; C = [lerp(x0, E[0], 0.5), H * 0.02]; dur = 1500; r1 = 0.22;
      } else if (r.kind === "line") {   // 平飛球：又低又快，落在外野（打得越遠越靠近全壘打牆）
        const k = clamp((r.ft - 190) / 180, 0, 1);
        E = [cx + d * W * 0.3, lerp(wallB + H * 0.11, wallB + H * 0.02, k)];
        C = [lerp(x0, E[0], 0.5), lerp(y0, E[1], 0.5) - H * (0.05 + 0.05 * k)]; dur = 650 + 400 * k; r1 = lerp(0.45, 0.24, k);
      } else if (r.kind === "pop") {    // 內野高飛：往上衝很高，掉回內野
        E = [cx + d * W * 0.12, my + H * 0.04]; C = [lerp(x0, E[0], 0.5), -H * 0.2]; dur = 1500; r1 = 0.4;
      } else if (r.kind === "foul") {
        const s = Math.sign(d || 1);
        E = [cx + s * W * 0.75, H * 0.2]; C = [cx + s * W * 0.3, H * 0.35]; dur = 650; r1 = 0.5;
      } else {
        E = [cx + d * W * 0.2, my + H * 0.02]; C = [lerp(x0, E[0], 0.5), lerp(y0, E[1], 0.5)]; dur = 700; r1 = 0.3;
      }
      P.path = { x0, y0, E, C, dur, r1 };
    }
    const { x0, y0, E, C, dur, r1 } = P.path;
    const u = clamp((t - P.hitAt - P.stop) / dur, 0, 1);
    const v = r.kind === "ground" || r.kind === "chase" || r.kind === "pop" ? u : r.kind === "line" ? 1 - (1 - u) ** 1.6 : easeOut(u);
    const x = (1 - v) ** 2 * x0 + 2 * (1 - v) * v * C[0] + v * v * E[0];
    let y = (1 - v) ** 2 * y0 + 2 * (1 - v) * v * C[1] + v * v * E[1];
    if (r.kind === "ground" || r.kind === "chase") y -= Math.abs(Math.sin(u * Math.PI * 3)) * H * 0.03 * (1 - u);
    const rad = rb * lerp(1, r1, v);
    // 全壘打的光尾（打者卡 LEGEND 以上有顏色）
    if (r.kind === "hr" && u > 0) {
      const tr = TRAIL[o.bInst.rarity];
      trail.push([x, y]);
      if (trail.length > 26) trail.shift();
      for (let i = 1; i < trail.length; i++) {
        const a = i / trail.length;
        ctx.strokeStyle = tr === "rainbow" ? `hsla(${(i * 14 + t / 4) % 360},90%,65%,${a * 0.8})` : tr ? `rgba(${tr},${a * 0.8})` : `rgba(255,255,255,${a * 0.35})`;
        ctx.lineWidth = Math.max(rad * 1.6, rb * 0.7) * a * (tr ? 1 : 0.6);
        ctx.lineCap = "round";
        ctx.beginPath(); ctx.moveTo(...trail[i - 1]); ctx.lineTo(...trail[i]); ctx.stroke();
      }
    }
    if (u < 1 || r.kind !== "foul") drawBall(x, y, Math.max(1.5, rad), r.kind === "foul" ? 1 - u : 1);
    // 沒有插畫（沒有大螢幕）時，距離寫在看台上面
    if (r.ft && !ready(img) && u < 1.2) {
      ctx.font = `700 ${Math.round(sw * 0.07)}px Oswald, sans-serif`;
      ctx.textAlign = "center"; ctx.textBaseline = "alphabetic"; ctx.fillStyle = r.kind === "hr" ? "#ffe08a" : "#e9e4d8";
      ctx.strokeStyle = "rgba(0,0,0,.6)"; ctx.lineWidth = 4;
      const txt = `${Math.round(r.ft * easeOut(u))} ft`;
      ctx.strokeText(txt, cx, hy - H * 0.05); ctx.fillText(txt, cx, hy - H * 0.05);
    }
    if (r.kind === "hr" && u >= 1 && !P.boom) { P.boom = true; P.boomAt = t; landed(E); }
  }
  // 全壘打落進看台：煙火、觀眾的閃光燈、金幣飛進右上角
  function landed(E) {
    fireworks(E[0], E[1], 0.8);
    const [s0] = stands();
    const top = Math.max(H * 0.06, s0 - H * 0.16);
    for (let i = 0; i < 2; i++) setTimeout(() => el.isConnected && fireworks(W * (0.2 + 0.6 * rnd()), lerp(top, s0, rnd() * 0.6), 1.3), 120 + i * 260);
    sfx.fireworks(2);
    if (mode === "game" && P.pay) flyCoins(...toScreen(...E), P.pay);
  }
  // 擊中瞬間：漫畫的爆炸星形
  function drawImpact(t) {
    if (!P?.path || !P.hitAt) return;
    const ia = t - P.hitAt;
    if (ia < 0 || ia > 230) return;
    const r = P.res, q = ia / 230;
    const rad = rb * (r.perfect ? 4.4 : r.kind === "hr" ? 3.5 : 2.4) * (0.5 + 0.6 * easeOut(Math.min(1, ia / 70)));
    const { x0, y0 } = P.path;
    ctx.globalAlpha = 1 - q * q;
    ctx.beginPath();
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2 + 0.2, rr = i % 2 ? rad * 0.5 : rad * (0.85 + 0.15 * ((i * 7) % 3));
      ctx.lineTo(x0 + Math.cos(a) * rr, y0 + Math.sin(a) * rr);
    }
    ctx.closePath();
    ctx.fillStyle = r.perfect ? "#ffe066" : "#ffffff"; ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke();
    ctx.globalAlpha = 1;
  }
  function drawFlashes(t) {
    if (P?.boomAt && t < P.boomAt + 1800) {
      const [s0, s1] = stands();
      for (let i = 0; i < 4; i++) flashes.push({ x: rnd() * W, y: lerp(s0, s1, rnd()), t0: t });
    }
    flashes = flashes.filter((q) => t - q.t0 < 160);
    ctx.fillStyle = "#fff";
    for (const q of flashes) {
      const a = 1 - (t - q.t0) / 160, r = 1 + 2.4 * a;
      ctx.globalAlpha = a;
      ctx.fillRect(q.x - r, q.y - 0.6, r * 2, 1.2); ctx.fillRect(q.x - 0.6, q.y - r, 1.2, r * 2);
    }
    ctx.globalAlpha = 1;
  }

  function fireworks(x, y, big = 1) {
    const cols = FIRE[o.bInst.rarity] || FIRE.COMMON;
    const n = Math.round((30 + 10 * (R.MULT[o.bInst.rarity] || 1)) * big);
    for (let i = 0; i < n; i++) {
      const a = rnd() * Math.PI * 2, v = (1.6 + rnd() * 3.2) * big * sw / 400;
      particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 0.6, life: 1, decay: 0.014 + rnd() * 0.01, col: cols[i % cols.length], w: 1.6 + rnd() * 1.6 });
    }
  }
  function drawParticles() {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.lineCap = "round";
    for (const q of particles) {
      const x = q.x, y = q.y;
      q.x += q.vx; q.y += q.vy; q.vy += 0.045; q.vx *= 0.985; q.vy *= 0.985; q.life -= q.decay;
      ctx.globalAlpha = Math.max(0, q.life);
      ctx.strokeStyle = q.col; ctx.lineWidth = q.w;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(q.x, q.y); ctx.stroke();
    }
    ctx.restore();
    particles = particles.filter((q) => q.life > 0);
  }
  // 金幣從落點飛到右上角，到了才加上去
  function flyCoins(x, y, amount) {
    const box = $(".dby-coin .coin-ico") || $(".dby-coin");
    const tr = box.getBoundingClientRect(), er = el.getBoundingClientRect();
    const tx = tr.left - er.left + tr.width / 2, ty = tr.top - er.top + tr.height / 2;
    const n = clamp(Math.round(amount / 3), 3, 9);
    for (let i = 0; i < n; i++) {
      const c = document.createElement("span");
      c.className = "dby-flycoin";
      c.innerHTML = coinIcon(20);
      el.append(c);
      const sx = x + (rnd() - 0.5) * 70, sy = y - 20 - rnd() * 50;
      const an = c.animate([
        { transform: `translate(${x}px,${y}px) scale(.5)`, opacity: 0 },
        { transform: `translate(${sx}px,${sy}px) scale(1.15)`, opacity: 1, offset: 0.3 },
        { transform: `translate(${tx}px,${ty}px) scale(.8)`, opacity: 1 },
      ], { duration: 760, delay: i * 55, easing: "cubic-bezier(.45,0,.6,1)", fill: "backwards" });
      an.onfinish = () => {
        c.remove();
        if (i === n - 1) {
          shownCoins = G.coins; hud();
          const cb = $(".dby-coin");
          cb.classList.remove("pop"); void cb.offsetWidth; cb.classList.add("pop");
          sfx.coinIn();
        }
      };
    }
  }

  // ── 開場：打者卡 VS 投手卡 ──
  let introTimer = 0;
  function endIntro() {
    if (!intro) return;
    intro = false;
    clearTimeout(introTimer);
    const it = $(".dby-intro");
    it?.classList.add("out");
    setTimeout(() => it?.remove(), 350);
    tip(mode === "practice" ? "練習 3 球：圓圈縮到跟球一樣大的時候點螢幕" : "點螢幕任何地方揮棒");
    newPitch(700);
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
      <div class="dby-res"><span class="dby-card"></span><div class="dby-big"><b>${G.hr}</b> 支全壘打</div></div>
      <p>最遠 <b>${G.best || "—"}</b>${G.best ? " ft" : ""} · 拿到 ${coinIcon(16)}<b>${G.coins}</b> <small class="hint">（×${mult}）</small></p>
      ${news.length ? `<p class="dby-new">🎉 新紀錄：${news.join("、")}</p>` : `<p class="hint">${shortName(o.bCard.name)} 的最佳：${per[0]} 轟 · 最遠 ${per[1] || "—"} ft</p>`}
      <div class="dby-btns"><button class="btn" data-a="again">再來一局</button><button class="btn ghost" data-a="change">換卡</button><button class="btn ghost" data-a="leave">離開</button></div>`);
    if (bThumb) $(".dby-card").replaceChildren(copyCanvas(bThumb));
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
    clearTimeout(introTimer);
    removeEventListener("resize", layout);
    removeEventListener("keydown", onKey);
    el.remove();
    o.onClose?.(action);
  }

  async function quit() {
    if (paused) return;   // 確認視窗已經開著
    if (over || intro) return close("leave");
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
    if (intro) return endIntro();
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
    if (e.code === "Space" || e.key === " ") {
      e.preventDefault();
      if (intro) return endIntro();
      if ($(".dby-end").classList.contains("hidden")) onSwing(stamp(e));
    }
    if (e.key === "Escape") quit();
  }
  addEventListener("keydown", onKey);
  addEventListener("resize", layout);

  // 自動測試用（網址有 ?dbytest 才開）：讀目前這一球的時間，遊戲本身不會用到
  if (location.search.includes("dbytest")) {
    window.__dby = { get P() { return P; }, get G() { return G; }, get mode() { return mode; }, get intro() { return intro; }, get cal() { return cal; }, skip: () => endIntro() };
  }
  resetRound();
  layout();
  if (!ready(img)) img.decode?.().then(() => { if (el.isConnected) layout(); }).catch(() => {});
  introTimer = setTimeout(endIntro, 2600);
  raf = requestAnimationFrame(frame);
}
