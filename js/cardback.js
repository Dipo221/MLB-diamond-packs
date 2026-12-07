// 卡背（GAME_DESIGN.md §4.7）：上面固定基本資料、中間分頁、下面序號；內容照「這張卡」的等級開放
import { RANK, TIER, edLabel, isLimited } from "./store.js";
import { zh } from "./teams.js";
import { no } from "./ui.js";

const cache = new Map();
export function loadBack(id) {
  if (!cache.has(id)) {
    cache.set(id, fetch(`data/cardback/${id}.json`).then((r) => (r.ok ? r.json() : null)).catch(() => null));
  }
  return cache.get(id);
}

// 分頁：need＝最低要哪一階才看得到
const TABS = [
  { id: "season", label: "2026", need: "COMMON" },
  { id: "detail", label: "細項", need: "RARE" },
  { id: "pitch", label: "球種", need: "LEGEND", role: "P" },
  { id: "zone", label: "熱區", need: "LEGEND", role: "B" },
  { id: "career", label: "生涯", need: "LEGEND" },
  { id: "honor", label: "榮譽", need: "LEGEND" },
  { id: "cert", label: "證書", limited: true },
];

const PITCH = { FF: "四縫線速球", SI: "伸卡球", FC: "卡特球", SL: "滑球", ST: "橫掃球", SV: "滑曲球", CU: "曲球",
  KC: "彈指曲球", CS: "慢速曲球", CH: "變速球", FS: "指叉球", FO: "指叉球（Forkball）", SC: "螺旋球", KN: "蝴蝶球",
  EP: "小便球", FA: "速球" };
const HAND = { R: "右", L: "左", S: "左右開弓" };

const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const v = (x) => (x === "" || x == null ? "—" : esc(x));
const date = (d) => (d ? d.replace(/^(\d+)-0?(\d+)-0?(\d+)$/, "$1/$2/$3") : "—");
const teamName = (t) => (/^[A-Z]{2,3}$/.test(t || "") ? zh(t) : esc(t));

function bodyLine(d) {
  const m = /(\d+)'\s*(\d+)/.exec(d.h || "");
  const h = m ? `${m[1]}'${m[2]}"（${Math.round((+m[1] * 12 + +m[2]) * 2.54)} cm）` : "";
  const w = d.w ? `${d.w} lb（${Math.round(d.w * 0.4536)} kg）` : "";
  return [h, w].filter(Boolean).join(" · ");
}
function handLine(bt) {
  const [b, t] = (bt || "").split("/");
  if (!b || !t) return "";
  return b === "S" ? `左右開弓、${HAND[t]}投` : `${HAND[b]}打${HAND[t]}投`;
}

// 小表格：cols 是欄名，rows 每列第一格是列名
function table(head, rows, cls = "") {
  return `<div class="cb-tbl ${cls}"><table><thead><tr>${head.map((h) => `<th>${esc(h)}</th>`).join("")}</tr></thead>
    <tbody>${rows.map((r) => `<tr>${r.map((c, i) => (i ? `<td>${v(c)}</td>` : `<th>${c}</th>`)).join("")}</tr>`).join("")}</tbody></table></div>`;
}
const grid = (pairs) => `<div class="cb-grid">${pairs.map(([k, x]) => `<div><small>${esc(k)}</small><b>${v(x)}</b></div>`).join("")}</div>`;

function seasonTab(g, isP) {
  const war = g.adv.find((a) => a[0] === "WAR");
  return `<h4>2026 例行賽${isP ? "（投球）" : "（打擊）"}</h4>${grid(war ? [...g.season, war] : g.season)}`;
}

function detailTab(g, isP) {
  const best = g.best;
  const bestHTML = best ? `<div class="cb-best"><small>${best.date.slice(5).replace("-", "/")} ${best.home ? "主場對" : "客場對"} ${teamName(best.opp)}
      ${best.win == null ? "" : best.win ? "（勝）" : "（敗）"}</small><b>${esc(best.sum)}</b>${best.gs != null ? `<small>Game Score ${best.gs}</small>` : ""}</div>` : "<p class='cb-none'>沒有出賽紀錄</p>";
  return `<h4>逐月</h4>${table(["月", ...g.months.cols], g.months.rows.map(([m, ...r]) => [`${m}月`, ...r]))}
    <h4>${isP ? "對左右打者、主客場" : "對左右投、主客場"}</h4>${table(["", ...g.splits.cols], g.splits.rows)}
    <h4>2026 最佳單場</h4>${bestHTML}`;
}

function advHTML(g) {
  const adv = g.adv.filter((a) => a[0] !== "WAR");
  return adv.length ? `<h4>進階數據</h4>${grid(adv)}` : "";
}

function pitchTab(g) {
  const ars = g.arsenal || [];
  if (!ars.length) return `<p class="cb-none">沒有球種資料</p>${advHTML(g)}`;
  const max = Math.max(...ars.map((a) => a[2]));
  return `<h4>球種（2026 比例・平均球速）</h4><div class="cb-ars">${ars.map(([code, en, pct, mph]) => `<div class="ars">
      <span class="nm">${PITCH[code] || esc(en)}<small>${esc(code)}</small></span>
      <span class="bar"><i style="width:${(pct / max) * 100}%"></i><em>${pct}%</em></span>
      <span class="sp">${mph}<small> mph</small><br><small>${Math.round(mph * 1.609)} km/h</small></span></div>`).join("")}</div>${advHTML(g)}`;
}

function zoneTab(g) {
  const z = g.zones || {};
  if (!Object.keys(z).length) return `<p class="cb-none">沒有熱區資料</p>${advHTML(g)}`;
  const cell = (k) => `<div class="z t-${z[k]?.[1] || "none"}">${v(z[k]?.[0])}</div>`;
  return `<h4>好球帶熱區（2026 打擊率，捕手視角）</h4>
    <div class="cb-zone"><div class="out">${["11", "12", "13", "14"].map(cell).join("")}</div>
      <div class="in">${["01", "02", "03", "04", "05", "06", "07", "08", "09"].map(cell).join("")}</div></div>
    <p class="cb-legend"><i class="t-hot"></i>熱 <i class="t-warm"></i> <i class="t-lukewarm"></i> <i class="t-cool"></i> <i class="t-cold"></i>冷　外圈四格是好球帶外</p>${advHTML(g)}`;
}

function careerTab(d, g) {
  const dr = d.draft;
  const draft = dr ? `${dr.year} 第 ${esc(dr.round)} 輪${dr.pick ? `（總第 ${dr.pick} 順位）` : ""} ${teamName(dr.team)}${dr.school ? ` · ${esc(dr.school)}` : ""}` : "沒有選秀紀錄";
  const rows = g.years.rows.map(([y, teams, ...r]) => [`${y}<small>${teams.map(teamName).join("／")}</small>`, ...r]);
  if (g.career) rows.push(["生涯", ...g.career]);
  return `<div class="cb-kv"><span>大聯盟初登場</span><b>${date(d.debut)}</b><span>選秀</span><b>${draft}</b></div>
    <h4>逐年成績（大聯盟）</h4>${table(["年", ...g.years.cols], rows, "career")}`;
}

function honorTab(d) {
  if (!d.awards.length) return `<p class="cb-none">還沒有大聯盟獎項紀錄</p>`;
  return `<div class="cb-honor">${d.awards.map(([, name, years]) => `<div><b>${esc(name)}${years.length > 1 ? ` <em>×${years.length}</em>` : ""}</b>
    <small>${years.join("、")}</small></div>`).join("")}</div>`;
}

function certTab(card, inst) {
  const t = TIER[inst.rarity];
  const one = inst.rarity === "ONEOFONE";
  return `<div class="cb-cert"><small>限量證書</small><div class="seal">${esc(edLabel(inst))}</div>
    <b>${one ? "唯一 ONE OF ONE" : `${esc(t.zh)}　${esc(t.mark)}`}</b>
    <p>${one ? `全世界唯一一張<br>${esc(card.name)} 的 1/1 卡` : `${esc(card.name)} 的第 ${inst.ed} 張${esc(t.zh.replace("限量·", ""))}卡<br>限量 ${t.limit} 張`}</p>
    <p class="hint">開出日期 ${date(inst.date)} · ${no(inst.serial)}</p></div>`;
}

export function makeCardBack(card, inst, role = "B") {
  const el = document.createElement("div");
  el.className = `cardback cb-${inst.rarity}`;
  el.style.setProperty("--tc", card.primary);
  el.style.setProperty("--tc2", card.secondary);
  el.innerHTML = `<div class="cb-load">讀取中…</div>`;
  loadBack(card.id).then((d) => {
    if (!d) { el.innerHTML = `<div class="cb-load">卡背資料讀不到</div>`; return; }
    const isP = role === "P" ? !!d.pit : !d.bat;
    const g = isP ? d.pit : d.bat;
    const pos = card.pos === "TWP" ? "二刀流" : card.pos;
    const tabs = TABS.filter((t) => (t.limited ? isLimited(inst.rarity) : !t.role || t.role === (isP ? "P" : "B")));
    const open = (t) => t.limited || RANK[inst.rarity] >= RANK[t.need];
    el.innerHTML = `<div class="cb-head">
        <div class="cb-name"><b>${esc(d.name)}</b>${d.num ? `<span class="num">#${esc(d.num)}</span>` : ""}<span class="tm">${zh(card.team)}</span></div>
        <div class="cb-meta">${[pos, handLine(card.bt), d.birth ? `${date(d.birth)} 生` : ""].filter(Boolean).map((x) => `<span>${x}</span>`).join(" · ")}</div>
        <div class="cb-meta">${[bodyLine(d), esc(d.place)].filter(Boolean).map((x) => `<span>${x}</span>`).join(" · ")}</div>
      </div>
      <div class="cb-tabs">${tabs.map((t) => `<button data-t="${t.id}" class="${open(t) ? "" : "lock"}">${open(t) ? "" : "🔒"}${t.label}</button>`).join("")}</div>
      <div class="cb-body"></div>
      <div class="cb-foot"><span>${no(inst.serial)} · ${date(inst.date)}</span><span class="r-${inst.rarity}">${esc(TIER[inst.rarity].mark)}${edLabel(inst) && inst.rarity !== "ONEOFONE" ? ` ${esc(edLabel(inst))}` : ""}</span></div>`;
    const body = el.querySelector(".cb-body");
    const show = (id) => {
      const t = TABS.find((x) => x.id === id);
      el.querySelectorAll(".cb-tabs button").forEach((b) => b.classList.toggle("on", b.dataset.t === id));
      body.scrollTop = 0;
      if (!open(t)) {
        body.innerHTML = `<div class="cb-locked"><span>🔒</span><b>${t.need} 以上的卡才看得到</b>
          <p>${t.need === "RARE" ? "逐月成績、對左右、主客場、得點圈和 2026 最佳單場" : t.id === "career" ? "逐年成績、生涯總計、選秀和初登場" : t.id === "honor" ? "明星賽、MVP、賽揚、銀棒…歷年獎項" : isP ? "每種球的比例、平均球速和進階數據" : "好球帶九宮格熱區和進階數據"}</p></div>`;
        return;
      }
      if (!g && id !== "honor" && id !== "cert") { body.innerHTML = `<p class="cb-none">2026 沒有大聯盟出賽紀錄</p>`; return; }
      body.innerHTML = id === "season" ? seasonTab(g, isP) : id === "detail" ? detailTab(g, isP)
        : id === "pitch" ? pitchTab(g) : id === "zone" ? zoneTab(g) : id === "career" ? careerTab(d, g)
        : id === "honor" ? honorTab(d) : certTab(card, inst);
    };
    el.querySelector(".cb-tabs").addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (b) show(b.dataset.t);
    });
    show("season");
  });
  return el;
}
