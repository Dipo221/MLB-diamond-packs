// 啟動、切換頁面、上方列、設定（GAME_DESIGN.md §11：卡店／問答／圖鑑／球場／設定）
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
import { tutorial } from "./tutorial.js";
import { initScrollLock } from "./scrolllock.js";
import { $, $$, coinIcon } from "./ui.js";

const VIEWS = ["shop", "quiz", "dex", "park", "settings", "binder"];
let current = "shop";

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
  initShop();
  initDex();
  initQuiz();
  initBinder();
  initPark();
  initSettings();
  initScrollLock();
  const v = location.hash.slice(1);
  show(VIEWS.includes(v) ? v : "shop");
}

function show(view) {
  current = view;
  $$("nav button").forEach((b) => b.classList.toggle("active", b.dataset.view === (view === "binder" ? "dex" : view)));
  $$(".view").forEach((s) => s.classList.toggle("active", s.id === `view-${view}`));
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
  $("#quizBanner").classList.toggle("hidden", !quizTodo);
  $$('nav button[data-view="quiz"]').forEach((b) => b.classList.toggle("dot", quizTodo));
  updateScoutBadge();   // 球探回來了：卡店上方提示、「球場」紅點
  if (current === "shop") renderShop();
  if (current === "dex") renderDex();
  if (current === "quiz") renderQuiz();
  if (current === "binder") renderBinder();
  if (current === "park") renderPark();
  tutorial(current);
}

function initSettings() {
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
    clearThumbs();
    show("shop");
  });
}

init();
