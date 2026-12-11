// 用 canvas 畫一張球員卡（風格 D 的復古紙卡）。畫面和下載的 PNG 是同一張。
// 卡上的字全部由這裡畫，插畫裡不含字（GAME_DESIGN.md §4.2）。
import { TIER, edLabel } from "./store.js";

export const W = 750, H = 1050;
const INK = "#2b2118", PAPER = "#f3ead6";
const imgCache = new Map();

export function loadImage(src) {
  if (!imgCache.has(src)) {
    imgCache.set(src, new Promise((res) => {
      const im = new Image();
      im.onload = () => res(im);
      im.onerror = () => res(null);
      im.src = src;
    }));
  }
  return imgCache.get(src);
}

export async function fontsReady() {
  await Promise.all([
    document.fonts.load('60px "Alfa Slab One"'),
    document.fonts.load('600 30px "Oswald"'),
  ]);
}

// 二刀流的投手面：role "P" 而且有投手版時，換成投手的季別、數據和插畫（還沒有投手插畫就沿用打者的）
export function asRole(card, role) {
  if (role !== "P" || !card.pitch) return card;
  const { line, stats, art } = card.pitch;
  return { ...card, line, stats, art: art.length ? art : card.art };
}

// 每張卡實體決定要用哪張插畫：已鎖定的用鎖定的；還沒有正式插畫時，依 artSeed 從現有的（可能是暫用）挑
// 插畫：先讀 web/ 裡的小 WebP（make_web_art.py 轉的；原圖 1 MB 上下，手機開包會等很久、卡片翻不開）；還沒轉的新圖才讀原圖
export async function artImage(card, inst) {
  const src = artFor(card, inst);
  if (!src) return null;
  return (await loadImage(src.replace(/\/([^/]+)\.(png|jpe?g)$/i, "/web/$1.webp"))) || loadImage(src);
}

export function artFor(card, inst) {
  if (inst.art && card.art.includes(inst.art)) return inst.art;
  if (!card.art.length) return null;
  return card.art[inst.artSeed % card.art.length];
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function shade(hex, f) {  // f<0 變暗，f>0 變亮
  const n = parseInt(hex.slice(1), 16);
  let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  const t = f < 0 ? 0 : 255, p = Math.abs(f);
  r = Math.round((t - r) * p + r); g = Math.round((t - g) * p + g); b = Math.round((t - b) * p + b);
  return `rgb(${r},${g},${b})`;
}

const paperPatterns = new Map();
function paper(ctx, base = PAPER) {
  if (!paperPatterns.has(base)) {
    const c = document.createElement("canvas");
    c.width = c.height = 256;
    const g = c.getContext("2d");
    g.fillStyle = base;
    g.fillRect(0, 0, 256, 256);
    let s = 7;
    const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 2600; i++) {
      g.fillStyle = rnd() < 0.5 ? "rgba(120,90,50,0.06)" : "rgba(255,255,255,0.10)";
      g.fillRect(rnd() * 256, rnd() * 256, 1 + rnd() * 2, 1 + rnd() * 2);
    }
    paperPatterns.set(base, ctx.createPattern(c, "repeat"));
  }
  return paperPatterns.get(base);
}

// 限量卡整張換紙色（使用者 2026-12-07 選 B 版）：翡翠＝淡綠紙、黑金＝黑底金字、1/1＝珍珠彩虹紙
const DEFAULT_INK = { paper: PAPER, ink: INK, sub: "#5a4a3a", top: "#3a2f25", statsBg: "rgba(255,255,255,0.35)", artLine: INK };
const LIMITED_INK = {
  EMERALD: { paper: "#dff2e5", ink: "#0f3d28", sub: "#2f6b4f", top: "#1d4a35", statsBg: "rgba(255,255,255,0.45)", artLine: "#0f3d28" },
  BLACKGOLD: { paper: "#17140f", ink: "#f2cf6a", sub: "#c9a54a", top: "#e8c35a", statsBg: "rgba(255,215,120,0.07)", artLine: "#d6b049" },
  ONEOFONE: { ...DEFAULT_INK, paper: "#f4f0fb", holo: true },
};
const palette = (rarity) => LIMITED_INK[rarity] || DEFAULT_INK;

// 固定種子的亂數：同一張卡每次畫出來的特效都一樣
export function seeded(seed) {
  let s = (Math.abs(seed) % 2147483646) + 1;
  return () => ((s = (s * 16807) % 2147483647) / 2147483647);
}
// 翡翠卡的寶石切面（卡片座標，預設是插圖區）：卡面畫的和網頁上動態光用的是同一組三角形
// 每片：p＝三個頂點、k＝離中間多遠（0＝球員所在、不蓋）、al＝亮度、light＝偏白還是偏綠
export const ART_BOX = [50, 112, 650, 540];
export function emeraldFacets(inst, x = ART_BOX[0], y = ART_BOX[1], w = ART_BOX[2], h = ART_BOX[3]) {
  const rnd = seeded(inst.artSeed + 11);
  const cx = x + w / 2, cy = y + h * 0.45, step = 62;
  const nx = Math.ceil(w / step), ny = Math.ceil(h / step), pts = [];
  for (let j = 0; j <= ny; j++) {
    pts.push([]);
    for (let i = 0; i <= nx; i++) {
      const edge = i === 0 || j === 0 || i === nx || j === ny;
      pts[j].push([Math.min(x + i * step, x + w) + (edge ? 0 : (rnd() - 0.5) * step * 0.7),
        Math.min(y + j * step, y + h) + (edge ? 0 : (rnd() - 0.5) * step * 0.7)]);
    }
  }
  const out = [];
  const tri = (a, b, c) => {
    const d = Math.hypot(((a[0] + b[0] + c[0]) / 3 - cx) / w, ((a[1] + b[1] + c[1]) / 3 - cy) / h);
    const k = Math.min(Math.max((d - 0.22) / 0.4, 0), 1);
    if (k) out.push({ p: [a, b, c], k, al: k * (0.06 + rnd() * 0.26), light: rnd() < 0.3 });
  };
  for (let j = 0; j < ny; j++) {
    for (let i = 0; i < nx; i++) {
      const [p1, p2, p3, p4] = [pts[j][i], pts[j][i + 1], pts[j + 1][i], pts[j + 1][i + 1]];
      if ((i + j) % 2) { tri(p1, p2, p4); tri(p1, p4, p3); } else { tri(p1, p2, p3); tri(p2, p4, p3); }
    }
  }
  return out;
}

// 閃光點的位置（避開中間的球員）：卡面畫的和網頁上一閃一閃的是同一批
export function sparkleSpots(inst, seed, n, rMin, rMax, hole, [x, y, w, h] = ART_BOX) {
  const rnd = seeded(inst.artSeed + seed), cx = x + w / 2, cy = y + h * 0.45, out = [];
  for (let i = 0; i < n; i++) {
    const sx = x + rnd() * w, sy = y + rnd() * h, r = rMin + rnd() * (rMax - rMin);
    if (Math.hypot((sx - cx) / w, (sy - cy) / h) >= hole) out.push([sx, sy, r]);
  }
  return out;
}
// 黑金卡的金箔碎片（卡片座標）：紙面邊緣一圈＋插圖外圍。網頁上的金光只照亮這些碎片
function flakePoly(x, y, r, rnd) {
  const n = 5 + Math.floor(rnd() * 3), a0 = rnd() * Math.PI, pts = [];
  for (let i = 0; i < n; i++) {
    const a = a0 + (i / n) * Math.PI * 2, rr2 = r * (0.45 + rnd() * 0.7);
    pts.push([x + Math.cos(a) * rr2, y + Math.sin(a) * rr2 * 0.7]);
  }
  return pts;
}
export function goldFlakes(inst) {
  const B = 26, edge = [], art = [];
  let rnd = seeded(inst.artSeed + 5);
  for (let i = 0; i < 46; i++) {
    const side = i % 4, t = rnd();
    const fx = side < 2 ? B + 4 + rnd() * 18 + (side ? W - 2 * B - 30 : 0) : B + t * (W - 2 * B);
    const fy = side < 2 ? B + t * (H - 2 * B) : B + 4 + rnd() * 18 + (side === 3 ? H - 2 * B - 30 : 0);
    const alpha = 0.5 + rnd() * 0.5, color = GOLDS[Math.floor(rnd() * GOLDS.length)];
    edge.push({ pts: flakePoly(fx, fy, 2 + rnd() * 5, rnd), alpha, color });
  }
  const [x, y, w, h] = ART_BOX, cx = x + w / 2, cy = y + h * 0.45;
  rnd = seeded(inst.artSeed + 23);
  for (let i = 0; i < 70; i++) {
    const fx = x + rnd() * w, fy = y + rnd() * h;
    const d = Math.hypot((fx - cx) / w, (fy - cy) / h);
    if (d < 0.32 + rnd() * 0.08) continue;
    const alpha = 0.55 + rnd() * 0.45, color = GOLDS[Math.floor(rnd() * GOLDS.length)];
    art.push({ pts: flakePoly(fx, fy, 3 + rnd() * (d > 0.5 ? 12 : 6), rnd), alpha, color });
  }
  return { edge, art };
}
export function fillPoly(ctx, pts) {
  ctx.beginPath();
  pts.forEach((p, i) => ctx[i ? "lineTo" : "moveTo"](...p));
  ctx.closePath();
  ctx.fill();
}
// 1/1 的全像防偽膜（插圖大小）：mode "card"＝卡面用（彩虹斜帶＋淡淡的微字）、"mask"＝網頁上光照的遮罩（只有微字）
export function holoFilm(inst, w, h, mode = "card") {
  const off = document.createElement("canvas");
  off.width = w; off.height = h;
  const g = off.getContext("2d");
  g.save();
  g.translate(w / 2, h / 2);
  g.rotate((inst.foil.angle * Math.PI) / 180);
  if (mode === "card") {
    for (let i = -9; i <= 9; i++) {
      g.fillStyle = `hsla(${(inst.foil.hue + i * 40 + 720) % 360},95%,62%,0.22)`;
      g.fillRect(i * 64 - 30, -h, 58, h * 2);
    }
  }
  g.rotate(-0.25);
  g.font = '600 15px "Oswald"';
  g.fillStyle = mode === "card" ? "rgba(255,255,255,0.35)" : "#fff";
  for (let r = -26; r <= 26; r++) g.fillText("1 OF 1 · ONE OF ONE · ".repeat(8), -w * 1.2 + (r % 2) * 40, r * 26);
  g.restore();
  g.globalCompositeOperation = "destination-out";  // 中間淡掉，球員保持清楚
  const hole = g.createRadialGradient(w / 2, h * 0.45, w * 0.12, w / 2, h * 0.45, w * 0.55);
  hole.addColorStop(0, "rgba(0,0,0,0.85)");
  hole.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = hole;
  g.fillRect(0, 0, w, h);
  return off;
}

// 四芒星（閃光）
export function sparkle(ctx, x, y, r) {
  ctx.beginPath();
  ctx.moveTo(x, y - r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.quadraticCurveTo(x, y, x, y + r);
  ctx.quadraticCurveTo(x, y, x - r, y); ctx.quadraticCurveTo(x, y, x, y - r); ctx.closePath();
  ctx.fill();
}
const GOLDS = ["#f8e08a", "#d6a93a", "#fff1b8", "#b8861b", "#ffd86b"];

function fitFont(ctx, text, family, weight, start, min, maxW) {
  let size = start;
  do {
    ctx.font = `${weight} ${size}px ${family}`;
    if (ctx.measureText(text).width <= maxW) break;
    size -= 2;
  } while (size > min);
  return size;
}

function frameStyle(ctx, rarity, card, inst) {
  if (rarity === "RARE") {
    const g = ctx.createLinearGradient(0, 0, W, H);
    const h0 = inst.foil.hue;
    const stops = ["#d9dde3", `hsl(${h0},70%,82%)`, "#f7f9fb", `hsl(${(h0 + 120) % 360},70%,80%)`,
      "#b9c0c9", `hsl(${(h0 + 240) % 360},70%,82%)`, "#eef1f4"];
    stops.forEach((c, i) => g.addColorStop(i / (stops.length - 1), c));
    return g;
  }
  if (rarity === "LEGEND") {
    const g = ctx.createLinearGradient(0, 0, W, H);
    ["#7a5410", "#f6dc7c", "#b8861b", "#fff2b8", "#9c6c12", "#f1cf63", "#6e4a0c"]
      .forEach((c, i, a) => g.addColorStop(i / (a.length - 1), c));
    return g;
  }
  if (rarity === "EMERALD") {  // 限量·翡翠：深淺交錯的綠寶石光澤
    const g = ctx.createLinearGradient(0, 0, W, H);
    ["#05331f", "#1f9e6a", "#0b5e3e", "#a8f7cf", "#0d6b45", "#33c98a", "#04291a"]
      .forEach((c, i, a) => g.addColorStop(i / (a.length - 1), c));
    return g;
  }
  if (rarity === "BLACKGOLD") {  // 限量·黑金：黑底，金線另外畫
    const g = ctx.createLinearGradient(0, 0, W, H);
    ["#060606", "#24201a", "#0a0a0a", "#2f2716", "#070707"].forEach((c, i, a) => g.addColorStop(i / (a.length - 1), c));
    return g;
  }
  if (rarity === "ONEOFONE") {  // 唯一 1/1：全息彩虹
    const g = ctx.createLinearGradient(0, 0, W, H);
    const h0 = inst.foil.hue;
    for (let i = 0; i <= 8; i++) g.addColorStop(i / 8, `hsl(${(h0 + i * 45) % 360},85%,${i % 2 ? 78 : 62}%)`);
    return g;
  }
  return card.primary;
}

// 外框內側的壓線（LEGEND 以上）
function frameLines(ctx, rarity) {
  const line = (inset, color, w) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = w;
    rr(ctx, inset, inset, W - inset * 2, H - inset * 2, 30 - inset * 0.6);
    ctx.stroke();
  };
  if (rarity === "LEGEND") line(12, "rgba(255,248,210,0.9)", 3);
  else if (rarity === "EMERALD") line(12, "rgba(210,255,232,0.85)", 3);
  else if (rarity === "BLACKGOLD") {
    const g = ctx.createLinearGradient(0, 0, W, H);
    ["#8a5f10", "#f8e08a", "#b8861b", "#fff4c4", "#9c6c12"].forEach((c, i, a) => g.addColorStop(i / (a.length - 1), c));
    line(6, g, 5);
    line(16, g, 2);
  } else if (rarity === "ONEOFONE") {
    line(8, "rgba(255,255,255,0.95)", 4);
    line(17, "rgba(255,240,180,0.9)", 2);
  }
}

function drawPlaceholder(ctx, card, x, y, w, h) {
  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, shade(card.primary, 0.25));
  g.addColorStop(1, shade(card.primary, -0.35));
  ctx.fillStyle = g;
  ctx.fillRect(x, y, w, h);
  // 速度線
  ctx.save();
  ctx.strokeStyle = "rgba(255,255,255,0.10)";
  ctx.lineWidth = 3;
  const cx = x + w * 0.5, cy = y + h * 0.45;
  for (let a = 0; a < Math.PI * 2; a += Math.PI / 28) {
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 150, cy + Math.sin(a) * 150);
    ctx.lineTo(cx + Math.cos(a) * 700, cy + Math.sin(a) * 700);
    ctx.stroke();
  }
  // 網點（越下面越大）
  ctx.fillStyle = shade(card.secondary, -0.2);
  ctx.globalAlpha = 0.35;
  for (let yy = y + 8; yy < y + h; yy += 16) {
    const r = 1 + ((yy - y) / h) * 5.5;
    for (let xx = x + ((yy / 16) % 2 ? 8 : 0); xx < x + w; xx += 16) {
      ctx.beginPath();
      ctx.arc(xx, yy, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
  // 大背號
  const num = card.number || "?";
  ctx.save();
  ctx.font = `${num.length > 1 ? 260 : 320}px "Alfa Slab One"`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";
  ctx.lineWidth = 16;
  ctx.strokeStyle = INK;
  ctx.strokeText(num, cx, cy + 10);
  ctx.fillStyle = PAPER;
  ctx.fillText(num, cx, cy + 10);
  ctx.restore();
  // 「插畫繪製中」
  ctx.save();
  ctx.font = '600 26px "Noto Sans CJK TC","Noto Sans TC",sans-serif';
  const label = "插畫繪製中";
  const lw = ctx.measureText(label).width + 40;
  rr(ctx, cx - lw / 2, y + h - 150, lw, 42, 21);
  ctx.fillStyle = "rgba(20,16,12,0.75)";
  ctx.fill();
  ctx.fillStyle = PAPER;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, cx, y + h - 129);
  ctx.restore();
}

function drawImageCover(ctx, im, x, y, w, h) {
  const s = Math.max(w / im.width, h / im.height);
  const sw = w / s, sh = h / s;
  ctx.drawImage(im, (im.width - sw) / 2, (im.height - sh) / 2, sw, sh, x, y, w, h);
}

function skyTint(ctx, sky, x, y, w, h) {
  if (sky === "dusk") {
    ctx.globalCompositeOperation = "soft-light";
    ctx.fillStyle = "rgba(255,110,30,0.65)";
    ctx.fillRect(x, y, w, h);
    ctx.globalCompositeOperation = "multiply";
    const g = ctx.createLinearGradient(x, y, x, y + h);
    g.addColorStop(0, "rgba(255,170,120,0.45)");
    g.addColorStop(1, "rgba(255,230,200,0.10)");
    ctx.fillStyle = g;
    ctx.fillRect(x, y, w, h);
  } else if (sky === "night") {
    ctx.globalCompositeOperation = "multiply";
    const g = ctx.createLinearGradient(x, y, x, y + h);
    g.addColorStop(0, "rgba(25,35,95,0.85)");
    g.addColorStop(0.6, "rgba(70,80,140,0.55)");
    g.addColorStop(1, "rgba(120,120,150,0.35)");
    ctx.fillStyle = g;
    ctx.fillRect(x, y, w, h);
    ctx.globalCompositeOperation = "screen";
    for (const lx of [0.12, 0.88]) {  // 球場燈
      const lg = ctx.createRadialGradient(x + w * lx, y + h * 0.18, 4, x + w * lx, y + h * 0.18, w * 0.35);
      lg.addColorStop(0, "rgba(255,250,220,0.75)");
      lg.addColorStop(1, "rgba(255,250,220,0)");
      ctx.fillStyle = lg;
      ctx.fillRect(x, y, w, h);
    }
  }
  ctx.globalCompositeOperation = "source-over";
}

// 夜間（2026-12-10 使用者選的 D 版）：背景（天空、看台、草地）調成夜晚＋球場燈，
// 再用遮罩把原本的球員蓋回去，球員不會被壓暗。在跟輸出一樣解析度的小畫布上做完再貼回卡片
function nightMasked(ctx, im, mask, x, y, w, h, scale) {
  const W = Math.round(w * scale), H = Math.round(h * scale);
  const make = () => { const c = document.createElement("canvas"); c.width = W; c.height = H; return c; };
  const bg = make(), b = bg.getContext("2d");
  drawImageCover(b, im, 0, 0, W, H);
  b.globalCompositeOperation = "multiply";
  const g = b.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, "rgba(18,26,80,0.92)");
  g.addColorStop(0.55, "rgba(45,55,120,0.7)");
  g.addColorStop(1, "rgba(90,95,140,0.45)");
  b.fillStyle = g;
  b.fillRect(0, 0, W, H);
  b.globalCompositeOperation = "screen";
  for (const lx of [0.12, 0.88]) {  // 球場燈
    const lg = b.createRadialGradient(W * lx, H * 0.18, 4 * scale, W * lx, H * 0.18, W * 0.35);
    lg.addColorStop(0, "rgba(255,250,220,0.6)");
    lg.addColorStop(1, "rgba(255,250,220,0)");
    b.fillStyle = lg;
    b.fillRect(0, 0, W, H);
  }
  const p = make(), pc = p.getContext("2d");
  drawImageCover(pc, im, 0, 0, W, H);
  pc.globalCompositeOperation = "destination-in";
  drawImageCover(pc, mask, 0, 0, W, H);
  b.globalCompositeOperation = "source-over";
  b.drawImage(p, 0, 0);
  ctx.drawImage(bg, x, y, w, h);
}

function foilArt(ctx, rarity, inst, x, y, w, h) {
  ctx.save();
  if (rarity === "RARE") {
    ctx.globalCompositeOperation = "screen";
    ctx.translate(x + w / 2, y + h / 2);
    ctx.rotate((inst.foil.angle * Math.PI) / 180);
    for (let i = -6; i <= 6; i++) {
      const sw = 14 + (Math.abs(i * 7) % 4) * 10;
      ctx.fillStyle = `rgba(255,255,255,${0.14 + (Math.abs(i) % 3) * 0.05})`;
      ctx.fillRect(i * 85 - sw / 2, -h, sw, h * 2);
    }
  } else if (rarity === "LEGEND") {
    // 光芒放射：中間（球員所在）完全透明，往外才慢慢出現，球員不會被蓋成霧霧的
    ctx.globalCompositeOperation = "screen";
    const cx = x + w / 2, cy = y + h * 0.42, R = Math.hypot(w, h) * 0.6;
    ctx.save();  // 用 save/restore，不可以 setTransform 歸零，否則縮圖的 scale 會不見、光暈跑位
    ctx.translate(cx, cy);
    ctx.rotate((inst.foil.angle * Math.PI) / 180);
    const ray = (a) => {
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, R);
      g.addColorStop(0, "rgba(255,225,120,0)");
      g.addColorStop(0.28, "rgba(255,225,120,0)");
      g.addColorStop(0.7, `rgba(255,225,120,${a})`);
      g.addColorStop(1, `rgba(255,225,120,${a * 0.7})`);
      return g;
    };
    const strong = ray(0.28), soft = ray(0.13);
    for (let i = 0; i < 24; i++) {
      ctx.rotate((Math.PI * 2) / 24);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-38, -900);
      ctx.lineTo(38, -900);
      ctx.closePath();
      ctx.fillStyle = i % 2 ? strong : soft;
      ctx.fill();
    }
    ctx.restore();
    // 金色暗角：只讓插圖邊緣泛金光，中間不加亮
    ctx.globalCompositeOperation = "screen";
    const vg = ctx.createRadialGradient(cx, cy, w * 0.38, cx, cy, w * 0.8);
    vg.addColorStop(0, "rgba(255,200,70,0)");
    vg.addColorStop(1, "rgba(255,200,70,0.22)");
    ctx.fillStyle = vg;
    ctx.fillRect(x, y, w, h);
  } else if (rarity === "EMERALD") {
    // 寶石切面：三角形的切面反光，越靠外圍越亮，中間（球員）不蓋（網頁上的動態光用同一組切面，§4.3）
    ctx.globalCompositeOperation = "screen";
    for (const f of emeraldFacets(inst, x, y, w, h)) {
      ctx.beginPath(); ctx.moveTo(...f.p[0]); ctx.lineTo(...f.p[1]); ctx.lineTo(...f.p[2]); ctx.closePath();
      ctx.fillStyle = f.light ? `rgba(225,255,238,${f.al})` : `rgba(60,225,145,${f.al})`;
      ctx.fill();
      ctx.strokeStyle = `rgba(200,255,225,${f.k * 0.35})`;
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
    ctx.fillStyle = "rgba(235,255,245,0.95)";
    for (const [sx, sy, r] of sparkleSpots(inst, 12, 9, 6, 16, 0.3)) sparkle(ctx, sx, sy, r);
  } else if (rarity === "BLACKGOLD") {
    // 金箔：四周壓暗、外圍散落金箔碎片、一道斜斜的金色光帶
    const cx = x + w / 2, cy = y + h * 0.45;
    ctx.globalCompositeOperation = "multiply";
    const dv = ctx.createRadialGradient(cx, cy, w * 0.32, cx, cy, w * 0.85);
    dv.addColorStop(0, "rgba(0,0,0,0)");
    dv.addColorStop(1, "rgba(20,14,4,0.8)");
    ctx.fillStyle = dv;
    ctx.fillRect(x, y, w, h);
    ctx.globalCompositeOperation = "screen";
    const band = ctx.createLinearGradient(x, y + h * 0.1, x + w * 0.55, y + h * 0.7);
    band.addColorStop(0, "rgba(255,210,110,0)");
    band.addColorStop(0.45, "rgba(255,210,110,0.0)");
    band.addColorStop(0.5, "rgba(255,226,150,0.32)");
    band.addColorStop(0.55, "rgba(255,210,110,0.0)");
    band.addColorStop(1, "rgba(255,210,110,0)");
    ctx.fillStyle = band;
    ctx.fillRect(x, y, w, h);
    ctx.globalCompositeOperation = "source-over";
    for (const f of goldFlakes(inst).art) {
      ctx.globalAlpha = f.alpha;
      ctx.fillStyle = f.color;
      fillPoly(ctx, f.pts);
    }
    ctx.globalAlpha = 1;
  } else if (rarity === "ONEOFONE") {
    // 全像防偽膜：彩虹斜帶＋重複的「1 OF 1」微字＋星光，中間（球員）淡掉
    ctx.globalCompositeOperation = "screen";
    ctx.drawImage(holoFilm(inst, w, h, "card"), x, y);
    ctx.fillStyle = "rgba(255,255,255,0.95)";
    for (const [sx, sy, r] of sparkleSpots(inst, 37, 22, 4, 13, 0.28)) sparkle(ctx, sx, sy, r);
  }
  ctx.restore();
}

// 稀有度戳章的樣子（底色、字色、框色）
function stampStyle(ctx, rarity, x, w) {
  switch (rarity) {
    case "RARE": return { bg: "#7d8794", fg: "#fff", line: INK };
    case "LEGEND": return { bg: "#b8861b", fg: "#fff", line: INK };
    case "EMERALD": return { bg: "#0f7a4c", fg: "#eafff3", line: "#03301d" };
    case "BLACKGOLD": return { bg: "#111", fg: "#f6d77a", line: "#c9a23c" };
    case "ONEOFONE": {
      const g = ctx.createLinearGradient(x, 0, x + w, 0);
      for (let i = 0; i <= 6; i++) g.addColorStop(i / 6, `hsl(${i * 60},80%,55%)`);
      return { bg: g, fg: "#fff", line: INK, shadow: true };
    }
    default: return { bg: "transparent", fg: "#5a4a3a", line: "#5a4a3a" };
  }
}

// 畫一張卡，回傳 canvas。scale 用來畫縮圖（圖鑑）。
export async function renderCard(card, inst, scale = 1, target = null, role = "B") {
  card = asRole(card, role);
  const c = target || document.createElement("canvas");
  c.width = Math.round(W * scale);
  c.height = Math.round(H * scale);
  const ctx = c.getContext("2d");
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  const rarity = inst.rarity;
  const artSrc = artFor(card, inst);
  const im = await artImage(card, inst);
  // 夜間版用球員遮罩（make_masks.py 產生）：只有背景變夜晚，球員保持原本亮度
  const mask = im && inst.sky === "night" && card.mask?.[artSrc] ? await loadImage(card.mask[artSrc]) : null;

  // 外框
  rr(ctx, 0, 0, W, H, 30);
  ctx.fillStyle = frameStyle(ctx, rarity, card, inst);
  ctx.fill();
  frameLines(ctx, rarity);
  // 紙面
  const B = 26, pal = palette(rarity);
  rr(ctx, B, B, W - 2 * B, H - 2 * B, 14);
  ctx.fillStyle = paper(ctx, pal.paper);
  ctx.fill();
  if (rarity === "BLACKGOLD") {
    for (const f of goldFlakes(inst).edge) {
      ctx.globalAlpha = f.alpha;
      ctx.fillStyle = f.color;
      fillPoly(ctx, f.pts);
    }
    ctx.globalAlpha = 1;
  }
  if (pal.holo) {  // 1/1：珍珠紙＋淡淡的彩虹
    const hg = ctx.createLinearGradient(0, 0, W, H);
    for (let i = 0; i <= 6; i++) hg.addColorStop(i / 6, `hsla(${(inst.foil.hue + i * 60) % 360},90%,70%,0.22)`);
    rr(ctx, B, B, W - 2 * B, H - 2 * B, 14);
    ctx.fillStyle = hg;
    ctx.fill();
  }

  // 上方：季別＋球隊・守位
  ctx.fillStyle = pal.top;
  ctx.font = '500 25px "Oswald"';
  ctx.textBaseline = "middle";
  ctx.fillText(card.line, 54, 72);
  const tag = `${card.team} · ${card.pos}`;
  ctx.font = '600 26px "Oswald"';
  const tw = ctx.measureText(tag).width + 40;
  rr(ctx, W - 54 - tw, 50, tw, 44, 22);
  ctx.fillStyle = card.primary;
  ctx.fill();
  ctx.fillStyle = "#fff";
  ctx.textAlign = "center";
  ctx.fillText(tag, W - 54 - tw / 2, 73);
  ctx.textAlign = "left";

  // 插圖區
  const ax = 50, ay = 112, aw = W - 100, ah = 540;
  ctx.save();
  rr(ctx, ax, ay, aw, ah, 8);
  ctx.clip();
  if (im) {
    if (mask) nightMasked(ctx, im, mask, ax, ay, aw, ah, scale);
    else {
      drawImageCover(ctx, im, ax, ay, aw, ah);
      skyTint(ctx, inst.sky, ax, ay, aw, ah);
    }
  } else {
    drawPlaceholder(ctx, card, ax, ay, aw, ah);
  }
  foilArt(ctx, rarity, inst, ax, ay, aw, ah);
  ctx.restore();
  rr(ctx, ax, ay, aw, ah, 8);
  ctx.strokeStyle = pal.artLine;
  ctx.lineWidth = 5;
  ctx.stroke();
  if (im && card.number) {  // 插圖右上角的背號
    ctx.save();
    ctx.font = '78px "Alfa Slab One"';
    ctx.textAlign = "right";
    ctx.textBaseline = "top";
    ctx.lineWidth = 10;
    ctx.lineJoin = "round";
    ctx.strokeStyle = PAPER;
    ctx.strokeText(card.number, ax + aw - 22, ay + 18);
    ctx.fillStyle = card.primary;
    ctx.fillText(card.number, ax + aw - 22, ay + 18);
    ctx.restore();
  }

  // 名字橫幅（水平，壓在插圖下緣）
  const by = 612, bh = 112, bx = 44, bw = W - 88;
  ctx.fillStyle = card.secondary;
  ctx.fillRect(bx + 8, by + 8, bw, bh);
  ctx.fillStyle = card.primary;
  ctx.fillRect(bx, by, bw, bh);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  ctx.strokeRect(bx, by, bw, bh);
  const name = card.name.toUpperCase();
  fitFont(ctx, name, '"Alfa Slab One"', "", 58, 30, bw - 60);
  ctx.fillStyle = "#fff";
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.fillText(name, W / 2, by + 66);
  ctx.font = '500 22px "Oswald"';
  ctx.fillStyle = "rgba(255,255,255,0.85)";
  ctx.fillText(`B/T ${card.bt}`, W / 2, by + 96);

  // 四格數據
  const sy = 752, sh = 128, sx = 50, sw = W - 100;
  ctx.fillStyle = pal.statsBg;
  ctx.fillRect(sx, sy, sw, sh);
  ctx.strokeStyle = pal.ink;
  ctx.lineWidth = 4;
  ctx.strokeRect(sx, sy, sw, sh);
  const cw = sw / 4;
  card.stats.forEach(([label, val], i) => {
    const cx = sx + cw * i + cw / 2;
    if (i) {
      ctx.save();
      ctx.setLineDash([8, 7]);
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(sx + cw * i, sy + 12);
      ctx.lineTo(sx + cw * i, sy + sh - 12);
      ctx.stroke();
      ctx.restore();
    }
    fitFont(ctx, val, '"Alfa Slab One"', "", 50, 28, cw - 24);
    ctx.fillStyle = pal.ink;
    ctx.fillText(val, cx, sy + 72);
    ctx.font = '500 22px "Oswald"';
    ctx.fillStyle = pal.sub;
    ctx.fillText(label, cx, sy + 108);
  });

  // 下方：可守位置、稀有度、流水號
  ctx.textAlign = "left";
  ctx.font = '500 22px "Oswald"';
  ctx.fillStyle = pal.sub;
  ctx.fillText(`POS  ${card.eligible.join(" · ")}`, 54, 924);
  // 稀有度戳章（限量卡加上編號 03/10）
  const ed = edLabel(inst);
  const mark = TIER[rarity].mark + (ed && rarity !== "ONEOFONE" ? `  ${ed}` : "");
  ctx.font = '600 28px "Oswald"';
  const mw = ctx.measureText(mark).width + 36;
  const st = stampStyle(ctx, rarity, 0, mw);
  ctx.save();
  ctx.translate(54, 948);
  ctx.rotate(-0.03);
  rr(ctx, 0, 0, mw, 50, 6);
  ctx.fillStyle = st.bg;
  ctx.fill();
  ctx.strokeStyle = st.line;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = st.fg;
  ctx.textBaseline = "middle";
  if (st.shadow) { ctx.lineWidth = 4; ctx.strokeStyle = "rgba(0,0,0,.55)"; ctx.strokeText(mark, 18, 26); }
  ctx.fillText(mark, 18, 26);
  ctx.restore();
  // 流水號與日期
  ctx.textAlign = "right";
  ctx.textBaseline = "alphabetic";
  ctx.font = '34px "Alfa Slab One"';
  ctx.fillStyle = pal.ink;
  ctx.fillText(`No.${String(inst.serial).padStart(4, "0")}`, W - 54, 935);
  ctx.font = '500 20px "Oswald"';
  ctx.fillStyle = pal.sub;
  ctx.fillText(`DIAMOND PACKS · ${inst.date}`, W - 54, 990);
  ctx.textAlign = "left";
  return c;
}
