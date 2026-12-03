# CLAUDE.md

本專案的規則寫在 AGENTS.md（Antigravity 與 Claude 共用），以下載入：

@AGENTS.md

## 給 Claude Code 的補充

- 遊戲規則與數值在 GAME_DESIGN.md，改程式前先對照。
- Claude Code 不能用 Gemini 畫圖：插畫請使用者到 Antigravity 做（交辦句在 `art/交辦句_給Antigravity.md`），或用第 6 節的本機 ComfyUI。
- 本機測試：`python3 -m http.server 8765` 後開 http://127.0.0.1:8765/（ES modules 不能直接用 file:// 開）。
