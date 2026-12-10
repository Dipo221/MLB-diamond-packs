# 提示詞：用 Gemini App 手動畫插畫

由 `scripts/gemini_prompts.py` 產生（不要手改，要改就改腳本再重跑）。共 10 位，從卡池最後一位往前排（Antigravity 從前面畫，兩邊不會撞到）。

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

## 37. Munetaka Murakami（CWS 1B，#5，B/T L/R）

- 動作：揮棒中、仰角英雄視角
- 第 2 張照片：`art/_reference/photos/munetaka-murakami.jpg`
- 存成：`art/munetaka-murakami/gemini-01.png`（或 `.jpeg`／`.webp`）

```
Image 1 is a STYLE SWATCH: four detail crops from our card series. Use it ONLY for the art style: ink line work, solid black shadows, Ben-Day halftone dots and the vintage ballpark background style. Do NOT reproduce the 2x2 grid and do not copy any player from it. Make ONE single full illustration.

Image 2 is a real photo of Munetaka Murakami. Use it ONLY for his likeness: face shape, skin tone, hair and facial hair. Copy his facial hair exactly as in the photo: if he is clean-shaven there, draw him clean-shaven; do not add a mustache or beard he does not have. Redraw him completely in the comic style of Image 1. Do not copy the photo's pose, background, cap, or any logos or letters in it.

Subject: a vintage American comic-book illustration of MLB first baseman Munetaka Murakami, a LEFT-handed batter (he bats from the left-handed batter's box on the first-base side of home plate, right shoulder toward the pitcher; on the bat his LEFT hand is the top hand, nearer the barrel, and his RIGHT hand is the bottom hand at the knob; this is the MIRROR IMAGE of a typical right-handed swing, do not draw a right-handed batter), shown in mid-swing, his hips fully rotated and the bat sweeping through the zone as a curved motion arc. He is 6'2" and 213 lb: tall, strong and athletic.

Camera: dramatic low angle from near the ground looking up at him, front three-quarter, heroic perspective.

Uniform: black jersey with silver and white trim (NOT a white or pinstriped jersey), jersey number 5 in white with a silver outline, white pants with thin black pinstripes, black socks, black batting gloves, plain black (#27251F) batting helmet with NO logo; use the exact team colors (black (#27251F) and silver (#C4CED4)), bright and saturated. Only the background uses the muted vintage palette; do not darken or fade the uniform colors.

Style: bold black ink outlines with varied line weight; large solid black shadows under the helmet brim, on the neck, under the arms and in the jersey folds; clear Ben-Day halftone dots in the midtones; a few crisp black curved speed lines around the motion. Heroic but realistic proportions, stylized comic-book face (not photorealistic).

Background: 1950s lithograph-style ballpark with a gray-blue sky, cream clouds, grandstands, light towers, a red-clay infield and muted green grass, with fine halftone texture. Any scoreboard or sign must be completely blank panels with no letters, numbers or symbols.

Composition: landscape 5:4. Player large in the frame, centered and slightly low, with a little sky above his head. Keep the top-right corner as plain sky, because a number will be placed there. Keep important details out of the bottom 10%, because a name banner will cover it. Full-bleed: the illustration fills the whole canvas to every edge, with no border, margin or frame.

Absolutely NO text anywhere: no letters, no words, no team names or wordmarks, no logos on the helmet, jersey or background signs, no scoreboard text, no sound effects, no signature, no watermark, no card frame or border. The only characters allowed are the jersey number 5.
```

## 36. Logan Gilbert（SEA SP，#36，B/T R/R）

- 動作：出手後的收尾動作
- 第 2 張照片：`art/_reference/photos/logan-gilbert.jpg`
- 存成：`art/logan-gilbert/gemini-01.png`（或 `.jpeg`／`.webp`）

```
Image 1 is a STYLE SWATCH: four detail crops from our card series. Use it ONLY for the art style: ink line work, solid black shadows, Ben-Day halftone dots and the vintage ballpark background style. Do NOT reproduce the 2x2 grid and do not copy any player from it. Make ONE single full illustration.

Image 2 is a real photo of Logan Gilbert. Use it ONLY for his likeness: face shape, skin tone, hair and facial hair. Copy his facial hair exactly as in the photo: if he is clean-shaven there, draw him clean-shaven; do not add a mustache or beard he does not have. Redraw him completely in the comic style of Image 1. Do not copy the photo's pose, background, cap, or any logos or letters in it.

Subject: a vintage American comic-book illustration of MLB pitcher Logan Gilbert, a RIGHT-handed pitcher (throws with his RIGHT hand, glove on his LEFT hand), shown in the follow-through after release: his right arm sweeping down across his body, his right leg kicking up behind him, the ball streaking toward home plate. He is 6'6" and 215 lb: very tall, lean and athletic.

Camera: three-quarter side view from slightly low.

Uniform: teal (Northwest green) jersey with navy trim, jersey number 36 in white with a dark green outline, plain white pants with navy piping, navy socks, plain navy (#0C2C56) baseball cap with NO logo or letter, plain brown leather glove with no logo; use the exact team colors (navy (#0C2C56) and dark green (#005C5C)), bright and saturated. Only the background uses the muted vintage palette; do not darken or fade the uniform colors.

Style: bold black ink outlines with varied line weight; large solid black shadows under the cap brim, on the neck, under the arms and in the jersey folds; clear Ben-Day halftone dots in the midtones; a few crisp black curved speed lines around the motion. Heroic but realistic proportions, stylized comic-book face (not photorealistic).

Background: 1950s lithograph-style ballpark with a gray-blue sky, cream clouds, grandstands, light towers, a red-clay infield and muted green grass, with fine halftone texture. Any scoreboard or sign must be completely blank panels with no letters, numbers or symbols.

Composition: landscape 5:4. Player large in the frame, centered and slightly low, with a little sky above his head. Keep the top-right corner as plain sky, because a number will be placed there. Keep important details out of the bottom 10%, because a name banner will cover it. Full-bleed: the illustration fills the whole canvas to every edge, with no border, margin or frame.

Absolutely NO text anywhere: no letters, no words, no team names or wordmarks, no logos on the cap, glove, jersey or background signs, no scoreboard text, no sound effects, no signature, no watermark, no card frame or border. The only characters allowed are the jersey number 36.
```

## 35. Bryan Reynolds（PIT LF，#10，B/T S/R）

- 動作：揮棒中、仰角英雄視角
- 第 2 張照片：`art/_reference/photos/bryan-reynolds.jpg`
- 存成：`art/bryan-reynolds/gemini-01.png`（或 `.jpeg`／`.webp`）

```
Image 1 is a STYLE SWATCH: four detail crops from our card series. Use it ONLY for the art style: ink line work, solid black shadows, Ben-Day halftone dots and the vintage ballpark background style. Do NOT reproduce the 2x2 grid and do not copy any player from it. Make ONE single full illustration.

Image 2 is a real photo of Bryan Reynolds. Use it ONLY for his likeness: face shape, skin tone, hair and facial hair. Copy his facial hair exactly as in the photo: if he is clean-shaven there, draw him clean-shaven; do not add a mustache or beard he does not have. Redraw him completely in the comic style of Image 1. Do not copy the photo's pose, background, cap, or any logos or letters in it.

Subject: a vintage American comic-book illustration of MLB outfielder Bryan Reynolds, a RIGHT-handed batter (a switch-hitter, shown batting right-handed) (he bats from the right-handed batter's box on the third-base side of home plate, left shoulder toward the pitcher; on the bat his RIGHT hand is the top hand, nearer the barrel, and his LEFT hand is the bottom hand at the knob), shown in mid-swing, his hips fully rotated and the bat sweeping through the zone as a curved motion arc. He is 6'2" and 210 lb: tall, strong and athletic.

Camera: dramatic low angle from near the ground looking up at him, front three-quarter, heroic perspective.

Uniform: black jersey with gold trim, jersey number 10 in white with a gold outline, plain white pants with black and gold piping, black socks, black batting gloves, plain black (#27251F) batting helmet with NO logo; use the exact team colors (black (#27251F) and gold (#FDB827)), bright and saturated. Only the background uses the muted vintage palette; do not darken or fade the uniform colors.

Style: bold black ink outlines with varied line weight; large solid black shadows under the helmet brim, on the neck, under the arms and in the jersey folds; clear Ben-Day halftone dots in the midtones; a few crisp black curved speed lines around the motion. Heroic but realistic proportions, stylized comic-book face (not photorealistic).

Background: 1950s lithograph-style ballpark with a gray-blue sky, cream clouds, grandstands, light towers, a red-clay infield and muted green grass, with fine halftone texture. Any scoreboard or sign must be completely blank panels with no letters, numbers or symbols.

Composition: landscape 5:4. Player large in the frame, centered and slightly low, with a little sky above his head. Keep the top-right corner as plain sky, because a number will be placed there. Keep important details out of the bottom 10%, because a name banner will cover it. Full-bleed: the illustration fills the whole canvas to every edge, with no border, margin or frame.

Absolutely NO text anywhere: no letters, no words, no team names or wordmarks, no logos on the helmet, jersey or background signs, no scoreboard text, no sound effects, no signature, no watermark, no card frame or border. The only characters allowed are the jersey number 10.
```

## 34. Nick Martinez（TB SP，#28，B/T L/R）

- 動作：跨步、手臂拉到最後面
- 第 2 張照片：`art/_reference/photos/nick-martinez.jpg`
- 存成：`art/nick-martinez/gemini-01.png`（或 `.jpeg`／`.webp`）

```
Image 1 is a STYLE SWATCH: four detail crops from our card series. Use it ONLY for the art style: ink line work, solid black shadows, Ben-Day halftone dots and the vintage ballpark background style. Do NOT reproduce the 2x2 grid and do not copy any player from it. Make ONE single full illustration.

Image 2 is a real photo of Nick Martinez. Use it ONLY for his likeness: face shape, skin tone, hair and facial hair. Copy his facial hair exactly as in the photo: if he is clean-shaven there, draw him clean-shaven; do not add a mustache or beard he does not have. Redraw him completely in the comic style of Image 1. Do not copy the photo's pose, background, cap, or any logos or letters in it.

Subject: a vintage American comic-book illustration of MLB pitcher Nick Martinez, a RIGHT-handed pitcher (throws with his RIGHT hand, glove on his LEFT hand), shown in a long stride toward home plate with his right arm cocked back high behind his head holding the ball and his glove arm pointing at the target; his left foot is the one striding forward and planted in front, his right foot pushing off the rubber behind him. He is 6'1" and 200 lb: average height, strong and athletic.

Camera: side view, wide shot showing the full stride.

Uniform: navy jersey with light blue trim, jersey number 28 in white with a light blue outline, plain white pants with navy piping, navy socks, plain navy (#092C5C) baseball cap with NO logo or letter, plain brown leather glove with no logo; use the exact team colors (navy (#092C5C) and light blue (#8FBCE6)), bright and saturated. Only the background uses the muted vintage palette; do not darken or fade the uniform colors.

Style: bold black ink outlines with varied line weight; large solid black shadows under the cap brim, on the neck, under the arms and in the jersey folds; clear Ben-Day halftone dots in the midtones; a few crisp black curved speed lines around the motion. Heroic but realistic proportions, stylized comic-book face (not photorealistic).

Background: 1950s lithograph-style ballpark with a gray-blue sky, cream clouds, grandstands, light towers, a red-clay infield and muted green grass, with fine halftone texture. Any scoreboard or sign must be completely blank panels with no letters, numbers or symbols.

Composition: landscape 5:4. Player large in the frame, centered and slightly low, with a little sky above his head. Keep the top-right corner as plain sky, because a number will be placed there. Keep important details out of the bottom 10%, because a name banner will cover it. Full-bleed: the illustration fills the whole canvas to every edge, with no border, margin or frame.

Absolutely NO text anywhere: no letters, no words, no team names or wordmarks, no logos on the cap, glove, jersey or background signs, no scoreboard text, no sound effects, no signature, no watermark, no card frame or border. The only characters allowed are the jersey number 28.
```

## 33. Liam Hicks（TB C，#34，B/T L/R）

- 動作：揮棒中、仰角英雄視角
- 第 2 張照片：`art/_reference/photos/liam-hicks.jpg`
- 存成：`art/liam-hicks/gemini-01.png`（或 `.jpeg`／`.webp`）

```
Image 1 is a STYLE SWATCH: four detail crops from our card series. Use it ONLY for the art style: ink line work, solid black shadows, Ben-Day halftone dots and the vintage ballpark background style. Do NOT reproduce the 2x2 grid and do not copy any player from it. Make ONE single full illustration.

Image 2 is a real photo of Liam Hicks. Use it ONLY for his likeness: face shape, skin tone, hair and facial hair. Copy his facial hair exactly as in the photo: if he is clean-shaven there, draw him clean-shaven; do not add a mustache or beard he does not have. Redraw him completely in the comic style of Image 1. Do not copy the photo's pose, background, cap, or any logos or letters in it.

Subject: a vintage American comic-book illustration of MLB catcher Liam Hicks, a LEFT-handed batter (he bats from the left-handed batter's box on the first-base side of home plate, right shoulder toward the pitcher; on the bat his LEFT hand is the top hand, nearer the barrel, and his RIGHT hand is the bottom hand at the knob; this is the MIRROR IMAGE of a typical right-handed swing, do not draw a right-handed batter), shown in mid-swing, his hips fully rotated and the bat sweeping through the zone as a curved motion arc. He is 5'9" and 185 lb: on the shorter side, strong and athletic.

Camera: dramatic low angle from near the ground looking up at him, front three-quarter, heroic perspective.

Uniform: navy jersey with light blue trim, jersey number 34 in white with a light blue outline, plain white pants with navy piping, navy socks, black batting gloves, plain navy (#092C5C) batting helmet with NO logo; use the exact team colors (navy (#092C5C) and light blue (#8FBCE6)), bright and saturated. Only the background uses the muted vintage palette; do not darken or fade the uniform colors.

Style: bold black ink outlines with varied line weight; large solid black shadows under the helmet brim, on the neck, under the arms and in the jersey folds; clear Ben-Day halftone dots in the midtones; a few crisp black curved speed lines around the motion. Heroic but realistic proportions, stylized comic-book face (not photorealistic).

Background: 1950s lithograph-style ballpark with a gray-blue sky, cream clouds, grandstands, light towers, a red-clay infield and muted green grass, with fine halftone texture. Any scoreboard or sign must be completely blank panels with no letters, numbers or symbols.

Composition: landscape 5:4. Player large in the frame, centered and slightly low, with a little sky above his head. Keep the top-right corner as plain sky, because a number will be placed there. Keep important details out of the bottom 10%, because a name banner will cover it. Full-bleed: the illustration fills the whole canvas to every edge, with no border, margin or frame.

Absolutely NO text anywhere: no letters, no words, no team names or wordmarks, no logos on the helmet, jersey or background signs, no scoreboard text, no sound effects, no signature, no watermark, no card frame or border. The only characters allowed are the jersey number 34.
```

## 32. Kazuma Okamoto（TOR 3B，#7，B/T R/R）

- 動作：擊中球的瞬間（正面斜角、略低）
- 第 2 張照片：`art/_reference/photos/kazuma-okamoto.jpg`
- 存成：`art/kazuma-okamoto/gemini-01.png`（或 `.jpeg`／`.webp`）

```
Image 1 is a STYLE SWATCH: four detail crops from our card series. Use it ONLY for the art style: ink line work, solid black shadows, Ben-Day halftone dots and the vintage ballpark background style. Do NOT reproduce the 2x2 grid and do not copy any player from it. Make ONE single full illustration.

Image 2 is a real photo of Kazuma Okamoto. Use it ONLY for his likeness: face shape, skin tone, hair and facial hair. Copy his facial hair exactly as in the photo: if he is clean-shaven there, draw him clean-shaven; do not add a mustache or beard he does not have. Redraw him completely in the comic style of Image 1. Do not copy the photo's pose, background, cap, or any logos or letters in it.

Subject: a vintage American comic-book illustration of MLB third baseman Kazuma Okamoto, a RIGHT-handed batter (he bats from the right-handed batter's box on the third-base side of home plate, left shoulder toward the pitcher; on the bat his RIGHT hand is the top hand, nearer the barrel, and his LEFT hand is the bottom hand at the knob), shown just after contact: the ball has just left the END of the bat (the thick barrel, never the middle of the bat) and is flying away in the direction of the swing, with black speed lines trailing back toward the barrel; the bat is out in front of the plate, his left foot planted and his hips turning hard. He is 6'1" and 220 lb: average height, powerful and thick-set.

Camera: front three-quarter view from slightly low, so his face and chest are clearly visible.

Uniform: royal blue jersey with white and red trim, jersey number 7 in white with a navy outline, plain white pants with royal blue piping, royal blue socks, black batting gloves, plain navy (#1D2D5C) batting helmet with NO logo; use the exact team colors (blue (#134A8E) and navy (#1D2D5C)), bright and saturated. Only the background uses the muted vintage palette; do not darken or fade the uniform colors.

Style: bold black ink outlines with varied line weight; large solid black shadows under the helmet brim, on the neck, under the arms and in the jersey folds; clear Ben-Day halftone dots in the midtones; a few crisp black curved speed lines around the motion. Heroic but realistic proportions, stylized comic-book face (not photorealistic).

Background: 1950s lithograph-style ballpark with a gray-blue sky, cream clouds, grandstands, light towers, a red-clay infield and muted green grass, with fine halftone texture. Any scoreboard or sign must be completely blank panels with no letters, numbers or symbols.

Composition: landscape 5:4. Player large in the frame, centered and slightly low, with a little sky above his head. Keep the top-right corner as plain sky, because a number will be placed there. Keep important details out of the bottom 10%, because a name banner will cover it. Full-bleed: the illustration fills the whole canvas to every edge, with no border, margin or frame.

Absolutely NO text anywhere: no letters, no words, no team names or wordmarks, no logos on the helmet, jersey or background signs, no scoreboard text, no sound effects, no signature, no watermark, no card frame or border. The only characters allowed are the jersey number 7.
```

## 31. Jonathan Aranda（TB 1B，#8，B/T L/R）

- 動作：全壘打甩棒、看球飛出去
- 第 2 張照片：`art/_reference/photos/jonathan-aranda.jpg`
- 存成：`art/jonathan-aranda/gemini-01.png`（或 `.jpeg`／`.webp`）

```
Image 1 is a STYLE SWATCH: four detail crops from our card series. Use it ONLY for the art style: ink line work, solid black shadows, Ben-Day halftone dots and the vintage ballpark background style. Do NOT reproduce the 2x2 grid and do not copy any player from it. Make ONE single full illustration.

Image 2 is a real photo of Jonathan Aranda. Use it ONLY for his likeness: face shape, skin tone, hair and facial hair. Copy his facial hair exactly as in the photo: if he is clean-shaven there, draw him clean-shaven; do not add a mustache or beard he does not have. Redraw him completely in the comic style of Image 1. Do not copy the photo's pose, background, cap, or any logos or letters in it.

Subject: a vintage American comic-book illustration of MLB first baseman Jonathan Aranda, a LEFT-handed batter (he bats from the left-handed batter's box on the first-base side of home plate, right shoulder toward the pitcher; on the bat his LEFT hand is the top hand, nearer the barrel, and his RIGHT hand is the bottom hand at the knob; this is the MIRROR IMAGE of a typical right-handed swing, do not draw a right-handed batter), shown just after crushing a home run: the bat flipped away and spinning in the air beside him, standing tall and watching the ball soar high into the upper-left sky. He is 6'0" and 215 lb: average height, powerful and thick-set.

Camera: front three-quarter view, medium-wide shot.

Uniform: navy jersey with light blue trim, jersey number 8 in white with a light blue outline, plain white pants with navy piping, navy socks, black batting gloves, plain navy (#092C5C) batting helmet with NO logo; use the exact team colors (navy (#092C5C) and light blue (#8FBCE6)), bright and saturated. Only the background uses the muted vintage palette; do not darken or fade the uniform colors.

Style: bold black ink outlines with varied line weight; large solid black shadows under the helmet brim, on the neck, under the arms and in the jersey folds; clear Ben-Day halftone dots in the midtones; a few crisp black curved speed lines around the motion. Heroic but realistic proportions, stylized comic-book face (not photorealistic).

Background: 1950s lithograph-style ballpark with a gray-blue sky, cream clouds, grandstands, light towers, a red-clay infield and muted green grass, with fine halftone texture. Any scoreboard or sign must be completely blank panels with no letters, numbers or symbols.

Composition: landscape 5:4. Player large in the frame, centered and slightly low, with a little sky above his head. Keep the top-right corner as plain sky, because a number will be placed there. Keep important details out of the bottom 10%, because a name banner will cover it. Full-bleed: the illustration fills the whole canvas to every edge, with no border, margin or frame.

Absolutely NO text anywhere: no letters, no words, no team names or wordmarks, no logos on the helmet, jersey or background signs, no scoreboard text, no sound effects, no signature, no watermark, no card frame or border. The only characters allowed are the jersey number 8.
```

## 30. Garrett Mitchell（MIL CF，#5，B/T L/R）

- 動作：全壘打甩棒、看球飛出去
- 第 2 張照片：`art/_reference/photos/garrett-mitchell.jpg`
- 存成：`art/garrett-mitchell/gemini-01.png`（或 `.jpeg`／`.webp`）

```
Image 1 is a STYLE SWATCH: four detail crops from our card series. Use it ONLY for the art style: ink line work, solid black shadows, Ben-Day halftone dots and the vintage ballpark background style. Do NOT reproduce the 2x2 grid and do not copy any player from it. Make ONE single full illustration.

Image 2 is a real photo of Garrett Mitchell. Use it ONLY for his likeness: face shape, skin tone, hair and facial hair. Copy his facial hair exactly as in the photo: if he is clean-shaven there, draw him clean-shaven; do not add a mustache or beard he does not have. Redraw him completely in the comic style of Image 1. Do not copy the photo's pose, background, cap, or any logos or letters in it.

Subject: a vintage American comic-book illustration of MLB outfielder Garrett Mitchell, a LEFT-handed batter (he bats from the left-handed batter's box on the first-base side of home plate, right shoulder toward the pitcher; on the bat his LEFT hand is the top hand, nearer the barrel, and his RIGHT hand is the bottom hand at the knob; this is the MIRROR IMAGE of a typical right-handed swing, do not draw a right-handed batter), shown just after crushing a home run: the bat flipped away and spinning in the air beside him, standing tall and watching the ball soar high into the upper-left sky. He is 6'2" and 229 lb: tall, powerful and thick-set.

Camera: front three-quarter view, medium-wide shot.

Uniform: cream home jersey with navy and gold trim, jersey number 5 in white with a gold outline, cream pants with navy piping, navy socks, black batting gloves, plain navy (#12284B) batting helmet with NO logo; use the exact team colors (navy (#12284B) and gold (#FFC52F)), bright and saturated. Only the background uses the muted vintage palette; do not darken or fade the uniform colors.

Style: bold black ink outlines with varied line weight; large solid black shadows under the helmet brim, on the neck, under the arms and in the jersey folds; clear Ben-Day halftone dots in the midtones; a few crisp black curved speed lines around the motion. Heroic but realistic proportions, stylized comic-book face (not photorealistic).

Background: 1950s lithograph-style ballpark with a gray-blue sky, cream clouds, grandstands, light towers, a red-clay infield and muted green grass, with fine halftone texture. Any scoreboard or sign must be completely blank panels with no letters, numbers or symbols.

Composition: landscape 5:4. Player large in the frame, centered and slightly low, with a little sky above his head. Keep the top-right corner as plain sky, because a number will be placed there. Keep important details out of the bottom 10%, because a name banner will cover it. Full-bleed: the illustration fills the whole canvas to every edge, with no border, margin or frame.

Absolutely NO text anywhere: no letters, no words, no team names or wordmarks, no logos on the helmet, jersey or background signs, no scoreboard text, no sound effects, no signature, no watermark, no card frame or border. The only characters allowed are the jersey number 5.
```

## 29. Juan Soto（NYM LF，#22，B/T L/L）

- 動作：準備揮棒、抬腿（從投手方向看）
- 第 2 張照片：`art/_reference/photos/juan-soto.jpg`
- 存成：`art/juan-soto/gemini-01.png`（或 `.jpeg`／`.webp`）

```
Image 1 is a STYLE SWATCH: four detail crops from our card series. Use it ONLY for the art style: ink line work, solid black shadows, Ben-Day halftone dots and the vintage ballpark background style. Do NOT reproduce the 2x2 grid and do not copy any player from it. Make ONE single full illustration.

Image 2 is a real photo of Juan Soto. Use it ONLY for his likeness: face shape, skin tone, hair and facial hair. Copy his facial hair exactly as in the photo: if he is clean-shaven there, draw him clean-shaven; do not add a mustache or beard he does not have. Redraw him completely in the comic style of Image 1. Do not copy the photo's pose, background, cap, or any logos or letters in it.

Subject: a vintage American comic-book illustration of MLB outfielder Juan Soto, a LEFT-handed batter (he bats from the left-handed batter's box on the first-base side of home plate, right shoulder toward the pitcher; on the bat his LEFT hand is the top hand, nearer the barrel, and his RIGHT hand is the bottom hand at the knob; this is the MIRROR IMAGE of a typical right-handed swing, do not draw a right-handed batter), shown loading just before the pitch: his right knee lifted in a leg kick, hands cocked back near his left ear, eyes locked on the pitcher. He is 6'1" and 224 lb: average height, powerful and thick-set.

Camera: front three-quarter view, as seen from the pitcher's side of the field.

Uniform: white home jersey with thin royal blue pinstripes and orange trim, jersey number 22 in navy with a orange outline, white pants with thin royal blue pinstripes, royal blue socks, black batting gloves, plain navy (#002D72) batting helmet with NO logo; use the exact team colors (navy (#002D72) and orange (#FF5910)), bright and saturated. Only the background uses the muted vintage palette; do not darken or fade the uniform colors.

Style: bold black ink outlines with varied line weight; large solid black shadows under the helmet brim, on the neck, under the arms and in the jersey folds; clear Ben-Day halftone dots in the midtones; a few crisp black curved speed lines around the motion. Heroic but realistic proportions, stylized comic-book face (not photorealistic).

Background: 1950s lithograph-style ballpark with a gray-blue sky, cream clouds, grandstands, light towers, a red-clay infield and muted green grass, with fine halftone texture. Any scoreboard or sign must be completely blank panels with no letters, numbers or symbols.

Composition: landscape 5:4. Player large in the frame, centered and slightly low, with a little sky above his head. Keep the top-right corner as plain sky, because a number will be placed there. Keep important details out of the bottom 10%, because a name banner will cover it. Full-bleed: the illustration fills the whole canvas to every edge, with no border, margin or frame.

Absolutely NO text anywhere: no letters, no words, no team names or wordmarks, no logos on the helmet, jersey or background signs, no scoreboard text, no sound effects, no signature, no watermark, no card frame or border. The only characters allowed are the jersey number 22.
```

## 28. Logan Webb（SF SP，#62，B/T R/R）

- 動作：出手瞬間（從本壘後方看）
- 第 2 張照片：`art/_reference/photos/logan-webb.jpg`
- 存成：`art/logan-webb/gemini-01.png`（或 `.jpeg`／`.webp`）

```
Image 1 is a STYLE SWATCH: four detail crops from our card series. Use it ONLY for the art style: ink line work, solid black shadows, Ben-Day halftone dots and the vintage ballpark background style. Do NOT reproduce the 2x2 grid and do not copy any player from it. Make ONE single full illustration.

Image 2 is a real photo of Logan Webb. Use it ONLY for his likeness: face shape, skin tone, hair and facial hair. Copy his facial hair exactly as in the photo: if he is clean-shaven there, draw him clean-shaven; do not add a mustache or beard he does not have. Redraw him completely in the comic style of Image 1. Do not copy the photo's pose, background, cap, or any logos or letters in it.

Subject: a vintage American comic-book illustration of MLB pitcher Logan Webb, a RIGHT-handed pitcher (throws with his RIGHT hand, glove on his LEFT hand), shown at the release point: his right arm whipping forward over the top, the ball just leaving his fingertips, his left foot planted on a long stride, glove tucked against his chest. He is 6'2" and 221 lb: tall, powerful and thick-set.

Camera: front view from behind home plate, looking out at him on the mound, the ball coming toward the viewer.

Uniform: orange jersey with black trim, jersey number 62 in white with a black outline, cream pants with black and orange piping, black socks, plain black (#27251F) baseball cap with NO logo or letter, plain brown leather glove with no logo; use the exact team colors (orange (#FD5A1E) and black (#27251F)), bright and saturated. Only the background uses the muted vintage palette; do not darken or fade the uniform colors.

Style: bold black ink outlines with varied line weight; large solid black shadows under the cap brim, on the neck, under the arms and in the jersey folds; clear Ben-Day halftone dots in the midtones; a few crisp black curved speed lines around the motion. Heroic but realistic proportions, stylized comic-book face (not photorealistic).

Background: 1950s lithograph-style ballpark with a gray-blue sky, cream clouds, grandstands, light towers, a red-clay infield and muted green grass, with fine halftone texture. Any scoreboard or sign must be completely blank panels with no letters, numbers or symbols.

Composition: landscape 5:4. Player large in the frame, centered and slightly low, with a little sky above his head. Keep the top-right corner as plain sky, because a number will be placed there. Keep important details out of the bottom 10%, because a name banner will cover it. Full-bleed: the illustration fills the whole canvas to every edge, with no border, margin or frame.

Absolutely NO text anywhere: no letters, no words, no team names or wordmarks, no logos on the cap, glove, jersey or background signs, no scoreboard text, no sound effects, no signature, no watermark, no card frame or border. The only characters allowed are the jersey number 62.
```
