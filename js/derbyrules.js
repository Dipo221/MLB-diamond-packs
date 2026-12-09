// 全壘打大賽的規則（GAME_DESIGN.md §12.1）：卡片強度、時機判定、球路、金幣。
// 不碰畫面，node 也能直接 import（模擬調數字用）。時間單位都是毫秒。
export const OUTS = 10;               // 一局 10 個出局數，全壘打不算出局
export const MULT = { COMMON: 1, RARE: 1.2, LEGEND: 1.5, EMERALD: 1.8, BLACKGOLD: 2.2, ONEOFONE: 3 };   // 打者卡稀有度 → 金幣倍率
export const PMULT = { COMMON: 0, RARE: 0.1, LEGEND: 0.2, EMERALD: 0.3, BLACKGOLD: 0.4, ONEOFONE: 0.5 }; // 投手卡稀有度 → 倍率再加
export const PAY = { hr: 12, long: 5, longFt: 450, streak: 3, streakFrom: 3 };   // 2026-12-10 調高約 2.5 倍（原本 5／2／1）
export const LAG = 35;                // 畫面比實際慢一點（螢幕延遲），理想揮棒時刻往後挪
export const LEVEL_EVERY = 5;         // 每 5 支全壘打升一級
export const MAX_LEVEL = 6;

const clamp01 = (x) => Math.max(0, Math.min(1, x));
export const statOf = (stats, k) => {
  const x = (stats || []).find(([a]) => a === k);
  return x ? parseFloat(x[1]) : null;
};

// 打者：力量看全壘打數（5 支以下 0、40 支以上 1），準度看 OPS（.650 以下 0、1.000 以上 1）
export function batterRating(card) {
  const hr = statOf(card.stats, "HR") ?? 0, ops = statOf(card.stats, "OPS") ?? 0.6;
  return { pw: clamp01((hr - 5) / 35), ct: clamp01((ops - 0.65) / 0.35), hr, ops };
}
// 投手（二刀流用投手面的數據）：控球看 WHIP（1.45 以上 0、0.85 以下 1）
export function pitcherRating(card) {
  const whip = statOf(card.pitch?.stats || card.stats, "WHIP") ?? 1.45;
  return { ctl: clamp01((1.45 - whip) / 0.6), whip };
}
export const multOf = (bRarity, pRarity) => +(MULT[bRarity] + (pRarity ? PMULT[pRarity] : 0)).toFixed(2);

// 時機範圍（離理想時刻多少毫秒以內）：完美看力量、好看準度；等級越高越窄（2026-12-10 放寬）
// 好球範圍外面：再 60 毫秒內是「差一點」（平飛、滾地、內野高飛），再 60 毫秒內是「差比較多」（界外、滾地）
export const SHRINK = 0.09;
export function windows(b, lv = 0) {
  const f = 1 - SHRINK * lv;
  const perfect = (40 + 35 * b.pw) * f;            // 第 0 級 40～75
  const good = perfect + (60 + 60 * b.ct) * f;     // 再寬 60～120
  return { perfect, good, edge: good + 60, foul: good + 120 };
}
// 自動校正：每支手機的觸控延遲、每個人的習慣不一樣。記住揮速球（好球、差不到 0.25 秒）的平均早晚，
// 理想時刻慢慢往那邊挪，最多 0.08 秒。cal 是目前挪了多少（負的＝玩家習慣提早），e 是這次揮棒的誤差
export const CAL = { max: 80, rate: 0.15, within: 250 };
export const calStep = (cal, e) => Math.max(-CAL.max, Math.min(CAL.max, cal + CAL.rate * e));
export const ballRate = (p) => (p ? 0.2 - 0.12 * p.ctl : 0.2);   // 壞球比例：發球機 20%，好投手最低 8%
export const levelOf = (hr) => Math.min(MAX_LEVEL, Math.floor(hr / LEVEL_EVERY));

export const PITCHES = {
  FF: { zh: "速球", k: 1, mph: 94 },
  CH: { zh: "變速球", k: 1.35, mph: 84 },   // 動作一樣，晚到約 35%
  CU: { zh: "曲球", k: 1.2, mph: 78, drop: true },
};
const MIX = [[0.85, 0.15, 0], [0.7, 0.18, 0.12], [0.6, 0.22, 0.18], [0.5, 0.25, 0.25]];   // 每一級的 速球／變速球／曲球
export const flightOf = (lv) => Math.max(590, 920 - 55 * lv);   // 速球從出手到本壘

// 下一球。r＝0～1 的亂數函式
export function nextPitch(lv, p, r) {
  const [ff, ch] = MIX[Math.min(lv, MIX.length - 1)];
  const x = r();
  const type = x < ff ? "FF" : x < ff + ch ? "CH" : "CU";
  const P = PITCHES[type];
  const ball = r() < ballRate(p);
  // 落點（好球帶座標，-1～1 是好球帶；zy 正的是高）：壞球是明顯的壞球
  let zx, zy;
  if (ball) {
    const side = Math.floor(r() * 4);
    zx = side === 0 ? -1.7 - r() * 0.5 : side === 1 ? 1.7 + r() * 0.5 : (r() - 0.5) * 1.6;
    zy = side === 2 ? -1.75 - r() * 0.4 : side === 3 ? 1.7 + r() * 0.4 : (r() - 0.5) * 1.6;
  } else {
    zx = (r() - 0.5) * 1.5;
    zy = (r() - 0.5) * 1.5;
  }
  const steady = p ? 1 - 0.5 * p.ctl : 1;   // 控球好的投手出手節奏比較穩
  return {
    lv, type, ball, zx, zy,
    T: Math.round(flightOf(lv) * P.k),
    mph: Math.round(P.mph + lv * 0.8 + (r() - 0.5) * 3),
    windup: Math.round(900 + r() * 700 * steady),
  };
}

// 判定。e＝揮棒時刻 − 理想時刻（負的＝太早）；沒揮是 null。回傳 { kind, out, ft?, perfect? }
// kind：hr 全壘打、fly 深遠飛球接殺、line 平飛球被接殺、ground 滾地、pop 內野高飛、foul 界外、
//       miss 揮空、chase 追打壞球、looking 好球沒揮、ball 壞球。除了全壘打和壞球，都算出局
export function judge(pitch, e, b, r) {
  if (e == null) return pitch.ball ? { kind: "ball", out: false } : { kind: "looking", out: true };
  const w = windows(b, pitch.lv), a = Math.abs(e);
  if (pitch.ball) return a <= w.foul ? { kind: "chase", out: true } : { kind: "miss", out: true };
  if (a <= w.perfect) return { kind: "hr", out: false, perfect: true, ft: Math.round(405 + 70 * b.pw + r() * 25) };
  if (a <= w.good) {
    const q = 1 - (a - w.perfect) / (w.good - w.perfect);   // 1＝貼著完美、0＝快出界
    if (r() < (0.22 + 0.58 * b.pw) * (0.45 + 0.55 * q)) {
      return { kind: "hr", out: false, ft: Math.round(345 + 55 * b.pw + 40 * q + r() * 20) };
    }
    // 打得很紮實但沒飛出去：深遠飛球或強勁平飛球被接殺
    if (r() < 0.35) return { kind: "line", out: true, ft: Math.round(300 + 50 * q + r() * 40) };
    return { kind: "fly", out: true, ft: Math.round(270 + 60 * q + r() * 30) };
  }
  if (a <= w.edge) {   // 差一點：平飛球、滾地球、內野高飛
    const x = r();
    if (x < 0.4) return { kind: "line", out: true, ft: Math.round(190 + r() * 90) };
    return { kind: x < 0.75 ? "ground" : "pop", out: true };
  }
  if (a <= w.foul) return { kind: r() < (e < 0 ? 0.7 : 0.4) ? "foul" : "ground", out: true };   // 差比較多：太早多半界外、太晚多半滾地
  return { kind: "miss", out: true };
}
// 不揮的話，最晚到什麼時候就當作沒揮（理想時刻之後）
export const giveUpAfter = (b, lv) => windows(b, lv).foul + 60;

// 一支全壘打的金幣：streak＝這支是連續第幾支
export function payFor(ft, streak, mult) {
  const base = PAY.hr + (ft >= PAY.longFt ? PAY.long : 0) + (streak >= PAY.streakFrom ? PAY.streak : 0);
  return Math.round(base * mult);
}
