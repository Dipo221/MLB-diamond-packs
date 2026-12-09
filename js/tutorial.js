// 新手引導（GAME_DESIGN.md §11.1）：三步，每步一個小框指向按鈕，可以跳過，只出現一次
import { app } from "./app.js";
import { save } from "./store.js";
import { $ } from "./ui.js";

let bubble = null, target = null;

const STEPS = [
  { id: "open", view: "shop", el: "#freeShelf", when: (s) => s.freePacks > 0,
    text: "🎁 先把 10 包免費卡包開了吧！<br><small>手指在卡包上沿著虛線滑過去就能撕開。</small>" },
  { id: "quiz", view: "shop", el: 'nav button[data-view="quiz"]', when: (s) => s.freePacks < 1 && s.earned < 1,
    text: "📝 去「問答」答題賺金幣！<br><small>每天的每日挑戰最多 1200 金幣，連勝挑戰和快問快答可以一直玩。</small>" },
  { id: "buy", view: "shop", el: "#packShelf", when: (s) => s.earned > 0,
    text: "🛒 有金幣了！在卡包櫃買卡包<br><small>越後面的卡包越稀有；新人包保證開出還沒有的球員。</small>" },
];

function close() {
  bubble?.remove();
  bubble = null;
  target?.classList.remove("coach-target");
  target = null;
}

export function tutorial(view) {
  const s = app.state;
  if (s.tut.skip || !$("#opening").classList.contains("hidden")) return close();
  const idx = STEPS.findIndex((x) => !s.tut[x.id] && x.when(s));
  // 前面已經用不到的步驟（例如免費卡包開完了）直接記成看過
  let changed = false;
  STEPS.forEach((x, i) => { if (!s.tut[x.id] && !x.when(s) && (idx < 0 || i < idx)) { s.tut[x.id] = 1; changed = true; } });
  if (changed) save(s);
  const step = STEPS[idx];
  if (!step || step.view !== view) return close();
  const el = $(step.el);
  if (!el || el.classList.contains("hidden")) return close();
  if (bubble && bubble.dataset.step === step.id && target === el) return place();
  close();
  target = el;
  target.classList.add("coach-target");
  bubble = document.createElement("div");
  bubble.className = "coach";
  bubble.dataset.step = step.id;
  bubble.innerHTML = `<div class="coach-text">${step.text}</div>
    <div class="coach-btns"><button class="link" data-act="skip">跳過引導</button><button class="btn small" data-act="ok">知道了</button></div>`;
  bubble.addEventListener("click", (e) => {
    const act = e.target.closest("[data-act]")?.dataset.act;
    if (!act) return;
    if (act === "skip") s.tut.skip = 1; else s.tut[step.id] = 1;
    save(s);
    close();
  });
  document.body.append(bubble);
  place();
}

// 小框放在目標下面（太靠下就放上面），箭頭對準目標中間
function place() {
  if (!bubble || !target) return;
  const r = target.getBoundingClientRect();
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
