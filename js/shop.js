// 卡店（主頁，GAME_DESIGN.md §5、§11）：免費卡包、卡包櫃、賣卡櫃
import { app } from "./app.js";
import { PACKS, PACK, TIER, TIERS, packOdds, priceOf, cantBuy, buyPacks, openFree, rookieLeft,
  STAR_PITY, ownedPids, toggleFav } from "./store.js";
import { playOpening, downloadCard, packHTML } from "./pack.js";
import { openSellDupes } from "./sell.js";
import { setParkView } from "./park.js";
import { $, modal, coins, confirmBox } from "./ui.js";

// 開包動畫：可以下載、開完直接收藏
const OPEN_OPTS = { onDownload: downloadCard, onFav: (inst) => !!toggleFav(app.state, inst.serial)?.fav };

// 每種卡包一次可以買幾包
const QTY = { normal: [1, 10], rare: [1, 5], legend: [1], limited: [1], rookie: [1] };

export function initShop() {
  $("#openOne").addEventListener("click", () => openFreePacks(1));
  $("#openAll").addEventListener("click", () => openFreePacks(app.state.freePacks));
  $("#sellDupes").addEventListener("click", openSellDupes);
  $("#quizBanner").addEventListener("click", () => app.show("quiz"));
  $("#scoutBanner").addEventListener("click", () => { setParkView("scout"); app.show("park"); });
  $("#packShelf").addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.buy) buy(b.dataset.buy, +b.dataset.n);
    else if (b.dataset.odds) showOdds(b.dataset.odds);
  });
  $("#sellPrices").innerHTML = TIERS.map((t) =>
    `<span class="r-${t.id}">${t.zh}</span> ${coins(t.sell, 14)}`).join('<i class="sep">·</i>');
}

export function renderShop() {
  const { state, CARDS } = app;
  // 免費卡包（開局送的）
  const free = state.freePacks;
  $("#freeShelf").classList.toggle("hidden", free < 1);
  $("#freeN").textContent = free;
  $("#openAll").textContent = "全部開";
  $("#openAll").classList.toggle("hidden", free < 2);
  const left = STAR_PITY - state.pity;
  $("#pityHint").textContent = left <= 1 ? "★ 下一包保證開出明星球員！" : `再 ${left} 包內保證開出一位明星球員（新人包除外）`;

  // 卡包櫃
  $("#packShelf").innerHTML = PACKS.map((p) => {
    const price = priceOf(state, p.id);
    const btns = QTY[p.id].map((n) => {
      const why = cantBuy(state, CARDS, p.id, n);
      return `<button class="btn ${n > 1 ? "ghost" : ""} small" data-buy="${p.id}" data-n="${n}" ${why ? `disabled title="${why}"` : ""}>買 ${n} 包</button>`;
    }).join("");
    const why1 = cantBuy(state, CARDS, p.id, 1);
    let note = "";
    if (p.rookie) {
      const allOwned = !CARDS.some((c) => !ownedPids(state).has(c.id));
      note = allOwned ? "你已經擁有全部球員了！" : `今天還能買 ${Math.max(rookieLeft(state), 0)} 包 · 擁有越多位越貴`;
    } else if (why1 === "金幣不夠") note = `還差 ${(price - state.coins).toLocaleString()} 金幣`;
    return `<div class="ptile t-${p.id}">
      <div class="pack mini t-${p.id}">${packHTML(p.id)}<div class="strip"></div></div>
      <div class="pt-info">
        <div class="pt-name">${p.name}</div>
        <div class="pt-desc">${p.desc}</div>
        <div class="pt-price">${coins(price, 18)}${QTY[p.id].length > 1 ? '<small>／包</small>' : ""}</div>
        <div class="pt-btns">${btns}<button class="link" data-odds="${p.id}">機率</button></div>
        ${note ? `<div class="pt-note">${note}</div>` : ""}
      </div></div>`;
  }).join("");
}

async function openFreePacks(n) {
  const { state, CARDS } = app;
  if (state.freePacks < 1 || n < 1) return;
  const results = openFree(state, CARDS, n);
  app.refresh();
  await playOpening(results, OPEN_OPTS);
  app.refresh();
}

async function buy(type, n) {
  const { state, CARDS } = app;
  const why = cantBuy(state, CARDS, type, n);
  if (why) return;
  const p = PACK[type], total = priceOf(state, type) * n;
  const ok = await confirmBox(`買 ${n} 包${p.name}`,
    `<p>花 ${coins(total)} 金幣（現在 ${state.coins.toLocaleString()} → ${(state.coins - total).toLocaleString()}），買了直接開。</p>
     <p class="hint">${p.desc}。</p>`, "購買並開啟");
  if (!ok) return;
  const results = buyPacks(state, CARDS, type, n);
  if (!results) return;
  app.refresh();
  await playOpening(results, OPEN_OPTS);
  app.refresh();
}

const pct = (p) => {
  const v = p * 100;
  return `${v >= 10 ? v.toFixed(1).replace(/\.0$/, "") : v >= 1 ? v.toFixed(2).replace(/0$/, "").replace(/\.0$/, "") : v.toFixed(3).replace(/0+$/, "")}%`;
};
function showOdds(type) {
  const p = PACK[type];
  const odds = packOdds(p.floor);
  const m = modal(`<h3>${p.name}的機率</h3>
    <table class="odds-table">${odds.map((o) => `<tr><td><span class="r-${o.id}">${TIER[o.id].zh}</span>${TIER[o.id].limit ? `<small>每位球員 ${TIER[o.id].limit} 張</small>` : ""}</td><td>${pct(o.p)}</td></tr>`).join("")}</table>
    <p class="hint">${p.rookie
      ? "從你還沒有的球員裡抽一位（明星球員比較難開到），不算進明星保底的包數。"
      : `球員：明星 10%、主力 30%、角色 60%（依 2026 WAR 分），每 ${STAR_PITY} 包內保證一位明星。`}
      限量卡每位球員有張數上限，某位球員發完了就改給下一階。</p>
    <p><button class="btn ghost" id="no">關閉</button></p>`);
  m.el.querySelector("#no").onclick = m.close;
}
