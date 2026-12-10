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

## 45. Zack Gelof（ATH 3B，#20，B/T R/R）

- 動作：擊中球的瞬間（正面斜角、略低）
- 第 2 張照片：`art/_reference/photos/zack-gelof.jpg`
- 存成：`art/zack-gelof/gemini-01.png`（或 `.jpeg`／`.webp`）

```
Image 1 is a STYLE SWATCH: four detail crops from our card series. Use it ONLY for the art style: ink line work, solid black shadows, Ben-Day halftone dots and the vintage ballpark background style. Do NOT reproduce the 2x2 grid and do not copy any player from it. Make ONE single full illustration.

Image 2 is a real photo of Zack Gelof. Use it ONLY for his likeness: face shape, skin tone, hair and facial hair. Copy his facial hair exactly as in the photo: if he is clean-shaven there, draw him clean-shaven; do not add a mustache or beard he does not have. Redraw him completely in the comic style of Image 1. Do not copy the photo's pose, background, cap, or any logos or letters in it.

Subject: a vintage American comic-book illustration of MLB third baseman Zack Gelof, a RIGHT-handed batter (he bats from the right-handed batter's box on the third-base side of home plate, left shoulder toward the pitcher; on the bat his RIGHT hand is the top hand, nearer the barrel, and his LEFT hand is the bottom hand at the knob), shown at the exact moment of contact: the bat meets the ball out in front of the plate with a burst of black speed lines around the ball, his left foot planted and his hips turning hard. He is 6'2" and 205 lb: tall, strong and athletic.

Camera: front three-quarter view from slightly low, so his face and chest are clearly visible.

Uniform: kelly green jersey with gold trim, jersey number 20 in white with a gold outline, plain white pants with green piping, green socks, black batting gloves, plain dark green (#003831) batting helmet with NO logo; use the exact team colors (dark green (#003831) and gold (#EFB21E)), bright and saturated. Only the background uses the muted vintage palette; do not darken or fade the uniform colors.

Style: bold black ink outlines with varied line weight; large solid black shadows under the helmet brim, on the neck, under the arms and in the jersey folds; clear Ben-Day halftone dots in the midtones; a few crisp black curved speed lines around the motion. Heroic but realistic proportions, stylized comic-book face (not photorealistic).

Background: 1950s lithograph-style ballpark with a gray-blue sky, cream clouds, grandstands, light towers, a red-clay infield and muted green grass, with fine halftone texture. Any scoreboard or sign must be completely blank panels with no letters, numbers or symbols.

Composition: landscape 5:4. Player large in the frame, centered and slightly low, with a little sky above his head. Keep the top-right corner as plain sky, because a number will be placed there. Keep important details out of the bottom 10%, because a name banner will cover it. Full-bleed: the illustration fills the whole canvas to every edge, with no border, margin or frame.

Absolutely NO text anywhere: no letters, no words, no team names or wordmarks, no logos on the helmet, jersey or background signs, no scoreboard text, no sound effects, no signature, no watermark, no card frame or border. The only characters allowed are the jersey number 20.
```

## 44. Noah Cameron（KC SP，#65，B/T L/L）

- 動作：抬腿到最高點
- 第 2 張照片：`art/_reference/photos/noah-cameron.jpg`
- 存成：`art/noah-cameron/gemini-01.png`（或 `.jpeg`／`.webp`）

```
Image 1 is a STYLE SWATCH: four detail crops from our card series. Use it ONLY for the art style: ink line work, solid black shadows, Ben-Day halftone dots and the vintage ballpark background style. Do NOT reproduce the 2x2 grid and do not copy any player from it. Make ONE single full illustration.

Image 2 is a real photo of Noah Cameron. Use it ONLY for his likeness: face shape, skin tone, hair and facial hair. Copy his facial hair exactly as in the photo: if he is clean-shaven there, draw him clean-shaven; do not add a mustache or beard he does not have. Redraw him completely in the comic style of Image 1. Do not copy the photo's pose, background, cap, or any logos or letters in it.

Subject: a vintage American comic-book illustration of MLB pitcher Noah Cameron, a LEFT-handed pitcher (throws with his LEFT hand, glove on his RIGHT hand), shown at the top of his windup: his right knee raised high toward his chest, the ball hidden in his glove at chest height, eyes fixed on home plate. He is 6'3" and 220 lb: tall, strong and athletic.

Camera: front three-quarter view from the first-base side (the side his chest faces during his windup), so his chest, face and raised right knee face the viewer; home plate is off the LEFT edge of the image, so he looks toward the LEFT side of the image and will throw toward image-LEFT, medium shot.

Uniform: powder blue jersey with royal blue trim, jersey number 65 in white with a tan outline, plain white pants with royal blue piping, royal blue socks, plain blue (#004687) baseball cap with NO logo or letter, plain brown leather glove with no logo; use the exact team colors (blue (#004687) and tan (#BD9B60)), bright and saturated. Only the background uses the muted vintage palette; do not darken or fade the uniform colors.

Style: bold black ink outlines with varied line weight; large solid black shadows under the cap brim, on the neck, under the arms and in the jersey folds; clear Ben-Day halftone dots in the midtones; a few crisp black curved speed lines around the motion. Heroic but realistic proportions, stylized comic-book face (not photorealistic).

Background: 1950s lithograph-style ballpark with a gray-blue sky, cream clouds, grandstands, light towers, a red-clay infield and muted green grass, with fine halftone texture. Any scoreboard or sign must be completely blank panels with no letters, numbers or symbols.

Composition: landscape 5:4. Player large in the frame, centered and slightly low, with a little sky above his head. Keep the top-right corner as plain sky, because a number will be placed there. Keep important details out of the bottom 10%, because a name banner will cover it. Full-bleed: the illustration fills the whole canvas to every edge, with no border, margin or frame.

Absolutely NO text anywhere: no letters, no words, no team names or wordmarks, no logos on the cap, glove, jersey or background signs, no scoreboard text, no sound effects, no signature, no watermark, no card frame or border. The only characters allowed are the jersey number 65.
```

## 43. Javier Sanoja（MIA 3B，#8，B/T R/R）

- 動作：揮完棒收尾（側面）
- 第 2 張照片：`art/_reference/photos/javier-sanoja.jpg`
- 存成：`art/javier-sanoja/gemini-01.png`（或 `.jpeg`／`.webp`）

```
Image 1 is a STYLE SWATCH: four detail crops from our card series. Use it ONLY for the art style: ink line work, solid black shadows, Ben-Day halftone dots and the vintage ballpark background style. Do NOT reproduce the 2x2 grid and do not copy any player from it. Make ONE single full illustration.

Image 2 is a real photo of Javier Sanoja. Use it ONLY for his likeness: face shape, skin tone, hair and facial hair. Copy his facial hair exactly as in the photo: if he is clean-shaven there, draw him clean-shaven; do not add a mustache or beard he does not have. Redraw him completely in the comic style of Image 1. Do not copy the photo's pose, background, cap, or any logos or letters in it.

Subject: a vintage American comic-book illustration of MLB third baseman Javier Sanoja, a RIGHT-handed batter (he bats from the right-handed batter's box on the third-base side of home plate, left shoulder toward the pitcher; on the bat his RIGHT hand is the top hand, nearer the barrel, and his LEFT hand is the bottom hand at the knob), shown at the finish of his swing: body fully rotated toward the pitcher, the bat wrapped around behind his left shoulder with both hands still on the handle (right hand on top, left hand below it), the ball flying away toward the outfield. He is 5'7" and 150 lb: on the shorter side, lean and athletic.

Camera: side view from the direction he faces in his batting stance, so his face, chest and both hands on the bat are clearly visible.

Uniform: bright Miami blue jersey with black trim, jersey number 8 in white with a red outline, plain white pants with black piping, black socks, black batting gloves, plain black (#111111) batting helmet with NO logo; use the exact team colors (blue (#00A3E0) and red (#EF3340)), bright and saturated. Only the background uses the muted vintage palette; do not darken or fade the uniform colors.

Style: bold black ink outlines with varied line weight; large solid black shadows under the helmet brim, on the neck, under the arms and in the jersey folds; clear Ben-Day halftone dots in the midtones; a few crisp black curved speed lines around the motion. Heroic but realistic proportions, stylized comic-book face (not photorealistic).

Background: 1950s lithograph-style ballpark with a gray-blue sky, cream clouds, grandstands, light towers, a red-clay infield and muted green grass, with fine halftone texture. Any scoreboard or sign must be completely blank panels with no letters, numbers or symbols.

Composition: landscape 5:4. Player large in the frame, centered and slightly low, with a little sky above his head. Keep the top-right corner as plain sky, because a number will be placed there. Keep important details out of the bottom 10%, because a name banner will cover it. Full-bleed: the illustration fills the whole canvas to every edge, with no border, margin or frame.

Absolutely NO text anywhere: no letters, no words, no team names or wordmarks, no logos on the helmet, jersey or background signs, no scoreboard text, no sound effects, no signature, no watermark, no card frame or border. The only characters allowed are the jersey number 8.
```

## 42. Brooks Lee（MIN 3B，#22，B/T S/R）

- 動作：準備揮棒、抬腿（從投手方向看）
- 第 2 張照片：`art/_reference/photos/brooks-lee.jpg`
- 存成：`art/brooks-lee/gemini-01.png`（或 `.jpeg`／`.webp`）

```
Image 1 is a STYLE SWATCH: four detail crops from our card series. Use it ONLY for the art style: ink line work, solid black shadows, Ben-Day halftone dots and the vintage ballpark background style. Do NOT reproduce the 2x2 grid and do not copy any player from it. Make ONE single full illustration.

Image 2 is a real photo of Brooks Lee. Use it ONLY for his likeness: face shape, skin tone, hair and facial hair. Copy his facial hair exactly as in the photo: if he is clean-shaven there, draw him clean-shaven; do not add a mustache or beard he does not have. Redraw him completely in the comic style of Image 1. Do not copy the photo's pose, background, cap, or any logos or letters in it.

Subject: a vintage American comic-book illustration of MLB third baseman Brooks Lee, a RIGHT-handed batter (a switch-hitter, shown batting right-handed) (he bats from the right-handed batter's box on the third-base side of home plate, left shoulder toward the pitcher; on the bat his RIGHT hand is the top hand, nearer the barrel, and his LEFT hand is the bottom hand at the knob), shown loading just before the pitch: his left knee lifted in a leg kick, hands cocked back near his right ear, eyes locked on the pitcher. He is 6'0" and 205 lb: average height, strong and athletic.

Camera: front three-quarter view, as seen from the pitcher's side of the field.

Uniform: gray jersey with thin navy pinstripes and red and navy trim, red belt, jersey number 22 in red with a navy outline, matching gray pants with thin navy pinstripes and a red and navy side stripe, navy socks, black batting gloves, plain navy (#002B5C) batting helmet with NO logo; use the exact team colors (navy (#002B5C) and red (#D31145)), bright and saturated. Only the background uses the muted vintage palette; do not darken or fade the uniform colors.

Style: bold black ink outlines with varied line weight; large solid black shadows under the helmet brim, on the neck, under the arms and in the jersey folds; clear Ben-Day halftone dots in the midtones; a few crisp black curved speed lines around the motion. Heroic but realistic proportions, stylized comic-book face (not photorealistic).

Background: 1950s lithograph-style ballpark with a gray-blue sky, cream clouds, grandstands, light towers, a red-clay infield and muted green grass, with fine halftone texture. Any scoreboard or sign must be completely blank panels with no letters, numbers or symbols.

Composition: landscape 5:4. Player large in the frame, centered and slightly low, with a little sky above his head. Keep the top-right corner as plain sky, because a number will be placed there. Keep important details out of the bottom 10%, because a name banner will cover it. Full-bleed: the illustration fills the whole canvas to every edge, with no border, margin or frame.

Absolutely NO text anywhere: no letters, no words, no team names or wordmarks, no logos on the helmet, jersey or background signs, no scoreboard text, no sound effects, no signature, no watermark, no card frame or border. The only characters allowed are the jersey number 22.
```

## 41. Dominic Canzone（SEA RF，#8，B/T L/R）

- 動作：全壘打甩棒、看球飛出去
- 第 2 張照片：`art/_reference/photos/dominic-canzone.jpg`
- 存成：`art/dominic-canzone/gemini-01.png`（或 `.jpeg`／`.webp`）

```
Image 1 is a STYLE SWATCH: four detail crops from our card series. Use it ONLY for the art style: ink line work, solid black shadows, Ben-Day halftone dots and the vintage ballpark background style. Do NOT reproduce the 2x2 grid and do not copy any player from it. Make ONE single full illustration.

Image 2 is a real photo of Dominic Canzone. Use it ONLY for his likeness: face shape, skin tone, hair and facial hair. Copy his facial hair exactly as in the photo: if he is clean-shaven there, draw him clean-shaven; do not add a mustache or beard he does not have. Redraw him completely in the comic style of Image 1. Do not copy the photo's pose, background, cap, or any logos or letters in it.

Subject: a vintage American comic-book illustration of MLB outfielder Dominic Canzone, a LEFT-handed batter (he bats from the left-handed batter's box on the first-base side of home plate, right shoulder toward the pitcher; on the bat his LEFT hand is the top hand, nearer the barrel, and his RIGHT hand is the bottom hand at the knob; this is the MIRROR IMAGE of a typical right-handed swing, do not draw a right-handed batter), shown just after crushing a home run: the bat flipped away and spinning in the air beside him, standing tall and watching the ball soar high into the upper-left sky. He is 6'0" and 190 lb: average height, strong and athletic.

Camera: front three-quarter view, medium-wide shot.

Uniform: teal (Northwest green) jersey with navy trim, jersey number 8 in white with a dark green outline, plain white pants with navy piping, navy socks, black batting gloves, plain navy (#0C2C56) batting helmet with NO logo; use the exact team colors (navy (#0C2C56) and dark green (#005C5C)), bright and saturated. Only the background uses the muted vintage palette; do not darken or fade the uniform colors.

Style: bold black ink outlines with varied line weight; large solid black shadows under the helmet brim, on the neck, under the arms and in the jersey folds; clear Ben-Day halftone dots in the midtones; a few crisp black curved speed lines around the motion. Heroic but realistic proportions, stylized comic-book face (not photorealistic).

Background: 1950s lithograph-style ballpark with a gray-blue sky, cream clouds, grandstands, light towers, a red-clay infield and muted green grass, with fine halftone texture. Any scoreboard or sign must be completely blank panels with no letters, numbers or symbols.

Composition: landscape 5:4. Player large in the frame, centered and slightly low, with a little sky above his head. Keep the top-right corner as plain sky, because a number will be placed there. Keep important details out of the bottom 10%, because a name banner will cover it. Full-bleed: the illustration fills the whole canvas to every edge, with no border, margin or frame.

Absolutely NO text anywhere: no letters, no words, no team names or wordmarks, no logos on the helmet, jersey or background signs, no scoreboard text, no sound effects, no signature, no watermark, no card frame or border. The only characters allowed are the jersey number 8.
```

## 40. Alejandro Kirk（TOR C，#30，B/T R/R）

- 動作：揮棒中、仰角英雄視角
- 第 2 張照片：`art/_reference/photos/alejandro-kirk.jpg`
- 存成：`art/alejandro-kirk/gemini-01.png`（或 `.jpeg`／`.webp`）

```
Image 1 is a STYLE SWATCH: four detail crops from our card series. Use it ONLY for the art style: ink line work, solid black shadows, Ben-Day halftone dots and the vintage ballpark background style. Do NOT reproduce the 2x2 grid and do not copy any player from it. Make ONE single full illustration.

Image 2 is a real photo of Alejandro Kirk. Use it ONLY for his likeness: face shape, skin tone, hair and facial hair. Copy his facial hair exactly as in the photo: if he is clean-shaven there, draw him clean-shaven; do not add a mustache or beard he does not have. Redraw him completely in the comic style of Image 1. Do not copy the photo's pose, background, cap, or any logos or letters in it.

Subject: a vintage American comic-book illustration of MLB catcher Alejandro Kirk, a RIGHT-handed batter (he bats from the right-handed batter's box on the third-base side of home plate, left shoulder toward the pitcher; on the bat his RIGHT hand is the top hand, nearer the barrel, and his LEFT hand is the bottom hand at the knob), shown in mid-swing, his hips fully rotated and the bat sweeping through the zone as a curved motion arc. He is 5'8" and 245 lb: on the shorter side, big and heavy-set.

Camera: dramatic low angle from near the ground looking up at him, front three-quarter, heroic perspective.

Uniform: royal blue jersey with white and red trim, jersey number 30 in white with a navy outline, plain white pants with royal blue piping, royal blue socks, black batting gloves, plain navy (#1D2D5C) batting helmet with NO logo; use the exact team colors (blue (#134A8E) and navy (#1D2D5C)), bright and saturated. Only the background uses the muted vintage palette; do not darken or fade the uniform colors.

Style: bold black ink outlines with varied line weight; large solid black shadows under the helmet brim, on the neck, under the arms and in the jersey folds; clear Ben-Day halftone dots in the midtones; a few crisp black curved speed lines around the motion. Heroic but realistic proportions, stylized comic-book face (not photorealistic).

Background: 1950s lithograph-style ballpark with a gray-blue sky, cream clouds, grandstands, light towers, a red-clay infield and muted green grass, with fine halftone texture. Any scoreboard or sign must be completely blank panels with no letters, numbers or symbols.

Composition: landscape 5:4. Player large in the frame, centered and slightly low, with a little sky above his head. Keep the top-right corner as plain sky, because a number will be placed there. Keep important details out of the bottom 10%, because a name banner will cover it. Full-bleed: the illustration fills the whole canvas to every edge, with no border, margin or frame.

Absolutely NO text anywhere: no letters, no words, no team names or wordmarks, no logos on the helmet, jersey or background signs, no scoreboard text, no sound effects, no signature, no watermark, no card frame or border. The only characters allowed are the jersey number 30.
```

## 39. Taj Bradley（MIN SP，#26，B/T R/R）

- 動作：出手瞬間（從本壘後方看）
- 第 2 張照片：`art/_reference/photos/taj-bradley.jpg`
- 存成：`art/taj-bradley/gemini-01.png`（或 `.jpeg`／`.webp`）

```
Image 1 is a STYLE SWATCH: four detail crops from our card series. Use it ONLY for the art style: ink line work, solid black shadows, Ben-Day halftone dots and the vintage ballpark background style. Do NOT reproduce the 2x2 grid and do not copy any player from it. Make ONE single full illustration.

Image 2 is a real photo of Taj Bradley. Use it ONLY for his likeness: face shape, skin tone, hair and facial hair. Copy his facial hair exactly as in the photo: if he is clean-shaven there, draw him clean-shaven; do not add a mustache or beard he does not have. Redraw him completely in the comic style of Image 1. Do not copy the photo's pose, background, cap, or any logos or letters in it.

Subject: a vintage American comic-book illustration of MLB pitcher Taj Bradley, a RIGHT-handed pitcher (throws with his RIGHT hand, glove on his LEFT hand), shown at the release point: his right arm whipping forward over the top, the ball just leaving his fingertips, his left foot planted on a long stride, glove tucked against his chest. He is 6'2" and 220 lb: tall, powerful and thick-set.

Camera: front view from behind home plate, looking out at him on the mound, the ball coming toward the viewer.

Uniform: gray jersey with thin navy pinstripes and red and navy trim, red belt, jersey number 26 in red with a navy outline, matching gray pants with thin navy pinstripes and a red and navy side stripe, navy socks, plain navy (#002B5C) baseball cap with NO logo or letter, plain brown leather glove with no logo; use the exact team colors (navy (#002B5C) and red (#D31145)), bright and saturated. Only the background uses the muted vintage palette; do not darken or fade the uniform colors.

Style: bold black ink outlines with varied line weight; large solid black shadows under the cap brim, on the neck, under the arms and in the jersey folds; clear Ben-Day halftone dots in the midtones; a few crisp black curved speed lines around the motion. Heroic but realistic proportions, stylized comic-book face (not photorealistic).

Background: 1950s lithograph-style ballpark with a gray-blue sky, cream clouds, grandstands, light towers, a red-clay infield and muted green grass, with fine halftone texture. Any scoreboard or sign must be completely blank panels with no letters, numbers or symbols.

Composition: landscape 5:4. Player large in the frame, centered and slightly low, with a little sky above his head. Keep the top-right corner as plain sky, because a number will be placed there. Keep important details out of the bottom 10%, because a name banner will cover it. Full-bleed: the illustration fills the whole canvas to every edge, with no border, margin or frame.

Absolutely NO text anywhere: no letters, no words, no team names or wordmarks, no logos on the cap, glove, jersey or background signs, no scoreboard text, no sound effects, no signature, no watermark, no card frame or border. The only characters allowed are the jersey number 26.
```

## 38. Andrés Giménez（TOR SS，#0，B/T L/R）

- 動作：擊中球的瞬間（正面斜角、略低）
- 第 2 張照片：`art/_reference/photos/andres-gimenez.jpg`
- 存成：`art/andres-gimenez/gemini-01.png`（或 `.jpeg`／`.webp`）

```
Image 1 is a STYLE SWATCH: four detail crops from our card series. Use it ONLY for the art style: ink line work, solid black shadows, Ben-Day halftone dots and the vintage ballpark background style. Do NOT reproduce the 2x2 grid and do not copy any player from it. Make ONE single full illustration.

Image 2 is a real photo of Andrés Giménez. Use it ONLY for his likeness: face shape, skin tone, hair and facial hair. Copy his facial hair exactly as in the photo: if he is clean-shaven there, draw him clean-shaven; do not add a mustache or beard he does not have. Redraw him completely in the comic style of Image 1. Do not copy the photo's pose, background, cap, or any logos or letters in it.

Subject: a vintage American comic-book illustration of MLB shortstop Andrés Giménez, a LEFT-handed batter (he bats from the left-handed batter's box on the first-base side of home plate, right shoulder toward the pitcher; on the bat his LEFT hand is the top hand, nearer the barrel, and his RIGHT hand is the bottom hand at the knob; this is the MIRROR IMAGE of a typical right-handed swing, do not draw a right-handed batter), shown at the exact moment of contact: the bat meets the ball out in front of the plate with a burst of black speed lines around the ball, his right foot planted and his hips turning hard. He is 5'11" and 161 lb: average height, slim and wiry.

Camera: front three-quarter view from slightly low, so his face and chest are clearly visible.

Uniform: royal blue jersey with white and red trim, jersey number 0 in white with a navy outline, plain white pants with royal blue piping, royal blue socks, black batting gloves, plain navy (#1D2D5C) batting helmet with NO logo; use the exact team colors (blue (#134A8E) and navy (#1D2D5C)), bright and saturated. Only the background uses the muted vintage palette; do not darken or fade the uniform colors.

Style: bold black ink outlines with varied line weight; large solid black shadows under the helmet brim, on the neck, under the arms and in the jersey folds; clear Ben-Day halftone dots in the midtones; a few crisp black curved speed lines around the motion. Heroic but realistic proportions, stylized comic-book face (not photorealistic).

Background: 1950s lithograph-style ballpark with a gray-blue sky, cream clouds, grandstands, light towers, a red-clay infield and muted green grass, with fine halftone texture. Any scoreboard or sign must be completely blank panels with no letters, numbers or symbols.

Composition: landscape 5:4. Player large in the frame, centered and slightly low, with a little sky above his head. Keep the top-right corner as plain sky, because a number will be placed there. Keep important details out of the bottom 10%, because a name banner will cover it. Full-bleed: the illustration fills the whole canvas to every edge, with no border, margin or frame.

Absolutely NO text anywhere: no letters, no words, no team names or wordmarks, no logos on the helmet, jersey or background signs, no scoreboard text, no sound effects, no signature, no watermark, no card frame or border. The only characters allowed are the jersey number 0.
```

## 37. Munetaka Murakami（CWS 1B，#5，B/T L/R）

- 動作：揮完棒收尾（側面）
- 第 2 張照片：`art/_reference/photos/munetaka-murakami.jpg`
- 存成：`art/munetaka-murakami/gemini-01.png`（或 `.jpeg`／`.webp`）

```
Image 1 is a STYLE SWATCH: four detail crops from our card series. Use it ONLY for the art style: ink line work, solid black shadows, Ben-Day halftone dots and the vintage ballpark background style. Do NOT reproduce the 2x2 grid and do not copy any player from it. Make ONE single full illustration.

Image 2 is a real photo of Munetaka Murakami. Use it ONLY for his likeness: face shape, skin tone, hair and facial hair. Copy his facial hair exactly as in the photo: if he is clean-shaven there, draw him clean-shaven; do not add a mustache or beard he does not have. Redraw him completely in the comic style of Image 1. Do not copy the photo's pose, background, cap, or any logos or letters in it.

Subject: a vintage American comic-book illustration of MLB first baseman Munetaka Murakami, a LEFT-handed batter (he bats from the left-handed batter's box on the first-base side of home plate, right shoulder toward the pitcher; on the bat his LEFT hand is the top hand, nearer the barrel, and his RIGHT hand is the bottom hand at the knob; this is the MIRROR IMAGE of a typical right-handed swing, do not draw a right-handed batter), shown at the finish of his swing: body fully rotated toward the pitcher, the bat wrapped around behind his right shoulder with both hands still on the handle (left hand on top, right hand below it), the ball flying away toward the outfield. He is 6'2" and 213 lb: tall, strong and athletic.

Camera: side view from the direction he faces in his batting stance, so his face, chest and both hands on the bat are clearly visible.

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
