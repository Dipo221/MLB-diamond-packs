# 交辦句：請 Antigravity 畫無字插畫

在 Antigravity 打開 `MLB-diamond-packs` 資料夾，把下面「交辦句」整段貼上。額度用完（HTTP 429）就停，下次從還沒畫的球員繼續（同一段再貼一次就好）。
畫好的球員跑完 `build_cards.py` 就自動上線（卡池 150 位，還沒有插畫的球員遊戲裡不會出現）。

## 交辦句

```
請先讀 AGENTS.md，然後依照第 5 節「畫插畫」的規則，幫卡池新增的球員畫無字插畫。

順序：先處理 art/修改清單.md 的待修改項目（如果有），
再依 python3 scripts/art_todo.py 列出的順序，畫還沒有插畫的球員。
（使用者正在用 Gemini App 畫 josh-jung、eduardo-rodriguez、drake-baldwin、oneil-cruz、mike-trout、shane-baz、jeremy-pena，
這 7 位跳過不要畫；畫到 dansby-swanson 就停。）

每位球員畫 1 張，存成 art/<slug>/gemini-01.png：
- 制服照 art_todo.py 列的那一套（data/uniforms.txt），有「個人特色」的一定要畫。
- art/_reference/photos/<slug>.jpg 有本人照片就附上當臉部參考（只參考臉，不照抄動作、背景、隊徽）；沒有就照你認得的長相畫。
- 打者不要畫從背後看的揮完棒（用正面斜角或側面，臉和握棒要看得清楚）。
每畫完一張：把圖讀回來檢查（不能有任何字、字母、隊徽、浮水印），
通過後跑 python3 scripts/build_cards.py，再畫下一位。
左右手對不對由我檢查，不用為了這個重畫。
碰到生圖額度上限就停下來，在 AGENTS.md 第 8 節記一行畫到哪裡，並告訴我。
```

## 想幫同一位球員多畫一個版本時

```
請依照 AGENTS.md 第 5 節，幫 <slug> 再畫一個版本，動作換成：<例如 慶祝全壘打繞壘／守備飛撲接球／投球後握拳>，
存成 art/<slug>/gemini-02.png（編號接著現有的往下）。
```

## 想修改已經畫好的圖時

### 小修改（只改一部分，臉和動作保留）

例如：球褲換顏色、拿掉看板上的字、襪子顏色不對。用「修圖」，不要重畫，這樣臉和動作才不會跑掉。

```
請依照 AGENTS.md 第 5 節的規則，修改 art/<slug>/gemini-01.png：
只改這裡：<例如 把灰色球褲改成素白球褲、滾邊用隊色；襪子改成深藍色>。
其他地方（臉、姿勢、構圖、背景、畫風）完全不要動。
改之前先把原圖改名成 art/<slug>/_old-01.png 備份（底線開頭，遊戲不會讀），
改好的圖存回 art/<slug>/gemini-01.png（同一個檔名，已經抽到的卡會一起換成新圖），
檢查沒有字和隊徽後，跑 python3 scripts/build_cards.py。
```

### 整張重畫（姿勢、構圖都不滿意）

```
請依照 AGENTS.md 第 5 節，重畫 <slug>，動作改成：<例如 投球出手瞬間、從正面看>，
制服照 python3 scripts/art_todo.py 或 data/uniforms.txt 那一隊的寫法。
先把原圖改名成 art/<slug>/_old-01.png 備份，新圖存成 art/<slug>/gemini-01.png，
檢查後跑 python3 scripts/build_cards.py。
```

### 舊圖也想留著當另一個版本

把上面的「改名成 _old-01.png 備份」換成「原圖不動，新圖存成下一個編號（gemini-02.png）」。
