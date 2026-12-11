# 提示詞：用 Gemini App 手動畫插畫

由 `scripts/gemini_prompts.py` 產生（不要手改，要改就改腳本再重跑）。共 0 位，從卡池最後一位往前排（Antigravity 從前面畫，兩邊不會撞到）。

設定：模型選有生圖的那個（2026-12-03 試的時候選 Neon、思考程度選高，效果最好）。

## 每一位的步驟

1. Gemini App 開一個**新對話**（每位球員都開新的，才不會混到上一位的長相、球衣或姿勢）。
2. 上傳 **2 張圖**，順序不要錯：
   - 第 1 張：畫風樣本 `art/_reference/style-swatch.png`（所有球員都用這張；它只有局部，沒有全身姿勢可以抄）。
   - 第 2 張：球員照片 `art/_reference/photos/<slug>.jpg`（每位下面有寫是哪個檔案；你之前給的照片都放好了）。
3. 貼上該球員的整段提示詞，送出。每位的動作和鏡頭角度都不一樣，寫在提示詞的 Subject 和 Camera。
4. 下載圖片，存到該球員的資料夾 `art/<slug>/`（沒有就新建；空資料夾會讓 Antigravity 誤會，用不到就別建），**改名成 `gemini-01`**（Gemini 預設的檔名很長，要改），副檔名照下載的（.png／.jpeg 都可以）。
5. 畫完一批跟 Claude 說「圖放好了」，Claude 會逐張檢查有沒有字、隊徽、浮水印，再跑 `build_cards.py`；左右手由你判斷。

畫出來不對時：
- 不是橫的 → 跟它說「改成 5:4 橫式」。
- 畫成四格拼貼 → 跟它說「one single full illustration, not a grid」。
- 姿勢跟提示詞不一樣 → 跟它說「follow the Subject and Camera exactly」。
- 拒絕畫真人或不接受照片 → 跟 Claude 說，改用文字描述外型。
- 球衣顏色變暗、變舊 → 跟它說「make the jersey color brighter, exactly the hex color in the prompt」。
- 有外框或白邊 → 不用重畫，Claude 檢查時會裁掉。
- 有字或隊徽 → 跟它說「remove all letters and logos, keep only the jersey number」。
- 左右手相反 → 跟它說「he is a LEFT-handed batter/pitcher, mirror the pose」（RIGHT 同理）。
- 多了本人沒有的鬍子 → 跟它說「match his facial hair exactly as in image 2」。
