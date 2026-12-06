// 賣卡給卡店（GAME_DESIGN.md §5.1）：卡片縮圖確認畫面、一鍵賣重複卡
import { app } from "./app.js";
import { renderCard } from "./card.js";
import { sellCards, sellPrice, extraCopies, isLimited, TIER, RANK, edLabel } from "./store.js";
import { modal, no, SKY, ver, coins } from "./ui.js";

// 賣卡確認：卡片縮圖，每張可以取消勾選（預設全勾）
export function confirmSell(list, after) {
  const { state, byId } = app;
  const pick = new Set(list.map((c) => c.serial));
  const sorted = list.slice().sort((a, b) =>
    byId.get(a.pid).name.localeCompare(byId.get(b.pid).name) || RANK[b.rarity] - RANK[a.rarity] || a.serial - b.serial);
  const limited = list.some((c) => isLimited(c.rarity));
  const m = modal(`<h3>賣給卡店</h3>
    <p class="hint">${list.length > 1 ? "點卡片可以取消勾選，取消的會留下來。" : ""}想永久保留的卡，可以在卡片詳細按「♡ 收藏」。</p>
    ${limited ? '<p class="warn">⚠ 限量卡賣掉後，那個編號就用掉了，不會再開出來。</p>' : ""}
    <div class="dz-grid">${sorted.map((c) => {
      const card = byId.get(c.pid);
      return `<button class="dz-tile on ${c.rarity}" data-serial="${c.serial}" title="${card.name}">
        <canvas width="180" height="252"></canvas><i class="tick">✓</i>
        <b>${card.name}</b><small>${no(c.serial)} · ${TIER[c.rarity].zh}${edLabel(c) ? ` ${edLabel(c)}` : ""}</small>
        <small>${SKY[c.sky]}${ver(card, c)}</small><em>＋${sellPrice(c)}</em></button>`;
    }).join("")}</div>
    <p id="dzSum"></p>
    <p class="hint">收藏的卡、每位球員的最後一張不會被賣掉。<b>賣掉不能復原。</b></p>
    <div class="sticky-act"><button class="btn danger" id="ok"></button><button class="btn ghost" id="no">取消</button>
      ${list.length > 1 ? '<button class="btn ghost small" id="all">全選</button><button class="btn ghost small" id="none">全不選</button>' : ""}</div>`);
  const sum = () => {
    const sel = list.filter((c) => pick.has(c.serial));
    const got = sel.reduce((s, c) => s + sellPrice(c), 0);
    m.el.querySelector("#dzSum").innerHTML = `賣 ${sel.length} 張，拿到 ${coins(got)} 金幣（目前 ${state.coins.toLocaleString()} → ${(state.coins + got).toLocaleString()}）`;
    m.el.querySelector("#ok").textContent = `賣 ${sel.length} 張`;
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
    const r = sellCards(state, [...pick]);
    if (!r) return alert("有卡不能賣（可能剛收藏），請重新整理再試一次。");
    app.refresh();
    after?.(r);
  };
}

export function openSellDupes() {
  const list = extraCopies(app.state);
  if (!list.length) {
    const m = modal(`<h3>沒有重複卡</h3><p>每位球員的每個插畫版本都只留了最好的一張（收藏的卡和限量卡不會列進來），沒有可以賣的。</p>
      <p class="hint">想賣特定的卡，可以在圖鑑點開卡片，在卡片詳細裡一張一張賣。</p>
      <p><button class="btn ghost" id="no">關閉</button></p>`);
    m.el.querySelector("#no").onclick = m.close;
    return;
  }
  confirmSell(list, (r) => {
    const m = modal(`<h3>賣出完成</h3><p>賣了 ${r.n} 張，拿到 ${coins(r.got)} 金幣，現在有 ${coins(app.state.coins)}。</p>
      <p><button class="btn" id="go">去買卡包</button> <button class="btn ghost" id="no">關閉</button></p>`);
    m.el.querySelector("#no").onclick = m.close;
    m.el.querySelector("#go").onclick = () => { m.close(); app.show("shop"); };
  });
}
