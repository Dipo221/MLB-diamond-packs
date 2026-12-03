# 提示詞：用 Gemini App 手動畫插畫

由 `scripts/gemini_prompts.py` 產生（不要手改，要改就改腳本再重跑）。共 10 位，從最後一位往前排。

## 每一位的步驟

1. Gemini App 開一個**新對話**（每位球員都開新的，才不會混到上一位的長相、球衣或姿勢）。
2. 上傳 **2 張圖**，順序不要錯：
   - 第 1 張：畫風樣本 `art/_reference/style-swatch.png`（所有球員都用這張；它只有局部，沒有全身姿勢可以抄）。
   - 第 2 張：**球員本人的照片**，自己上網找（Google 圖片搜尋球員名字），臉要清楚、正面或斜側面最好；照片上有隊徽沒關係，提示詞有叫它不要照抄。
3. 貼上該球員的整段提示詞，送出。每位的動作和鏡頭角度都不一樣，寫在提示詞的 Subject 和 Camera。
4. 下載圖片，存到該球員的資料夾 `art/<slug>/`（沒有就新建；空資料夾會讓 Antigravity 誤會，用不到就別建），**改名成 `gemini-01`**（Gemini 預設的檔名很長，要改），副檔名照下載的（.png／.jpeg 都可以）。
5. 畫完一批跟 Claude 說「圖放好了」，Claude 會逐張檢查有沒有字、隊徽、浮水印，再跑 `build_cards.py`。

畫出來不對時：
- 不是橫的 → 跟它說「改成 5:4 橫式」。
- 畫成四格拼貼 → 跟它說「one single full illustration, not a grid」。
- 姿勢跟提示詞不一樣 → 跟它說「follow the Subject and Camera exactly」。
- 拒絕畫真人或不接受照片 → 跟 Claude 說，改用文字描述外型。
- 球衣顏色變暗、變舊 → 跟它說「make the jersey color brighter, exactly the hex color in the prompt」。
- 有外框或白邊 → 不用重畫，Claude 檢查時會裁掉。
- 有字或隊徽 → 跟它說「remove all letters and logos, keep only the jersey number」。

## 28. Adrian Morejon（SD RP，#50，B/T L/L）

- 動作：抬腿到最高點
- 存成：`art/adrian-morejon/gemini-01.png`（或 `.jpeg`）

```
Image 1 is a STYLE SWATCH: four detail crops from our card series. Use it ONLY for the art style: ink line work, solid black shadows, Ben-Day halftone dots and the vintage ballpark background style. Do NOT reproduce the 2x2 grid and do not copy any player from it. Make ONE single full illustration.

Image 2 is a real photo of Adrian Morejon. Use it ONLY for his likeness: face shape, skin tone, hair and facial hair. Copy his facial hair exactly as in the photo: if he is clean-shaven there, draw him clean-shaven; do not add a mustache or beard he does not have. Redraw him completely in the comic style of Image 1. Do not copy the photo's pose, background, cap, or any logos or letters in it.

Subject: a vintage American comic-book illustration of MLB pitcher Adrian Morejon, a LEFT-handed pitcher (throws with his LEFT hand, glove on his RIGHT hand), shown at the top of his windup: his right knee raised high toward his chest, the ball hidden in his glove at chest height, eyes fixed on home plate. He is 5'11" and 224 lb: average height, big and heavy-set.

Camera: front three-quarter view, medium shot.

Uniform: brown jersey with gold trim, jersey number 50 in white with a gold outline, plain white pants with brown piping, brown socks, plain dark brown (#2F241D) baseball cap with NO logo or letter, plain brown leather glove with no logo; use the exact team colors (dark brown (#2F241D) and gold (#FFC425)), bright and saturated. Only the background uses the muted vintage palette; do not darken or fade the uniform colors.

Style: bold black ink outlines with varied line weight; large solid black shadows under the cap brim, on the neck, under the arms and in the jersey folds; clear Ben-Day halftone dots in the midtones; a few crisp black curved speed lines around the motion. Heroic but realistic proportions, stylized comic-book face (not photorealistic).

Background: 1950s lithograph-style ballpark with a gray-blue sky, cream clouds, grandstands, light towers, a red-clay infield and muted green grass, with fine halftone texture. Any scoreboard or sign must be completely blank panels with no letters, numbers or symbols.

Composition: landscape 5:4. Player large in the frame, centered and slightly low, with a little sky above his head. Keep the top-right corner as plain sky, because a number will be placed there. Keep important details out of the bottom 10%, because a name banner will cover it. Full-bleed: the illustration fills the whole canvas to every edge, with no border, margin or frame.

Absolutely NO text anywhere: no letters, no words, no team names or wordmarks, no logos on the cap, glove, jersey or background signs, no scoreboard text, no sound effects, no signature, no watermark, no card frame or border. The only characters allowed are the jersey number 50.
```

## 27. Henry Bolte（ATH CF，#33，B/T R/R）

- 動作：擊中球的瞬間（正面斜角、略低）
- 存成：`art/henry-bolte/gemini-01.png`（或 `.jpeg`）

```
Image 1 is a STYLE SWATCH: four detail crops from our card series. Use it ONLY for the art style: ink line work, solid black shadows, Ben-Day halftone dots and the vintage ballpark background style. Do NOT reproduce the 2x2 grid and do not copy any player from it. Make ONE single full illustration.

Image 2 is a real photo of Henry Bolte. Use it ONLY for his likeness: face shape, skin tone, hair and facial hair. Copy his facial hair exactly as in the photo: if he is clean-shaven there, draw him clean-shaven; do not add a mustache or beard he does not have. Redraw him completely in the comic style of Image 1. Do not copy the photo's pose, background, cap, or any logos or letters in it.

Subject: a vintage American comic-book illustration of MLB outfielder Henry Bolte, a RIGHT-handed batter (he bats from the right-handed batter's box on the third-base side of home plate, left shoulder toward the pitcher), shown at the exact moment of contact: the bat meets the ball out in front of the plate with a burst of black speed lines around the ball, his left foot planted and his hips turning hard. He is 6'3" and 195 lb: tall, lean and athletic.

Camera: front three-quarter view from slightly low, so his face and chest are clearly visible.

Uniform: kelly green jersey with gold trim, jersey number 33 in white with a gold outline, plain white pants with green piping, green socks, black batting gloves, plain dark green (#003831) batting helmet with NO logo; use the exact team colors (dark green (#003831) and gold (#EFB21E)), bright and saturated. Only the background uses the muted vintage palette; do not darken or fade the uniform colors.

Style: bold black ink outlines with varied line weight; large solid black shadows under the helmet brim, on the neck, under the arms and in the jersey folds; clear Ben-Day halftone dots in the midtones; a few crisp black curved speed lines around the motion. Heroic but realistic proportions, stylized comic-book face (not photorealistic).

Background: 1950s lithograph-style ballpark with a gray-blue sky, cream clouds, grandstands, light towers, a red-clay infield and muted green grass, with fine halftone texture. Any scoreboard or sign must be completely blank panels with no letters, numbers or symbols.

Composition: landscape 5:4. Player large in the frame, centered and slightly low, with a little sky above his head. Keep the top-right corner as plain sky, because a number will be placed there. Keep important details out of the bottom 10%, because a name banner will cover it. Full-bleed: the illustration fills the whole canvas to every edge, with no border, margin or frame.

Absolutely NO text anywhere: no letters, no words, no team names or wordmarks, no logos on the helmet, jersey or background signs, no scoreboard text, no sound effects, no signature, no watermark, no card frame or border. The only characters allowed are the jersey number 33.
```

## 26. Jhoan Duran（PHI RP，#59，B/T R/R）

- 動作：出手瞬間（從本壘後方看）
- 存成：`art/jhoan-duran/gemini-01.png`（或 `.jpeg`）

```
Image 1 is a STYLE SWATCH: four detail crops from our card series. Use it ONLY for the art style: ink line work, solid black shadows, Ben-Day halftone dots and the vintage ballpark background style. Do NOT reproduce the 2x2 grid and do not copy any player from it. Make ONE single full illustration.

Image 2 is a real photo of Jhoan Duran. Use it ONLY for his likeness: face shape, skin tone, hair and facial hair. Copy his facial hair exactly as in the photo: if he is clean-shaven there, draw him clean-shaven; do not add a mustache or beard he does not have. Redraw him completely in the comic style of Image 1. Do not copy the photo's pose, background, cap, or any logos or letters in it.

Subject: a vintage American comic-book illustration of MLB pitcher Jhoan Duran, a RIGHT-handed pitcher (throws with his RIGHT hand, glove on his LEFT hand), shown at the release point: his right arm whipping forward over the top, the ball just leaving his fingertips, his left foot planted on a long stride, glove tucked against his chest. He is 6'5" and 230 lb: very tall, strong and athletic.

Camera: front view from behind home plate, looking out at him on the mound, the ball coming toward the viewer.

Uniform: white home jersey with thin red pinstripes, jersey number 59 in white with a navy outline, white pants with thin red pinstripes, red socks, plain navy (#002D72) baseball cap with NO logo or letter, plain brown leather glove with no logo; use the exact team colors (red (#E81828) and navy (#002D72)), bright and saturated. Only the background uses the muted vintage palette; do not darken or fade the uniform colors.

Style: bold black ink outlines with varied line weight; large solid black shadows under the cap brim, on the neck, under the arms and in the jersey folds; clear Ben-Day halftone dots in the midtones; a few crisp black curved speed lines around the motion. Heroic but realistic proportions, stylized comic-book face (not photorealistic).

Background: 1950s lithograph-style ballpark with a gray-blue sky, cream clouds, grandstands, light towers, a red-clay infield and muted green grass, with fine halftone texture. Any scoreboard or sign must be completely blank panels with no letters, numbers or symbols.

Composition: landscape 5:4. Player large in the frame, centered and slightly low, with a little sky above his head. Keep the top-right corner as plain sky, because a number will be placed there. Keep important details out of the bottom 10%, because a name banner will cover it. Full-bleed: the illustration fills the whole canvas to every edge, with no border, margin or frame.

Absolutely NO text anywhere: no letters, no words, no team names or wordmarks, no logos on the cap, glove, jersey or background signs, no scoreboard text, no sound effects, no signature, no watermark, no card frame or border. The only characters allowed are the jersey number 59.
```

## 25. Luke Keaschall（MIN 2B，#15，B/T R/R）

- 動作：揮完棒的背影（從捕手方向看）
- 存成：`art/luke-keaschall/gemini-01.png`（或 `.jpeg`）

```
Image 1 is a STYLE SWATCH: four detail crops from our card series. Use it ONLY for the art style: ink line work, solid black shadows, Ben-Day halftone dots and the vintage ballpark background style. Do NOT reproduce the 2x2 grid and do not copy any player from it. Make ONE single full illustration.

Image 2 is a real photo of Luke Keaschall. Use it ONLY for his likeness: face shape, skin tone, hair and facial hair. Copy his facial hair exactly as in the photo: if he is clean-shaven there, draw him clean-shaven; do not add a mustache or beard he does not have. Redraw him completely in the comic style of Image 1. Do not copy the photo's pose, background, cap, or any logos or letters in it.

Subject: a vintage American comic-book illustration of MLB second baseman Luke Keaschall, a RIGHT-handed batter (he bats from the right-handed batter's box on the third-base side of home plate, left shoulder toward the pitcher), shown just after contact, his body fully rotated and the ball flying away toward the outfield. He is 6'0" and 190 lb: average height, strong and athletic.

Camera: seen from behind him (from the catcher's position), so his back and jersey number 15 are visible; from this view he stands to the LEFT of home plate.

Uniform: navy jersey with red trim, jersey number 15 in white with a red outline, plain white pants with navy piping, navy socks, black batting gloves, plain navy (#002B5C) batting helmet with NO logo; use the exact team colors (navy (#002B5C) and red (#D31145)), bright and saturated. Only the background uses the muted vintage palette; do not darken or fade the uniform colors.

Style: bold black ink outlines with varied line weight; large solid black shadows under the helmet brim, on the neck, under the arms and in the jersey folds; clear Ben-Day halftone dots in the midtones; a few crisp black curved speed lines around the motion. Heroic but realistic proportions, stylized comic-book face (not photorealistic).

Background: 1950s lithograph-style ballpark with a gray-blue sky, cream clouds, grandstands, light towers, a red-clay infield and muted green grass, with fine halftone texture. Any scoreboard or sign must be completely blank panels with no letters, numbers or symbols.

Composition: landscape 5:4. Player large in the frame, centered and slightly low, with a little sky above his head. Keep the top-right corner as plain sky, because a number will be placed there. Keep important details out of the bottom 10%, because a name banner will cover it. Full-bleed: the illustration fills the whole canvas to every edge, with no border, margin or frame.

Absolutely NO text anywhere: no letters, no words, no team names or wordmarks, no logos on the helmet, jersey or background signs, no scoreboard text, no sound effects, no signature, no watermark, no card frame or border. The only characters allowed are the jersey number 15.
```

## 24. Louis Varland（TOR RP，#77，B/T L/R）

- 動作：出手後的收尾動作
- 存成：`art/louis-varland/gemini-01.png`（或 `.jpeg`）

```
Image 1 is a STYLE SWATCH: four detail crops from our card series. Use it ONLY for the art style: ink line work, solid black shadows, Ben-Day halftone dots and the vintage ballpark background style. Do NOT reproduce the 2x2 grid and do not copy any player from it. Make ONE single full illustration.

Image 2 is a real photo of Louis Varland. Use it ONLY for his likeness: face shape, skin tone, hair and facial hair. Copy his facial hair exactly as in the photo: if he is clean-shaven there, draw him clean-shaven; do not add a mustache or beard he does not have. Redraw him completely in the comic style of Image 1. Do not copy the photo's pose, background, cap, or any logos or letters in it.

Subject: a vintage American comic-book illustration of MLB pitcher Louis Varland, a RIGHT-handed pitcher (throws with his RIGHT hand, glove on his LEFT hand), shown in the follow-through after release: his right arm sweeping down across his body, his right leg kicking up behind him, the ball streaking toward home plate. He is 6'1" and 205 lb: average height, strong and athletic.

Camera: three-quarter side view from slightly low.

Uniform: royal blue jersey with white and red trim, jersey number 77 in white with a navy outline, plain white pants with royal blue piping, royal blue socks, plain navy (#1D2D5C) baseball cap with NO logo or letter, plain brown leather glove with no logo; use the exact team colors (blue (#134A8E) and navy (#1D2D5C)), bright and saturated. Only the background uses the muted vintage palette; do not darken or fade the uniform colors.

Style: bold black ink outlines with varied line weight; large solid black shadows under the cap brim, on the neck, under the arms and in the jersey folds; clear Ben-Day halftone dots in the midtones; a few crisp black curved speed lines around the motion. Heroic but realistic proportions, stylized comic-book face (not photorealistic).

Background: 1950s lithograph-style ballpark with a gray-blue sky, cream clouds, grandstands, light towers, a red-clay infield and muted green grass, with fine halftone texture. Any scoreboard or sign must be completely blank panels with no letters, numbers or symbols.

Composition: landscape 5:4. Player large in the frame, centered and slightly low, with a little sky above his head. Keep the top-right corner as plain sky, because a number will be placed there. Keep important details out of the bottom 10%, because a name banner will cover it. Full-bleed: the illustration fills the whole canvas to every edge, with no border, margin or frame.

Absolutely NO text anywhere: no letters, no words, no team names or wordmarks, no logos on the cap, glove, jersey or background signs, no scoreboard text, no sound effects, no signature, no watermark, no card frame or border. The only characters allowed are the jersey number 77.
```

## 23. Rafael Devers（SF 1B，#16，B/T L/R）

- 動作：準備揮棒、抬腿（從投手方向看）
- 存成：`art/rafael-devers/gemini-01.png`（或 `.jpeg`）

```
Image 1 is a STYLE SWATCH: four detail crops from our card series. Use it ONLY for the art style: ink line work, solid black shadows, Ben-Day halftone dots and the vintage ballpark background style. Do NOT reproduce the 2x2 grid and do not copy any player from it. Make ONE single full illustration.

Image 2 is a real photo of Rafael Devers. Use it ONLY for his likeness: face shape, skin tone, hair and facial hair. Copy his facial hair exactly as in the photo: if he is clean-shaven there, draw him clean-shaven; do not add a mustache or beard he does not have. Redraw him completely in the comic style of Image 1. Do not copy the photo's pose, background, cap, or any logos or letters in it.

Subject: a vintage American comic-book illustration of MLB first baseman Rafael Devers, a LEFT-handed batter (he bats from the left-handed batter's box on the first-base side of home plate, right shoulder toward the pitcher), shown loading just before the pitch: his right knee lifted in a leg kick, hands cocked back near his left ear, eyes locked on the pitcher. He is 6'0" and 235 lb: average height, big and heavy-set.

Camera: front three-quarter view, as seen from the pitcher's side of the field.

Uniform: orange jersey with black trim, jersey number 16 in white with a black outline, cream pants with black and orange piping, black socks, black batting gloves, plain black (#27251F) batting helmet with NO logo; use the exact team colors (orange (#FD5A1E) and black (#27251F)), bright and saturated. Only the background uses the muted vintage palette; do not darken or fade the uniform colors.

Style: bold black ink outlines with varied line weight; large solid black shadows under the helmet brim, on the neck, under the arms and in the jersey folds; clear Ben-Day halftone dots in the midtones; a few crisp black curved speed lines around the motion. Heroic but realistic proportions, stylized comic-book face (not photorealistic).

Background: 1950s lithograph-style ballpark with a gray-blue sky, cream clouds, grandstands, light towers, a red-clay infield and muted green grass, with fine halftone texture. Any scoreboard or sign must be completely blank panels with no letters, numbers or symbols.

Composition: landscape 5:4. Player large in the frame, centered and slightly low, with a little sky above his head. Keep the top-right corner as plain sky, because a number will be placed there. Keep important details out of the bottom 10%, because a name banner will cover it. Full-bleed: the illustration fills the whole canvas to every edge, with no border, margin or frame.

Absolutely NO text anywhere: no letters, no words, no team names or wordmarks, no logos on the helmet, jersey or background signs, no scoreboard text, no sound effects, no signature, no watermark, no card frame or border. The only characters allowed are the jersey number 16.
```

## 22. Mason Miller（SD RP，#22，B/T R/R）

- 動作：跨步、手臂拉到最後面
- 存成：`art/mason-miller/gemini-01.png`（或 `.jpeg`）

```
Image 1 is a STYLE SWATCH: four detail crops from our card series. Use it ONLY for the art style: ink line work, solid black shadows, Ben-Day halftone dots and the vintage ballpark background style. Do NOT reproduce the 2x2 grid and do not copy any player from it. Make ONE single full illustration.

Image 2 is a real photo of Mason Miller. Use it ONLY for his likeness: face shape, skin tone, hair and facial hair. Copy his facial hair exactly as in the photo: if he is clean-shaven there, draw him clean-shaven; do not add a mustache or beard he does not have. Redraw him completely in the comic style of Image 1. Do not copy the photo's pose, background, cap, or any logos or letters in it.

Subject: a vintage American comic-book illustration of MLB pitcher Mason Miller, a RIGHT-handed pitcher (throws with his RIGHT hand, glove on his LEFT hand), shown in a long stride toward home plate with his right arm cocked back high behind his head holding the ball and his glove arm pointing at the target. He is 6'5" and 200 lb: very tall, lean and athletic.

Camera: side view, wide shot showing the full stride.

Uniform: brown jersey with gold trim, jersey number 22 in white with a gold outline, plain white pants with brown piping, brown socks, plain dark brown (#2F241D) baseball cap with NO logo or letter, plain brown leather glove with no logo; use the exact team colors (dark brown (#2F241D) and gold (#FFC425)), bright and saturated. Only the background uses the muted vintage palette; do not darken or fade the uniform colors.

Style: bold black ink outlines with varied line weight; large solid black shadows under the cap brim, on the neck, under the arms and in the jersey folds; clear Ben-Day halftone dots in the midtones; a few crisp black curved speed lines around the motion. Heroic but realistic proportions, stylized comic-book face (not photorealistic).

Background: 1950s lithograph-style ballpark with a gray-blue sky, cream clouds, grandstands, light towers, a red-clay infield and muted green grass, with fine halftone texture. Any scoreboard or sign must be completely blank panels with no letters, numbers or symbols.

Composition: landscape 5:4. Player large in the frame, centered and slightly low, with a little sky above his head. Keep the top-right corner as plain sky, because a number will be placed there. Keep important details out of the bottom 10%, because a name banner will cover it. Full-bleed: the illustration fills the whole canvas to every edge, with no border, margin or frame.

Absolutely NO text anywhere: no letters, no words, no team names or wordmarks, no logos on the cap, glove, jersey or background signs, no scoreboard text, no sound effects, no signature, no watermark, no card frame or border. The only characters allowed are the jersey number 22.
```

## 21. Carter Jensen（KC C，#22，B/T L/R）

- 動作：全壘打甩棒、看球飛出去
- 存成：`art/carter-jensen/gemini-01.png`（或 `.jpeg`）

```
Image 1 is a STYLE SWATCH: four detail crops from our card series. Use it ONLY for the art style: ink line work, solid black shadows, Ben-Day halftone dots and the vintage ballpark background style. Do NOT reproduce the 2x2 grid and do not copy any player from it. Make ONE single full illustration.

Image 2 is a real photo of Carter Jensen. Use it ONLY for his likeness: face shape, skin tone, hair and facial hair. Copy his facial hair exactly as in the photo: if he is clean-shaven there, draw him clean-shaven; do not add a mustache or beard he does not have. Redraw him completely in the comic style of Image 1. Do not copy the photo's pose, background, cap, or any logos or letters in it.

Subject: a vintage American comic-book illustration of MLB catcher Carter Jensen, a LEFT-handed batter (he bats from the left-handed batter's box on the first-base side of home plate, right shoulder toward the pitcher), shown just after crushing a home run: the bat flipped away and spinning in the air beside him, standing tall and watching the ball soar high into the upper-left sky. He is 6'0" and 210 lb: average height, powerful and thick-set.

Camera: front three-quarter view, medium-wide shot.

Uniform: powder blue jersey with royal blue trim, jersey number 22 in white with a tan outline, plain white pants with royal blue piping, royal blue socks, black batting gloves, plain blue (#004687) batting helmet with NO logo; use the exact team colors (blue (#004687) and tan (#BD9B60)), bright and saturated. Only the background uses the muted vintage palette; do not darken or fade the uniform colors.

Style: bold black ink outlines with varied line weight; large solid black shadows under the helmet brim, on the neck, under the arms and in the jersey folds; clear Ben-Day halftone dots in the midtones; a few crisp black curved speed lines around the motion. Heroic but realistic proportions, stylized comic-book face (not photorealistic).

Background: 1950s lithograph-style ballpark with a gray-blue sky, cream clouds, grandstands, light towers, a red-clay infield and muted green grass, with fine halftone texture. Any scoreboard or sign must be completely blank panels with no letters, numbers or symbols.

Composition: landscape 5:4. Player large in the frame, centered and slightly low, with a little sky above his head. Keep the top-right corner as plain sky, because a number will be placed there. Keep important details out of the bottom 10%, because a name banner will cover it. Full-bleed: the illustration fills the whole canvas to every edge, with no border, margin or frame.

Absolutely NO text anywhere: no letters, no words, no team names or wordmarks, no logos on the helmet, jersey or background signs, no scoreboard text, no sound effects, no signature, no watermark, no card frame or border. The only characters allowed are the jersey number 22.
```

## 20. Carson Benge（NYM RF，#3，B/T L/R）

- 動作：揮棒中、仰角英雄視角
- 存成：`art/carson-benge/gemini-01.png`（或 `.jpeg`）

```
Image 1 is a STYLE SWATCH: four detail crops from our card series. Use it ONLY for the art style: ink line work, solid black shadows, Ben-Day halftone dots and the vintage ballpark background style. Do NOT reproduce the 2x2 grid and do not copy any player from it. Make ONE single full illustration.

Image 2 is a real photo of Carson Benge. Use it ONLY for his likeness: face shape, skin tone, hair and facial hair. Copy his facial hair exactly as in the photo: if he is clean-shaven there, draw him clean-shaven; do not add a mustache or beard he does not have. Redraw him completely in the comic style of Image 1. Do not copy the photo's pose, background, cap, or any logos or letters in it.

Subject: a vintage American comic-book illustration of MLB outfielder Carson Benge, a LEFT-handed batter (he bats from the left-handed batter's box on the first-base side of home plate, right shoulder toward the pitcher), shown in mid-swing, his hips fully rotated and the bat sweeping through the zone as a curved motion arc. He is 6'1" and 184 lb: average height, lean and athletic.

Camera: dramatic low angle from near the ground looking up at him, front three-quarter, heroic perspective.

Uniform: white home jersey with thin royal blue pinstripes and orange trim, jersey number 3 in white with a orange outline, white pants with thin royal blue pinstripes, royal blue socks, black batting gloves, plain navy (#002D72) batting helmet with NO logo; use the exact team colors (navy (#002D72) and orange (#FF5910)), bright and saturated. Only the background uses the muted vintage palette; do not darken or fade the uniform colors.

Style: bold black ink outlines with varied line weight; large solid black shadows under the helmet brim, on the neck, under the arms and in the jersey folds; clear Ben-Day halftone dots in the midtones; a few crisp black curved speed lines around the motion. Heroic but realistic proportions, stylized comic-book face (not photorealistic).

Background: 1950s lithograph-style ballpark with a gray-blue sky, cream clouds, grandstands, light towers, a red-clay infield and muted green grass, with fine halftone texture. Any scoreboard or sign must be completely blank panels with no letters, numbers or symbols.

Composition: landscape 5:4. Player large in the frame, centered and slightly low, with a little sky above his head. Keep the top-right corner as plain sky, because a number will be placed there. Keep important details out of the bottom 10%, because a name banner will cover it. Full-bleed: the illustration fills the whole canvas to every edge, with no border, margin or frame.

Absolutely NO text anywhere: no letters, no words, no team names or wordmarks, no logos on the helmet, jersey or background signs, no scoreboard text, no sound effects, no signature, no watermark, no card frame or border. The only characters allowed are the jersey number 3.
```

## 19. Ezequiel Duran（TEX 3B，#20，B/T R/R）

- 動作：擊中球的瞬間（正面斜角、略低）
- 存成：`art/ezequiel-duran/gemini-01.png`（或 `.jpeg`）

```
Image 1 is a STYLE SWATCH: four detail crops from our card series. Use it ONLY for the art style: ink line work, solid black shadows, Ben-Day halftone dots and the vintage ballpark background style. Do NOT reproduce the 2x2 grid and do not copy any player from it. Make ONE single full illustration.

Image 2 is a real photo of Ezequiel Duran. Use it ONLY for his likeness: face shape, skin tone, hair and facial hair. Copy his facial hair exactly as in the photo: if he is clean-shaven there, draw him clean-shaven; do not add a mustache or beard he does not have. Redraw him completely in the comic style of Image 1. Do not copy the photo's pose, background, cap, or any logos or letters in it.

Subject: a vintage American comic-book illustration of MLB third baseman Ezequiel Duran, a RIGHT-handed batter (he bats from the right-handed batter's box on the third-base side of home plate, left shoulder toward the pitcher), shown at the exact moment of contact: the bat meets the ball out in front of the plate with a burst of black speed lines around the ball, his left foot planted and his hips turning hard. He is 5'10" and 185 lb: on the shorter side, strong and athletic.

Camera: front three-quarter view from slightly low, so his face and chest are clearly visible.

Uniform: royal blue jersey with red trim, jersey number 20 in white with a red outline, plain white pants with royal blue piping, royal blue socks, black batting gloves, plain navy (#003278) batting helmet with NO logo; use the exact team colors (navy (#003278) and red (#C0111F)), bright and saturated. Only the background uses the muted vintage palette; do not darken or fade the uniform colors.

Style: bold black ink outlines with varied line weight; large solid black shadows under the helmet brim, on the neck, under the arms and in the jersey folds; clear Ben-Day halftone dots in the midtones; a few crisp black curved speed lines around the motion. Heroic but realistic proportions, stylized comic-book face (not photorealistic).

Background: 1950s lithograph-style ballpark with a gray-blue sky, cream clouds, grandstands, light towers, a red-clay infield and muted green grass, with fine halftone texture. Any scoreboard or sign must be completely blank panels with no letters, numbers or symbols.

Composition: landscape 5:4. Player large in the frame, centered and slightly low, with a little sky above his head. Keep the top-right corner as plain sky, because a number will be placed there. Keep important details out of the bottom 10%, because a name banner will cover it. Full-bleed: the illustration fills the whole canvas to every edge, with no border, margin or frame.

Absolutely NO text anywhere: no letters, no words, no team names or wordmarks, no logos on the helmet, jersey or background signs, no scoreboard text, no sound effects, no signature, no watermark, no card frame or border. The only characters allowed are the jersey number 20.
```
