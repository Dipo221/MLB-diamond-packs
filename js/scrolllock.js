// 有視窗（開卡包、卡片詳細、彈出視窗、比賽）打開時把背景頁面釘住。
// iPhone Safari 不理 html { overflow: hidden }，所以用 body position: fixed，關掉後捲回原位。
let lockedY = null;

function apply() {
  const open = !!document.querySelector(".overlay:not(.hidden)");
  const b = document.body.style;
  if (open && lockedY === null) {
    lockedY = scrollY;
    Object.assign(b, { position: "fixed", top: `-${lockedY}px`, left: "0", right: "0", width: "100%" });
  } else if (!open && lockedY !== null) {
    const y = lockedY;
    lockedY = null;
    Object.assign(b, { position: "", top: "", left: "", right: "", width: "" });
    scrollTo(0, y);
  }
}

export function initScrollLock() {
  const mo = new MutationObserver(apply);
  mo.observe(document.body, { childList: true });                       // 彈出視窗、比賽畫面是直接加在 body 上
  for (const el of document.querySelectorAll("body > .overlay"))        // 開卡包、卡片詳細是切換 hidden
    mo.observe(el, { attributes: true, attributeFilter: ["class"] });
  apply();
}
