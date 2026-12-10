// 球場頁（GAME_DESIGN.md §12）：首頁列出各個玩法，點進去是子頁面（跟問答頁一樣）
import { initDerby, renderDerby, derbySummary } from "./derby.js";
import { initScout, renderScout, scoutSummary } from "./scout.js";
import { tutorial } from "./tutorial.js";
import { $ } from "./ui.js";

let view = "home";   // home／derby／scout

export function initPark() {
  initDerby();
  initScout();
  $("#parkRoot").addEventListener("click", (e) => {
    const b = e.target.closest("[data-park]");
    if (!b) return;
    view = b.dataset.park;
    scrollTo(0, 0);
    renderPark();
    tutorial("park");   // 第一次進球探任務的小提示
  });
}
// 從別頁直接進某個玩法（例：卡店的「球探回來了」）
export const setParkView = (v) => { view = v; };
export const parkView = () => view;

export function renderPark() {
  if (view === "derby") return renderDerby();
  if (view === "scout") return renderScout();
  const sc = scoutSummary();
  $("#parkRoot").innerHTML = `<div class="qz-home">
    <h2>球場</h2>
    <div class="qz-modes">
      <button class="qz-mode park-derby" data-park="derby">
        <span class="qm-ico">⚾</span><span class="qm-name">全壘打大賽</span>
        <span class="qm-desc">選一張打者卡，看準時機點螢幕揮棒</span><b>${derbySummary()}</b>
        <span class="qm-pay">全壘打越多金幣越多，卡越稀有倍率越高</span></button>
      <button class="qz-mode park-scout ${sc.cls === "ready" ? "ready" : ""}" data-park="scout">
        <span class="qm-ico">🔭</span><span class="qm-name">球探任務</span>
        <span class="qm-desc">派卡片出去當球探，時間到回來領金幣</span><b class="${sc.cls}">${sc.text}</b>
        <span class="qm-pay">派越好的卡、越符合條件，金幣越多；運氣好會帶回卡包</span></button>
    </div>
    <p class="hint">之後還會加其他玩法。</p>
  </div>`;
}
