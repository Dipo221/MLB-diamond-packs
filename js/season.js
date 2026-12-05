// 球季挑戰（GAME_DESIGN.md §6.6）：接手一隊的 2026 賽程，一輪一輪打，每輪之間可以調整陣容
import { buildSide, playGame } from "./sim.js";
import { save, SEASON_MILESTONES, SEASON_BADGE_PACKS, seasonMilestones, seasonBadge, today } from "./store.js";
import { data, state, notify, mySpec, modal, showGame, nextButton, pname, goTab } from "./battle.js";

const $ = (s, el = document) => el.querySelector(s);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const MONTH = ["", "1 月", "2 月", "3 月", "4 月", "5 月", "6 月", "7 月", "8 月", "9 月", "10 月", "11 月", "12 月"];
// games[i] = [日期, 客隊, 主隊, 客隊得分, 主隊得分, 客隊打線, 主隊打線, 客隊先發, 主隊先發]
const G = { date: 0, away: 1, home: 2, as: 3, hs: 4, al: 5, hl: 6, asp: 7, hsp: 8 };

let SEA = null, DATA = null;
async function seasonData() {
  DATA = await data();
  if (!SEA) {
    SEA = await (await fetch("data/season-2026.json")).json();
    for (const [pid, p] of Object.entries(SEA.players)) DATA.players[pid] = { ...DATA.players[pid], ...p };
  }
  return SEA;
}

const md = (d) => `${+d.slice(5, 7)}/${+d.slice(8, 10)}`;
const month = (d) => +d.slice(5, 7);
const teamName = (abbr) => DATA.teams[abbr].name;
const seriesList = (se) => SEA.teams[se.team].series;
const totalGames = (abbr) => SEA.teams[abbr].series.reduce((n, s) => n + s.games.length, 0);

// ── 模擬一場、記錄一場 ──
function oppSpec(gi, meHome) {
  const g = SEA.games[gi];
  const abbr = meHome ? g[G.away] : g[G.home];
  const sp = meHome ? g[G.asp] : g[G.hsp];
  return {
    name: teamName(abbr), abbr,
    lineup: (meHome ? g[G.al] : g[G.hl]).map(([pid, pos]) => ({ pid, pos, rarity: "COMMON" })),
    sp: { pid: sp, rarity: "COMMON" },
    pen: DATA.teams[abbr].bullpen.filter((id) => id !== sp).map((pid) => ({ pid, rarity: "COMMON" })),
  };
}

function simGame(S, gi, log) {
  const se = S.season;
  const meHome = SEA.games[gi][G.home] === se.team;
  const me = buildSide(DATA, { ...mySpec(se.rot), name: "我的隊伍", abbr: "MY" });
  const opp = buildSide(DATA, oppSpec(gi, meHome));
  const game = meHome ? playGame(DATA, opp, me, { log }) : playGame(DATA, me, opp, { log });
  const mine = meHome ? 1 : 0;
  record(S, gi, game, mine);
  return { gi, game, mine, sides: meHome ? [opp, me] : [me, opp] };
}

function addTo(obj, pid, row) {
  const t = (obj[pid] ??= {});
  for (const [k, v] of Object.entries(row)) t[k] = (t[k] || 0) + v;
}

function record(S, gi, game, mine) {
  const se = S.season;
  const my = game.score[mine], opp = game.score[1 - mine], win = game.winner === mine;
  const walkoff = win && mine === 1 && game.lineScore[1].at(-1) !== "X";
  se.w += win; se.l += !win; se.rs += my; se.ra += opp;
  se.streak = win ? Math.max(se.streak, 0) + 1 : Math.min(se.streak, 0) - 1;
  se.best = Math.max(se.best, se.streak);
  se.walkoffs += walkoff;
  se.log.push([gi, my, opp, (game.innings > 9 ? 1 : 0) | (walkoff ? 2 : 0)]);
  se.rot++;
  for (const x of game.box[mine].bat) {
    if (x.temp) continue;
    addTo(se.bat, x.pid, { G: 1, AB: x.AB, H: x.H, "2B": x["2B"], "3B": x["3B"], HR: x.HR, R: x.R, RBI: x.RBI, BB: x.BB, HBP: x.HBP, SF: x.SF, SO: x.SO });
  }
  game.box[mine].pit.forEach((x, i) => {
    if (x.temp) return;
    addTo(se.pit, x.pid, { G: 1, GS: i === 0 ? 1 : 0, outs: x.outs, H: x.H, R: x.R, BB: x.BB, SO: x.SO, HR: x.HR });
  });
  for (const m of seasonMilestones(S, se.w)) se.got.push(m);
}

// 打完一輪；打完最後一輪就結算
function playSeries(S, log) {
  const se = S.season;
  const s = seriesList(se)[se.next];
  const out = s.games.map((gi) => simGame(S, gi, log));
  se.next++;
  if (se.next >= seriesList(se).length) finish(S);
  save(S);
  return out;
}

function finish(S) {
  const se = S.season;
  se.done = true;
  se.badge = seasonBadge(S, se.team, se.w, SEA.teams[se.team].w);
  S.seasonRec.history.push({ team: se.team, w: se.w, l: se.l, date: today() });
}

// ── 畫面 ──
export async function renderSeason(el) {
  await seasonData();
  const S = state();
  if (!S.season) renderPick(el, S);
  else if (S.season.done) renderEnd(el, S);
  else renderActive(el, S);
}

function renderPick(el, S) {
  const rec = S.seasonRec;
  const hist = [...rec.history].sort((a, b) => b.w - a.w).slice(0, 5);
  const beat = Object.values(rec.badges).filter((b) => b.beat).length;
  el.innerHTML = `
    <div class="sea-intro">
      <h3>球季挑戰：接手一支球隊的 2026 賽程</h3>
      <p>照真實賽程一輪一輪打完 161～162 場；每場對手派<b>那一天真的上場</b>的先發打線和先發投手。
        每一輪之間可以調整陣容，打完的比賽不能重打。</p>
      <div class="ms-track">${SEASON_MILESTONES.map((m) => `<span class="ms ${rec.milestones.includes(m.w) ? "got" : ""}" title="${m.label}">${m.w} 勝<small>${m.packs} 包</small></span>`).join("")}</div>
      <p class="hint">勝場里程碑和「勝場比接手球隊的真實戰績多」（每隊 ${SEASON_BADGE_PACKS} 包，已達成 ${beat} / 30 隊）都只有第一次達成才給卡包。
        ${hist.length ? `<br>最佳球季：${hist.map((h) => `${h.team} ${h.w}-${h.l}`).join("、")}` : ""}</p>
    </div>` +
    Object.entries(SEA.divisions).map(([div, teams]) => `<div class="tier"><div class="tier-h">${div}</div>
      <div class="teams">${teams.map((a) => {
        const t = DATA.teams[a], b = rec.badges[a];
        return `<button class="team-tile ${b && b.beat ? "beaten" : ""}" data-abbr="${a}" style="--tc:${t.primary};--tc2:${t.secondary}">
          <b>${a}</b><span>${t.name}</span><small>真實 ${t.w}-${t.l}</small>${b ? `<i>${b.beat ? "✓ " : ""}最佳 ${b.best} 勝</i>` : ""}</button>`;
      }).join("")}</div></div>`).join("");
  el.querySelectorAll(".team-tile").forEach((b) => b.addEventListener("click", () => confirmStart(b.dataset.abbr)));
}

function confirmStart(abbr) {
  const t = DATA.teams[abbr], st = SEA.teams[abbr];
  const first = st.series[0], g = SEA.games[first.games[0]];
  const m = modal(`<h3>接手 ${t.name}？</h3>
    <p>${st.division} · 2026 真實戰績 <b>${t.w}-${t.l}</b></p>
    <p>共 ${totalGames(abbr)} 場、${st.series.length} 輪系列賽。開幕戰：${md(g[G.date])} ${first.home ? "主場對" : "客場 @"} ${teamName(first.opp)}。</p>
    <p>目標：勝場超過真實的 ${t.w} 勝（第一次達成送 ${SEASON_BADGE_PACKS} 包），還有勝場里程碑。</p>
    <p class="hint">用「我的隊伍」的陣容出賽；每輪開打前都可以回去調整。同時只能有一個進行中的球季。</p>
    <div class="row"><button class="btn big" id="goSeason">開季！</button><button class="btn ghost" id="noSeason">取消</button></div>`);
  $("#noSeason", m.el).addEventListener("click", () => m.close());
  $("#goSeason", m.el).addEventListener("click", () => {
    const S = state();
    S.season = { team: abbr, started: today(), next: 0, rot: 0, w: 0, l: 0, rs: 0, ra: 0, streak: 0, best: 0, walkoffs: 0,
      log: [], bat: {}, pit: {}, got: [], done: false, badge: false };
    save(S); m.close(); goTab("season");
  });
}

// 真實戰績：team 打到 date（含）為止；只看 games 裡的場次
function realRecord(team, upto) {
  let w = 0, l = 0;
  for (const s of SEA.teams[team].series) for (const gi of s.games) {
    const g = SEA.games[gi];
    if (upto != null && g[G.date] > upto) return [w, l];
    const home = g[G.home] === team;
    const won = home ? g[G.hs] > g[G.as] : g[G.as] > g[G.hs];
    won ? w++ : l++;
  }
  return [w, l];
}
function standings(se, upto) {
  const rows = SEA.divisions[SEA.teams[se.team].division].map((a) => {
    const [w, l] = a === se.team ? [se.w, se.l] : realRecord(a, upto);
    return { a, w, l, me: a === se.team };
  });
  rows.sort((x, y) => (y.w - y.l) - (x.w - x.l) || y.w - x.w);
  const top = rows[0];
  rows.forEach((r) => { r.gb = ((top.w - r.w) + (r.l - top.l)) / 2; });
  return rows;
}
function standingsTable(se, upto, title) {
  return `<h4>${title}</h4><table class="sea-table"><tr><th></th><th>W</th><th>L</th><th>GB</th></tr>
    ${standings(se, upto).map((r) => `<tr class="${r.me ? "me" : ""}"><td>${r.me ? "我的隊伍" : r.a}</td><td>${r.w}</td><td>${r.l}</td><td>${r.gb ? r.gb.toFixed(1).replace(".0", "") : "—"}</td></tr>`).join("")}</table>`;
}

const rate = (n, d, dig = 3) => (d ? (n / d).toFixed(dig).replace(/^0\./, ".") : "—");
function statsTables(se) {
  const bats = Object.entries(se.bat).sort((a, b) => b[1].AB - a[1].AB);
  const pits = Object.entries(se.pit).sort((a, b) => b[1].outs - a[1].outs);
  if (!bats.length && !pits.length) return `<p class="hint">還沒有你的卡片球員上場（臨時球員不列入）。</p>`;
  const ip = (o) => `${Math.floor(o / 3)}.${o % 3}`;
  return `<h4>打擊 <small class="hint">只列你的卡片球員</small></h4><div class="tbl-scroll"><table class="sea-table stats"><tr><th>球員</th><th>G</th><th>AB</th><th>H</th><th>HR</th><th>RBI</th><th>AVG</th><th>OBP</th><th>SLG</th><th>OPS</th></tr>
    ${bats.map(([pid, x]) => {
      const tb = x.H + x["2B"] + 2 * x["3B"] + 3 * x.HR, obpD = x.AB + x.BB + x.HBP + x.SF;
      const obp = obpD ? (x.H + x.BB + x.HBP) / obpD : 0, slg = x.AB ? tb / x.AB : 0;
      return `<tr><td>${pname(pid)}</td><td>${x.G}</td><td>${x.AB}</td><td>${x.H}</td><td>${x.HR}</td><td>${x.RBI}</td><td>${rate(x.H, x.AB)}</td><td>${rate(x.H + x.BB + x.HBP, obpD)}</td><td>${rate(tb, x.AB)}</td><td>${x.AB ? (obp + slg).toFixed(3).replace(/^0\./, ".") : "—"}</td></tr>`;
    }).join("")}</table></div>
    <h4>投球</h4><div class="tbl-scroll"><table class="sea-table stats"><tr><th>投手</th><th>G</th><th>GS</th><th>IP</th><th>H</th><th>BB</th><th>SO</th><th>HR</th><th title="每 9 局失分（模擬不分責失）">RA9</th></tr>
    ${pits.map(([pid, x]) => `<tr><td>${pname(pid)}</td><td>${x.G}</td><td>${x.GS}</td><td>${ip(x.outs)}</td><td>${x.H}</td><td>${x.BB}</td><td>${x.SO}</td><td>${x.HR}</td><td>${x.outs ? (x.R * 27 / x.outs).toFixed(2) : "—"}</td></tr>`).join("")}</table></div>`;
}

function recentSeries(se, n = 8) {
  const res = new Map(se.log.map((r) => [r[0], r]));
  const list = seriesList(se).slice(Math.max(0, se.next - n), se.next).map((s, k, arr) => {
    const idx = se.next - arr.length + k;
    const rs = s.games.map((gi) => res.get(gi));
    const w = rs.filter((r) => r[1] > r[2]).length;
    return `<li><span class="hint">第 ${idx + 1} 輪 ${md(SEA.games[s.games[0]][G.date])}</span> ${s.home ? "vs" : "@"} <b>${s.opp}</b>
      <span class="${w * 2 > rs.length ? "win" : w * 2 < rs.length ? "lose" : ""}">${w}-${rs.length - w}</span>
      <small>${rs.map((r) => `${r[1]}:${r[2]}${r[3] & 1 ? "*" : ""}${r[3] & 2 ? "!" : ""}`).join(" ")}</small></li>`;
  }).reverse();
  return list.length ? `<h4>最近的系列賽 <small class="hint">* 延長賽　! 再見勝</small></h4><ul class="sea-recent">${list.join("")}</ul>` : "";
}

function streakText(se) {
  if (!se.streak) return "";
  return se.streak > 0 ? `${se.streak} 連勝中` : `${-se.streak} 連敗中`;
}

function head(se) {
  const t = DATA.teams[se.team], gp = se.w + se.l, tot = totalGames(se.team);
  const real = realRecord(se.team, null);
  const res = new Map(se.log.map((r) => [r[0], 1]));
  let rw = 0, rl = 0;  // 真實同期：同樣這些場次
  for (const s of seriesList(se)) for (const gi of s.games) if (res.has(gi)) {
    const g = SEA.games[gi], home = g[G.home] === se.team;
    (home ? g[G.hs] > g[G.as] : g[G.as] > g[G.hs]) ? rw++ : rl++;
  }
  const pace = gp ? Math.round(se.w / gp * tot) : null;
  const nextM = SEASON_MILESTONES.find((m) => se.w < m.w);
  return `<div class="season-head" style="--tc:${t.primary}">
    <div><small>接手 ${t.name} · ${SEA.teams[se.team].division}</small>
      <div class="rec">${se.w}<span>-</span>${se.l}</div>
      <small>得失分 ${se.rs}-${se.ra}（${se.rs - se.ra >= 0 ? "+" : ""}${se.rs - se.ra}）${streakText(se) ? ` · ${streakText(se)}` : ""}</small></div>
    <div class="sea-facts">
      <div><small>真實 ${se.team} 同期</small><b>${rw}-${rl}</b></div>
      <div><small>真實 ${se.team} 全季</small><b>${real[0]}-${real[1]}</b></div>
      <div><small>照目前步調</small><b>${pace != null ? `${pace} 勝` : "—"}</b></div>
      <div><small>已打</small><b>${gp} / ${tot}</b></div>
    </div></div>
    <div class="ms-track">${SEASON_MILESTONES.map((m) => `<span class="ms ${se.w >= m.w ? "got" : ""} ${m === nextM ? "next" : ""}" title="${m.label}">${m.w} 勝<small>${m.packs} 包</small></span>`).join("")}</div>`;
}

function renderActive(el, S) {
  const se = S.season;
  const list = seriesList(se), s = list[se.next];
  const games = s.games.map((gi) => SEA.games[gi]);
  const mon = month(games[0][G.date]);
  const lastDate = se.log.length ? SEA.games[se.log.at(-1)[0]][G.date] : "";  // 開季前：大家都是 0-0
  el.innerHTML = head(se) + `
    <div class="sea-grid">
      <div class="next-series">
        <h3>第 ${se.next + 1} / ${list.length} 輪 · ${md(games[0][G.date])}${games.length > 1 ? `～${md(games.at(-1)[G.date])}` : ""} ·
          ${s.home ? "主場對" : "客場 @"} ${teamName(s.opp)} <small class="hint">${games.length} 場 · 真實 ${s.opp} ${DATA.teams[s.opp].w}-${DATA.teams[s.opp].l}</small></h3>
        <table class="sea-table"><tr><th>日期</th><th>對手先發（那天真的投）</th><th>我方先發</th></tr>
          ${games.map((g, i) => {
            const sp = s.home ? g[G.asp] : g[G.hsp], mine = mySpec(se.rot + i).sp;
            return `<tr><td>${md(g[G.date])}</td><td>${DATA.players[sp].name}${DATA.players[sp].pline ? `<br><small class="hint">${DATA.players[sp].pline}</small>` : ""}</td>
              <td>先發${(se.rot + i) % 5 + 1} ${mine ? DATA.players[mine.pid].name : '<i class="hint">電腦補</i>'}</td></tr>`;
          }).join("")}</table>
        <div class="row">
          <button class="btn big" id="seWatch">觀看這一輪</button>
          <button class="btn" id="seQuick">直接看結果</button>
          <button class="btn ghost" id="seMonth">模擬到 ${MONTH[mon]}底</button>
          <button class="btn ghost" id="seAll">模擬到季末</button>
        </div>
        <div class="row"><button class="btn ghost" id="seTeam">調整陣容</button><button class="btn ghost danger" id="seQuit">放棄這一季</button></div>
        ${recentSeries(se)}
      </div>
      <div>${standingsTable(se, lastDate, lastDate ? `分區戰績（到 ${md(lastDate)}，其他隊用真實戰績）` : "分區戰績（開季前）")}
        ${statsTables(se)}</div>
    </div>`;
  $("#seWatch", el).addEventListener("click", () => watchSeries(el));
  $("#seQuick", el).addEventListener("click", () => simUntil(el, 1));
  $("#seMonth", el).addEventListener("click", () => simUntil(el, (s2) => month(SEA.games[s2.games[0]][G.date]) === mon));
  $("#seAll", el).addEventListener("click", () => simUntil(el, () => true));
  $("#seTeam", el).addEventListener("click", () => goTab("team"));
  $("#seQuit", el).addEventListener("click", () => {
    if (!confirm("確定要放棄這一季嗎？已經拿到的卡包不會收回，戰績不會記錄。")) return;
    S.season = null; save(S); renderSeason(el);
  });
}

// 觀看一輪：先把整輪算完存檔（重新整理也不能重打），再逐場播放
async function watchSeries(el) {
  const S = state(), se = S.season;
  const idx = se.next, s = seriesList(se)[idx];
  const before = [se.w, se.l], got0 = se.got.length;
  const out = playSeries(S, true);
  notify();
  const ov = document.createElement("div");
  ov.className = "overlay series";
  document.body.append(ov);
  const wl = [...before], sw = [0, 0];
  for (let i = 0; i < out.length; i++) {
    const { gi, game, mine, sides } = out[i];
    const headTxt = `第 ${idx + 1} 輪第 ${i + 1} 場 · ${md(SEA.games[gi][G.date])} · ${s.home ? "主場對" : "客場 @"} ${teamName(s.opp)} · 這輪 ${sw[0]}-${sw[1]} <span class="hint">球季 ${wl[0]}-${wl[1]}</span>`;
    await showGame(ov, game, { mine, sides, head: headTxt });
    const win = game.winner === mine;
    sw[win ? 0 : 1]++; wl[win ? 0 : 1]++;
    if (i < out.length - 1) await nextButton(ov, `下一場（這輪 ${sw[0]}-${sw[1]}）`);
  }
  ov.querySelector(".sr-ctrl").innerHTML = "";
  const res = document.createElement("div");
  res.className = `sr-result ${sw[0] > sw[1] ? "win" : sw[0] < sw[1] ? "lose" : ""}`;
  res.innerHTML = `<h2>這一輪 ${sw[0]}-${sw[1]}</h2><p>球季戰績 ${se.w}-${se.l}</p>${rewardText(se.got.slice(got0))}${se.done ? endText(se) : ""}`;
  const row = document.createElement("div"); row.className = "row";
  const back = Object.assign(document.createElement("button"), { className: "btn", textContent: se.done ? "看球季結算" : "回到球季" });
  row.append(back); res.append(row);
  ov.querySelector(".sr-main").append(res);
  await new Promise((r) => back.addEventListener("click", r));
  ov.remove();
  renderSeason(el);
}

function rewardText(got) {
  return got.length ? `<p class="big">達成 ${got.map((m) => m.label).join("、")}！獲得 ${got.reduce((n, m) => n + m.packs, 0)} 包卡包</p>` : "";
}
function endText(se) {
  return `<p class="big">球季結束！${se.badge ? `勝場超過真實 ${se.team}，獲得 ${SEASON_BADGE_PACKS} 包` : ""}</p>`;
}

// 不看過程：until = 1（只打這一輪）或 (series) => 是否繼續
async function simUntil(el, until) {
  const S = state(), se = S.season;
  const ov = document.createElement("div");
  ov.className = "overlay modal";
  ov.innerHTML = `<div class="modal-box sea-sim"><h3>模擬中…</h3><div class="bar"><i></i></div><p class="rec-live"></p></div>`;
  document.body.append(ov);
  const w0 = se.w, l0 = se.l, got0 = se.got.length, first = se.next, list = seriesList(se);
  const lines = [];
  do {
    const s = list[se.next];
    const out = playSeries(S, false);
    if (until === 1) lines.push(...out.map(({ gi, game, mine }) =>
      `<li>${md(SEA.games[gi][G.date])} ${s.home ? "vs" : "@"} ${s.opp} <b class="${game.winner === mine ? "win" : "lose"}">${game.winner === mine ? "勝" : "敗"} ${game.score[mine]}:${game.score[1 - mine]}</b>${game.innings > 9 ? `（${game.innings} 局）` : ""}</li>`));
    $(".bar i", ov).style.width = `${se.next / list.length * 100}%`;
    $(".rec-live", ov).textContent = `球季戰績 ${se.w}-${se.l}`;
    await wait(until === 1 ? 0 : 16);
  } while (!se.done && until !== 1 && until(list[se.next]));
  notify();
  const w = se.w - w0, l = se.l - l0;
  $(".modal-box", ov).innerHTML = `<h3>${until === 1 ? `第 ${first + 1} 輪` : `第 ${first + 1}～${se.next} 輪`}：${w}-${l}</h3>
    ${lines.length ? `<ul class="sea-recent">${lines.join("")}</ul>` : ""}
    <p>球季戰績 <b>${se.w}-${se.l}</b></p>${rewardText(se.got.slice(got0))}${se.done ? endText(se) : ""}
    <div class="row"><button class="btn" id="simOk">${se.done ? "看球季結算" : "好"}</button></div>`;
  await new Promise((r) => $("#simOk", ov).addEventListener("click", r));
  ov.remove();
  renderSeason(el);
}

function renderEnd(el, S) {
  const se = S.season, t = DATA.teams[se.team];
  const rows = standings(se, null), rank = rows.findIndex((r) => r.me) + 1;
  el.innerHTML = head(se) + `
    <div class="sea-end">
      <h2>球季結束：${se.w}-${se.l}</h2>
      <p>真實 ${t.name} ${t.w}-${t.l} → 你${se.w > t.w ? `多贏了 <b>${se.w - t.w}</b> 場` : se.w === t.w ? "跟真實一樣" : `少贏了 ${t.w - se.w} 場`}；
        ${SEA.teams[se.team].division}第 <b>${rank}</b> 名${rank === 1 ? "（分區冠軍！）" : ""}。</p>
      <p>最長連勝 ${se.best} 場 · 再見勝 ${se.walkoffs} 場 · 得失分 ${se.rs}-${se.ra}</p>
      ${se.got.length || se.badge ? `<p class="big">這一季的獎勵：${[...se.got.map((m) => `${m.label}（${m.packs} 包）`), ...(se.badge ? [`超過真實 ${se.team}（${SEASON_BADGE_PACKS} 包）`] : [])].join("、")}</p>` : `<p class="hint">這一季沒有新的獎勵。</p>`}
      <div class="row"><button class="btn big" id="seDone">完成這一季</button></div>
    </div>
    <div class="sea-grid"><div>${standingsTable(se, null, "分區最終戰績（其他隊用真實戰績）")}</div><div>${statsTables(se)}</div></div>`;
  $("#seDone", el).addEventListener("click", () => { S.season = null; save(S); renderSeason(el); });
}
