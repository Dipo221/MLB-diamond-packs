// 對戰模擬：逐打席擲骰（GAME_DESIGN.md §6.3）。瀏覽器和 Node 都能用（Node 用來校準）。
export const EVENTS = ["SO", "BB", "HBP", "1B", "2B", "3B", "HR"];
export const BOOST = { COMMON: 0, RARE: 0.05, LEGEND: 0.10 };
// 隊伍加成（GAME_DESIGN.md §6.7）：同一隊 2 位以上成一組，每位依稀有度給點數，這組每位加 點數 × 0.5%，最多 5%
export const TEAM_PTS = { COMMON: 1, RARE: 2, LEGEND: 3 };
export const TEAM_PER_PT = 0.005, TEAM_CAP = 0.05;
// members: [{ team, pid, rarity }]（同一位球員排兩格只算一次）→ { 隊伍: { n, pts, bonus } }
export function teamBonuses(members) {
  const seen = new Set(), g = {};
  for (const m of members) {
    if (seen.has(m.pid)) continue;
    seen.add(m.pid);
    (g[m.team] ??= { n: 0, pts: 0 }).n++;
    g[m.team].pts += TEAM_PTS[m.rarity] || 1;
  }
  for (const k of Object.keys(g)) {
    if (g[k].n < 2) delete g[k];
    else g[k].bonus = Math.min(TEAM_CAP, g[k].pts * TEAM_PER_PT);
  }
  return g;
}
const POSITIONS = ["C", "1B", "2B", "3B", "SS", "LF", "CF", "RF", "DH"];

// 跑壘的調整參數：用 tests/calibrate.mjs 校準到 2026 真實每場得分
export const TUNE = { steal: 0.07, error: 0.018, adv2: 0.30, adv1: 0.30 };
const odds = (p) => p / (1 - p);
const pick = (arr, rng) => arr[Math.floor(rng() * arr.length)];

// 一個打席各種結果的機率：odds ratio 合併打者與投手，再套稀有度加成（§5）
export function paProbs(L, bat, pit, batBoost = 0, pitBoost = 0) {
  const out = {};
  let sum = 0;
  for (const e of EVENTS) {
    let b = bat[e], p = pit[e];
    if (e === "SO") { b *= 1 - batBoost; p *= 1 + pitBoost; } else { b *= 1 + batBoost; p *= 1 - pitBoost; }
    const o = (odds(b) * odds(p)) / odds(L[e]);
    out[e] = o / (1 + o);
    sum += out[e];
  }
  if (sum > 0.9) for (const e of EVENTS) out[e] *= 0.9 / sum;
  out.OUT = 1 - Math.min(sum, 0.9);
  return out;
}

function roll(probs, rng) {
  let r = rng();
  for (const e of [...EVENTS, "OUT"]) {
    r -= probs[e];
    if (r < 0) return e;
  }
  return "OUT";
}

// ── 組出一場比賽的隊伍：空位用臨時球員補（只在這場） ──
// spec = { name, abbr, lineup: [{pid, pos, rarity} | {pos, empty:true}] ×9（依打序）, sp, pen: [終結者, 布局, 中繼] }
export function buildSide(data, spec, rng = Math.random) {
  const used = new Set([...spec.lineup, spec.sp, ...spec.pen].filter((x) => x && x.pid).map((x) => x.pid));
  const temp = (pos) => {
    const pool = data.temps[pos === "DH" ? "DH" : pos].filter((id) => !used.has(id));
    const pid = pick(pool, rng);
    used.add(pid);
    return { pid, pos, rarity: "COMMON", temp: true };
  };
  const lineup = spec.lineup.map((s) => (s && s.pid ? { ...s } : temp(s.pos)));
  const sp = spec.sp && spec.sp.pid ? { ...spec.sp, pos: "SP" } : temp("SP");
  const pen = [0, 1, 2].map((i) => (spec.pen[i] && spec.pen[i].pid ? { ...spec.pen[i], pos: "RP" } : temp("RP")));
  const longMen = [temp("RP"), temp("RP")].map((x) => ({ ...x, long: true }));
  return { name: spec.name, abbr: spec.abbr, lineup, sp, pen, longMen };
}

// 真實球隊：第 gameNo 戰由輪值第 gameNo 號先發
export function opponentSpec(data, abbr, gameNo = 0) {
  const t = data.teams[abbr];
  return {
    name: t.name, abbr,
    lineup: t.lineup.map((s) => ({ pid: s.id, pos: s.pos, rarity: "COMMON" })),
    sp: { pid: t.rotation[gameNo % t.rotation.length], rarity: "COMMON" },
    pen: t.bullpen.map((id) => ({ pid: id, rarity: "COMMON" })),
  };
}

// ── 一場比賽 ──
export function playGame(data, away, home, { rng = Math.random, log = true } = {}) {
  const L = data.league, P = data.players;
  const sides = [away, home];
  const score = [0, 0], hits = [0, 0], lineScore = [[], []];
  const order = [0, 0];
  const plays = [];
  const box = sides.map((s) => ({
    bat: s.lineup.map((x) => ({ ...x, AB: 0, R: 0, H: 0, "2B": 0, "3B": 0, HR: 0, RBI: 0, BB: 0, HBP: 0, SF: 0, SO: 0 })),
    pit: [],
  }));
  // 每隊的投手狀態
  const staff = sides.map((s, i) => {
    const st = {
      queue: [s.pen[2], s.pen[1]].filter(Boolean), closer: s.pen[0], longMen: [...s.longMen],
      cur: null, line: null, limit: 0, inningOuts: 0, closerUsed: false,
    };
    enter(st, i, s.sp, true);
    return st;
  });

  function enter(st, teamIdx, p, starter = false) {
    st.cur = p;
    st.line = { ...p, outs: 0, BF: 0, H: 0, R: 0, BB: 0, SO: 0, HR: 0 };
    box[teamIdx].pit.push(st.line);
    const bfStart = P[p.pid].bfStart || 18;
    st.limit = starter ? Math.round(bfStart + (rng() * 6 - 3)) : 8;
    st.starter = starter;
  }
  function nextReliever(st, teamIdx, inning) {
    let p;
    if (inning >= 9 && !st.closerUsed && st.closer) { p = st.closer; st.closerUsed = true; }
    else if (st.queue.length) p = st.queue.shift();
    else if (!st.closerUsed && st.closer && inning >= 8) { p = st.closer; st.closerUsed = true; }
    else if (st.longMen.length) p = st.longMen.shift();
    else return;  // 沒人了，繼續投
    enter(st, teamIdx, p);
  }
  // 局首：要不要換投
  function inningStart(st, teamIdx, inning) {
    const l = st.line;
    if (st.starter) {
      if (l.BF >= st.limit - 2 || inning > 9) nextReliever(st, teamIdx, inning);
    } else if (l.outs >= 3 || (inning >= 9 && !st.closerUsed && st.cur !== st.closer)) {
      nextReliever(st, teamIdx, inning);
    }
  }
  // 打席前：先發被打爆或用完體力就換
  function midCheck(st, teamIdx, inning) {
    const l = st.line;
    if (st.starter && (l.BF >= st.limit || l.R >= 6)) nextReliever(st, teamIdx, inning);
    else if (!st.starter && l.BF >= st.limit) nextReliever(st, teamIdx, inning);
  }

  let inning = 1;
  const MAX_INNINGS = 30;
  for (; inning <= MAX_INNINGS; inning++) {
    for (let half = 0; half < 2; half++) {
      const bt = half, ft = 1 - half;            // 打擊隊、守備隊
      if (half === 1 && inning >= 9 && score[1] > score[0]) { lineScore[1].push("X"); break; }
      const st = staff[ft];
      inningStart(st, ft, inning);
      let outs = 0, runsThis = 0;
      const bases = [null, null, null];
      if (inning >= 10) {                         // 延長賽：二壘有跑者
        const prev = (order[bt] + 8) % 9;
        bases[1] = prev;
      }
      while (outs < 3) {
        midCheck(st, ft, inning);
        // 盜壘／暴投：一壘有人、二壘空著時偶爾推進一個壘
        if (bases[0] !== null && bases[1] === null && rng() < TUNE.steal) { bases[1] = bases[0]; bases[0] = null; }
        const bi = order[bt];
        const batter = sides[bt].lineup[bi];
        const bl = box[bt].bat[bi];
        const pit = st.cur, pl = st.line;
        const bRates = P[batter.pid].bat, pRates = P[pit.pid].pit;
        // 稀有度加成＋隊伍加成（tb，GAME_DESIGN.md §6.7）相加
        const ev = roll(paProbs(L, bRates, pRates, (BOOST[batter.rarity] || 0) + (batter.tb || 0),
          (BOOST[pit.rarity] || 0) + (pit.tb || 0)), rng);
        pl.BF++;
        let runs = 0, rbi = 0, kind = ev;
        const scoreRunner = (idx) => { box[bt].bat[idx].R++; runs++; };
        if (ev === "SO") { outs++; bl.AB++; bl.SO++; pl.SO++; pl.outs++; }
        else if (ev === "BB" || ev === "HBP") {
          if (ev === "BB") bl.BB++; else bl.HBP++;
          pl.BB++;
          if (bases[0] !== null) {
            if (bases[1] !== null) { if (bases[2] !== null) { scoreRunner(bases[2]); rbi++; } bases[2] = bases[1]; }
            bases[1] = bases[0];
          }
          bases[0] = bi;
        } else if (ev === "OUT" && rng() < TUNE.error) {               // 失誤上壘
          bl.AB++; kind = "E";
          if (bases[2] !== null) { scoreRunner(bases[2]); bases[2] = null; }
          if (bases[1] !== null) { bases[2] = bases[1]; bases[1] = null; }
          if (bases[0] !== null) { bases[1] = bases[0]; }
          bases[0] = bi;
        } else if (ev === "OUT") {
          bl.AB++; outs++; pl.outs++;
          if (outs < 3 && bases[0] !== null && rng() < 0.12) {          // 雙殺
            outs++; pl.outs++; bases[0] = null; kind = "DP";
            if (outs < 3 && bases[2] !== null && rng() < 0.5) { scoreRunner(bases[2]); bases[2] = null; }
          } else if (outs < 3 && bases[2] !== null && rng() < 0.30) {  // 高飛犧牲打
            scoreRunner(bases[2]); rbi++; bases[2] = null; bl.AB--; bl.SF++; kind = "SF";
          } else if (outs < 3) {                                         // 推進出局
            if (bases[1] !== null && bases[2] === null && rng() < TUNE.adv2) { bases[2] = bases[1]; bases[1] = null; }
            if (bases[0] !== null && bases[1] === null && rng() < TUNE.adv1) { bases[1] = bases[0]; bases[0] = null; }
          }
        } else {
          bl.AB++; bl.H++; pl.H++; hits[bt]++;
          if (ev === "HR") {
            bl.HR++; pl.HR++;
            for (let k = 2; k >= 0; k--) if (bases[k] !== null) { scoreRunner(bases[k]); rbi++; bases[k] = null; }
            scoreRunner(bi); rbi++;
          } else if (ev === "3B") {
            bl["3B"]++;
            for (let k = 2; k >= 0; k--) if (bases[k] !== null) { scoreRunner(bases[k]); rbi++; bases[k] = null; }
            bases[2] = bi;
          } else if (ev === "2B") {
            bl["2B"]++;
            if (bases[2] !== null) { scoreRunner(bases[2]); rbi++; bases[2] = null; }
            if (bases[1] !== null) { scoreRunner(bases[1]); rbi++; bases[1] = null; }
            if (bases[0] !== null) {
              if (rng() < 0.4) { scoreRunner(bases[0]); rbi++; } else bases[2] = bases[0];
              bases[0] = null;
            }
            bases[1] = bi;
          } else {  // 1B
            if (bases[2] !== null) { scoreRunner(bases[2]); rbi++; bases[2] = null; }
            if (bases[1] !== null) {
              if (rng() < 0.6) { scoreRunner(bases[1]); rbi++; } else bases[2] = bases[1];
              bases[1] = null;
            }
            if (bases[0] !== null) {
              if (bases[2] === null && rng() < 0.3) bases[2] = bases[0]; else bases[1] = bases[0];
              bases[0] = null;
            }
            bases[0] = bi;
          }
        }
        bl.RBI += rbi;
        pl.R += runs;
        score[bt] += runs;
        runsThis += runs;
        if (log) {
          plays.push({ inning, half, batter: batter.pid, pitcher: pit.pid, ev: kind, runs, rbi, outs: Math.min(outs, 3),
            bases: bases.map((x) => x !== null), score: [...score] });
        }
        order[bt] = (bi + 1) % 9;
        if (half === 1 && inning >= 9 && score[1] > score[0]) break;  // 再見
      }
      lineScore[bt].push(runsThis);
    }
    if (inning >= 9 && score[0] !== score[1]) break;
  }
  return {
    away: away.abbr, home: home.abbr, score, hits, lineScore, innings: Math.min(inning, MAX_INNINGS),
    winner: score[0] > score[1] ? 0 : 1, plays, box,
  };
}

// 預估勝率：模擬 n 場（每場重新補臨時球員），回傳我方勝率
// mySpec 可以是函式 (i) => spec，用來輪流換先發投手
export function estimate(data, mySpec, oppAbbr, n = 300, rng = Math.random) {
  let wins = 0, rf = 0, ra = 0;
  for (let i = 0; i < n; i++) {
    const me = buildSide(data, typeof mySpec === "function" ? mySpec(i) : mySpec, rng);
    const opp = buildSide(data, opponentSpec(data, oppAbbr, i % 3), rng);
    const home = i % 2 === 0;
    const g = home ? playGame(data, opp, me, { rng, log: false }) : playGame(data, me, opp, { rng, log: false });
    const mine = home ? 1 : 0;
    if (g.winner === mine) wins++;
    rf += g.score[mine]; ra += g.score[1 - mine];
  }
  return { win: wins / n, rf: rf / n, ra: ra / n };
}

export { POSITIONS };
