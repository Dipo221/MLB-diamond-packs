# CLAUDE.md

本專案的規則寫在 AGENTS.md（Antigravity 與 Claude 共用），以下載入：

@AGENTS.md

## 給 Claude Code 的補充

- 遊戲規則與數值在 GAME_DESIGN.md，改程式前先對照。
- 畫圖：Antigravity（交辦句在 `art/交辦句_給Antigravity.md`），或 Claude Code 用 Gemini API：`~/.venvs/gemini/bin/python scripts/gemini_api_draw.py <slug> --model 2.1`（**要花使用者的錢**，畫之前要使用者同意張數；金鑰在 `~/.config/gemini_api_key`，絕對不能放進 repo；花費記在 `data/cache/api-usage.jsonl`）。
- 本機測試：`python3 -m http.server 8765` 後開 http://127.0.0.1:8765/（ES modules 不能直接用 file:// 開）。
