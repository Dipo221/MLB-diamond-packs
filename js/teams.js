// 球隊：中文隊名、聯盟分區（GAME_DESIGN.md §11：介面用中文隊名，球員名字維持英文）
// 分區和分區內的順序照 2026 例行賽戰績（data/season-2026.json 的 divisions）
export const DIVISIONS = [
  ["美聯東區", ["TB", "NYY", "BOS", "TOR", "BAL"]],
  ["美聯中區", ["CLE", "CWS", "MIN", "DET", "KC"]],
  ["美聯西區", ["HOU", "TEX", "SEA", "ATH", "LAA"]],
  ["國聯東區", ["ATL", "PHI", "MIA", "WSH", "NYM"]],
  ["國聯中區", ["MIL", "CHC", "PIT", "STL", "CIN"]],
  ["國聯西區", ["LAD", "SD", "AZ", "SF", "COL"]],
];
export const TEAM_ORDER = DIVISIONS.flatMap(([, list]) => list);
const DIV_OF = Object.fromEntries(DIVISIONS.flatMap(([d, list]) => list.map((t) => [t, d])));
export const divisionOf = (abbr) => DIV_OF[abbr] || "";

let TEAMS = {};
export async function loadTeams() {
  const d = await (await fetch("data/teams.json")).json();
  TEAMS = Object.fromEntries(Object.values(d.teams).map((t) => [t.abbr, t]));
}
export const zh = (abbr) => TEAMS[abbr]?.zh || abbr;
export const teamColor = (abbr) => TEAMS[abbr]?.primary || "#445";
