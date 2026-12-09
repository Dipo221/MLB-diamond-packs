# 球場插畫（全壘打大賽的背景）

- `stadium-night.jpg`：遊戲用的圖（1584×672），由 Gemini API（Nano Banana 2.1，21:9、1K）畫的原圖轉成 jpg。原圖 `_api-stadium-1.png` 不上傳。
- 參考圖：`art/_reference/style-swatch.png`（跟卡片同一種漫畫畫風）。
- 程式裡用到的位置（原圖像素）寫在 `js/derbyplay.js` 的 `STADIUM`：外野牆下緣 606、警戒區下緣 618、大螢幕外框上緣 104、
  螢幕 (617,114)–(966,277)、看台 255–492。換圖的話這些數字要重新量。

## 提示詞

```
Image 1 is a STYLE SWATCH: four detail crops from our baseball card series. Use it ONLY for the art style: bold black ink outlines, flat clean color fills, solid black shadows, Ben-Day halftone dots, and the vintage lithograph ballpark look. Do NOT reproduce the 2x2 grid. Make ONE single wide illustration.

Subject: a wide panoramic BACKGROUND for a home run derby video game. The camera stands behind home plate and looks straight out at the outfield, at NIGHT under the stadium lights. Nobody is on the field.

Composition (very important, this image is cropped and layered in a game):
- The outfield wall runs perfectly straight and level across the ENTIRE width, from the left edge to the right edge, with no curve. It is a dark green padded wall with a thin yellow line along its top. The top of the wall is at about 74% of the image height and the bottom of the wall at about 86%.
- Below the wall: a thin strip of reddish-brown warning-track dirt, then dark green outfield grass at the very bottom edge.
- Above the wall: big outfield bleachers that fill the whole width, two decks, packed with a cheering crowd drawn as simplified small heads and shoulders in muted mixed colors with halftone dots, brightly lit from above.
- In the exact horizontal center, rising above the bleachers: one large rectangular video scoreboard with a completely BLANK, solid dark navy screen and a simple frame. The screen must be empty.
- Top of the image: deep navy-blue night sky with a few small stars and light halftone dots. Two tall steel light towers, one near the left edge and one near the right edge, with glowing banks of white lights and soft beams of light.
- Keep the left and right thirds similar to the center so the image can be cropped anywhere.

Style: vintage American comic-book illustration, bold clean black outlines, smooth flat bright color fills, halftone dots only lightly in the sky, the crowd and the shadows. Colors: deep navy and teal night, warm cream-yellow stadium lights, dark green wall and grass. No grainy paper texture, no sepia filter.

Absolutely NO text, letters, numbers, logos, flags with symbols, or advertising with writing anywhere. Any signs or wall panels are plain solid color panels. No players, no baseball, no people on the field.
```
