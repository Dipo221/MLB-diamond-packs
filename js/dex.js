// 圖鑑（GAME_DESIGN.md §4.6）：公開卡池（沒抽到的留空位、不顯示是誰）、預設依球隊、卡片詳細、卡片等級說明
import { app } from "./app.js";
import { renderCard, asRole } from "./card.js";
import { makeCard3d, downloadCard } from "./pack.js";
import { makeCardBack } from "./cardback.js";
import { RANK, TIER, TIERS, isLimited, edLabel, sellPrice, sellReason, toggleFav, packOdds } from "./store.js";
import { confirmSell, openSellDupes } from "./sell.js";
import { DIVISIONS, TEAM_ORDER, zh, divisionOf } from "./teams.js";
import { $, $$, no, SKY, ver, shortName, modal, coins } from "./ui.js";

const thumbCache = new Map();
export const clearThumbs = () => thumbCache.clear();

const dexUI = { side: "A", chip: "all", team: "all", sort: "team", ownedOnly: false,
  mode: localStorage.getItem("mdp-dex-mode") || "grid" };
const isPitcherCard = (c) => c.pos === "SP" || c.pos === "RP" || c.pos === "TWP";
const isHitterCard = (c) => c.pos !== "SP" && c.pos !== "RP";
const onSide = (c, side) => side === "A" || (side === "P" ? isPitcherCard(c) : isHitterCard(c));
const HCHIPS = [["C", "C"], ["1B", "1B"], ["2B", "2B"], ["3B", "3B"], ["SS", "SS"], ["OF", "外野"], ["DH", "DH"]];
const PCHIPS = [["SP", "先發"], ["RP", "後援"]];
const CHIPS = { H: HCHIPS, P: PCHIPS, A: [...HCHIPS, ...PCHIPS] };
const hitterChip = (c) => (["LF", "CF", "RF"].includes(c.pos) ? "OF" : c.pos === "TWP" || c.pos === "DH" ? "DH" : c.pos);
const chipOf = (c, side) => (side === "P" ? (c.pos === "RP" ? "RP" : "SP")
  : side === "A" && (c.pos === "SP" || c.pos === "RP") ? c.pos : hitterChip(c));
const chipLabel = (side, k) => CHIPS[side].find(([x]) => x === k)?.[1] ?? k;
const roleFor = (c, side) => (side === "P" && c.pos === "TWP" ? "P" : "B");

export function bestOf(list) {
  return list.slice().sort((a, b) => RANK[b.rarity] - RANK[a.rarity] || b.serial - a.serial)[0];
}

export function initDex() {
  $$(".dex-tabs button").forEach((b) => b.addEventListener("click", () => {
    if (dexUI.side === b.dataset.side) return;
    dexUI.side = b.dataset.side; dexUI.chip = "all";
    renderDex();
  }));
  $("#dexSort").value = dexUI.sort;
  $("#dexSort").addEventListener("change", (e) => { dexUI.sort = e.target.value; renderDex(); });
  $("#dexTeam").innerHTML = `<option value="all">全部球隊</option>` + DIVISIONS.map(([d, list]) =>
    `<optgroup label="${d}">${list.map((t) => `<option value="${t}">${zh(t)}</option>`).join("")}</optgroup>`).join("");
  $("#dexTeam").addEventListener("change", (e) => { dexUI.team = e.target.value; renderDex(); });
  $("#dexOwned").addEventListener("change", (e) => { dexUI.ownedOnly = e.target.checked; renderDex(); });
  $$(".mode-toggle button").forEach((b) => b.addEventListener("click", () => {
    dexUI.mode = b.dataset.mode;
    localStorage.setItem("mdp-dex-mode", dexUI.mode);
    renderDex();
  }));
  // 手機的篩選面板：點「篩選」展開／收起，點面板外面收起
  const bar = $(".dex-bar");
  const setOpen = (on) => { bar.classList.toggle("open", on); $("#dexFToggle").setAttribute("aria-expanded", on); };
  $("#dexFToggle").addEventListener("click", () => setOpen(!bar.classList.contains("open")));
  document.addEventListener("click", (e) => { if (!e.composedPath().includes(bar)) setOpen(false); });   // 守位按鈕點了會重畫，用事件路徑判斷
  $("#dexGrid").addEventListener("click", (e) => {
    if (!e.target.closest("[data-clear-filter]")) return;
    Object.assign(dexUI, { chip: "all", team: "all", ownedOnly: false });
    $("#dexTeam").value = "all"; $("#dexOwned").checked = false;
    renderDex();
  });
  $("#dexDupes").addEventListener("click", openSellDupes);
  $("#dexTiers").addEventListener("click", openTierGuide);
  $("#dexBinder").addEventListener("click", () => app.show("binder"));
  $("#detail").addEventListener("click", (e) => { if (e.target.id === "detail") closeDetail(); });
  addEventListener("keydown", (e) => { if (e.key === "Escape") closeDetail(); });
  // 切換列黏在上方列底下：量上方列的高度
  const top = $(".topbar");
  const setH = () => document.documentElement.style.setProperty("--top-h", `${top.offsetHeight}px`);
  new ResizeObserver(setH).observe(top);
  setH();
}

export function dexThumb(c, inst, role) {
  const key = `${inst.serial}|${inst.rarity}|${inst.art}|${role}`;
  if (!thumbCache.has(key)) thumbCache.set(key, renderCard(c, inst, 0.42, null, role));
  return thumbCache.get(key);
}
function paintThumb(el, c, inst, role) {
  dexThumb(c, inst, role).then((cv) => {
    const copy = document.createElement("canvas");
    copy.width = cv.width; copy.height = cv.height;
    copy.getContext("2d").drawImage(cv, 0, 0);
    el.prepend(copy);
  });
}
// 三種基本稀有度的點＋有限量卡時多一顆寶石（顏色＝最好的那張限量卡）
const rarityDots = (insts) => {
  const have = new Set(insts.map((i) => i.rarity));
  const lim = insts.filter((i) => isLimited(i.rarity)).sort((a, b) => RANK[b.rarity] - RANK[a.rarity])[0];
  return `<div class="rs">${["COMMON", "RARE", "LEGEND"].map((r) => `<i class="${r} ${have.has(r) ? "on" : ""}"></i>`).join("")}` +
    `${lim ? `<i class="gem ${lim.rarity}" title="${TIER[lim.rarity].zh}"></i>` : ""}</div>`;
};

export function renderDex() {
  const { state, CARDS } = app;
  const grid = $("#dexGrid");
  const mine = new Map();
  for (const inst of state.cards) {
    if (!mine.has(inst.pid)) mine.set(inst.pid, []);
    mine.get(inst.pid).push(inst);
  }
  const side = dexUI.side;
  const online = CARDS.filter((c) => onSide(c, side));
  const owned = online.filter((c) => mine.has(c.id));
  const nm = (s) => {
    const l = CARDS.filter((c) => onSide(c, s));
    return `${l.filter((c) => mine.has(c.id)).length}/${l.length}`;
  };
  $("#dexNA").textContent = nm("A");
  $("#dexNH").textContent = nm("H");
  $("#dexNP").textContent = nm("P");
  $$(".dex-tabs button").forEach((b) => b.classList.toggle("active", b.dataset.side === side));
  $$(".mode-toggle button").forEach((b) => b.classList.toggle("active", b.dataset.mode === dexUI.mode));

  // 守位快選：只出現你有球員的守位（從沒抽到的守位猜不出是誰）
  const present = new Set(owned.map((c) => chipOf(c, side)));
  if (dexUI.chip !== "all" && !present.has(dexUI.chip)) dexUI.chip = "all";
  const chips = [["all", "全部"], ...CHIPS[side].filter(([k]) => present.has(k))];
  $("#dexChips").innerHTML = chips.map(([k, l]) =>
    `<button data-chip="${k}" class="${dexUI.chip === k ? "active" : ""}">${l}</button>`).join("");
  $("#dexChips").querySelectorAll("button").forEach((b) => b.addEventListener("click", () => { dexUI.chip = b.dataset.chip; renderDex(); }));
  // 「篩選」按鈕上的數字：改了幾個篩選（球隊、守位、只看已擁有；排序不算）
  const nf = (dexUI.team !== "all") + (dexUI.chip !== "all") + dexUI.ownedOnly;
  $("#dexFN").textContent = nf || "";
  $("#dexFToggle").classList.toggle("on", nf > 0);

  const cnt = {};
  state.cards.forEach((i) => { cnt[i.rarity] = (cnt[i.rarity] || 0) + 1; });
  const allOwned = CARDS.filter((c) => mine.has(c.id)).length;
  $("#dexStats").textContent = `已收集 ${allOwned}/${CARDS.length} 位 · 共 ${state.cards.length} 張 · ` +
    TIERS.filter((t) => cnt[t.id] || RANK[t.id] <= 3).map((t) => `${t.mark.replace(/★+ /, "")} ${cnt[t.id] || 0}`).join(" · ");

  const inTeam = (c) => dexUI.team === "all" || c.team === dexUI.team;
  const list = owned.filter((c) => inTeam(c) && (dexUI.chip === "all" || chipOf(c, side) === dexUI.chip));
  const lastSerial = (c) => Math.max(...mine.get(c.id).map((i) => i.serial));
  const chipIdx = (c) => CHIPS[side].findIndex(([k]) => k === chipOf(c, side));
  const byWar = (a, b) => b.war - a.war || a.name.localeCompare(b.name);
  const byRecent = (a, b) => lastSerial(b) - lastSerial(a);
  const topRarity = (c) => bestOf(mine.get(c.id)).rarity;
  const isFav = (c) => mine.get(c.id).some((i) => i.fav);
  const teamIdx = (c) => TEAM_ORDER.indexOf(c.team);
  list.sort({
    team: (a, b) => teamIdx(a) - teamIdx(b) || byWar(a, b),
    recent: byRecent,
    war: byWar,
    rarity: (a, b) => RANK[topRarity(b)] - RANK[topRarity(a)] || byWar(a, b),
    fav: (a, b) => isFav(b) - isFav(a) || byRecent(a, b),
    pos: (a, b) => chipIdx(a) - chipIdx(b) || byWar(a, b),
  }[dexUI.sort]);

  grid.className = `dex-grid mode-${dexUI.mode}`;
  grid.innerHTML = "";
  const head = (text, cls, sub = "") => {
    const h = document.createElement("h4");
    h.className = `dex-group ${cls}`;
    h.innerHTML = `${text}${sub ? ` <small>${sub}</small>` : ""}`;
    grid.append(h);
  };

  // 依球隊：每隊一個區塊「洋基 3/5」，沒抽到的留空位（只在全部守位、沒勾「只看已擁有」時）
  // 卡片模式：一隊一排（每隊最多 5 位），電腦上兩隊並排，整頁才不會太長
  if (dexUI.sort === "team") {
    const showEmpty = dexUI.chip === "all" && !dexUI.ownedOnly;
    const blocks = dexUI.mode === "grid";
    if (blocks) grid.classList.add("by-team");
    let lastDiv = null, shown = 0;
    for (const abbr of TEAM_ORDER) {
      if (dexUI.team !== "all" && abbr !== dexUI.team) continue;
      const teamOnline = online.filter((c) => c.team === abbr);
      const mineHere = list.filter((c) => c.team === abbr);
      const empties = showEmpty ? teamOnline.length - teamOnline.filter((c) => mine.has(c.id)).length : 0;
      if (!mineHere.length && !empties) continue;
      if (divisionOf(abbr) !== lastDiv) {
        lastDiv = divisionOf(abbr);
        if (dexUI.team === "all") head(lastDiv, "div");
      }
      const got = teamOnline.filter((c) => mine.has(c.id)).length;
      const items = [...mineHere.map((c) => item(c, mine.get(c.id), side)), ...Array.from({ length: empties }, emptyItem)];
      if (blocks) {
        const b = document.createElement("div");
        b.className = `team-block ${got === teamOnline.length ? "full" : ""}`;
        b.innerHTML = `<h4 class="tb-head">${zh(abbr)} <small>${got}/${teamOnline.length}</small></h4><div class="tb-cards"></div>`;
        b.querySelector(".tb-cards").append(...items);
        grid.append(b);
      } else {
        head(zh(abbr), `team ${got === teamOnline.length ? "full" : ""}`, `${got}/${teamOnline.length}`);
        grid.append(...items);
      }
      shown += items.length;
    }
    if (!shown) grid.innerHTML = `<p class="hint dex-empty">${emptyText(side, state)}</p>`;
    return;
  }

  if (!list.length) {
    grid.innerHTML = `<p class="hint dex-empty">${emptyText(side, state)}</p>`;
    return;
  }
  // 其他排序只列已擁有的；分組小標題
  const favSplit = list.some(isFav) && !list.every(isFav);
  const groupOf = {
    rarity: (c) => TIER[topRarity(c)].zh,
    fav: favSplit ? (c) => (isFav(c) ? "♥ 收藏" : "其他") : null,
    pos: (c) => chipLabel(side, chipOf(c, side)),
  }[dexUI.sort];
  let lastGroup = null;
  for (const c of list) {
    if (groupOf) {
      const g = groupOf(c);
      if (g !== lastGroup) {
        head(g, dexUI.sort === "rarity" ? topRarity(c) : "");
        lastGroup = g;
      }
    }
    grid.append(item(c, mine.get(c.id), side));
  }
}
const emptyText = (side, state) => (state.cards.length
  ? `還沒有${side === "P" ? "投手" : side === "H" ? "打者" : "球員"}符合這些條件。<br><button class="btn ghost small" data-clear-filter>清除篩選</button>`
  : "還沒有任何球員，去卡店開卡包吧！");

function item(c, insts, side) {
  const best = bestOf(insts);
  const role = roleFor(c, side);
  const face = asRole(c, role);
  const el = document.createElement("div");
  const count = (insts.length > 1 ? `<span class="count">×${insts.length}</span>` : "") +
    (insts.some((i) => i.fav) ? '<span class="dex-fav" title="有收藏的卡">♥</span>' : "");
  if (dexUI.mode === "list") {
    el.className = `dex-row ${best.rarity}`;
    el.innerHTML = `<div class="th">${count}</div>
      <div class="info"><b>${c.name}</b><small>${zh(c.team)} · ${role === "P" ? "SP" : c.pos}</small>
        <span class="st">${face.stats.slice(0, 3).map(([k, v]) => `${k} ${v}`).join(" · ")}</span></div>${rarityDots(insts)}`;
    paintThumb(el.querySelector(".th"), c, best, role);
  } else {
    el.className = "dex-item";
    el.innerHTML = `<div class="slot ${best.rarity}">${count}${rarityDots(insts)}</div><div class="di-nm">${shortName(c.name)}</div>`;
    paintThumb(el.querySelector(".slot"), c, best, role);
  }
  el.addEventListener("click", () => openDetail(c, insts, best, role));
  return el;
}
// 沒抽到的球員：只留一個空位，不顯示是誰（使用者 2026-12-07 決定）
function emptyItem() {
  const el = document.createElement("div");
  if (dexUI.mode === "list") {
    el.className = "dex-row empty";
    el.innerHTML = `<div class="th"><div class="q">?</div></div><div class="info"><b>？？？</b><small>還沒收到</small></div>`;
  } else {
    el.className = "dex-item empty";
    el.innerHTML = `<div class="slot missing"><span class="q">?</span></div><div class="di-nm">？？？</div>`;
  }
  return el;
}

// ── 卡片詳細 ──
export function openDetail(card, insts, sel, startRole = "B") {
  const box = $("#detailCard"), side = $("#detailSide");
  let role = startRole;  // 二刀流目前看的是打者還是投手面，換別張複本時保持
  let back = false, cur = sel, busy = false;  // 正在看卡背（換別張複本時也保持）
  box.innerHTML = `<div class="flip-stage"></div><button class="btn small ghost flip-btn" id="flipBtn"></button>`;
  const stage = box.querySelector(".flip-stage"), flipBtn = box.querySelector("#flipBtn");
  const face = () => {
    stage.innerHTML = "";
    if (back) {
      stage.append(makeCardBack(card, cur, role));
    } else {
      const { el } = makeCard3d(card, cur, { flipped: true, role, toggle: true, onRole: (r) => { role = r; } });
      el.classList.add("live");
      stage.append(el);
    }
    flipBtn.textContent = back ? "↻ 看正面" : "↻ 翻到卡背";
  };
  const draw = (inst) => {
    cur = inst;
    face();
    side.querySelectorAll("li").forEach((li) => li.classList.toggle("sel", +li.dataset.serial === inst.serial));
    side.querySelector("#dlBtn").onclick = () => downloadCard(card, inst, role);
    copyActions(card, inst);
  };
  // 翻面：轉到側面時換內容，再轉回來
  flipBtn.onclick = async () => {
    if (busy) return;
    busy = true;
    const ease = { duration: 180, easing: "ease-in", fill: "forwards" };
    await stage.animate([{ transform: "rotateY(0)" }, { transform: "rotateY(90deg)" }], ease).finished;
    back = !back;
    face();
    await stage.animate([{ transform: "rotateY(-90deg)" }, { transform: "rotateY(0)" }], { ...ease, easing: "ease-out" }).finished;
    busy = false;
  };
  const sorted = insts.slice().sort((a, b) => RANK[b.rarity] - RANK[a.rarity] || a.serial - b.serial);
  const dby = app.state.derby?.per[card.id];   // 全壘打大賽（§12.1）的紀錄
  side.innerHTML = `<h3>${card.name}</h3><div class="hint">${zh(card.team)} · ${card.pos} · 可守 ${card.eligible.join(" / ")}</div>
    ${dby ? `<div class="hint dby-rec">⚾ 全壘打大賽：最多 ${dby[0]} 轟 · 最遠 ${dby[1]} ft</div>` : ""}
    <ul class="copies">${sorted.map((i) => `<li data-serial="${i.serial}"><span class="r-${i.rarity}">
      ${i.fav ? '<i class="fav-mark">♥</i>' : ""}${no(i.serial)} · ${TIER[i.rarity].zh}${edLabel(i) ? ` ${edLabel(i)}` : ""}</span>
      <span class="sky-name">${SKY[i.sky]}${ver(card, i)} · ${i.date}</span></li>`).join("")}</ul>
    <div class="copy-act" id="copyAct"></div>
    <button class="btn" id="dlBtn">下載 PNG</button> <button class="btn ghost" id="closeBtn">關閉</button>`;
  side.querySelectorAll("li").forEach((li) =>
    li.addEventListener("click", () => draw(insts.find((i) => i.serial === +li.dataset.serial))));
  side.querySelector("#closeBtn").onclick = closeDetail;
  draw(sel);
  $("#detail").classList.remove("hidden");
}
export function closeDetail() { $("#detail").classList.add("hidden"); }

function reopenDetail(card, serial) {
  const insts = app.state.cards.filter((c) => c.pid === card.id);
  if (!insts.length) return closeDetail();
  openDetail(card, insts, insts.find((i) => i.serial === serial) || bestOf(insts));
}

// 選到的那張：賣掉、收藏
function copyActions(card, inst) {
  const { state } = app;
  const box = $("#copyAct");
  const why = sellReason(state, inst);
  box.innerHTML = `<div class="act-row">
      <button class="btn ghost small" id="sellBtn" ${why ? "disabled" : ""}>賣給卡店（＋${coins(sellPrice(inst), 14)}）</button>
      <button class="btn ghost small fav-btn ${inst.fav ? "on" : ""}" id="favBtn" title="收藏的卡不能賣，一鍵賣重複卡也不會列進去">${inst.fav ? "♥ 已收藏" : "♡ 收藏"}</button>
    </div>
    ${why ? `<p class="hint">這張${why}，不能賣</p>` : ""}`;
  box.querySelector("#favBtn").addEventListener("click", () => {
    toggleFav(state, inst.serial);
    reopenDetail(card, inst.serial);
    app.refresh();
  });
  box.querySelector("#sellBtn").addEventListener("click", () => confirmSell([inst], () => {
    const rest = state.cards.filter((c) => c.pid === card.id);
    if (rest.length) reopenDetail(card, bestOf(rest).serial); else closeDetail();
  }));
}

// ── 卡片等級說明（§4.3：公開等級和機率，只介紹等級、不列球員）──
async function openTierGuide() {
  const { state, byId } = app;
  // 範例卡面用你自己有的球員；還沒有卡時用一張沒有插畫的範例卡
  const mineCard = state.cards.length ? byId.get(state.cards[state.cards.length - 1].pid) : null;
  const sample = mineCard || { name: "Sample Player", team: "MLB", pos: "OF", primary: "#1d3461", secondary: "#c9a45a",
    number: "26", line: "2026 · SAMPLE", stats: [["AVG", ".300"], ["HR", "30"], ["OPS", ".900"], ["WAR", "5.0"]],
    eligible: ["OF"], bt: "R/R", art: [] };
  const base = { serial: 1, pid: 0, artSeed: 7, art: mineCard ? mineCard.art[0] : null, sky: "day",
    foil: { angle: -40, hue: 200 }, date: "2026-12-07" };
  const odds = packOdds("COMMON");
  const pct = (p) => `${+(p * 100).toFixed(2)}%`;
  const m = modal(`<h3>卡片等級</h3>
    <p class="hint">每次開卡都會重新擲等級，由低到高、越往下越稀有。限量卡每位球員有張數上限，卡上印著編號。還沒開到過的等級，開到才看得到卡面。</p>
    <div class="tier-guide">${TIERS.map((t, i) => `<div class="tg-row">
      ${state.tiers[t.id] ? `<canvas width="180" height="252" data-i="${i}"></canvas>` : `<div class="tg-lock t-${t.id}"><span>?</span></div>`}
      <div><b class="r-${t.id}">${t.zh}</b>${t.zh !== t.mark.replace(/★+ /, "") ? ` <small>${t.mark}</small>` : ""}
        <p>一般包 ${pct(odds[i].p)}${t.limit ? ` · 每位球員限量 ${t.limit} 張` : ""}</p>
        <p class="hint">賣給卡店 ${coins(t.sell, 14)}</p></div></div>`).join("")}</div>
    <div class="sticky-act"><button class="btn ghost" id="no">關閉</button></div>`);
  m.el.querySelector("#no").onclick = m.close;
  for (const [i, t] of TIERS.entries()) {
    if (!state.tiers[t.id]) continue;   // 沒開到過：不畫卡面
    const inst = { ...base, rarity: t.id, ed: t.limit ? Math.min(t.limit, 7) : undefined };
    renderCard(sample, inst, 0.24).then((cv) => m.el.querySelector(`canvas[data-i="${i}"]`).getContext("2d").drawImage(cv, 0, 0, 180, 252));
  }
}
