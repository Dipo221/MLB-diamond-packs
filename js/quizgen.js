// 知識問答出題（GAME_DESIGN.md §6.4）：全部從 data/quiz-2026.json 的真實資料自動出，不手寫題目。
// 每題：{ key, type, diff, q, explain, ... }
//   type "choice"：options[]、answer（index）；swatch＝選項是顏色
//   type "estimate"：min、max、step、value、tol（差多少以內算對）、unit
//   type "order"：items[]、order（正確順序的 index）、how（例：由多到少）
//   type "clue"：clues[]、answer（名字）、pick "four"（四選一，options[]）或 "input"（自己打字，suggest＝"player"／"team"）
// key 用來避免重複出同一題。

// ── 亂數 ──
export function rng(seed) {  // mulberry32：同一個種子出一樣的題目（每日挑戰）
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function hashStr(s) {
  let h = 2166136261;
  for (const ch of s) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return h >>> 0;
}
const pick = (arr, r) => arr[Math.floor(r() * arr.length)];
function shuffle(arr, r) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
const sample = (arr, k, r) => shuffle(arr, r).slice(0, k);
const byIdx = (list, xs) => xs.slice().sort((a, b) => list.indexOf(a) - list.indexOf(b));   // 照排行順序排（解說用）
// 把正確答案和錯的選項洗在一起，回傳 { options, answer }
function mix(right, wrongs, r) {
  const options = shuffle([right, ...wrongs], r);
  return { options, answer: options.indexOf(right) };
}

// ── 文字 ──
const num = (v) => (typeof v === "number" ? v : parseFloat(v));
const STAT = {
  HR: ["全壘打", "支", true], SB: ["盜壘", "次", true], RBI: ["打點", "分", true], H: ["安打", "支", true],
  R: ["得分", "分", true], AVG: ["打擊率", "", true], OPS: ["OPS", "", true], WAR: ["WAR", "", true],
  SO: ["三振", "次", true], W: ["勝投", "場", true], SV: ["救援成功", "次", true], ERA: ["防禦率", "", false], WHIP: ["WHIP", "", false],
};
const label = (k) => STAT[k][0];
const higher = (k) => STAT[k][2];
const fmtv = (k, v) => (k === "WAR" ? num(v).toFixed(1) : String(v));
const POS_ZH = { C: "捕手", "1B": "一壘手", "2B": "二壘手", "3B": "三壘手", SS: "游擊手", LF: "左外野手", CF: "中外野手",
  RF: "右外野手", DH: "指定打擊", TWP: "二刀流" };
const BATS_ZH = { L: "左打", R: "右打", S: "左右開弓" };
const THROWS_ZH = { L: "左投", R: "右投" };
const LG_ZH = { AL: "美聯", NL: "國聯" };
const md = (s) => s.replace(/^0/, "").replace("-0", "/").replace("-", "/");   // "05-01" → "5/1"
// 球種中文（卡背也用這份）
export const PITCH_ZH = { FF: "四縫線速球", SI: "伸卡球", FC: "卡特球", SL: "滑球", ST: "橫掃球", SV: "滑曲球", CU: "曲球",
  KC: "彈指曲球", CS: "慢速曲球", CH: "變速球", FS: "指叉球", FO: "指叉球（Forkball）", SC: "螺旋球", KN: "蝴蝶球",
  EP: "小便球", FA: "速球" };
// 第 2 階段（§6.4）：大聯盟獎項 id 去掉 AL／NL 之後的中文名
const AWARD_ZH = { MVP: "MVP", CY: "賽揚獎", ROY: "新人王", WSMVP: "世界大賽 MVP", CSMVP: "聯盟冠軍賽 MVP", CPOY: "東山再起獎",
  HAA: "Hank Aaron 獎", REL: "年度最佳救援", AS: "明星賽", SS: "銀棒獎", GG: "金手套獎" };
const ROUND_ZH = { wc: "外卡系列賽", ds: "分區系列賽", cs: "聯盟冠軍賽", ws: "世界大賽" };
// 第 2 階段的題型從這天起才進每日挑戰（當天已經開始的每日題目不會變）
export const P2_FROM = "2026-12-08";
const ymd = (d) => (d ? d.replace(/^(\d+)-0?(\d+)-0?(\d+)$/, "$1/$2/$3") : "");
const cm = (inch) => Math.round(inch * 2.54);
const ft = (inch) => `${Math.floor(inch / 12)}'${inch % 12}"`;

export function makeGen(D, owned = []) {
  const T = D.teams, ABBR = Object.keys(T);
  const H = D.hitters, P = D.pitchers;
  for (const x of [...H, ...P]) x.WAR ??= x.war ?? 0;   // 資料裡是小寫 war，比數據的題目統一用 WAR
  const HP = [...new Map([...H, ...P].map((x) => [x.id, x])).values()];   // 打者＋投手，二刀流（Ohtani）只算一次
  const zh = (a) => T[a].zh;
  const famous = (x) => (x.war ?? 0) >= 3.5;
  const stay = (x) => !x.tr;                     // 沒有季中被交易
  const qual = (x) => !!x.q;
  const hitterPool = (k) => (k === "AVG" || k === "OPS" ? H.filter(qual) : H);
  const pitcherPool = (k) => (k === "ERA" || k === "WHIP" ? P.filter(qual) : k === "SV" ? P.filter((p) => p.SV >= 5) : P.filter((p) => p.role === "SP"));
  const byStat = (list, k) => list.slice().sort((a, b) => (higher(k) ? num(b[k]) - num(a[k]) : num(a[k]) - num(b[k])));
  const better = (k) => (higher(k) ? (k === "AVG" || k === "OPS" ? "高" : "多") : "低");
  // 闖關（§6.6）：focus＝這一關的球隊，有設定時球員題只從這一隊（沒被交易的）出、球隊題就是這一隊
  let focus = null;
  const F = (list) => (focus ? list.filter((x) => x.t === focus && stay(x)) : list);
  const fame = (x, want) => (focus ? true : want === 1 ? famous(x) : !famous(x));   // 簡單題用有名的球員
  const fam = (x) => (focus ? (x.war ?? 0) >= 0.5 : famous(x));
  const teamOf = (r) => focus ?? pick(ABBR, r);

  // 兩位比大小：差距大＝簡單
  function compare(list, keys, r, want) {
    for (let t = 0; t < 30; t++) {
      const k = pick(keys, r);
      const pool = F(list === H ? hitterPool(k) : pitcherPool(k)).filter((x) => (want === 1 && !focus ? famous(x) : true));
      if (pool.length < 2) continue;
      const [a, b] = sample(pool, 2, r);
      const va = num(a[k]), vb = num(b[k]);
      if (va === vb) continue;
      const gap = Math.abs(va - vb) / Math.max(Math.abs(va), Math.abs(vb), 0.001);
      const easy = gap > 0.3;
      if ((want === 1) !== easy) continue;
      const win = higher(k) ? (va > vb ? a : b) : (va < vb ? a : b);
      return { key: `cmp:${k}:${[a.id, b.id].sort()}`, type: "choice", diff: want,
        q: `${a.n} 和 ${b.n}，誰的 2026 ${label(k)}比較${better(k)}？`,
        options: [a.n, b.n], answer: win === a ? 0 : 1,
        explain: `${a.n} ${fmtv(k, a[k])}，${b.n} ${fmtv(k, b[k])}。` };
    }
    return null;
  }

  const G = {
    // ── 球員：簡單 ──
    cmpHit: { levels: [1, 2], fast: true, team: true, gen: (r, want) => compare(H, ["HR", "SB", "RBI", "H", "AVG", "OPS", "WAR", "R"], r, want) },
    cmpPit: { levels: [1, 2], fast: true, team: true, gen: (r, want) => compare(P, ["SO", "W", "ERA", "WHIP", "SV"], r, want) },
    bats: { levels: [1, 2], fast: true, team: true, gen: (r, want, fast) => {
      const x = pick(F(H).filter((h) => fame(h, want) && (!fast || h.b !== "S")), r);
      const opts = x.b === "S" || (!fast && r() < 0.35) ? ["左打", "右打", "左右開弓"] : ["左打", "右打"];
      return { key: `bats:${x.id}`, type: "choice", diff: want, q: `${x.n} 是左打還是右打？`,
        options: opts, answer: opts.indexOf(BATS_ZH[x.b]), explain: `${x.n} 是${BATS_ZH[x.b]}（${zh(x.t)} ${POS_ZH[x.pos] || x.pos}）。` };
    } },
    throws: { levels: [1, 2], fast: true, team: true, gen: (r, want) => {
      const x = pick(F(P).filter((p) => fame(p, want) && THROWS_ZH[p.th]), r);
      return { key: `throws:${x.id}`, type: "choice", diff: want, q: `${x.n} 是左投還是右投？`,
        options: ["左投", "右投"], answer: x.th === "L" ? 0 : 1, explain: `${x.n} 是${THROWS_ZH[x.th]}（${zh(x.t)}）。` };
    } },
    spRp: { levels: [1], fast: true, team: true, gen: (r) => {
      const x = pick(F(P).filter((p) => (p.role === "SP" ? p.GS / p.G >= 0.85 : p.GS === 0) && (p.war ?? 0) >= (focus ? 0 : 1.5)), r);
      return { key: `sprp:${x.id}`, type: "choice", diff: 1, q: `${x.n} 2026 主要是先發還是後援？`,
        options: ["先發", "後援"], answer: x.role === "SP" ? 0 : 1,
        explain: `${x.n} 出賽 ${x.G} 場、先發 ${x.GS} 場${x.SV ? `、救援成功 ${x.SV} 次` : ""}。` };
    } },
    playerTeam: { levels: [1, 2], fast: true, gen: (r, want, fast) => {
      const x = pick(HP.filter((p) => stay(p) && (want === 1 ? famous(p) : (p.war ?? 0) >= 1.5 && !famous(p))), r);
      const wrong = sample(ABBR.filter((a) => a !== x.t), fast ? 1 : 3, r);
      const m = mix(x.t, wrong, r);
      return { key: `team:${x.id}`, type: "choice", diff: want, q: `${x.n} 2026 效力哪一隊？`,
        options: m.options.map(zh), answer: m.answer, explain: `${x.n} 是${zh(x.t)}的${x.pos ? POS_ZH[x.pos] || x.pos : x.role === "SP" ? "先發投手" : "後援投手"}。` };
    } },
    teamDiv: { levels: [1], fast: true, gen: (r, want, fast) => {
      const a = pick(ABBR, r);
      const divs = [...new Set(ABBR.map((x) => T[x].div))];
      const wrong = fast ? [pick(divs.filter((d) => d !== T[a].div && d.slice(0, 2) === T[a].div.slice(0, 2)), r)]
        : sample(divs.filter((d) => d !== T[a].div), 3, r);
      const m = mix(T[a].div, wrong, r);
      return { key: `div:${a}`, type: "choice", diff: 1, q: `${zh(a)}在哪一個分區？`, ...m,
        explain: `${zh(a)}（${T[a].en}）在${T[a].div}，2026 戰績 ${T[a].w} 勝 ${T[a].l} 敗。` };
    } },
    cmpTeams: { levels: [1, 2], fast: true, gen: (r, want) => {
      for (let t = 0; t < 30; t++) {
        const [a, b] = sample(ABBR, 2, r);
        const gap = Math.abs(T[a].w - T[b].w);
        if (!gap || (want === 1 ? gap < 12 : gap >= 12)) continue;
        return { key: `cmpT:${[a, b].sort()}`, type: "choice", diff: want, q: `${zh(a)}和${zh(b)}，2026 誰的勝場比較多？`,
          options: [zh(a), zh(b)], answer: T[a].w > T[b].w ? 0 : 1,
          explain: `${zh(a)} ${T[a].w} 勝 ${T[a].l} 敗，${zh(b)} ${T[b].w} 勝 ${T[b].l} 敗。` };
      }
      return null;
    } },
    teamColor: { levels: [1], gen: (r) => {
      const a = pick(ABBR, r);
      const rgb = (h) => [1, 3, 5].map((i) => parseInt(T[h].color.slice(i, i + 2), 16));
      const dist = (x, y) => Math.hypot(...rgb(x).map((v, i) => v - rgb(y)[i]));
      const picks = [];
      for (const b of shuffle(ABBR, r)) {
        if (b !== a && [a, ...picks].every((c) => dist(b, c) > 110)) picks.push(b);
        if (picks.length === 3) break;
      }
      if (picks.length < 3) return null;
      const m = mix(a, picks, r);
      return { key: `color:${a}`, type: "choice", diff: 1, swatch: true, q: `哪一個是${zh(a)}的代表色？`,
        options: m.options.map((x) => T[x].color), answer: m.answer,
        explain: `${zh(a)}的代表色是這個顏色（${T[a].color}）。其他是${picks.map(zh).join("、")}的代表色。` };
    } },
    myCard: { levels: [1], gen: (r) => {
      if (!owned.length) return null;
      const c = pick(owned, r);
      const [k, v] = pick(c.stats, r);
      const vals = distractors(k, v, r);
      if (!vals) return null;
      const m = mix(String(v), vals, r);
      return { key: `mycard:${c.id}:${k}`, type: "choice", diff: 1, q: `你收藏的 ${c.name} 卡上，${k} 寫的是多少？`, ...m,
        explain: `${c.name} 2026 的 ${k} 是 ${v}。翻到圖鑑就看得到這張卡。` };
    } },

    // ── 中等 ──
    leader: { levels: [2], gen: (r) => {
      const isH = r() < 0.6;
      const k = isH ? pick(["HR", "SB", "RBI", "H", "AVG", "OPS", "R"], r) : pick(["SO", "W", "SV", "ERA", "WHIP"], r);
      const list = byStat(isH ? hitterPool(k) : P.filter((p) => (k === "ERA" || k === "WHIP" ? p.q : true)), k);
      if (num(list[0][k]) === num(list[1][k])) return null;
      const four = [list[0], ...sample(list.slice(1, 9), 3, r)];
      const m = mix(list[0].n, four.slice(1).map((x) => x.n), r);
      return { key: `lead:${k}`, type: "choice", diff: 2,
        q: `2026 大聯盟${label(k)}最${better(k)}的是誰？${k === "AVG" || k === "OPS" ? "（規定打席以上）" : k === "ERA" || k === "WHIP" ? "（規定局數以上）" : ""}`, ...m,
        explain: byStat(four, k).map((x) => `${x.n}（${zh(x.t)}）${fmtv(k, x[k])}`).join("、") + "。" };
    } },
    lineToPlayer: { levels: [2], team: true, gen: (r) => {
      const isH = r() < 0.6;
      const x = pick(F(isH ? H : P).filter((p) => (p.war ?? 0) >= (focus ? 0.5 : 2.5)), r);
      const line = isH ? `打擊率 ${x.AVG}、${x.HR} 支全壘打、OPS ${x.OPS}` : x.role === "SP"
        ? `${x.W} 勝、防禦率 ${x.ERA}、${x.SO} 次三振` : `${x.SV} 次救援、防禦率 ${x.ERA}、${x.SO} 次三振`;
      const near = focus ? F(isH ? H : P).filter((p) => p.id !== x.id)
        : (isH ? H : P).filter((p) => p.id !== x.id && (isH ? p.pos === x.pos || Math.abs(num(p.OPS) - num(x.OPS)) < 0.05 : p.role === x.role));
      if (near.length < 3) return null;
      const m = mix(x.n, sample(near, 3, r).map((p) => p.n), r);
      return { key: `line:${x.id}`, type: "choice", diff: 2, q: `2026 ${line}，是下面哪一位？`, ...m,
        explain: `是 ${x.n}（${zh(x.t)}）。` };
    } },
    playerToStat: { levels: [2], team: true, gen: (r) => {
      const isH = r() < 0.6;
      const k = isH ? pick(["HR", "AVG", "OPS", "SB", "RBI", "H"], r) : pick(["SO", "ERA", "W", "WHIP"], r);
      const x = pick(F(isH ? hitterPool(k) : pitcherPool(k)).filter(fam), r);
      const vals = x && distractors(k, x[k], r);
      if (!vals) return null;
      const m = mix(fmtv(k, x[k]), vals, r);
      return { key: `stat:${x.id}:${k}`, type: "choice", diff: 2, q: `${x.n} 2026 的${label(k)}是多少？`, ...m,
        explain: `${x.n}（${zh(x.t)}）2026 ${label(k)} ${fmtv(k, x[k])}。` };
    } },
    threshold: { levels: [2], gen: (r) => {
      const rules = [
        [H.filter(qual), "AVG", 0.3, 0.29, "打擊率超過 .300"], [H, "HR", 40, 34, "全壘打超過 40 支"],
        [H, "SB", 30, 24, "盜壘超過 30 次"], [P.filter((p) => p.role === "SP"), "SO", 200, 185, "三振超過 200 次"],
        [P.filter(qual), "ERA", 2.5, 2.9, "防禦率低於 2.50"],
      ];
      const [list, k, line, safe, text] = pick(rules, r);
      const hi = higher(k);
      const yes = list.filter((x) => (hi ? num(x[k]) > line : num(x[k]) < line));
      const no = list.filter((x) => (hi ? num(x[k]) < safe : num(x[k]) > safe) && (x.war ?? 0) >= 1.5);
      if (!yes.length || no.length < 3) return null;
      const a = pick(yes, r), others = sample(no, 3, r);
      const m = mix(a.n, others.map((x) => x.n), r);
      return { key: `thr:${k}:${a.id}`, type: "choice", diff: 2, q: `這 4 位裡，誰的 2026 ${text}？`, ...m,
        explain: `${a.n} ${fmtv(k, a[k])}；${others.map((x) => `${x.n} ${fmtv(k, x[k])}`).join("、")}。` };
    } },
    oddOne: { levels: [2], team: true, gen: (r) => {
      const a = teamOf(r);
      const mine = HP.filter((x) => x.t === a && stay(x) && (x.war ?? 0) >= 1);
      if (mine.length < 3) return null;
      const out = pick(HP.filter((x) => x.t !== a && stay(x) && famous(x)), r);
      const m = mix(out.n, sample(mine, 3, r).map((x) => x.n), r);
      return { key: `odd:${a}:${out.id}`, type: "choice", diff: 2, q: `下面哪一位「不是」${zh(a)}的球員？`, ...m,
        explain: `${out.n} 是${zh(out.t)}的球員，其他三位都是${zh(a)}。` };
    } },
    position: { levels: [2], team: true, gen: (r) => {
      const x = pick(F(H).filter((h) => POS_ZH[h.pos] && h.pos !== "TWP" && (h.war ?? 0) >= (focus ? 0.5 : 2)), r);
      const m = mix(POS_ZH[x.pos], sample(Object.keys(POS_ZH).filter((p) => p !== x.pos && p !== "TWP"), 3, r).map((p) => POS_ZH[p]), r);
      return { key: `pos:${x.id}`, type: "choice", diff: 2, q: `${x.n} 2026 主要守哪個位置？`, ...m,
        explain: `${x.n}（${zh(x.t)}）主要是${POS_ZH[x.pos]}。` };
    } },
    teamTop4: { levels: [2], team: true, gen: (r) => {
      const a = teamOf(r);
      const isH = r() < 0.6;
      const k = isH ? pick(["HR", "WAR", "AVG"], r) : pick(["SO", "WAR"], r);
      const list = (isH ? H : P.filter((p) => p.role === "SP")).filter((x) => x.t === a && stay(x));
      if (list.length < 4) return null;
      const four = sample(list, 4, r);
      const s = byStat(four, k);
      if (num(s[0][k]) === num(s[1][k])) return null;
      const m = mix(s[0].n, s.slice(1).map((x) => x.n), r);
      return { key: `top4:${a}:${k}:${four.map((x) => x.id).sort()}`, type: "choice", diff: 2,
        q: `下面這 4 位${zh(a)}${isH ? "打者" : "投手"}，誰的 2026 ${label(k)}最${better(k)}？`, ...m,
        explain: s.map((x) => `${x.n} ${fmtv(k, x[k])}`).join("、") + "。" };
    } },
    teamWins: { levels: [2], gen: (r) => {
      const scope = pick(["MLB", "AL", "NL"], r);
      const list = ABBR.filter((a) => scope === "MLB" || T[a].lg === scope).sort((a, b) => T[b].w - T[a].w);
      if (T[list[0]].w === T[list[1]].w) return null;
      const four = byIdx(list, [list[0], ...sample(list.slice(1, 9), 3, r)]);
      const m = mix(zh(list[0]), four.slice(1).map(zh), r);
      return { key: `wins:${scope}`, type: "choice", diff: 2, q: `2026 ${scope === "MLB" ? "大聯盟" : LG_ZH[scope]}勝場最多的是哪一隊？`, ...m,
        explain: four.map((a) => `${zh(a)} ${T[a].w} 勝 ${T[a].l} 敗`).join("、") + "。" };
    } },
    divChamp: { levels: [2], gen: (r) => {
      const div = pick([...new Set(ABBR.map((a) => T[a].div))], r);
      const list = ABBR.filter((a) => T[a].div === div).sort((a, b) => T[b].w - T[a].w);
      if (T[list[0]].w === T[list[1]].w) return null;
      const four = byIdx(list, [list[0], ...sample(list.slice(1), 3, r)]);
      const m = mix(zh(list[0]), four.slice(1).map(zh), r);
      return { key: `champ:${div}`, type: "choice", diff: 2, q: `哪一隊拿下 2026 ${div}冠軍？`, ...m,
        explain: four.map((a) => `${zh(a)} ${T[a].w} 勝 ${T[a].l} 敗`).join("、") + "。" };
    } },
    runs: { levels: [2], gen: (r) => {
      const [k, text, sign] = pick([["rs", "得分最多", 1], ["ra", "失分最少", -1], ["diff", "得失分差最大", 1]], r);
      const v = (a) => (k === "diff" ? T[a].rs - T[a].ra : T[a][k]);
      const list = ABBR.slice().sort((a, b) => sign * (v(b) - v(a)));
      if (v(list[0]) === v(list[1])) return null;
      const four = byIdx(list, [list[0], ...sample(list.slice(1, 10), 3, r)]);
      const m = mix(zh(list[0]), four.slice(1).map(zh), r);
      return { key: `runs:${k}`, type: "choice", diff: 2, q: `2026 哪一隊${text}？`, ...m,
        explain: four.map((a) => `${zh(a)}${k === "rs" ? ` 得 ${T[a].rs} 分` : k === "ra" ? ` 失 ${T[a].ra} 分` : `（得 ${T[a].rs}、失 ${T[a].ra}）${v(a) > 0 ? "+" : ""}${v(a)}`}`).join("、") + "。" };
    } },
    clue4: { levels: [2], team: true, gen: (r) => clue(r, "four") },

    // ── 困難 ──
    number: { levels: [3], team: true, gen: (r) => {
      const x = pick(F(HP).filter((p) => fam(p) && p.num), r);
      const wrong = new Set();
      while (wrong.size < 3) { const n = String(1 + Math.floor(r() * 99)); if (n !== x.num) wrong.add(n); }
      const m = mix(x.num, [...wrong], r);
      return { key: `num:${x.id}`, type: "choice", diff: 3, q: `${x.n} 的背號是幾號？`, ...m,
        explain: `${x.n}（${zh(x.t)}）穿 ${x.num} 號。` };
    } },
    estimate: { levels: [3], team: true, gen: (r) => {
      const isH = r() < 0.6;
      const k = isH ? pick(["HR", "H", "RBI", "SO"], r) : "SO";
      const x = pick(F(isH ? H : P.filter((p) => p.role === "SP")).filter((p) => fam(p) && num(p[k]) >= 15), r);
      if (!x) return null;
      const v = num(x[k]);
      const tol = Math.max(Math.round(v * 0.1), 2);
      const span = Math.max(Math.round(v * 0.7), 10);
      const lo = Math.max(0, Math.round(v - span * (0.3 + r() * 0.7))), hi = lo + span * 2;
      return { key: `est:${x.id}:${k}`, type: "estimate", diff: 3, min: lo, max: hi, step: 1, value: v, tol,
        unit: isH && k === "SO" ? "次" : STAT[k][1],
        q: `${x.n} 2026 ${isH && k === "SO" ? "被三振" : label(k)}幾${isH && k === "SO" ? "次" : STAT[k][1]}？`,
        explain: `${x.n}（${zh(x.t)}）2026 ${isH && k === "SO" ? "被三振" : label(k)} ${v} ${isH && k === "SO" ? "次" : STAT[k][1]}（差 ${tol} 以內算對）。` };
    } },
    order: { levels: [3], team: true, gen: (r) => {
      const isH = r() < 0.65;
      const k = isH ? pick(["HR", "OPS", "SB", "AVG"], r) : pick(["SO", "ERA"], r);
      const pool = F(isH ? hitterPool(k) : pitcherPool(k)).filter((x) => (x.war ?? 0) >= (focus ? -9 : 2));
      if (pool.length < 4) return null;
      for (let t = 0; t < 20; t++) {
        const four = sample(pool, 4, r);
        const s = byStat(four, k);
        const vals = s.map((x) => num(x[k]));
        const minGap = k === "AVG" || k === "OPS" ? 0.008 : k === "ERA" ? 0.15 : 3;
        if (vals.some((v, i) => i && Math.abs(v - vals[i - 1]) < minGap)) continue;
        return { key: `ord:${k}:${four.map((x) => x.id).sort()}`, type: "order", diff: 3,
          items: four.map((x) => x.n), order: s.map((x) => four.indexOf(x)),
          how: higher(k) ? "由多到少" : "由低到高",
          q: `把這 4 位依 2026 ${label(k)}${higher(k) ? (k === "AVG" || k === "OPS" ? "由高到低" : "由多到少") : "由低到高"}排好。`,
          explain: s.map((x) => `${x.n} ${fmtv(k, x[k])}`).join(" > ").replace(/ > /g, higher(k) ? " ＞ " : " ＜ ") + "。" };
      }
      return null;
    } },
    h2h: { levels: [3], team: true, gen: (r) => {
      for (let t = 0; t < 30; t++) {
        const a = teamOf(r), b = pick(Object.keys(T[a].h2h), r);
        const [w, l] = T[a].h2h[b];
        if (w + l < 6) continue;
        const n = w + l, wrong = new Set();
        for (const d of shuffle([-3, -2, -1, 1, 2, 3], r)) { if (w + d >= 0 && w + d <= n) wrong.add(`${w + d} 勝 ${l - d} 敗`); if (wrong.size === 3) break; }
        const m = mix(`${w} 勝 ${l} 敗`, [...wrong], r);
        return { key: `h2h:${[a, b].sort()}`, type: "choice", diff: 3, q: `2026 ${zh(a)}對${zh(b)}，${zh(a)}的戰績是？`, ...m,
          explain: `${zh(a)}對${zh(b)} ${n} 場，${w} 勝 ${l} 敗。` };
      }
      return null;
    } },
    record: { levels: [3], team: true, gen: (r) => {
      const a = teamOf(r), { w, l } = T[a];
      const wrong = new Set();
      for (const d of shuffle([-9, -6, -4, -2, 2, 4, 6, 9], r)) { wrong.add(`${w + d} 勝 ${l - d} 敗`); if (wrong.size === 3) break; }
      const m = mix(`${w} 勝 ${l} 敗`, [...wrong], r);
      return { key: `rec:${a}`, type: "choice", diff: 3, q: `${zh(a)} 2026 例行賽最後的戰績是？`, ...m,
        explain: `${zh(a)} ${w} 勝 ${l} 敗，${T[a].div}第 ${ABBR.filter((x) => T[x].div === T[a].div).sort((x, y) => T[y].w - T[x].w).indexOf(a) + 1} 名。` };
    } },
    homeAway: { levels: [3], gen: (r) => {
      const [k, text] = pick([["home", "主場"], ["away", "客場"]], r);
      const list = ABBR.slice().sort((a, b) => T[b][k][0] - T[a][k][0]);
      if (T[list[0]][k][0] === T[list[1]][k][0]) return null;
      const four = byIdx(list, [list[0], ...sample(list.slice(1, 10), 3, r)]);
      const m = mix(zh(list[0]), four.slice(1).map(zh), r);
      return { key: `ha:${k}`, type: "choice", diff: 3, q: `2026 哪一隊${text}贏最多場？`, ...m,
        explain: `${text}：` + four.map((a) => `${zh(a)} ${T[a][k][0]} 勝 ${T[a][k][1]} 敗`).join("、") + "。" };
    } },
    streak: { levels: [3], team: true, gen: (r) => {
      if (!focus && r() < 0.4) {
        const list = ABBR.slice().sort((a, b) => T[b].streakW[0] - T[a].streakW[0]);
        if (T[list[0]].streakW[0] === T[list[1]].streakW[0]) return null;
        const [n, from, to] = T[list[0]].streakW;
        const m = mix(zh(list[0]), sample(list.slice(1, 10), 3, r).map(zh), r);
        return { key: "streak:max", type: "choice", diff: 3, q: "2026 哪一隊拿下最長的連勝？", ...m,
          explain: `${zh(list[0])}從 ${md(from)} 到 ${md(to)} 連贏 ${n} 場。` };
      }
      const a = teamOf(r), [n, from, to] = T[a].streakW;
      const wrong = shuffle([n - 3, n - 2, n - 1, n + 1, n + 2, n + 3].filter((x) => x >= 2), r).slice(0, 3);
      const m = mix(`${n} 連勝`, wrong.map((x) => `${x} 連勝`), r);
      return { key: `streak:${a}`, type: "choice", diff: 3, q: `${zh(a)} 2026 最長連勝是幾場？`, ...m,
        explain: `${zh(a)}從 ${md(from)} 到 ${md(to)} 連贏 ${n} 場。` };
    } },
    oneRun: { levels: [3], gen: (r) => {
      const list = ABBR.slice().sort((a, b) => T[b].one[0] - T[a].one[0]);
      if (T[list[0]].one[0] === T[list[1]].one[0]) return null;
      const four = byIdx(list, [list[0], ...sample(list.slice(1, 10), 3, r)]);
      const m = mix(zh(list[0]), four.slice(1).map(zh), r);
      return { key: "one", type: "choice", diff: 3, q: "2026 哪一隊在一分差的比賽贏最多場？", ...m,
        explain: "一分差：" + four.map((a) => `${zh(a)} ${T[a].one[0]} 勝 ${T[a].one[1]} 敗`).join("、") + "。" };
    } },
    game: { levels: [3], team: true, gen: (r) => {
      const g = pick(focus ? D.games.filter((x) => x[1] === focus || x[2] === focus) : D.games, r), [d, a, h, ar, hr] = g;
      if (ar === hr) return null;
      if (r() < 0.5) {
        return { key: `game:${d}:${a}:${h}`, type: "choice", diff: 3, q: `2026 年 ${md(d)}，${zh(a)}到${zh(h)}的主場比賽，誰贏？`,
          options: [zh(a), zh(h)], answer: ar > hr ? 0 : 1, explain: `${zh(a)} ${ar}：${hr} ${zh(h)}。` };
      }
      const wrong = new Set();
      for (const [x, y] of shuffle([[ar + 1, hr], [ar, hr + 1], [hr, ar], [ar + 2, hr + 1], [Math.max(ar - 1, 0), hr], [ar, Math.max(hr - 1, 0)]], r)) {
        if ((x !== ar || y !== hr) && x !== y) wrong.add(`${x}：${y}`);
        if (wrong.size === 3) break;
      }
      const m = mix(`${ar}：${hr}`, [...wrong], r);
      return { key: `score:${d}:${a}:${h}`, type: "choice", diff: 3, q: `2026 年 ${md(d)}，${zh(a)}（客）對${zh(h)}（主）的比分是？`, ...m,
        explain: `${zh(a)} ${ar}：${hr} ${zh(h)}，${ar > hr ? zh(a) : zh(h)}贏。` };
    } },
    opener: { levels: [3], team: true, gen: (r) => {
      const a = teamOf(r), o = T[a].opener;
      const sp = r() < 0.5;
      const right = sp ? o.sp : o.lead;
      if (!right) return null;
      const pool = (sp ? P.filter((p) => p.role === "SP") : H).filter((x) => x.t === a && x.n !== right).map((x) => x.n);
      if (pool.length < 3) return null;
      const m = mix(right, sample(pool, 3, r), r);
      return { key: `open:${a}:${sp}`, type: "choice", diff: 3, q: `${zh(a)} 2026 開幕戰的${sp ? "先發投手" : "第一棒"}是誰？`, ...m,
        explain: `${md(o.date)} ${o.home ? `主場對${zh(o.opp)}` : `客場對${zh(o.opp)}`}，${sp ? "先發" : "第一棒"}是 ${right}，${o.rs > o.ra ? "贏" : "輸"}了 ${o.rs}：${o.ra}。` };
    } },
    blowout: { levels: [3], gen: (r) => {
      const list = D.games.slice().sort((x, y) => Math.abs(y[3] - y[4]) - Math.abs(x[3] - x[4]));
      const top = list[0];
      if (Math.abs(top[3] - top[4]) === Math.abs(list[1][3] - list[1][4])) return null;
      const show = (g) => `${md(g[0])} ${zh(g[1])} ${g[3]}：${g[4]} ${zh(g[2])}`;
      const m = mix(show(top), sample(list.slice(3, 25), 3, r).map(show), r);
      return { key: "blowout", type: "choice", diff: 3, q: "下面哪一場是 2026 比分差最大的比賽？", ...m,
        explain: `${show(top)}，差了 ${Math.abs(top[3] - top[4])} 分。` };
    } },
    clueInput: { levels: [3], team: true, gen: (r) => clue(r, "input") },

    // ── 闖關專用：只在有焦點球隊時出 ──
    whichTeam: { levels: [1], teamOnly: true, gen: (r) => {
      const x = pick(F(HP).filter((p) => (p.war ?? 0) >= 1), r);
      const others = HP.filter((p) => p.t !== focus && stay(p) && famous(p));
      if (!x || others.length < 3) return null;
      const wrong = sample(others, 3, r);
      const m = mix(x.n, wrong.map((p) => p.n), r);
      return { key: `which:${focus}:${x.id}`, type: "choice", diff: 1, q: `下面哪一位是${zh(focus)}的球員？`, ...m,
        explain: `${x.n} 是${zh(focus)}的球員；${wrong.map((p) => `${p.n}（${zh(p.t)}）`).join("、")}。` };
    } },
    divRank: { levels: [2], teamOnly: true, gen: (r) => {
      const a = focus, list = ABBR.filter((x) => T[x].div === T[a].div).sort((x, y) => T[y].w - T[x].w);
      const rank = list.indexOf(a) + 1;
      if (list.filter((x) => T[x].w === T[a].w).length > 1) return null;   // 同勝場就不出
      const m = mix(`第 ${rank} 名`, sample([1, 2, 3, 4, 5].filter((n) => n !== rank), 3, r).map((n) => `第 ${n} 名`), r);
      return { key: `rank:${a}`, type: "choice", diff: 2, q: `${zh(a)} 2026 在${T[a].div}排第幾名？`, ...m,
        explain: list.map((x, i) => `${i + 1}. ${zh(x)} ${T[x].w}-${T[x].l}`).join("、") + "。" };
    } },
    teamRuns: { levels: [2], teamOnly: true, gen: (r) => {
      const a = focus, k = r() < 0.5 ? "rs" : "ra", v = T[a][k];
      const wrong = shuffle([-70, -45, -25, 25, 45, 70], r).slice(0, 3).map((d) => `${v + d} 分`);
      const m = mix(`${v} 分`, wrong, r);
      return { key: `truns:${a}:${k}`, type: "choice", diff: 2, q: `${zh(a)} 2026 全年${k === "rs" ? "得" : "失"}幾分？`, ...m,
        explain: `${zh(a)}得 ${T[a].rs} 分、失 ${T[a].ra} 分，得失分差 ${T[a].rs - T[a].ra > 0 ? "+" : ""}${T[a].rs - T[a].ra}。` };
    } },
    teamHomeAway: { levels: [3], teamOnly: true, gen: (r) => {
      const a = focus, [k, text] = pick([["home", "主場"], ["away", "客場"]], r), [w, l] = T[a][k];
      const wrong = new Set();
      for (const d of shuffle([-6, -4, -2, 2, 4, 6], r)) { if (w + d >= 0 && l - d >= 0) wrong.add(`${w + d} 勝 ${l - d} 敗`); if (wrong.size === 3) break; }
      const m = mix(`${w} 勝 ${l} 敗`, [...wrong], r);
      return { key: `tha:${a}:${k}`, type: "choice", diff: 3, q: `${zh(a)} 2026 ${text}戰績是？`, ...m,
        explain: `${zh(a)}主場 ${T[a].home[0]} 勝 ${T[a].home[1]} 敗、客場 ${T[a].away[0]} 勝 ${T[a].away[1]} 敗。` };
    } },
  };

  // ── 第 2 階段（§6.4）：個人資料、獎項、球種、逐月、季後賽。資料是 fetch_quiz_extra.py 抓的 ──
  let round = null;   // 闖關季後賽：這一關是哪一輪（wc／ds／cs／ws）
  let legacy = false;  // 出 P2_FROM 以前的每日挑戰：照第 1 階段出（題目才不會在當天中途改變）
  const POST = D.post || { series: [], hit: [], pit: [] }, AW = D.awards || {};
  const hasBio = (x) => x.bd !== undefined;
  const lgName = (id) => (id.startsWith("AL") ? "美聯" : id.startsWith("NL") ? "國聯" : "");
  const awCount = (x, key) => Object.entries(x.aw || {}).filter(([id]) => id.replace(/^(AL|NL|MLB)/, "") === key).reduce((n, [, ys]) => n + ys.length, 0);
  const awIn = (x, key, y) => Object.entries(x.aw || {}).some(([id, ys]) => id.replace(/^(AL|NL|MLB)/, "") === key && ys.includes(y));
  const posText = (x) => (x.pos ? POS_ZH[x.pos] || x.pos : x.role === "SP" ? "先發投手" : "後援投手");
  const seriesOf = (rd) => POST.series.filter((x) => x.r === rd);
  const sLg = (x) => (x.r === "ws" ? "" : LG_ZH[T[x.w].lg]);
  const sName = (x) => `${sLg(x)}${ROUND_ZH[x.r]}`;
  const P2 = {
    country: { levels: [1, 2], team: true, p2: true, gen: (r, want) => {
      const pool = F(HP).filter((x) => hasBio(x) && x.ct && fam(x));
      if (r() < 0.5) {   // 某一位出生在哪個國家
        const x = pick(pool.filter((p) => (want === 1 ? p.ct !== "美國" : true)), r);
        const all = [...new Set(HP.filter(hasBio).map((p) => p.ct))].filter((c) => c && c !== x.ct);
        const m = mix(x.ct, sample(all, 3, r), r);
        return { key: `ct:${x.id}`, type: "choice", q: `${x.n} 出生在哪個國家？`, ...m, explain: `${x.n}（${zh(x.t)}）出生在${x.ct}。` };
      }
      const ctys = [...new Set(pool.map((p) => p.ct))].filter((c) => c !== "美國");
      const c = pick(ctys, r);
      const x = pick(pool.filter((p) => p.ct === c), r);
      const others = sample(HP.filter((p) => hasBio(p) && p.ct && p.ct !== c && fam(p) && p.id !== x.id), 3, r);
      if (!x || others.length < 3) return null;
      const m = mix(x.n, others.map((p) => p.n), r);
      return { key: `ctw:${x.id}`, type: "choice", q: `下面哪一位來自${c}？`, ...m,
        explain: [x, ...others].map((p) => `${p.n}：${p.ct}`).join("、") + "。" };
    } },
    age: { levels: [2], team: true, p2: true, gen: (r) => {
      const four = sample(F(HP).filter((x) => hasBio(x) && x.bd && fam(x)), 4, r);
      if (four.length < 4 || new Set(four.map((x) => x.bd.slice(0, 4))).size < 4) return null;   // 出生年都不同才出
      const young = r() < 0.5, sorted = four.slice().sort((a, b) => (young ? b.bd.localeCompare(a.bd) : a.bd.localeCompare(b.bd)));
      const m = mix(sorted[0].n, sorted.slice(1).map((x) => x.n), r);
      return { key: `age:${four.map((x) => x.id).sort()}`, type: "choice", q: `這 4 位誰的年紀最${young ? "小" : "大"}？`, ...m,
        explain: sorted.map((x) => `${x.n} ${ymd(x.bd)}`).join("、") + " 生。" };
    } },
    height: { levels: [2], team: true, p2: true, gen: (r) => {
      const four = sample(F(HP).filter((x) => hasBio(x) && x.ht && fam(x)), 4, r);
      if (four.length < 4 || new Set(four.map((x) => x.ht)).size < 4) return null;
      const tall = r() < 0.7, sorted = four.slice().sort((a, b) => (tall ? b.ht - a.ht : a.ht - b.ht));
      const m = mix(sorted[0].n, sorted.slice(1).map((x) => x.n), r);
      return { key: `ht:${four.map((x) => x.id).sort()}`, type: "choice", q: `這 4 位誰最${tall ? "高" : "矮"}？`, ...m,
        explain: sorted.map((x) => `${x.n} ${ft(x.ht)}（${cm(x.ht)} 公分）`).join("、") + "。" };
    } },
    rookie: { levels: [2], team: true, p2: true, gen: (r) => {
      const isNew = (x) => (x.deb || "").startsWith("2026");
      const x = pick(F(HP).filter((p) => hasBio(p) && isNew(p)), r);
      const vets = HP.filter((p) => hasBio(p) && p.deb && !isNew(p) && (p.deb || "") >= "2022" && (focus ? p.t === focus || r() < 0.1 : true));
      if (!x || vets.length < 3) return null;
      const three = sample(vets, 3, r);
      const m = mix(x.n, three.map((p) => p.n), r);
      return { key: `rk:${x.id}`, type: "choice", q: "下面哪一位是 2026 年才在大聯盟初登場的？", ...m,
        explain: [x, ...three].map((p) => `${p.n} ${ymd(p.deb)}`).join("、") + " 初登場。" };
    } },
    debutYear: { levels: [3], team: true, p2: true, gen: (r) => {
      const x = pick(F(HP).filter((p) => hasBio(p) && p.deb && fam(p) && !p.deb.startsWith("2026")), r);
      const y = +x.deb.slice(0, 4);
      const wrong = shuffle([-3, -2, -1, 1, 2, 3].map((d) => y + d).filter((v) => v <= 2026), r).slice(0, 3);
      const m = mix(`${y} 年`, wrong.map((v) => `${v} 年`), r);
      return { key: `deb:${x.id}`, type: "choice", q: `${x.n} 哪一年在大聯盟初登場？`, ...m, explain: `${x.n} 在 ${ymd(x.deb)} 初登場。` };
    } },
    draft: { levels: [3], team: true, p2: true, gen: (r) => {
      if (r() < 0.3) {   // 4 位裡誰沒有選秀紀錄
        const x = pick(F(HP).filter((p) => p.dr === 0 && fam(p)), r);
        const three = sample(HP.filter((p) => Array.isArray(p.dr) && /^\d+$/.test(p.dr[1]) && fam(p) && (!focus || p.t === focus || r() < 0.3)), 3, r);
        if (!x || three.length < 3) return null;
        const m = mix(x.n, three.map((p) => p.n), r);
        return { key: `nodr:${x.id}`, type: "choice", q: "下面哪一位沒有經過大聯盟選秀？", ...m,
          explain: `${x.n}（${x.ct}）沒有選秀紀錄；` + three.map((p) => `${p.n} ${p.dr[0]} 年第 ${p.dr[1]} 輪`).join("、") + "。" };
      }
      const x = pick(F(HP).filter((p) => Array.isArray(p.dr) && /^\d+$/.test(p.dr[1]) && fam(p)), r);
      const rd = +x.dr[1];
      const near = rd === 1 ? [2, 3, 5] : shuffle([rd - 2, rd - 1, rd + 1, rd + 2, rd + 4].filter((v) => v >= 1 && v !== rd), r).slice(0, 3);
      const m = mix(`第 ${rd} 輪`, near.map((v) => `第 ${v} 輪`), r);
      return { key: `dr:${x.id}`, type: "choice", q: `${x.n} 是大聯盟選秀第幾輪被選的？`, ...m,
        explain: `${x.n} 在 ${x.dr[0]} 年第 ${rd} 輪${x.dr[2] ? `（總第 ${x.dr[2]} 順位）` : ""}被${x.dr[3] && T[x.dr[3]] ? zh(x.dr[3]) : x.dr[3] || ""}選中。` };
    } },
    award2026: { levels: [1, 2], p2: true, gen: (r, want) => {
      const ids = Object.keys(AW).filter((id) => AW[id].length === 1 && (want === 1 ? /^(AL|NL)(MVP|CY)$/.test(id) : !/^(AL|NL)(MVP|CY)$/.test(id)));
      const id = pick(ids, r);
      if (!id) return null;
      const win = AW[id][0], key = id.replace(/^(AL|NL)/, ""), lgc = id.slice(0, 2);
      const sameLg = (p) => (lgc === "AL" || lgc === "NL" ? T[p.t]?.lg === lgc : true);
      const like = key === "CY" ? P.filter((p) => p.role === "SP") : key === "REL" ? P.filter((p) => p.role === "RP")
        : key === "ROY" ? HP.filter((p) => (p.deb || "") >= "2025") : HP;
      const wrong = like.filter((p) => p.id !== win.id && sameLg(p)).sort((a, b) => (b.war ?? 0) - (a.war ?? 0)).slice(0, 8);
      if (wrong.length < 3) return null;
      const m = mix(win.n, sample(wrong, 3, r).map((p) => p.n), r);
      return { key: `aw26:${id}`, type: "choice", q: `2026 ${lgName(id)}${AWARD_ZH[key] || key}是誰？`, ...m,
        explain: `2026 ${lgName(id)}${AWARD_ZH[key] || key}：${win.n}${win.t ? `（${zh(win.t)}）` : ""}。` };
    } },
    allStar: { levels: [2], team: true, p2: true, gen: (r) => {
      const x = pick(F(HP).filter((p) => awIn(p, "AS", 2026)), r);
      const no = HP.filter((p) => hasBio(p) && !awIn(p, "AS", 2026) && (p.war ?? 0) >= (focus ? 0.5 : 2.5) && (!focus || p.t === focus || r() < 0.2));
      if (!x || no.length < 3) return null;
      const three = sample(no, 3, r);
      const m = mix(x.n, three.map((p) => p.n), r);
      return { key: `as26:${x.id}`, type: "choice", q: "下面哪一位入選了 2026 明星賽？", ...m,
        explain: `${x.n} 入選 2026 明星賽；${three.map((p) => p.n).join("、")} 沒有入選。` };
    } },
    awardCount: { levels: [3], team: true, p2: true, gen: (r) => {
      const key = pick(["AS", "AS", "SS", "GG", "MVP"], r);
      if (r() < 0.5 || focus) {   // 某一位拿過幾次
        const x = pick(F(HP).filter((p) => awCount(p, key) >= 2), r);
        if (!x) return null;
        const n = awCount(x, key), wrong = shuffle([-2, -1, 1, 2, 3].map((d) => n + d).filter((v) => v >= 1), r).slice(0, 3);
        const m = mix(`${n} 次`, wrong.map((v) => `${v} 次`), r);
        const ys = Object.entries(x.aw).filter(([id]) => id.replace(/^(AL|NL|MLB)/, "") === key).flatMap(([, v]) => v).sort();
        return { key: `awc:${key}:${x.id}`, type: "choice", q: `${x.n} 到 2026 為止${key === "AS" ? "入選過幾次明星賽" : `拿過幾次${AWARD_ZH[key]}`}？`, ...m,
          explain: `${n} 次：${ys.join("、")}。` };
      }
      const four = sample(HP.filter((p) => awCount(p, key) >= 1), 4, r);
      if (four.length < 4) return null;
      const sorted = four.slice().sort((a, b) => awCount(b, key) - awCount(a, key));
      if (awCount(sorted[0], key) === awCount(sorted[1], key)) return null;
      const m = mix(sorted[0].n, sorted.slice(1).map((p) => p.n), r);
      return { key: `awm:${key}:${four.map((x) => x.id).sort()}`, type: "choice",
        q: `這 4 位誰${key === "AS" ? "入選明星賽" : `拿${AWARD_ZH[key]}`}的次數最多？`, ...m,
        explain: sorted.map((p) => `${p.n} ${awCount(p, key)} 次`).join("、") + "。" };
    } },
    mainPitch: { levels: [2], team: true, p2: true, gen: (r) => {
      const x = pick(F(P).filter((p) => p.ars?.length >= 3 && p.ars[0][1] - p.ars[1][1] >= 4 && fam(p)), r);
      if (!x) return null;
      const top = x.ars[0][0];
      const others = [...new Set([...x.ars.slice(1).map((a) => a[0]), "FF", "SI", "SL", "CH", "CU", "FC", "ST", "FS"])].filter((c) => c !== top && PITCH_ZH[c]);
      const m = mix(PITCH_ZH[top], others.slice(0, 3).map((c) => PITCH_ZH[c]), r);
      return { key: `ars:${x.id}`, type: "choice", q: `${x.n} 2026 用得最多的球種是？`, ...m,
        explain: x.ars.slice(0, 4).map(([c, pct, mph]) => `${PITCH_ZH[c] || c} ${pct}%（${mph} mph）`).join("、") + "。" };
    } },
    velo: { levels: [2], team: true, p2: true, gen: (r) => {
      const ff = (p) => p.ars?.find((a) => a[0] === "FF");
      const four = sample(F(P).filter((p) => ff(p) && ff(p)[1] >= 10 && fam(p)), 4, r);
      if (four.length < 4) return null;
      const sorted = four.slice().sort((a, b) => ff(b)[2] - ff(a)[2]);
      if (ff(sorted[0])[2] - ff(sorted[1])[2] < 0.3) return null;
      const m = mix(sorted[0].n, sorted.slice(1).map((p) => p.n), r);
      return { key: `velo:${four.map((x) => x.id).sort()}`, type: "choice", q: "這 4 位誰的四縫線速球 2026 平均最快？", ...m,
        explain: sorted.map((p) => `${p.n} ${ff(p)[2]} mph（${Math.round(ff(p)[2] * 1.609)} km/h）`).join("、") + "。" };
    } },
    bestMonth: { levels: [3], team: true, p2: true, gen: (r) => {
      const isH = r() < 0.6;
      const k = isH ? 2 : 3, what = isH ? "全壘打" : "三振";
      const x = pick(F(isH ? H : P.filter((p) => p.role === "SP")).filter((p) => p.mo?.filter((m) => m[1] >= 5).length >= 4 && fam(p)), r);
      if (!x) return null;
      const ms = x.mo.filter((m) => m[1] >= 5), sorted = ms.slice().sort((a, b) => b[k] - a[k]);
      if (sorted[0][k] === sorted[1][k]) return null;
      const m = mix(`${sorted[0][0]} 月`, sample(sorted.slice(1), 3, r).map((v) => `${v[0]} 月`), r);
      return { key: `mo:${x.id}:${k}`, type: "choice", q: `${x.n} 2026 哪一個月的${what}最多？`, ...m,
        explain: ms.map((v) => `${v[0]} 月 ${v[k]}`).join("、") + `（${what}）。` };
    } },
    // ── 季後賽 ──
    wsChamp: { levels: [1], p2: true, post: true, gen: (r) => {
      if (round && round !== "ws") return null;
      const ws = seriesOf("ws")[0];
      if (!ws) return null;
      const teams = [...new Set(POST.series.flatMap((x) => [x.w, x.l]))].filter((a) => a !== ws.w && a !== ws.l);
      const m = mix(zh(ws.w), [zh(ws.l), ...sample(teams, 2, r).map(zh)], r);
      return { key: "post:champ", type: "choice", q: "2026 世界大賽冠軍是哪一隊？", ...m,
        explain: `${zh(ws.w)}在世界大賽以 ${ws.ww} 勝 ${ws.lw} 敗擊敗${zh(ws.l)}。` };
    } },
    seriesWin: { levels: [2], p2: true, post: true, gen: (r) => {
      const x = pick(round ? seriesOf(round) : POST.series, r);
      if (!x) return null;
      const opts = r() < 0.5 ? [zh(x.w), zh(x.l)] : [zh(x.l), zh(x.w)];
      return { key: `post:win:${x.r}:${x.w}`, type: "choice", q: `2026 ${sName(x)}，${opts[0]}對${opts[1]}，哪一隊${x.r === "ws" ? "拿下冠軍" : "晉級"}？`,
        options: opts, answer: opts.indexOf(zh(x.w)), explain: `${zh(x.w)} ${x.ww} 勝 ${x.lw} 敗${x.r === "ws" ? "拿下世界大賽冠軍" : "晉級"}。` };
    } },
    seriesScore: { levels: [3], p2: true, post: true, gen: (r) => {
      const x = pick(round ? seriesOf(round) : POST.series, r);
      if (!x) return null;
      const all = [];
      for (let l = 0; l < x.ww; l++) all.push(`${x.ww} 勝 ${l} 敗`);
      if (all.length < 2) return null;
      const right = `${x.ww} 勝 ${x.lw} 敗`, wrong = all.filter((v) => v !== right);
      const m = mix(right, wrong.slice(0, 3), r);
      return { key: `post:score:${x.r}:${x.w}`, type: "choice", q: `2026 ${sName(x)}，${zh(x.w)}擊敗${zh(x.l)}，系列賽戰績是？`, ...m,
        explain: `${zh(x.w)} ${right}：` + x.g.map((g) => `${md(g[0])} ${zh(g[1])} ${g[3]}：${g[4]} ${zh(g[2])}`).join("、") + "。" };
    } },
    sweep: { levels: [2], p2: true, post: true, gen: (r) => {
      const rd = round || pick(["wc", "ds", "cs", "ws"], r), list = seriesOf(rd);
      const sw = list.filter((x) => x.lw === 0);
      if (sw.length !== 1 || list.length < 2) return null;
      const others = [...new Set(list.flatMap((x) => [x.w, x.l]))].filter((a) => a !== sw[0].w);
      const m = mix(zh(sw[0].w), sample(others, Math.min(3, others.length), r).map(zh), r);
      return { key: `post:sweep:${rd}`, type: "choice", q: `2026 ${ROUND_ZH[rd]}，哪一隊一場都沒輸就晉級？`, ...m,
        explain: `${zh(sw[0].w)} ${sw[0].ww} 勝 0 敗橫掃${zh(sw[0].l)}。` };
    } },
    postGame: { levels: [3], p2: true, post: true, gen: (r) => {
      const x = pick(round ? seriesOf(round) : POST.series, r);
      if (!x) return null;
      const i = Math.floor(r() * x.g.length), g = x.g[i];
      const [d, a, h, ar, hr] = g;
      const wrong = new Set();
      for (const [da, dh] of shuffle([[1, 0], [0, 1], [-1, 0], [0, -1], [2, 0], [0, 2], [1, 1]], r)) {
        const s = `${ar + da}：${hr + dh}`;
        if (ar + da >= 0 && hr + dh >= 0 && ar + da !== hr + dh && Math.sign(ar + da - hr - dh) === Math.sign(ar - hr) && s !== `${ar}：${hr}`) wrong.add(s);
        if (wrong.size === 3) break;
      }
      if (wrong.size < 3) return null;
      const m = mix(`${ar}：${hr}`, [...wrong], r);
      return { key: `post:g:${x.r}:${x.w}:${i}`, type: "choice", q: `2026 ${sName(x)}第 ${i + 1} 戰（${md(d)}），${zh(a)}（客）對${zh(h)}（主）的比分是？`, ...m,
        explain: `${zh(a)} ${ar}：${hr} ${zh(h)}，${ar > hr ? zh(a) : zh(h)}贏。` };
    } },
    postLeader: { levels: [3], p2: true, post: true, gen: (r) => {
      if (round && round !== "cs" && round !== "ws") return null;   // 整個季後賽的排行，到聯盟冠軍賽以後才出
      const isH = r() < 0.6, k = isH ? "HR" : "SO", list = (isH ? POST.hit : POST.pit).slice().sort((a, b) => (b[k] ?? 0) - (a[k] ?? 0));
      if (list.length < 4 || list[0][k] === list[1][k]) return null;
      const four = byIdx(list, [list[0], ...sample(list.slice(1, 10), 3, r)]);
      const m = mix(list[0].n, four.slice(1).map((p) => p.n), r);
      return { key: `post:lead:${k}`, type: "choice", q: `2026 季後賽誰的${isH ? "全壘打" : "三振"}最多？`, ...m,
        explain: four.map((p) => `${p.n}（${zh(p.t)}）${p[k] ?? 0}`).join("、") + `${isH ? " 支" : " 次"}。` };
    } },
  };
  for (const [id, t] of Object.entries(P2)) G[id] = { ...t, gen: (...a) => (D.post ? t.gen(...a) : null) };

  // 錯的選項：數字類在正確答案附近
  function distractors(k, v, r) {
    const x = num(v);
    if (Number.isNaN(x)) return null;
    const out = new Set();
    const rate = ["AVG", "OPS", "OBP", "SLG"].includes(k), dec2 = ["ERA", "WHIP"].includes(k), dec1 = k === "WAR";
    const steps = rate ? [-0.045, -0.03, -0.015, 0.015, 0.03, 0.045] : dec2 ? [-0.6, -0.4, -0.2, 0.2, 0.4, 0.6]
      : dec1 ? [-1.6, -1, -0.5, 0.5, 1, 1.6] : [-0.35, -0.2, -0.1, 0.1, 0.2, 0.35].map((f) => Math.max(1, Math.round(Math.abs(x * f))) * Math.sign(f));
    for (const s of shuffle(steps, r)) {
      const y = x + s;
      if (y < 0) continue;
      const t = rate ? y.toFixed(3).replace(/^0\./, ".") : dec2 ? y.toFixed(2) : dec1 ? y.toFixed(1) : String(Math.round(y));
      if (t !== String(v)) out.add(t);
      if (out.size === 3) break;
    }
    return out.size === 3 ? [...out] : null;
  }

  // 線索題（猜猜我是誰）：提示從範圍大到小，最後一條是球隊
  function clue(r, mode) {
    if (focus || r() < 0.75) {
      const isH = r() < 0.6;
      const x = pick(F(isH ? H : P).filter((p) => stay(p) && (p.war ?? 0) >= (focus ? 0.5 : mode === "input" ? 2.5 : 2)), r);
      if (!x) return null;
      const lg = T[x.t].lg;
      const clues = isH
        ? [`${LG_ZH[lg]}球員`, POS_ZH[x.pos] || x.pos, BATS_ZH[x.b] || "", `2026 打擊率 ${x.AVG}、${x.HR} 支全壘打、${x.SB} 次盜壘`, `${zh(x.t)}的球員`]
        : [`${LG_ZH[lg]}球員`, x.role === "SP" ? "先發投手" : "後援投手", THROWS_ZH[x.th] || "",
          x.role === "SP" ? `2026 ${x.W} 勝、防禦率 ${x.ERA}、${x.SO} 次三振` : `2026 ${x.SV} 次救援、防禦率 ${x.ERA}、${x.SO} 次三振`, `${zh(x.t)}的球員`];
      if (focus) clues[4] = x.num ? `背號 ${x.num} 號` : `2026 WAR ${num(x.WAR).toFixed(1)}`;
      if (x.ct && D.post && !legacy && r() < 0.5) clues[2] = `來自${x.ct}`;   // 第 2 階段：線索多一種「來自哪個國家」
      const q = { key: `clue:${x.id}:${mode}`, type: "clue", diff: mode === "input" ? 3 : 2, pick: mode, suggest: "player",
        q: "猜猜我是誰？", clues, answer: x.n, explain: `答案是 ${x.n}（${zh(x.t)}）。` };
      if (mode === "four") {
        const near = focus ? F(HP).filter((p) => p.id !== x.id)
          : (isH ? H : P).filter((p) => p.id !== x.id && T[p.t].lg === lg && (isH ? (POS_ZH[p.pos] === POS_ZH[x.pos] || r() < 0.2) : p.role === x.role));
        if (near.length < 3) return null;
        q.options = mix(x.n, sample(near, 3, r).map((p) => p.n), r).options;   // 只要選項；answer 要留著名字（不是 index）
      }
      return q;
    }
    const a = pick(ABBR, r), t = T[a];
    const band = t.w >= 95 ? "95 勝以上" : t.w >= 88 ? "88～94 勝" : t.w >= 81 ? "81～87 勝（勝率五成以上）" : t.w >= 72 ? "72～80 勝" : "71 勝以下";
    const rankRs = ABBR.slice().sort((x, y) => T[y].rs - T[x].rs).indexOf(a) + 1;
    const clues = [`${LG_ZH[t.lg]}的球隊`, `2026 拿下 ${band}`, t.div, `全年得 ${t.rs} 分（大聯盟第 ${rankRs} 多）`,
      t.opener.sp ? `開幕戰先發投手是 ${t.opener.sp}` : `開幕戰${t.opener.home ? "主場" : "客場"}對${zh(t.opener.opp)}`];
    const q = { key: `clueT:${a}:${mode}`, type: "clue", diff: mode === "input" ? 3 : 2, pick: mode, suggest: "team",
      q: "猜猜是哪一隊？", clues, answer: zh(a), explain: `答案是${zh(a)}：${t.w} 勝 ${t.l} 敗，${t.div}。` };
    if (mode === "four") q.options = mix(zh(a), sample(ABBR.filter((x) => x !== a && T[x].lg === t.lg), 3, r).map(zh), r).options;
    return q;
  }

  // 出一題：want＝難度（1～3），fast＝快問快答，avoid＝不要出的 key
  function one(r, want, { fast = false, avoid = new Set(), skip = new Set(), only = null, p2 = true } = {}) {
    const types = Object.entries(G).filter(([id, t]) => (only ? only(t) : t.levels.includes(want)) && (!fast || t.fast) && !skip.has(id)
      && (p2 || !t.p2) && (only || (focus ? t.team || t.teamOnly : !t.teamOnly)));
    if (!types.length) return null;
    for (let tries = 0; tries < 60; tries++) {
      const [id, t] = pick(types, r);
      let q = null;
      try { q = t.gen(r, want, fast); } catch (e) { q = null; }
      if (q && !avoid.has(q.key)) return { ...q, gen: id, diff: want, fast };
    }
    return null;
  }

  // 闖關一關（§6.6）：team＝球隊縮寫（季後賽是 null，整個聯盟混合出題），plan＝每題的難度
  // 季後賽（post＝wc／ds／cs／ws）：前 3 題出那一輪真實的季後賽題目，其餘照舊
  function stage(team, plan, seed, post = null) {
    const r = rng(seed);
    focus = team;
    round = post;
    const out = [], used = new Set(["myCard"]), keys = new Set();
    try {
      for (const [i, want] of plan.entries()) {
        let q = null;
        if (post && i < 3 && D.post) {
          q = one(r, want, { avoid: keys, skip: used, only: (t) => t.post && t.levels.includes(want) })
            || one(r, want, { avoid: keys, skip: used, only: (t) => t.post });
          if (q) q = { ...q, diff: want };
        }
        q ||= one(r, want, { avoid: keys, skip: used }) || one(r, want, { avoid: keys, skip: new Set(["myCard"]) });
        if (!q) continue;
        out.push({ ...q, team }); used.add(q.gen); keys.add(q.key);
      }
    } finally { focus = null; round = null; }
    return out;
  }

  // 每日挑戰：依日期固定的 10 題，4 簡單、4 中等、2 困難，同一種題型不重複
  function daily(date) {
    const r = rng(hashStr(`daily:${date}`));
    const out = [], used = new Set(["myCard"]), keys = new Set();   // 不出「我的卡」：題目不能隨收藏改變
    legacy = date < P2_FROM;
    try {
      for (const want of [1, 1, 1, 1, 2, 2, 2, 2, 3, 3]) {
        const q = one(r, want, { avoid: keys, skip: used, p2: !legacy });
        if (!q) continue;
        out.push(q); used.add(q.gen); keys.add(q.key);
      }
    } finally { legacy = false; }
    return out;
  }

  // 自動完成用的名單
  const names = [...new Map(HP.map((x) => [x.n, { n: x.n, t: x.t }])).values()].sort((a, b) => a.n.localeCompare(b.n));
  const teamNames = ABBR.map((a) => T[a].zh);
  return { one, daily, stage, names, teamNames, T };
}

// 名字比對：不分大小寫、去掉重音符號（Sánchez ＝ Sanchez）
export const fold = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
