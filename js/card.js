// 用 canvas 畫一張球員卡（風格 D 的復古紙卡）。畫面和下載的 PNG 是同一張。
// 卡上的字全部由這裡畫，插畫裡不含字（GAME_DESIGN.md §4.2）。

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

let paperPattern = null;
function paper(ctx) {
  if (!paperPattern) {
    const c = document.createElement("canvas");
    c.width = c.height = 256;
    const g = c.getContext("2d");
    g.fillStyle = PAPER;
    g.fillRect(0, 0, 256, 256);
    let s = 7;
    const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 2600; i++) {
      g.fillStyle = rnd() < 0.5 ? "rgba(120,90,50,0.06)" : "rgba(255,255,255,0.10)";
      g.fillRect(rnd() * 256, rnd() * 256, 1 + rnd() * 2, 1 + rnd() * 2);
    }
    paperPattern = ctx.createPattern(c, "repeat");
  }
  return paperPattern;
}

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
  return card.primary;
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
  }
  ctx.restore();
}

const RARITY_MARK = { COMMON: "COMMON", RARE: "★ RARE", LEGEND: "★★★ LEGEND" };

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
  const im = artSrc ? await loadImage(artSrc) : null;

  // 外框
  rr(ctx, 0, 0, W, H, 30);
  ctx.fillStyle = frameStyle(ctx, rarity, card, inst);
  ctx.fill();
  if (rarity === "LEGEND") {  // 燙金框的內側壓線
    ctx.strokeStyle = "rgba(255,248,210,0.9)";
    ctx.lineWidth = 3;
    rr(ctx, 12, 12, W - 24, H - 24, 22);
    ctx.stroke();
  }
  // 紙面
  const B = 26;
  rr(ctx, B, B, W - 2 * B, H - 2 * B, 14);
  ctx.fillStyle = paper(ctx);
  ctx.fill();

  // 上方：季別＋球隊・守位
  ctx.fillStyle = "#3a2f25";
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
    drawImageCover(ctx, im, ax, ay, aw, ah);
    skyTint(ctx, inst.sky, ax, ay, aw, ah);
  } else {
    drawPlaceholder(ctx, card, ax, ay, aw, ah);
  }
  foilArt(ctx, rarity, inst, ax, ay, aw, ah);
  ctx.restore();
  rr(ctx, ax, ay, aw, ah, 8);
  ctx.strokeStyle = INK;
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
  ctx.fillStyle = "rgba(255,255,255,0.35)";
  ctx.fillRect(sx, sy, sw, sh);
  ctx.strokeStyle = INK;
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
    ctx.fillStyle = INK;
    ctx.fillText(val, cx, sy + 72);
    ctx.font = '500 22px "Oswald"';
    ctx.fillStyle = "#5a4a3a";
    ctx.fillText(label, cx, sy + 108);
  });

  // 下方：可守位置、稀有度、流水號
  ctx.textAlign = "left";
  ctx.font = '500 22px "Oswald"';
  ctx.fillStyle = "#5a4a3a";
  ctx.fillText(`POS  ${card.eligible.join(" · ")}`, 54, 924);
  // 稀有度戳章
  const mark = RARITY_MARK[rarity];
  ctx.font = '600 28px "Oswald"';
  const mw = ctx.measureText(mark).width + 36;
  ctx.save();
  ctx.translate(54, 948);
  ctx.rotate(-0.03);
  rr(ctx, 0, 0, mw, 50, 6);
  ctx.fillStyle = rarity === "LEGEND" ? "#b8861b" : rarity === "RARE" ? "#7d8794" : "transparent";
  ctx.fill();
  ctx.strokeStyle = rarity === "COMMON" ? "#5a4a3a" : INK;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = rarity === "COMMON" ? "#5a4a3a" : "#fff";
  ctx.textBaseline = "middle";
  ctx.fillText(mark, 18, 26);
  ctx.restore();
  // 流水號與日期
  ctx.textAlign = "right";
  ctx.textBaseline = "alphabetic";
  ctx.font = '34px "Alfa Slab One"';
  ctx.fillStyle = INK;
  ctx.fillText(`No.${String(inst.serial).padStart(4, "0")}`, W - 54, 935);
  ctx.font = '500 20px "Oswald"';
  ctx.fillStyle = "#5a4a3a";
  ctx.fillText(`DIAMOND PACKS · ${inst.date}`, W - 54, 990);
  ctx.textAlign = "left";
  return c;
}
