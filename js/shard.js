// 鑽石碎片圖示（GAME_DESIGN.md §4.5）：冰藍色的斷裂鑽石＋金色閃光，墨線描邊配合風格 D 的漫畫感
let n = 0;
export function shardIcon(size = 18, cls = "") {
  const id = `sg${n++}`;
  return `<svg class="shard-ico ${cls}" width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true">
  <defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="#f4fdff"/><stop offset=".55" stop-color="#8fdcf5"/><stop offset="1" stop-color="#2f86b8"/></linearGradient></defs>
  <g stroke="#0f1d2b" stroke-width="1.3" stroke-linejoin="round">
    <path d="M11 2.2 L18.6 7.4 L16.2 15.6 L17.4 17.2 L13.4 21.8 L11.6 19.6 L7.6 21.6 L3.6 9.2 Z" fill="url(#${id})"/>
  </g>
  <g fill="none" stroke="#0f1d2b" stroke-width=".8" stroke-linejoin="round" opacity=".75">
    <path d="M11 2.2 L10.6 11.4 L3.6 9.2 M10.6 11.4 L18.6 7.4 M10.6 11.4 L16.2 15.6 M10.6 11.4 L11.6 19.6"/>
  </g>
  <path d="M11 2.2 L10.6 11.4 L3.6 9.2 Z" fill="#ffffff" opacity=".55"/>
  <path d="M10.6 11.4 L16.2 15.6 L17.4 17.2 L13.4 21.8 L11.6 19.6 Z" fill="#1d5f8a" opacity=".35"/>
  <path d="M19.6 0.6 L20.4 3 L22.8 3.8 L20.4 4.6 L19.6 7 L18.8 4.6 L16.4 3.8 L18.8 3 Z" fill="#f2c94c" stroke="#7a5a10" stroke-width=".5"/>
</svg>`;
}
