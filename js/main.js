import { fontsReady, renderCard, asRole } from "./card.js";
import { load, save, openPacks, claimDaily, lockNewArt, today, DAILY_PACKS,
  SHARD_VALUE, SHARD_PACK, SHARD_UPGRADE, SHARD_CRAFT, lockReason, disassemble, extraCopies,
  shardsToPack, upgradeCard, craftRandom, toggleFav, setTierSizes, STAR_PITY } from "./store.js";
import { playOpening, makeCard3d, downloadCard } from "./pack.js";
import { soundOn, setSound } from "./sfx.js";
import { initBattle, renderBattle, setState as setBattleState, modal } from "./battle.js";
import { shardIcon } from "./shard.js";
import * as sfx from "./sfx.js";
import { initScrollLock } from "./scrolllock.js";

const $ = (s) => document.querySelector(s);
const RANK = { LEGEND: 3, RARE: 2, COMMON: 1 };
const POS_ORDER = ["C", "1B", "2B", "3B", "SS", "LF", "CF", "RF", "DH", "TWP", "SP", "RP"];
const SKY = { day: "白天", dusk: "黃昏", night: "夜間" };
const NEXT = { COMMON: "RARE", RARE: "LEGEND" };
const no = (s) => `No.${String(s).padStart(4, "0")}`;
// 插畫版本：這位球員有 2 張以上插畫才顯示
const ver = (card, inst) => (card.art.length > 1 && inst.art ? ` · 版本 ${card.art.indexOf(inst.art) + 1}` : "");

let DATA, CARDS, byId, state;
const thumbCache = new Map();

async function init() {
  DATA = await (await fetch("data/cards.json")).json();
  setTierSizes(DATA.cards);
  // 卡池裡還沒有插畫的球員不上線：抽不到、兌換不到、也不出現在任何地方（GAME_DESIGN.md §3.1）
  CARDS = DATA.cards.filter((c) => c.art.length);
  byId = new Map(CARDS.map((c) => [c.id, c]));
  await fontsReady();
  state = load();
  lockNewArt(state, byId);
  initBattle({ state, cards: CARDS, byId, onChange: () => refresh() });
  $("#dataInfo").textContent = `數據：${DATA.source}，${DATA.season} 球季，抓取日 ${DATA.fetched}。` +
    "";

  document.querySelectorAll("nav button").forEach((b) => b.addEventListener("click", () => show(b.dataset.view)));
  $("#openOne").addEventListener("click", () => open(1));
  $("#openAll").addEventListener("click", () => open(state.packs));
  $("#shelfPack").addEventListener("click", () => open(1));
  const claim = () => {
    const n = claimDaily(state);
    $("#dailyHint").textContent = n ? `🎁 領到 ${n} 包！` : "今天已經領過了，明天再來。";
    refresh();
  };
  $("#daily").addEventListener("click", claim);
  $("#ehDaily").addEventListener("click", claim);
  $("#ehShard").addEventListener("click", () => {
    if (shardsToPack(state)) $("#dailyHint").textContent = `換到 1 包！剩 ${state.shards} 碎片。`;
    refresh();
  });
  $("#ehBattle").addEventListener("click", () => show("battle"));
  document.querySelectorAll(".ico-shard").forEach((i) => { i.outerHTML = shardIcon(+i.dataset.size || 18); });
  $("#shardPack").addEventListener("click", () => {
    if (shardsToPack(state)) $("#shardHint").textContent = `換到 1 包！剩 ${state.shards} 碎片。`;
    refresh();
  });
  $("#shardCraft").addEventListener("click", openCraft);
  $("#dexDupes").addEventListener("click", openDupes);
  initDexBar();
  $("#detail").addEventListener("click", (e) => { if (e.target.id === "detail") closeDetail(); });
  addEventListener("keydown", (e) => { if (e.key === "Escape") closeDetail(); });
  $("#soundToggle").checked = soundOn();
  $("#soundToggle").addEventListener("change", (e) => setSound(e.target.checked));
  $("#exportSave").addEventListener("click", exportSave);
  $("#importSave").addEventListener("change", importSave);
  $("#resetSave").addEventListener("click", () => {
    if (confirm("確定要刪除全部收藏、重新開始嗎？（會重新送 10 包）")) {
      localStorage.removeItem("mdp-save-v1");
      state = load();
      save(state);
      setBattleState(state);
      thumbCache.clear();
      refresh();
    }
  });
  initScrollLock();
  refresh();
  const v = location.hash.slice(1);
  if (["packs", "dex", "battle", "settings"].includes(v)) show(v);
}

function show(view) {
  document.querySelectorAll("nav button").forEach((b) => b.classList.toggle("active", b.dataset.view === view));
  document.querySelectorAll(".view").forEach((s) => s.classList.toggle("active", s.id === `view-${view}`));
  history.replaceState(null, "", `#${view}`);
  if (view === "dex") renderDex();
  if (view === "battle") renderBattle();
}

function refresh() {
  $("#packCount").textContent = state.packs;
  $("#packCount2").textContent = state.packs;
  $("#openOne").disabled = $("#openAll").disabled = state.packs < 1;
  $("#openAll").textContent = state.packs > 1 ? `連開全部（${state.packs} 包）` : "連開全部";
  const daily = state.lastDaily !== today();
  $("#dailyBanner").classList.toggle("hidden", !daily);
  $("#dailyN").textContent = `（${DAILY_PACKS} 包）`;
  $("#dailyState").textContent = daily ? "每日卡包：今天還沒領（上方可以領）" : `每日卡包：今天已領取，明天再來（每天 ${DAILY_PACKS} 包）`;
  const empty = state.packs < 1;
  $("#emptyHelp").classList.toggle("hidden", !empty);
  $("#tapHint").classList.toggle("hidden", empty);
  document.querySelector(".open-btns").classList.toggle("hidden", empty);
  $("#shelfPack").classList.toggle("empty", empty);
  $("#ehDaily").disabled = !daily;
  $("#ehShard").disabled = state.shards < SHARD_PACK;
  const owned = new Set(state.cards.map((c) => c.pid));
  $("#dexCount").textContent = owned.size;
  const left = STAR_PITY - state.pity;
  $("#pityHint").textContent = left <= 1 ? "★ 下一包保證開出明星球員！" : `再 ${left} 包內保證開出一位明星球員`;
  $("#shardCount").textContent = $("#shardCount2").textContent = state.shards;
  $("#shardPack").disabled = state.shards < SHARD_PACK;
  const full = owned.size >= CARDS.length;
  $("#shardCraft").disabled = full || state.shards < SHARD_CRAFT;
  $("#shardCraft").textContent = full ? "你已經擁有全部球員了！" : `隨機兌換一位新球員（${SHARD_CRAFT} 碎片）`;
  if ($("#view-dex").classList.contains("active")) renderDex();
}

async function open(n) {
  if (state.packs < 1 || n < 1) return;
  const results = openPacks(state, CARDS, n);
  refresh();
  await playOpening(results, { onDownload: downloadCard });
  refresh();
}

// ── 圖鑑 ──
function bestOf(list) {
  return list.slice().sort((a, b) => RANK[b.rarity] - RANK[a.rarity] || b.serial - a.serial)[0];
}

// 圖鑑只顯示已擁有的球員（GAME_DESIGN.md §4.6）
const dexUI = { side: "H", chip: "all", sort: "recent", mode: localStorage.getItem("mdp-dex-mode") || "grid" };
const isPitcherCard = (c) => c.pos === "SP" || c.pos === "RP" || c.pos === "TWP";
const isHitterCard = (c) => c.pos !== "SP" && c.pos !== "RP";
const CHIPS = {
  H: [["C", "C"], ["1B", "1B"], ["2B", "2B"], ["3B", "3B"], ["SS", "SS"], ["OF", "外野"], ["DH", "DH"]],
  P: [["SP", "先發"], ["RP", "後援"]],
};
const chipOf = (c, side) => (side === "P" ? (c.pos === "RP" ? "RP" : "SP")
  : ["LF", "CF", "RF"].includes(c.pos) ? "OF" : c.pos === "TWP" || c.pos === "DH" ? "DH" : c.pos);
const chipLabel = (side, k) => CHIPS[side].find(([x]) => x === k)?.[1] ?? k;
const roleFor = (c, side) => (side === "P" && c.pos === "TWP" ? "P" : "B");

function initDexBar() {
  document.querySelectorAll(".dex-tabs button").forEach((b) => b.addEventListener("click", () => {
    if (dexUI.side === b.dataset.side) return;
    dexUI.side = b.dataset.side; dexUI.chip = "all";
    renderDex();
  }));
  $("#dexSort").value = dexUI.sort;
  $("#dexSort").addEventListener("change", (e) => { dexUI.sort = e.target.value; renderDex(); });
  document.querySelectorAll(".mode-toggle button").forEach((b) => b.addEventListener("click", () => {
    dexUI.mode = b.dataset.mode;
    localStorage.setItem("mdp-dex-mode", dexUI.mode);
    renderDex();
  }));
  // 切換列黏在上方列底下：量上方列的高度
  const top = document.querySelector(".topbar");
  const setH = () => document.documentElement.style.setProperty("--top-h", `${top.offsetHeight}px`);
  new ResizeObserver(setH).observe(top);
  setH();
}

function dexThumb(c, inst, role) {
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
const rarityDots = (insts) => {
  const have = new Set(insts.map((i) => i.rarity));
  return `<div class="rs">${["COMMON", "RARE", "LEGEND"].map((r) => `<i class="${r} ${have.has(r) ? "on" : ""}"></i>`).join("")}</div>`;
};

async function renderDex() {
  const grid = $("#dexGrid");
  const mine = new Map();
  for (const inst of state.cards) {
    if (!mine.has(inst.pid)) mine.set(inst.pid, []);
    mine.get(inst.pid).push(inst);
  }
  const owned = CARDS.filter((c) => mine.has(c.id));
  const side = dexUI.side;
  const sideList = owned.filter(side === "P" ? isPitcherCard : isHitterCard);
  $("#dexNH").textContent = owned.filter(isHitterCard).length;
  $("#dexNP").textContent = owned.filter(isPitcherCard).length;
  document.querySelectorAll(".dex-tabs button").forEach((b) => b.classList.toggle("active", b.dataset.side === side));
  document.querySelectorAll(".mode-toggle button").forEach((b) => b.classList.toggle("active", b.dataset.mode === dexUI.mode));

  // 守位快選：只出現你有球員的守位
  const present = new Set(sideList.map((c) => chipOf(c, side)));
  if (dexUI.chip !== "all" && !present.has(dexUI.chip)) dexUI.chip = "all";
  const chips = [["all", "全部"], ...CHIPS[side].filter(([k]) => present.has(k))];
  $("#dexChips").innerHTML = chips.map(([k, l]) =>
    `<button data-chip="${k}" class="${dexUI.chip === k ? "active" : ""}">${l}</button>`).join("");
  $("#dexChips").querySelectorAll("button").forEach((b) => b.addEventListener("click", () => { dexUI.chip = b.dataset.chip; renderDex(); }));

  const cnt = { COMMON: 0, RARE: 0, LEGEND: 0 };
  state.cards.forEach((i) => cnt[i.rarity]++);
  $("#dexStats").textContent = `已收集 ${owned.length} 位 · 共 ${state.cards.length} 張 · ` +
    `COMMON ${cnt.COMMON} · RARE ${cnt.RARE} · LEGEND ${cnt.LEGEND}`;

  const list = sideList.filter((c) => dexUI.chip === "all" || chipOf(c, side) === dexUI.chip);
  const lastSerial = (c) => Math.max(...mine.get(c.id).map((i) => i.serial));
  const chipIdx = (c) => CHIPS[side].findIndex(([k]) => k === chipOf(c, side));
  const byWar = (a, b) => b.war - a.war || a.name.localeCompare(b.name);
  const byRecent = (a, b) => lastSerial(b) - lastSerial(a);
  const topRarity = (c) => bestOf(mine.get(c.id)).rarity;
  const isFav = (c) => mine.get(c.id).some((i) => i.fav);
  list.sort({
    recent: byRecent,
    war: byWar,
    rarity: (a, b) => RANK[topRarity(b)] - RANK[topRarity(a)] || byWar(a, b),
    fav: (a, b) => isFav(b) - isFav(a) || byRecent(a, b),
    pos: (a, b) => chipIdx(a) - chipIdx(b) || byWar(a, b),
  }[dexUI.sort]);
  // 分組小標題：依稀有度看最好的那張；收藏優先只在「有收藏也有沒收藏」時才分組
  const favSplit = list.some(isFav) && !list.every(isFav);
  const groupOf = {
    rarity: topRarity,
    fav: favSplit ? (c) => (isFav(c) ? "♥ 收藏" : "其他") : null,
    pos: (c) => chipLabel(side, chipOf(c, side)),
  }[dexUI.sort];

  grid.className = `dex-grid mode-${dexUI.mode}`;
  grid.innerHTML = "";
  if (!list.length) {
    grid.innerHTML = `<p class="hint dex-empty">${owned.length ? `還沒有抽到${side === "P" ? "投手" : "打者"}，去開卡包吧！` : "還沒有任何球員，去開卡包吧！"}</p>`;
    return;
  }
  let lastGroup = null;
  for (const c of list) {
    if (groupOf) {
      const g = groupOf(c);
      if (g !== lastGroup) {
        const h = document.createElement("h4");
        h.className = `dex-group ${RANK[g] ? g : ""}`;
        h.textContent = g;
        grid.append(h);
        lastGroup = g;
      }
    }
    const insts = mine.get(c.id);
    const best = bestOf(insts);
    const role = roleFor(c, side);
    const face = asRole(c, role);
    const item = document.createElement("div");
    const count = (insts.length > 1 ? `<span class="count">×${insts.length}</span>` : "") +
      (insts.some((i) => i.fav) ? '<span class="dex-fav" title="有收藏的卡">♥</span>' : "");
    if (dexUI.mode === "list") {
      item.className = `dex-row ${best.rarity}`;
      item.innerHTML = `<div class="th">${count}</div>
        <div class="info"><b>${c.name}</b><small>${c.team} · ${role === "P" ? "SP" : c.pos}</small>
          <span class="st">${face.stats.slice(0, 3).map(([k, v]) => `${k} ${v}`).join(" · ")}</span></div>${rarityDots(insts)}`;
      paintThumb(item.querySelector(".th"), c, best, role);
    } else {
      item.className = "dex-item";
      item.innerHTML = `<div class="slot">${count}${rarityDots(insts)}</div><div class="di-nm">${shortName(c.name)}</div>`;
      paintThumb(item.querySelector(".slot"), c, best, role);
    }
    item.addEventListener("click", () => openDetail(c, insts, best, role));
    grid.append(item);
  }
}
function shortName(name) {
  const p = name.split(" ");
  const last = p[p.length - 1];
  return ["Jr.", "Sr.", "II", "III"].includes(last) && p.length > 2 ? `${p[p.length - 2]} ${last}` : last;
}

// ── 卡片詳細 ──
function openDetail(card, insts, sel, startRole = "B") {
  const box = $("#detailCard"), side = $("#detailSide");
  let role = startRole;  // 二刀流目前看的是打者還是投手面，換別張複本時保持
  const draw = (inst) => {
    box.innerHTML = "";
    const { el } = makeCard3d(card, inst, { flipped: true, role, toggle: true, onRole: (r) => { role = r; } });
    el.classList.add("live");
    box.append(el);
    side.querySelectorAll("li").forEach((li) => li.classList.toggle("sel", +li.dataset.serial === inst.serial));
    side.querySelector("#dlBtn").onclick = () => downloadCard(card, inst, role);
    copyActions(card, inst);
  };
  const sorted = insts.slice().sort((a, b) => RANK[b.rarity] - RANK[a.rarity] || a.serial - b.serial);
  side.innerHTML = `<h3>${card.name}</h3><div class="hint">${card.team} · ${card.pos} · 可守 ${card.eligible.join(" / ")}</div>
    <ul class="copies">${sorted.map((i) => `<li data-serial="${i.serial}"><span class="${i.rarity}">
      ${i.fav ? '<i class="fav-mark">♥</i>' : ""}${no(i.serial)} · ${i.rarity}</span><span class="sky-name">${SKY[i.sky]}${ver(card, i)} · ${i.date}</span></li>`).join("")}</ul>
    <div class="copy-act" id="copyAct"></div>
    <button class="btn" id="dlBtn">下載 PNG</button> <button class="btn ghost" id="closeBtn">關閉</button>
    ${card.art.length ? (card.provisional ? '<p class="hint">插畫是 HW12 成品裁切的暫用版，之後會換成無字插畫。</p>' : "")
      : '<p class="hint">插畫繪製中，畫好後這張卡會自動換上。</p>'}`;
  side.querySelectorAll("li").forEach((li) =>
    li.addEventListener("click", () => draw(insts.find((i) => i.serial === +li.dataset.serial))));
  side.querySelector("#closeBtn").onclick = closeDetail;
  draw(sel);
  $("#detail").classList.remove("hidden");
}
function closeDetail() { $("#detail").classList.add("hidden"); }

// ── 鑽石碎片（GAME_DESIGN.md §4.5）──
const shardN = (n) => `${shardIcon(16)}<b>${n}</b>`;

// 卡片詳細裡，選到的那張可以升級或分解
function copyActions(card, inst) {
  const box = $("#copyAct");
  const cost = SHARD_UPGRADE[inst.rarity];
  const why = lockReason(state, inst);
  box.innerHTML = `<div class="act-row">
      ${cost ? `<button class="btn small" id="upBtn" ${state.shards < cost ? "disabled" : ""}>升級成 ${NEXT[inst.rarity]}（${shardN(cost)}）</button>`
        : '<span class="hint">LEGEND 是最高等級</span>'}
      <button class="btn ghost small" id="dzBtn" ${why ? "disabled" : ""}>分解（＋${shardN(SHARD_VALUE[inst.rarity])}）</button>
      <button class="btn ghost small fav-btn ${inst.fav ? "on" : ""}" id="favBtn" title="收藏的卡不能分解，一鍵分解也不會列進去">${inst.fav ? "♥ 已收藏" : "♡ 收藏"}</button>
    </div>
    <p class="hint">你有 ${shardN(state.shards)} 碎片${why ? ` · 這張${why}，不能分解` : ""}${cost && state.shards < cost ? ` · 升級還差 ${cost - state.shards}` : ""}</p>`;
  box.querySelector("#upBtn")?.addEventListener("click", () => {
    const m = modal(`<h3>升級 ${card.name}</h3>
      <p>${no(inst.serial)} 從 <b class="r-${inst.rarity}">${inst.rarity}</b> 升級成 <b class="r-${NEXT[inst.rarity]}">${NEXT[inst.rarity]}</b>，花 ${shardN(cost)} 碎片。</p>
      <p class="hint">流水號、插畫、背景和光紋都不變，只換稀有度。</p>
      <p><button class="btn" id="ok">升級</button> <button class="btn ghost" id="no">取消</button></p>`);
    m.el.querySelector("#no").onclick = m.close;
    m.el.querySelector("#ok").onclick = () => {
      m.close();
      if (!upgradeCard(state, inst.serial)) return;
      refresh();
      reopenDetail(card, inst.serial);
      sfx.reveal(inst.rarity);
      const el = $("#detailCard");
      el.classList.remove("upgraded"); void el.offsetWidth; el.classList.add("upgraded", `up-${inst.rarity}`);
      setTimeout(() => el.classList.remove("upgraded", "up-RARE", "up-LEGEND"), 1400);
    };
  });
  box.querySelector("#favBtn").addEventListener("click", () => {
    toggleFav(state, inst.serial);
    reopenDetail(card, inst.serial);
  });
  box.querySelector("#dzBtn")?.addEventListener("click", () => confirmDisassemble([inst], () => {
    const rest = state.cards.filter((c) => c.pid === card.id);
    reopenDetail(card, bestOf(rest).serial);
  }));
}

function reopenDetail(card, serial) {
  const insts = state.cards.filter((c) => c.pid === card.id);
  openDetail(card, insts, insts.find((i) => i.serial === serial) || bestOf(insts));
}

// 分解確認：卡片縮圖，每張可以取消勾選（預設全勾）
function confirmDisassemble(list, after) {
  const pick = new Set(list.map((c) => c.serial));
  const sorted = list.slice().sort((a, b) =>
    byId.get(a.pid).name.localeCompare(byId.get(b.pid).name) || RANK[b.rarity] - RANK[a.rarity] || a.serial - b.serial);
  const m = modal(`<h3>分解卡片</h3>
    <p class="hint">${list.length > 1 ? "點卡片可以取消勾選，取消的會留下來。" : ""}想永久保留的卡，可以在卡片詳細按「♡ 收藏」。</p>
    <div class="dz-grid">${sorted.map((c) => {
      const card = byId.get(c.pid);
      return `<button class="dz-tile on ${c.rarity}" data-serial="${c.serial}" title="${card.name}">
        <canvas width="180" height="252"></canvas><i class="tick">✓</i>
        <b>${card.name}</b><small>${no(c.serial)} · ${SKY[c.sky]}${ver(card, c)}</small><em>＋${SHARD_VALUE[c.rarity]}</em></button>`;
    }).join("")}</div>
    <p id="dzSum"></p>
    <p class="hint">隊伍裡的卡、收藏的卡、每位球員的最後一張不會被分解。<b>分解後不能復原。</b></p>
    <div class="sticky-act"><button class="btn danger" id="ok"></button><button class="btn ghost" id="no">取消</button>
      ${list.length > 1 ? '<button class="btn ghost small" id="all">全選</button><button class="btn ghost small" id="none">全不選</button>' : ""}</div>`);
  const sum = () => {
    const sel = list.filter((c) => pick.has(c.serial));
    const got = sel.reduce((s, c) => s + SHARD_VALUE[c.rarity], 0);
    m.el.querySelector("#dzSum").innerHTML = `分解 ${sel.length} 張，拿到 ${shardN(got)} 碎片（目前 ${state.shards} → ${state.shards + got}）`;
    m.el.querySelector("#ok").textContent = `分解 ${sel.length} 張`;
    m.el.querySelector("#ok").disabled = !sel.length;
    m.el.querySelectorAll(".dz-tile").forEach((b) => b.classList.toggle("on", pick.has(+b.dataset.serial)));
  };
  m.el.querySelectorAll(".dz-tile").forEach((b) => {
    const c = list.find((x) => x.serial === +b.dataset.serial);
    renderCard(byId.get(c.pid), c, 0.24).then((cv) => b.querySelector("canvas").getContext("2d").drawImage(cv, 0, 0, 180, 252));
    if (list.length > 1) b.addEventListener("click", () => { pick.has(c.serial) ? pick.delete(c.serial) : pick.add(c.serial); sum(); });
  });
  m.el.querySelector("#all")?.addEventListener("click", () => { list.forEach((c) => pick.add(c.serial)); sum(); });
  m.el.querySelector("#none")?.addEventListener("click", () => { pick.clear(); sum(); });
  sum();
  m.el.querySelector("#no").onclick = m.close;
  m.el.querySelector("#ok").onclick = () => {
    m.close();
    const r = disassemble(state, [...pick]);
    if (!r) return alert("有卡不能分解（可能剛放進隊伍），請重新整理再試一次。");
    refresh();
    after?.(r);
  };
}

function openDupes() {
  const list = extraCopies(state);
  if (!list.length) {
    const m = modal(`<h3>沒有重複卡</h3><p>每位球員的每種稀有度、每個插畫版本都只有 1 張（或在隊伍裡、已收藏），沒有可以分解的。</p>
      <p><button class="btn ghost" id="no">關閉</button></p>`);
    m.el.querySelector("#no").onclick = m.close;
    return;
  }
  confirmDisassemble(list, (r) => {
    const m = modal(`<h3>分解完成</h3><p>分解 ${r.n} 張，拿到 ${shardN(r.got)} 碎片，現在有 ${shardN(state.shards)}。</p>
      <p><button class="btn" id="go">去換卡包</button> <button class="btn ghost" id="no">關閉</button></p>`);
    m.el.querySelector("#no").onclick = m.close;
    m.el.querySelector("#go").onclick = () => { m.close(); show("packs"); };
  });
}

function openCraft() {
  const m = modal(`<h3>隨機兌換一位新球員</h3>
    <p>花 ${shardN(SHARD_CRAFT)} 碎片，從<b>你還沒有的球員</b>裡隨機抽一位，拿到他的 COMMON 卡（插畫、背景、光紋照常隨機）。</p>
    <p class="hint">保證是新球員，但不能指定是誰。你有 ${state.shards} 碎片，兌換後剩 ${state.shards - SHARD_CRAFT}。</p>
    <p><button class="btn" id="ok">兌換</button> <button class="btn ghost" id="no">取消</button></p>`);
  m.el.querySelector("#no").onclick = m.close;
  m.el.querySelector("#ok").onclick = async () => {
    m.close();
    const got = craftRandom(state, CARDS);
    if (!got) return;
    refresh();
    await playOpening([{ card: got.card, inst: got.inst, isNew: true }], { onDownload: downloadCard });
    refresh();
  };
}

// ── 存檔匯出／匯入 ──
function exportSave() {
  const blob = new Blob([JSON.stringify(state, null, 1)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `diamond-packs-save-${today()}.json`;
  a.click();
}
async function importSave(e) {
  const f = e.target.files[0];
  if (!f) return;
  try {
    const s = JSON.parse(await f.text());
    if (s.v !== 1 || !Array.isArray(s.cards)) throw new Error("格式不對");
    if (!confirm(`匯入的存檔有 ${s.cards.length} 張卡、${s.packs} 包，要取代目前的收藏嗎？`)) return;
    localStorage.setItem("mdp-save-v1", JSON.stringify(s));
    state = load();  // load() 會補上舊存檔缺的欄位
    setBattleState(state);
    thumbCache.clear();
    refresh();
  } catch (err) {
    alert(`匯入失敗：${err.message}`);
  }
}

init();
