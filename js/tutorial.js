// 新手引導（GAME_DESIGN.md §11.1）：開頭的主線照順序走；其他玩法第一次點進去才跳小提示。
// 每步一個小框指向按鈕，可以跳過（跳過＝全部不再出現），直接按被指的東西也算看過，只出現一次
import { app } from "./app.js";
import { save } from "./store.js";
import { $, modal } from "./ui.js";

let bubble = null, target = null, welcome = null;

// 主線：照順序，一步沒看過就不會跳到下一步
const STEPS = [
  { id: "welcome", view: "home", modal: true, when: () => true },
  { id: "free", view: "home", el: '.ht[data-h="free"]', when: (s) => s.freePacks > 0,
    text: "🎁 先把免費卡包開了吧！<br><small>點這裡到卡店開包。</small>" },
  { id: "open", view: "shop", el: "#freeShelf", when: (s) => s.freePacks > 0,
    text: "🃏 按「開 1 包」或「全部開」<br><small>手指沿著卡包上的虛線滑過去就能撕開。</small>" },
  { id: "ace", view: "home", el: "#homeAce .card3d", when: (s) => s.freePacks < 1 && s.cards.length > 0,
    text: "⭐ 這是你的王牌卡<br><small>你最稀有的卡會放在這裡，按下面的「換一張」可以換成喜歡的。</small>",
    away: { el: 'nav button[data-view="home"]', text: "🏠 開完了！回主頁看看<br><small>你開到最稀有的那張會放在主頁。</small>" } },
  { id: "quiz", view: "*", el: 'nav button[data-view="quiz"]', when: (s) => s.freePacks < 1 && s.earned < 1,
    text: "📝 去「問答」答題賺金幣！<br><small>每日挑戰每天最多 1200 金幣，連勝挑戰、快問快答可以一直玩。</small>" },
  { id: "buy", view: "shop", el: "#packShelf .ptile", when: (s) => s.earned > 0,
    text: "🛒 有金幣了！在卡包櫃買卡包<br><small>越後面的卡包越稀有；新人包保證開出還沒有的球員。</small>",
    away: { el: 'nav button[data-view="shop"]', text: "🛒 有金幣了！<br><small>回卡店買卡包吧。</small>" } },
];
// 小提示：第一次點進去才出現，不用照順序（主線那一步正好在同一頁時先讓主線）
const TIPS = [
  { id: "tipDex", view: "dex", el: ".dex-tabs", when: () => true,
    text: "📖 圖鑑<br><small>沒抽到的球員是空位。點卡片可以看詳細、翻到卡背；「卡冊」可以自己排收藏。</small>" },
  { id: "tipPark", view: "park", el: '[data-park="derby"]', when: () => true,
    text: "🏟️ 球場<br><small>用你手上的卡片玩：打全壘打、派球探，都能賺金幣。</small>" },
  { id: "tipScout", view: "park", el: "#parkRoot .camp-sum", when: () => true,
    text: "🔭 球探任務<br><small>派 3 張卡出去，越符合條件、卡越稀有，金幣越多；時間到回來領。</small>" },
  { id: "tipAch", view: "home", el: ".hp-ach", when: (s) => Object.keys(s.ach?.got || {}).length > 0,
    text: "🏆 解開隱藏成就了！<br><small>點這裡去領獎勵。</small>" },
];
export const TUT_IDS = [...STEPS, ...TIPS].map((x) => x.id);

function close() {
  bubble?.remove();
  bubble = null;
  target?.classList.remove("coach-target");
  target = null;
}

export function tutorial(view) {
  const s = app.state;
  if (s.tut.skip || !$("#opening").classList.contains("hidden") || $(".dby-play")) return close();
  // 主線：前面已經用不到的步驟（例如免費卡包開完了）直接記成看過
  const idx = STEPS.findIndex((x) => !s.tut[x.id] && x.when(s));
  let changed = false;
  STEPS.forEach((x, i) => { if (!s.tut[x.id] && !x.when(s) && (idx < 0 || i < idx)) { s.tut[x.id] = 1; changed = true; } });
  if (changed) save(s);
  let step = STEPS[idx];
  // 下一步在別頁：有 away 就先指著選單上那一頁的按鈕（例：開完卡包 → 指「主頁」）
  if (step && step.view !== "*" && step.view !== view) step = step.away && !s.tut[`${step.id}Away`] ? { ...step.away, id: `${step.id}Away` } : null;
  if (step?.modal) return showWelcome(step);
  // 這一頁沒有主線的步驟 → 看有沒有小提示（主線的目標還沒畫出來就先等，不要先跳小提示）
  const ok = (x) => x && $(x.el) && !$(x.el).classList.contains("hidden");
  if (step && !ok(step)) return close();
  if (!step) step = TIPS.find((x) => !s.tut[x.id] && x.view === view && x.when(s) && ok(x));
  if (!step) return close();
  const el = $(step.el);
  if (bubble && bubble.dataset.step === step.id && target === el) return place();
  close();
  target = el;
  target.classList.add("coach-target");
  // 直接按被指的東西也算看過
  target.addEventListener("click", () => done(step.id), { once: true });
  bubble = document.createElement("div");
  bubble.className = "coach";
  bubble.dataset.step = step.id;
  bubble.innerHTML = `<div class="coach-text">${step.text}</div>
    <div class="coach-btns"><button class="link" data-act="skip">跳過引導</button><button class="btn small" data-act="ok">知道了</button></div>`;
  bubble.addEventListener("click", (e) => {
    const act = e.target.closest("[data-act]")?.dataset.act;
    if (!act) return;
    if (act === "skip") { s.tut.skip = 1; save(s); close(); }
    else { done(step.id); tutorial(view); }
  });
  document.body.append(bubble);
  const r = el.getBoundingClientRect();
  if (!el.closest("nav") && (r.top > innerHeight - 120 || r.bottom < 0)) el.scrollIntoView({ block: "center", behavior: "smooth" });   // 目標在畫面外才捲過去
  place();
}

function done(id) {
  const s = app.state;
  if (s.tut[id]) return;
  s.tut[id] = 1;
  save(s);
  if (bubble?.dataset.step === id) close();
}

// 第一步：歡迎視窗
function showWelcome(step) {
  close();
  if (welcome) return;
  const m = modal(`<div class="tut-welcome"><div class="tw-gem">◆</div><h3>歡迎來到 Diamond Packs！</h3>
    <p>開卡包收集 2026 大聯盟球員卡。<br>送你 <b>10 包卡包</b>＋<b>300 金幣</b>，先從開包開始吧！</p>
    <p><button class="btn big" id="twGo">開始</button></p>
    <p><button class="link" id="twSkip">我玩過了，跳過引導</button></p></div>`);
  welcome = m;
  const finish = (skip) => {
    const s = app.state;
    if (skip) s.tut.skip = 1; else s.tut[step.id] = 1;
    save(s);
    m.close();
    welcome = null;
    tutorial("home");
  };
  m.el.querySelector("#twGo").onclick = () => finish(false);
  m.el.querySelector("#twSkip").onclick = () => finish(true);
  m.el.addEventListener("click", (e) => { if (e.target === m.el) finish(false); });
}

// 設定的「重新看新手引導」
export function replayTutorial() {
  app.state.tut = { v2: 1 };
  save(app.state);
}

// 小框放在目標下面（太靠下就放上面），箭頭對準目標中間
function place() {
  if (!bubble || !target) return;
  let r = target.getBoundingClientRect();
  // 目標比半個螢幕還高：小框對準它的上緣
  if (r.height > innerHeight / 2) r = { left: r.left, width: r.width, top: r.top, bottom: Math.max(r.top, 70) + 40 };
  const bw = Math.min(320, innerWidth - 24);
  bubble.style.width = `${bw}px`;
  const left = Math.min(Math.max(12, r.left + r.width / 2 - bw / 2), innerWidth - bw - 12);
  const below = r.bottom + 14 + bubble.offsetHeight < innerHeight || r.top < bubble.offsetHeight + 20;
  bubble.style.left = `${left}px`;
  bubble.style.top = below ? `${r.bottom + 12}px` : `${r.top - bubble.offsetHeight - 12}px`;
  bubble.classList.toggle("above", !below);
  bubble.style.setProperty("--ax", `${Math.min(Math.max(r.left + r.width / 2 - left, 20), bw - 20)}px`);
}
addEventListener("scroll", place, { passive: true });
addEventListener("resize", place);
