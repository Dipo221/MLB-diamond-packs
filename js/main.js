// 啟動、切換頁面、上方列／下方選單、設定（GAME_DESIGN.md §11：卡店／圖鑑／主頁／問答／球場；設定從主頁的 ⚙ 進去）
import { app } from "./app.js";
import { fontsReady } from "./card.js";
import { load, save, reset, importState, lockNewArt, setTierSizes, today } from "./store.js";
import { soundOn, setSound } from "./sfx.js";
import { initShop, renderShop } from "./shop.js";
import { initDex, renderDex, clearThumbs } from "./dex.js";
import { initQuiz, renderQuiz, quizDoneToday } from "./quiz.js";
import { initBinder, renderBinder } from "./binder.js";
import { initPark, renderPark } from "./park.js";
import { updateScoutBadge } from "./scout.js";
import { loadTeams } from "./teams.js";
import { tutorial, replayTutorial } from "./tutorial.js";
import { initHome, renderHome, HOME_STYLES, homeStyle, setHomeStyle } from "./home.js";
import { initAch, renderAch, checkAch, updateAchBadge } from "./ach.js";
import { initScrollLock } from "./scrolllock.js";
import { $, $$, coinIcon } from "./ui.js";

const VIEWS = ["home", "shop", "quiz", "dex", "park", "settings", "binder", "ach"];
// 每頁的背景插畫（art/_bg/）；主頁的背景跟著主頁風格，畫在主頁裡面
const PAGE_BG = { shop: "shop", dex: "dex", quiz: "quiz", park: "park" };
let current = "home";

async function init() {
  const DATA = await (await fetch("data/cards.json")).json();
  setTierSizes(DATA.cards);
  // 卡池裡還沒有插畫的球員不上線：抽不到、也不出現在任何地方（GAME_DESIGN.md §3.1）
  const CARDS = DATA.cards.filter((c) => c.art.length);
  Object.assign(app, { DATA, CARDS, byId: new Map(CARDS.map((c) => [c.id, c])), show, refresh });
  await Promise.all([fontsReady(), loadTeams()]);
  app.state = load();
  save(app.state);
  lockNewArt(app.state, app.byId);
  $("#dataInfo").textContent = `數據：${DATA.source}，${DATA.season} 球季，抓取日 ${DATA.fetched}。`;
  $$(".coin-slot").forEach((i) => { i.outerHTML = coinIcon(+i.dataset.size || 18); });

  $$("nav button").forEach((b) => b.addEventListener("click", () => show(b.dataset.view)));
  // 手機：下方選單搬到 body 最外層。放在 sticky 的上方列裡面時，iPhone Safari 捲動後選單會卡在畫面中間
  const navEl = $("nav"), navMq = matchMedia("(max-width: 700px)");
  const placeNav = () => { if (navMq.matches) document.body.append(navEl); else $(".topbar .counters").before(navEl); };
  navMq.addEventListener("change", placeNav);
  placeNav();
  initShop();
  initDex();
  initQuiz();
  initBinder();
  initPark();
  initHome();
  initAch();
  initSettings();
  checkAch(true);   // 隱藏成就：存檔裡已經有的紀錄，一打開就算
  initScrollLock();
  // 先到主頁（新手引導也從主頁開始）
  const v = location.hash.slice(1);
  show(VIEWS.includes(v) ? v : "home");
}

function show(view) {
  current = view;
  const tab = view === "binder" ? "dex" : view === "settings" || view === "ach" ? "home" : view;
  $$("nav button").forEach((b) => b.classList.toggle("active", b.dataset.view === tab));
  $$(".view").forEach((s) => s.classList.toggle("active", s.id === `view-${view}`));
  document.body.dataset.view = view;
  const bg = PAGE_BG[view];
  $("#pageBg").style.backgroundImage = bg ? `url(art/_bg/${bg}.jpg)` : "";
  $("#pageBg").classList.toggle("on", !!bg);
  history.replaceState(null, "", `#${view}`);
  scrollTo(0, 0);
  refresh();
}

// 上方列＋目前這一頁
function refresh() {
  const { state, CARDS } = app;
  $("#coinCount").textContent = state.coins.toLocaleString();
  const owned = new Set(state.cards.map((c) => c.pid));
  $("#dexCount").textContent = `${CARDS.filter((c) => owned.has(c.id)).length}/${CARDS.length}`;
  const quizTodo = !quizDoneToday();
  $$('nav button[data-view="quiz"]').forEach((b) => b.classList.toggle("dot", quizTodo));
  updateScoutBadge();   // 球探回來了：「球場」紅點
  checkAch();          // 隱藏成就：有新達成的就跳通知
  updateAchBadge();    // 有成就獎勵沒領：「主頁」紅點
  if (current === "home") renderHome();
  if (current === "ach") renderAch();
  if (current === "shop") renderShop();
  if (current === "dex") renderDex();
  if (current === "quiz") renderQuiz();
  if (current === "binder") renderBinder();
  if (current === "park") renderPark();
  tutorial(current);
}

function initSettings() {
  $(".set-back").addEventListener("click", () => show("home"));
  $("#replayTut").addEventListener("click", () => { replayTutorial(); show("home"); });
  // 主頁風格（存在這支手機）
  const pick = $("#homeStylePick");
  const drawPick = () => {
    pick.innerHTML = HOME_STYLES.map((x) => `<button class="sp-item ${x.id === homeStyle() ? "on" : ""}" data-style="${x.id}">
      <img src="art/_bg/home${x.id}.jpg" alt="" loading="lazy"><span><b>${x.id}</b>${x.name}</span></button>`).join("");
  };
  drawPick();
  pick.addEventListener("click", (e) => {
    const b = e.target.closest("[data-style]");
    if (!b) return;
    setHomeStyle(b.dataset.style);
    drawPick();
  });
  $("#soundToggle").checked = soundOn();
  $("#soundToggle").addEventListener("change", (e) => setSound(e.target.checked));
  $("#exportSave").addEventListener("click", () => {
    const blob = new Blob([JSON.stringify(app.state, null, 1)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `diamond-packs-save-${today()}.json`;
    a.click();
  });
  $("#importSave").addEventListener("change", async (e) => {
    const f = e.target.files[0];
    if (!f) return;
    try {
      const s = JSON.parse(await f.text());
      if (!confirm(`匯入的存檔有 ${s.cards?.length ?? 0} 張卡、${s.coins ?? 0} 金幣，要取代目前的收藏嗎？`)) return;
      app.state = importState(s);
      app.seenUpTo = null;
      clearThumbs();
      refresh();
    } catch (err) {
      alert(`匯入失敗：${err.message}`);
    }
    e.target.value = "";
  });
  $("#resetSave").addEventListener("click", () => {
    if (!confirm("確定要刪除全部收藏、重新開始嗎？（會重新送 10 包和 300 金幣）")) return;
    app.state = reset();
    app.seenUpTo = null;
    clearThumbs();
    show("home");   // 新手引導從主頁開始
  });
}

init();
