// 音效：全部用 Web Audio 即時合成，不用音檔。設定頁可以關掉（localStorage "mdp-sound"）。
let ctx = null, tear = null;

export const soundOn = () => localStorage.getItem("mdp-sound") !== "off";
export function setSound(on) { localStorage.setItem("mdp-sound", on ? "on" : "off"); }

function ac() {
  if (!soundOn()) return null;
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}

// 撕紙聲：稀疏的爆裂顆粒＋底噪，經過帶通濾波
function crackleBuffer(a, seconds = 2) {
  const buf = a.createBuffer(1, a.sampleRate * seconds, a.sampleRate);
  const d = buf.getChannelData(0);
  let burst = 0;
  for (let i = 0; i < d.length; i++) {
    if (Math.random() < 0.004) burst = 1;
    burst *= 0.993;
    d[i] = (Math.random() * 2 - 1) * (0.18 + burst * 0.9);
  }
  return buf;
}

export function tearStart() {
  const a = ac();
  if (!a || tear) return;
  const src = a.createBufferSource();
  src.buffer = crackleBuffer(a);
  src.loop = true;
  const bp = a.createBiquadFilter();
  bp.type = "bandpass"; bp.frequency.value = 2200; bp.Q.value = 0.7;
  const g = a.createGain();
  g.gain.value = 0;
  src.connect(bp).connect(g).connect(a.destination);
  src.start();
  tear = { src, g, bp };
}

// v：0～1，滑動越快越大聲、音調越高
export function tearLevel(v) {
  if (!tear) return;
  const t = ctx.currentTime;
  tear.g.gain.setTargetAtTime(Math.min(v, 1) * 0.55, t, 0.015);
  tear.bp.frequency.setTargetAtTime(1600 + Math.min(v, 1) * 2400, t, 0.03);
}

export function tearStop() {
  if (!tear) return;
  const { src, g } = tear;
  g.gain.setTargetAtTime(0, ctx.currentTime, 0.04);
  setTimeout(() => src.stop(), 300);
  tear = null;
}

// 最後一下「唰」地撕掉
export function rip() {
  const a = ac();
  if (!a) return;
  const src = a.createBufferSource();
  src.buffer = crackleBuffer(a, 0.5);
  const bp = a.createBiquadFilter();
  bp.type = "bandpass"; bp.Q.value = 0.6;
  bp.frequency.setValueAtTime(1500, a.currentTime);
  bp.frequency.exponentialRampToValueAtTime(5000, a.currentTime + 0.25);
  const g = a.createGain();
  g.gain.setValueAtTime(0.9, a.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, a.currentTime + 0.35);
  src.connect(bp).connect(g).connect(a.destination);
  src.start();
}

function tone(freq, start, dur, vol = 0.18, type = "sine") {
  const a = ctx;
  const o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(0, a.currentTime + start);
  g.gain.linearRampToValueAtTime(vol, a.currentTime + start + 0.02);
  g.gain.exponentialRampToValueAtTime(0.001, a.currentTime + start + dur);
  o.connect(g).connect(a.destination);
  o.start(a.currentTime + start);
  o.stop(a.currentTime + start + dur + 0.05);
}

// 翻牌時的音效，依稀有度
export function reveal(rarity) {
  const a = ac();
  if (!a) return;
  if (rarity === "ONEOFONE") {  // 唯一：兩段上行琶音＋低音，最長
    [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98, 2093].forEach((f, i) => tone(f, i * 0.08, 2.2, 0.13, "triangle"));
    [1046.5, 1318.5, 1567.98, 2093].forEach((f, i) => tone(f, 0.7 + i * 0.07, 1.6, 0.08, "sine"));
    tone(98, 0, 2.4, 0.28, "sine");
  } else if (rarity === "BLACKGOLD") {  // 黑金：低沉一點的大和弦
    [392, 493.88, 587.33, 783.99, 987.77].forEach((f, i) => tone(f, i * 0.1, 1.9, 0.14, "triangle"));
    tone(98, 0, 2.0, 0.3, "sine");
  } else if (rarity === "EMERALD") {  // 翡翠：明亮的琶音
    [587.33, 739.99, 880, 1174.66, 1479.98].forEach((f, i) => tone(f, i * 0.08, 1.7, 0.13, "triangle"));
    tone(146.83, 0, 1.8, 0.22, "sine");
  } else if (rarity === "LEGEND") {
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => tone(f, i * 0.09, 1.6, 0.14, "triangle"));
    tone(130.8, 0, 1.8, 0.25, "sine");
  } else if (rarity === "RARE") {
    [880, 1108.7, 1318.5, 1760].forEach((f, i) => tone(f, i * 0.06, 0.7, 0.1, "sine"));
  } else {
    tone(660, 0, 0.18, 0.12, "triangle");
  }
}

// 問答：答對（上行兩音）、答錯（低沉一聲）、時間快到（滴）
export function quizRight() {
  const a = ac();
  if (!a) return;
  tone(880, 0, 0.14, 0.11, "triangle");
  tone(1318.5, 0.08, 0.22, 0.11, "triangle");
}
export function quizWrong() {
  const a = ac();
  if (!a) return;
  tone(196, 0, 0.32, 0.14, "sawtooth");
}
export function tick() {
  const a = ac();
  if (!a) return;
  tone(1200, 0, 0.05, 0.05, "square");
}
