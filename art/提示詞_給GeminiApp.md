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

## 27. Riley Greene（DET LF，#31，B/T L/L）

- 動作：擊中球的瞬間（正面斜角、略低）
- 第 2 張照片：`art/_reference/photos/riley-greene.jpg`
- 存成：`art/riley-greene/gemini-01.png`（或 `.jpeg`／`.webp`）

```
Image 1 is a STYLE SWATCH: four detail crops from our card series. Use it ONLY for the art style: ink line work, solid black shadows, Ben-Day halftone dots and the vintage ballpark background style. Do NOT reproduce the 2x2 grid and do not copy any player from it. Make ONE single full illustration.

Image 2 is a real photo of Riley Greene. Use it ONLY for his likeness: face shape, skin tone, hair and facial hair. Copy his facial hair exactly as in the photo: if he is clean-shaven there, draw him clean-shaven; do not add a mustache or beard he does not have. Redraw him completely in the comic style of Image 1. Do not copy the photo's pose, background, cap, or any logos or letters in it.

Subject: a vintage American comic-book illustration of MLB outfielder Riley Greene, a LEFT-handed batter (he bats from the left-handed batter's box on the first-base side of home plate, right shoulder toward the pitcher; on the bat his LEFT hand is the top hand, nearer the barrel, and his RIGHT hand is the bottom hand at the knob; this is the MIRROR IMAGE of a typical right-handed swing, do not draw a right-handed batter), shown just after contact: the ball has just left the END of the bat (the thick barrel, never the middle of the bat) and is flying away in the direction of the swing, with black speed lines trailing back toward the barrel; the bat is out in front of the plate, his right foot planted and his hips turning hard. He is 6'2" and 200 lb: tall, strong and athletic.

Camera: front three-quarter view from slightly low, so his face and chest are clearly visible.

Uniform: white home jersey with navy trim, jersey number 31 in navy with a orange outline, plain white pants with navy piping, navy socks, black batting gloves, plain navy (#0C2340) batting helmet with NO logo; use the exact team colors (navy (#0C2340) and orange (#FA4616)), bright and saturated. Only the background uses the muted vintage palette; do not darken or fade the uniform colors.

Style: bold black ink outlines with varied line weight; large solid black shadows under the helmet brim, on the neck, under the arms and in the jersey folds; clear Ben-Day halftone dots in the midtones; a few crisp black curved speed lines around the motion. Heroic but realistic proportions, stylized comic-book face (not photorealistic).

Background: 1950s lithograph-style ballpark with a gray-blue sky, cream clouds, grandstands, light towers, a red-clay infield and muted green grass, with fine halftone texture. Any scoreboard or sign must be completely blank panels with no letters, numbers or symbols.

Composition: landscape 5:4. Player large in the frame, centered and slightly low, with a little sky above his head. Keep the top-right corner as plain sky, because a number will be placed there. Keep important details out of the bottom 10%, because a name banner will cover it. Full-bleed: the illustration fills the whole canvas to every edge, with no border, margin or frame.

Absolutely NO text anywhere: no letters, no words, no team names or wordmarks, no logos on the helmet, jersey or background signs, no scoreboard text, no sound effects, no signature, no watermark, no card frame or border. The only characters allowed are the jersey number 31.
```

## 26. Sean Burke（CWS SP，#59，B/T R/R）

- 動作：抬腿到最高點
- 第 2 張照片：`art/_reference/photos/sean-burke.jpg`
- 存成：`art/sean-burke/gemini-01.png`（或 `.jpeg`／`.webp`）

```
Image 1 is a STYLE SWATCH: four detail crops from our card series. Use it ONLY for the art style: ink line work, solid black shadows, Ben-Day halftone dots and the vintage ballpark background style. Do NOT reproduce the 2x2 grid and do not copy any player from it. Make ONE single full illustration.

Image 2 is a real photo of Sean Burke. Use it ONLY for his likeness: face shape, skin tone, hair and facial hair. Copy his facial hair exactly as in the photo: if he is clean-shaven there, draw him clean-shaven; do not add a mustache or beard he does not have. Redraw him completely in the comic style of Image 1. Do not copy the photo's pose, background, cap, or any logos or letters in it.

Subject: a vintage American comic-book illustration of MLB pitcher Sean Burke, a RIGHT-handed pitcher (throws with his RIGHT hand, glove on his LEFT hand), shown at the top of his windup: his left knee raised high toward his chest, the ball hidden in his glove at chest height, eyes fixed on home plate. He is 6'6" and 240 lb: very tall, strong and athletic.

Camera: front three-quarter view from the third-base side (the side his chest faces during his windup), so his chest, face and raised left knee face the viewer; home plate is off the RIGHT edge of the image, so he looks toward the RIGHT side of the image and will throw toward image-RIGHT, medium shot.

Uniform: black jersey with silver and white trim (NOT a white or pinstriped jersey), jersey number 59 in white with a silver outline, white pants with thin black pinstripes, black socks, plain black (#27251F) baseball cap with NO logo or letter, plain brown leather glove with no logo; use the exact team colors (black (#27251F) and silver (#C4CED4)), bright and saturated. Only the background uses the muted vintage palette; do not darken or fade the uniform colors.

Style: bold black ink outlines with varied line weight; large solid black shadows under the cap brim, on the neck, under the arms and in the jersey folds; clear Ben-Day halftone dots in the midtones; a few crisp black curved speed lines around the motion. Heroic but realistic proportions, stylized comic-book face (not photorealistic).

Background: 1950s lithograph-style ballpark with a gray-blue sky, cream clouds, grandstands, light towers, a red-clay infield and muted green grass, with fine halftone texture. Any scoreboard or sign must be completely blank panels with no letters, numbers or symbols.

Composition: landscape 5:4. Player large in the frame, centered and slightly low, with a little sky above his head. Keep the top-right corner as plain sky, because a number will be placed there. Keep important details out of the bottom 10%, because a name banner will cover it. Full-bleed: the illustration fills the whole canvas to every edge, with no border, margin or frame.

Absolutely NO text anywhere: no letters, no words, no team names or wordmarks, no logos on the cap, glove, jersey or background signs, no scoreboard text, no sound effects, no signature, no watermark, no card frame or border. The only characters allowed are the jersey number 59.
```

## 25. Alec Burleson（STL 1B，#41，B/T L/L）

- 動作：擊中球的瞬間（正面斜角、略低）
- 第 2 張照片：`art/_reference/photos/alec-burleson.jpg`
- 存成：`art/alec-burleson/gemini-01.png`（或 `.jpeg`／`.webp`）

```
Image 1 is a STYLE SWATCH: four detail crops from our card series. Use it ONLY for the art style: ink line work, solid black shadows, Ben-Day halftone dots and the vintage ballpark background style. Do NOT reproduce the 2x2 grid and do not copy any player from it. Make ONE single full illustration.

Image 2 is a real photo of Alec Burleson. Use it ONLY for his likeness: face shape, skin tone, hair and facial hair. Copy his facial hair exactly as in the photo: if he is clean-shaven there, draw him clean-shaven; do not add a mustache or beard he does not have. Redraw him completely in the comic style of Image 1. Do not copy the photo's pose, background, cap, or any logos or letters in it.

Subject: a vintage American comic-book illustration of MLB first baseman Alec Burleson, a LEFT-handed batter (he bats from the left-handed batter's box on the first-base side of home plate, right shoulder toward the pitcher; on the bat his LEFT hand is the top hand, nearer the barrel, and his RIGHT hand is the bottom hand at the knob; this is the MIRROR IMAGE of a typical right-handed swing, do not draw a right-handed batter), shown just after contact: the ball has just left the END of the bat (the thick barrel, never the middle of the bat) and is flying away in the direction of the swing, with black speed lines trailing back toward the barrel; the bat is out in front of the plate, his right foot planted and his hips turning hard. He is 6'0" and 225 lb: average height, powerful and thick-set.

Camera: front three-quarter view from slightly low, so his face and chest are clearly visible.

Uniform: white home jersey with red trim, jersey number 41 in red with a navy outline, plain white pants with red piping, red socks, black batting gloves, plain red (#C41E3A) batting helmet with NO logo; use the exact team colors (red (#C41E3A) and navy (#0C2340)), bright and saturated. Only the background uses the muted vintage palette; do not darken or fade the uniform colors.

Style: bold black ink outlines with varied line weight; large solid black shadows under the helmet brim, on the neck, under the arms and in the jersey folds; clear Ben-Day halftone dots in the midtones; a few crisp black curved speed lines around the motion. Heroic but realistic proportions, stylized comic-book face (not photorealistic).

Background: 1950s lithograph-style ballpark with a gray-blue sky, cream clouds, grandstands, light towers, a red-clay infield and muted green grass, with fine halftone texture. Any scoreboard or sign must be completely blank panels with no letters, numbers or symbols.

Composition: landscape 5:4. Player large in the frame, centered and slightly low, with a little sky above his head. Keep the top-right corner as plain sky, because a number will be placed there. Keep important details out of the bottom 10%, because a name banner will cover it. Full-bleed: the illustration fills the whole canvas to every edge, with no border, margin or frame.

Absolutely NO text anywhere: no letters, no words, no team names or wordmarks, no logos on the helmet, jersey or background signs, no scoreboard text, no sound effects, no signature, no watermark, no card frame or border. The only characters allowed are the jersey number 41.
```

## 24. Josh Jung（TEX 3B，#6，B/T R/R）

- 動作：準備揮棒、抬腿（從投手方向看）
- 第 2 張照片：`art/_reference/photos/josh-jung.jpg`
- 存成：`art/josh-jung/gemini-01.png`（或 `.jpeg`／`.webp`）

```
Image 1 is a STYLE SWATCH: four detail crops from our card series. Use it ONLY for the art style: ink line work, solid black shadows, Ben-Day halftone dots and the vintage ballpark background style. Do NOT reproduce the 2x2 grid and do not copy any player from it. Make ONE single full illustration.

Image 2 is a real photo of Josh Jung. Use it ONLY for his likeness: face shape, skin tone, hair and facial hair. Copy his facial hair exactly as in the photo: if he is clean-shaven there, draw him clean-shaven; do not add a mustache or beard he does not have. Redraw him completely in the comic style of Image 1. Do not copy the photo's pose, background, cap, or any logos or letters in it.

Subject: a vintage American comic-book illustration of MLB third baseman Josh Jung, a RIGHT-handed batter (he bats from the right-handed batter's box on the third-base side of home plate, left shoulder toward the pitcher; on the bat his RIGHT hand is the top hand, nearer the barrel, and his LEFT hand is the bottom hand at the knob), shown loading just before the pitch: his left knee lifted in a leg kick, hands cocked back near his right ear, eyes locked on the pitcher. He is 6'1" and 214 lb: average height, powerful and thick-set.

Camera: front three-quarter view, as seen from the pitcher's side of the field.

Uniform: royal blue jersey with red trim, jersey number 6 in white with a red outline, plain white pants with royal blue piping, royal blue socks, black batting gloves, plain navy (#003278) batting helmet with NO logo; use the exact team colors (navy (#003278) and red (#C0111F)), bright and saturated. Only the background uses the muted vintage palette; do not darken or fade the uniform colors.

Style: bold black ink outlines with varied line weight; large solid black shadows under the helmet brim, on the neck, under the arms and in the jersey folds; clear Ben-Day halftone dots in the midtones; a few crisp black curved speed lines around the motion. Heroic but realistic proportions, stylized comic-book face (not photorealistic).

Background: 1950s lithograph-style ballpark with a gray-blue sky, cream clouds, grandstands, light towers, a red-clay infield and muted green grass, with fine halftone texture. Any scoreboard or sign must be completely blank panels with no letters, numbers or symbols.

Composition: landscape 5:4. Player large in the frame, centered and slightly low, with a little sky above his head. Keep the top-right corner as plain sky, because a number will be placed there. Keep important details out of the bottom 10%, because a name banner will cover it. Full-bleed: the illustration fills the whole canvas to every edge, with no border, margin or frame.

Absolutely NO text anywhere: no letters, no words, no team names or wordmarks, no logos on the helmet, jersey or background signs, no scoreboard text, no sound effects, no signature, no watermark, no card frame or border. The only characters allowed are the jersey number 6.
```

## 23. Eduardo Rodriguez（AZ SP，#57，B/T L/L）

- 動作：出手後的收尾動作
- 第 2 張照片：`art/_reference/photos/eduardo-rodriguez.jpg`
- 存成：`art/eduardo-rodriguez/gemini-01.png`（或 `.jpeg`／`.webp`）

```
Image 1 is a STYLE SWATCH: four detail crops from our card series. Use it ONLY for the art style: ink line work, solid black shadows, Ben-Day halftone dots and the vintage ballpark background style. Do NOT reproduce the 2x2 grid and do not copy any player from it. Make ONE single full illustration.

Image 2 is a real photo of Eduardo Rodriguez. Use it ONLY for his likeness: face shape, skin tone, hair and facial hair. Copy his facial hair exactly as in the photo: if he is clean-shaven there, draw him clean-shaven; do not add a mustache or beard he does not have. Redraw him completely in the comic style of Image 1. Do not copy the photo's pose, background, cap, or any logos or letters in it.

Subject: a vintage American comic-book illustration of MLB pitcher Eduardo Rodriguez, a LEFT-handed pitcher (throws with his LEFT hand, glove on his RIGHT hand), shown in the follow-through after release: his left arm sweeping down across his body, his left leg kicking up behind him, the ball streaking toward home plate. He is 6'2" and 231 lb: tall, powerful and thick-set.

Camera: three-quarter side view from slightly low.

Uniform: Sedona red (brick red) jersey with black trim, jersey number 57 in white with a sand outline, plain white pants with red piping, black socks, plain red (#A71930) baseball cap with NO logo or letter, plain brown leather glove with no logo; use the exact team colors (red (#A71930) and sand (#E3D4AD)), bright and saturated. Only the background uses the muted vintage palette; do not darken or fade the uniform colors.

Style: bold black ink outlines with varied line weight; large solid black shadows under the cap brim, on the neck, under the arms and in the jersey folds; clear Ben-Day halftone dots in the midtones; a few crisp black curved speed lines around the motion. Heroic but realistic proportions, stylized comic-book face (not photorealistic).

Background: 1950s lithograph-style ballpark with a gray-blue sky, cream clouds, grandstands, light towers, a red-clay infield and muted green grass, with fine halftone texture. Any scoreboard or sign must be completely blank panels with no letters, numbers or symbols.

Composition: landscape 5:4. Player large in the frame, centered and slightly low, with a little sky above his head. Keep the top-right corner as plain sky, because a number will be placed there. Keep important details out of the bottom 10%, because a name banner will cover it. Full-bleed: the illustration fills the whole canvas to every edge, with no border, margin or frame.

Absolutely NO text anywhere: no letters, no words, no team names or wordmarks, no logos on the cap, glove, jersey or background signs, no scoreboard text, no sound effects, no signature, no watermark, no card frame or border. The only characters allowed are the jersey number 57.
```

## 22. Drake Baldwin（ATL C，#30，B/T L/R）

- 動作：全壘打甩棒、看球飛出去
- 第 2 張照片：`art/_reference/photos/drake-baldwin.jpg`
- 存成：`art/drake-baldwin/gemini-01.png`（或 `.jpeg`／`.webp`）

```
Image 1 is a STYLE SWATCH: four detail crops from our card series. Use it ONLY for the art style: ink line work, solid black shadows, Ben-Day halftone dots and the vintage ballpark background style. Do NOT reproduce the 2x2 grid and do not copy any player from it. Make ONE single full illustration.

Image 2 is a real photo of Drake Baldwin. Use it ONLY for his likeness: face shape, skin tone, hair and facial hair. Copy his facial hair exactly as in the photo: if he is clean-shaven there, draw him clean-shaven; do not add a mustache or beard he does not have. Redraw him completely in the comic style of Image 1. Do not copy the photo's pose, background, cap, or any logos or letters in it.

Subject: a vintage American comic-book illustration of MLB catcher Drake Baldwin, a LEFT-handed batter (he bats from the left-handed batter's box on the first-base side of home plate, right shoulder toward the pitcher; on the bat his LEFT hand is the top hand, nearer the barrel, and his RIGHT hand is the bottom hand at the knob; this is the MIRROR IMAGE of a typical right-handed swing, do not draw a right-handed batter), shown just after crushing a home run: the bat flipped away and spinning in the air beside him, standing tall and watching the ball soar high into the upper-left sky. He is 6'0" and 225 lb: average height, powerful and thick-set.

Camera: front three-quarter view, medium-wide shot.

Uniform: red jersey with navy trim, jersey number 30 in white with a navy outline, plain white pants with navy piping, navy socks, black batting gloves, plain navy (#13274F) batting helmet with NO logo; use the exact team colors (red (#CE1141) and navy (#13274F)), bright and saturated. Only the background uses the muted vintage palette; do not darken or fade the uniform colors.

Style: bold black ink outlines with varied line weight; large solid black shadows under the helmet brim, on the neck, under the arms and in the jersey folds; clear Ben-Day halftone dots in the midtones; a few crisp black curved speed lines around the motion. Heroic but realistic proportions, stylized comic-book face (not photorealistic).

Background: 1950s lithograph-style ballpark with a gray-blue sky, cream clouds, grandstands, light towers, a red-clay infield and muted green grass, with fine halftone texture. Any scoreboard or sign must be completely blank panels with no letters, numbers or symbols.

Composition: landscape 5:4. Player large in the frame, centered and slightly low, with a little sky above his head. Keep the top-right corner as plain sky, because a number will be placed there. Keep important details out of the bottom 10%, because a name banner will cover it. Full-bleed: the illustration fills the whole canvas to every edge, with no border, margin or frame.

Absolutely NO text anywhere: no letters, no words, no team names or wordmarks, no logos on the helmet, jersey or background signs, no scoreboard text, no sound effects, no signature, no watermark, no card frame or border. The only characters allowed are the jersey number 30.
```

## 21. Oneil Cruz（PIT CF，#15，B/T L/R）

- 動作：全壘打甩棒、看球飛出去
- 第 2 張照片：`art/_reference/photos/oneil-cruz.jpg`
- 存成：`art/oneil-cruz/gemini-01.png`（或 `.jpeg`／`.webp`）

```
Image 1 is a STYLE SWATCH: four detail crops from our card series. Use it ONLY for the art style: ink line work, solid black shadows, Ben-Day halftone dots and the vintage ballpark background style. Do NOT reproduce the 2x2 grid and do not copy any player from it. Make ONE single full illustration.

Image 2 is a real photo of Oneil Cruz. Use it ONLY for his likeness: face shape, skin tone, hair and facial hair. Copy his facial hair exactly as in the photo: if he is clean-shaven there, draw him clean-shaven; do not add a mustache or beard he does not have. Redraw him completely in the comic style of Image 1. Do not copy the photo's pose, background, cap, or any logos or letters in it.

Subject: a vintage American comic-book illustration of MLB outfielder Oneil Cruz, a LEFT-handed batter (he bats from the left-handed batter's box on the first-base side of home plate, right shoulder toward the pitcher; on the bat his LEFT hand is the top hand, nearer the barrel, and his RIGHT hand is the bottom hand at the knob; this is the MIRROR IMAGE of a typical right-handed swing, do not draw a right-handed batter), shown just after crushing a home run: the bat flipped away and spinning in the air beside him, standing tall and watching the ball soar high into the upper-left sky. He is 6'7" and 248 lb: very tall, strong and athletic.

Camera: front three-quarter view, medium-wide shot.

Uniform: black jersey with gold trim, jersey number 15 in white with a gold outline, plain white pants with black and gold piping, black socks, black batting gloves, plain black (#27251F) batting helmet with NO logo; use the exact team colors (black (#27251F) and gold (#FDB827)), bright and saturated. Only the background uses the muted vintage palette; do not darken or fade the uniform colors.

Style: bold black ink outlines with varied line weight; large solid black shadows under the helmet brim, on the neck, under the arms and in the jersey folds; clear Ben-Day halftone dots in the midtones; a few crisp black curved speed lines around the motion. Heroic but realistic proportions, stylized comic-book face (not photorealistic).

Background: 1950s lithograph-style ballpark with a gray-blue sky, cream clouds, grandstands, light towers, a red-clay infield and muted green grass, with fine halftone texture. Any scoreboard or sign must be completely blank panels with no letters, numbers or symbols.

Composition: landscape 5:4. Player large in the frame, centered and slightly low, with a little sky above his head. Keep the top-right corner as plain sky, because a number will be placed there. Keep important details out of the bottom 10%, because a name banner will cover it. Full-bleed: the illustration fills the whole canvas to every edge, with no border, margin or frame.

Absolutely NO text anywhere: no letters, no words, no team names or wordmarks, no logos on the helmet, jersey or background signs, no scoreboard text, no sound effects, no signature, no watermark, no card frame or border. The only characters allowed are the jersey number 15.
```

## 20. Mike Trout（LAA CF，#27，B/T R/R）

- 動作：揮完棒收尾（側面）
- 第 2 張照片：`art/_reference/photos/mike-trout.jpg`
- 存成：`art/mike-trout/gemini-01.png`（或 `.jpeg`／`.webp`）

```
Image 1 is a STYLE SWATCH: four detail crops from our card series. Use it ONLY for the art style: ink line work, solid black shadows, Ben-Day halftone dots and the vintage ballpark background style. Do NOT reproduce the 2x2 grid and do not copy any player from it. Make ONE single full illustration.

Image 2 is a real photo of Mike Trout. Use it ONLY for his likeness: face shape, skin tone, hair and facial hair. Copy his facial hair exactly as in the photo: if he is clean-shaven there, draw him clean-shaven; do not add a mustache or beard he does not have. Redraw him completely in the comic style of Image 1. Do not copy the photo's pose, background, cap, or any logos or letters in it.

Subject: a vintage American comic-book illustration of MLB outfielder Mike Trout, a RIGHT-handed batter (he bats from the right-handed batter's box on the third-base side of home plate, left shoulder toward the pitcher; on the bat his RIGHT hand is the top hand, nearer the barrel, and his LEFT hand is the bottom hand at the knob), shown at the finish of his swing: body fully rotated toward the pitcher, the bat wrapped around behind his left shoulder with both hands still on the handle (right hand on top, left hand below it), the ball flying away toward the outfield. He is 6'1" and 235 lb: average height, big and heavy-set.

Camera: side view from the direction he faces in his batting stance, so his face, chest and both hands on the bat are clearly visible.

Uniform: red jersey with navy trim, jersey number 27 in white with a navy outline, plain white pants with red piping, red socks, black batting gloves, plain red (#BA0021) batting helmet with NO logo; use the exact team colors (red (#BA0021) and navy (#003263)), bright and saturated. Only the background uses the muted vintage palette; do not darken or fade the uniform colors.

Style: bold black ink outlines with varied line weight; large solid black shadows under the helmet brim, on the neck, under the arms and in the jersey folds; clear Ben-Day halftone dots in the midtones; a few crisp black curved speed lines around the motion. Heroic but realistic proportions, stylized comic-book face (not photorealistic).

Background: 1950s lithograph-style ballpark with a gray-blue sky, cream clouds, grandstands, light towers, a red-clay infield and muted green grass, with fine halftone texture. Any scoreboard or sign must be completely blank panels with no letters, numbers or symbols.

Composition: landscape 5:4. Player large in the frame, centered and slightly low, with a little sky above his head. Keep the top-right corner as plain sky, because a number will be placed there. Keep important details out of the bottom 10%, because a name banner will cover it. Full-bleed: the illustration fills the whole canvas to every edge, with no border, margin or frame.

Absolutely NO text anywhere: no letters, no words, no team names or wordmarks, no logos on the helmet, jersey or background signs, no scoreboard text, no sound effects, no signature, no watermark, no card frame or border. The only characters allowed are the jersey number 27.
```

## 19. Shane Baz（BAL SP，#34，B/T R/R）

- 動作：出手後的收尾動作
- 第 2 張照片：`art/_reference/photos/shane-baz.jpg`
- 存成：`art/shane-baz/gemini-01.png`（或 `.jpeg`／`.webp`）

```
Image 1 is a STYLE SWATCH: four detail crops from our card series. Use it ONLY for the art style: ink line work, solid black shadows, Ben-Day halftone dots and the vintage ballpark background style. Do NOT reproduce the 2x2 grid and do not copy any player from it. Make ONE single full illustration.

Image 2 is a real photo of Shane Baz. Use it ONLY for his likeness: face shape, skin tone, hair and facial hair. Copy his facial hair exactly as in the photo: if he is clean-shaven there, draw him clean-shaven; do not add a mustache or beard he does not have. Redraw him completely in the comic style of Image 1. Do not copy the photo's pose, background, cap, or any logos or letters in it.

Subject: a vintage American comic-book illustration of MLB pitcher Shane Baz, a RIGHT-handed pitcher (throws with his RIGHT hand, glove on his LEFT hand), shown in the follow-through after release: his right arm sweeping down across his body, his right leg kicking up behind him, the ball streaking toward home plate. He is 6'3" and 200 lb: tall, lean and athletic.

Camera: three-quarter side view from slightly low.

Uniform: orange jersey with black trim, jersey number 34 in white with a black outline, plain white pants with orange and black piping, black socks, black baseball cap with a plain WHITE front panel and an orange brim with NO logo or letter, plain brown leather glove with no logo; use the exact team colors (orange (#DF4601) and black (#27251F)), bright and saturated. Only the background uses the muted vintage palette; do not darken or fade the uniform colors.

Style: bold black ink outlines with varied line weight; large solid black shadows under the cap brim, on the neck, under the arms and in the jersey folds; clear Ben-Day halftone dots in the midtones; a few crisp black curved speed lines around the motion. Heroic but realistic proportions, stylized comic-book face (not photorealistic).

Background: 1950s lithograph-style ballpark with a gray-blue sky, cream clouds, grandstands, light towers, a red-clay infield and muted green grass, with fine halftone texture. Any scoreboard or sign must be completely blank panels with no letters, numbers or symbols.

Composition: landscape 5:4. Player large in the frame, centered and slightly low, with a little sky above his head. Keep the top-right corner as plain sky, because a number will be placed there. Keep important details out of the bottom 10%, because a name banner will cover it. Full-bleed: the illustration fills the whole canvas to every edge, with no border, margin or frame.

Absolutely NO text anywhere: no letters, no words, no team names or wordmarks, no logos on the cap, glove, jersey or background signs, no scoreboard text, no sound effects, no signature, no watermark, no card frame or border. The only characters allowed are the jersey number 34.
```

## 18. Jeremy Peña（HOU SS，#3，B/T R/R）

- 動作：揮完棒收尾（側面）
- 第 2 張照片：`art/_reference/photos/jeremy-pena.jpg`
- 存成：`art/jeremy-pena/gemini-01.png`（或 `.jpeg`／`.webp`）

```
Image 1 is a STYLE SWATCH: four detail crops from our card series. Use it ONLY for the art style: ink line work, solid black shadows, Ben-Day halftone dots and the vintage ballpark background style. Do NOT reproduce the 2x2 grid and do not copy any player from it. Make ONE single full illustration.

Image 2 is a real photo of Jeremy Peña. Use it ONLY for his likeness: face shape, skin tone, hair and facial hair. Copy his facial hair exactly as in the photo: if he is clean-shaven there, draw him clean-shaven; do not add a mustache or beard he does not have. Redraw him completely in the comic style of Image 1. Do not copy the photo's pose, background, cap, or any logos or letters in it.

Subject: a vintage American comic-book illustration of MLB shortstop Jeremy Peña, a RIGHT-handed batter (he bats from the right-handed batter's box on the third-base side of home plate, left shoulder toward the pitcher; on the bat his RIGHT hand is the top hand, nearer the barrel, and his LEFT hand is the bottom hand at the knob), shown at the finish of his swing: body fully rotated toward the pitcher, the bat wrapped around behind his left shoulder with both hands still on the handle (right hand on top, left hand below it), the ball flying away toward the outfield. He is 6'0" and 202 lb: average height, strong and athletic.

Camera: side view from the direction he faces in his batting stance, so his face, chest and both hands on the bat are clearly visible.

Uniform: orange jersey with navy trim, jersey number 3 in white with a orange outline, plain white pants with navy and orange piping, navy socks, black batting gloves, plain navy (#002D62) batting helmet with NO logo; use the exact team colors (navy (#002D62) and orange (#EB6E1F)), bright and saturated. Only the background uses the muted vintage palette; do not darken or fade the uniform colors.

Style: bold black ink outlines with varied line weight; large solid black shadows under the helmet brim, on the neck, under the arms and in the jersey folds; clear Ben-Day halftone dots in the midtones; a few crisp black curved speed lines around the motion. Heroic but realistic proportions, stylized comic-book face (not photorealistic).

Background: 1950s lithograph-style ballpark with a gray-blue sky, cream clouds, grandstands, light towers, a red-clay infield and muted green grass, with fine halftone texture. Any scoreboard or sign must be completely blank panels with no letters, numbers or symbols.

Composition: landscape 5:4. Player large in the frame, centered and slightly low, with a little sky above his head. Keep the top-right corner as plain sky, because a number will be placed there. Keep important details out of the bottom 10%, because a name banner will cover it. Full-bleed: the illustration fills the whole canvas to every edge, with no border, margin or frame.

Absolutely NO text anywhere: no letters, no words, no team names or wordmarks, no logos on the helmet, jersey or background signs, no scoreboard text, no sound effects, no signature, no watermark, no card frame or border. The only characters allowed are the jersey number 3.
```
