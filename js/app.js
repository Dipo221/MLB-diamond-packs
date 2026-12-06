// 各頁共用的狀態：存檔、卡池、切換頁面、更新畫面（main.js 啟動時填好）
export const app = {
  state: null,      // 存檔（store.js load()）
  DATA: null,       // data/cards.json
  CARDS: [],        // 已上線的球員（有插畫的）
  byId: new Map(),
  show: (view) => {},
  refresh: () => {},
};
