// 各頁共用的小工具：彈出視窗、金幣圖示、文字格式
export const $ = (s, root = document) => root.querySelector(s);
export const $$ = (s, root = document) => [...root.querySelectorAll(s)];

export const SKY = { day: "白天", dusk: "黃昏", night: "夜間" };
export const no = (s) => `No.${String(s).padStart(4, "0")}`;
// 插畫版本：只顯示你擁有的版本，不寫總共幾個版本（GAME_DESIGN.md §4.6）
export const ver = (card, inst) => (card.art.length > 1 && inst.art ? ` · 版本 ${card.art.indexOf(inst.art) + 1}` : "");

export function shortName(name) {
  const p = name.split(" ");
  const last = p[p.length - 1];
  return ["Jr.", "Sr.", "II", "III"].includes(last) && p.length > 2 ? `${p[p.length - 2]} ${last}` : last;
}

export function modal(html, cls = "") {
  const ov = document.createElement("div");
  ov.className = "overlay modal";
  ov.innerHTML = `<div class="modal-box ${cls}">${html}</div>`;
  document.body.append(ov);
  const close = () => ov.remove();
  ov.addEventListener("click", (e) => { if (e.target === ov) close(); });
  return { el: ov, close };
}

// 簡單的確認視窗，回傳 Promise<boolean>
export function confirmBox(title, body, ok = "確定", danger = false) {
  return new Promise((res) => {
    const m = modal(`<h3>${title}</h3>${body}
      <p class="row"><button class="btn ${danger ? "danger" : ""}" id="ok">${ok}</button> <button class="btn ghost" id="no">取消</button></p>`);
    const done = (v) => { m.close(); res(v); };
    m.el.querySelector("#ok").onclick = () => done(true);
    m.el.querySelector("#no").onclick = () => done(false);
    m.el.addEventListener("click", (e) => { if (e.target === m.el) res(false); });
  });
}

// 畫面上方跳出的小提示
export function toast(html, ms = 2200) {
  const t = document.createElement("div");
  t.className = "toast";
  t.innerHTML = html;
  document.body.append(t);
  requestAnimationFrame(() => t.classList.add("in"));
  setTimeout(() => { t.classList.remove("in"); setTimeout(() => t.remove(), 300); }, ms);
}

// 金幣圖示：金色圓幣＋中間的鑽石，墨線描邊配合風格 D 的漫畫感
let gid = 0;
export function coinIcon(size = 18) {
  const id = `cg${gid++}`;
  return `<svg class="coin-ico" width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true">
  <defs><radialGradient id="${id}" cx=".35" cy=".3" r=".8">
    <stop offset="0" stop-color="#fff6c8"/><stop offset=".45" stop-color="#f2c94c"/><stop offset="1" stop-color="#a8740f"/></radialGradient></defs>
  <circle cx="12" cy="12" r="10.2" fill="url(#${id})" stroke="#3a2a08" stroke-width="1.4"/>
  <circle cx="12" cy="12" r="7.4" fill="none" stroke="#8a5f0c" stroke-width="1" opacity=".8"/>
  <path d="M12 6.6 L16 11 L12 17.4 L8 11 Z" fill="#fff3c0" stroke="#6b4a08" stroke-width="1" stroke-linejoin="round"/>
  <path d="M8 11 H16 M10.2 11 L12 6.6 L13.8 11 L12 17.4 Z" fill="none" stroke="#6b4a08" stroke-width=".7" opacity=".7"/>
</svg>`;
}
export const coins = (n, size = 16) => `<span class="coins">${coinIcon(size)}<b>${n.toLocaleString()}</b></span>`;
