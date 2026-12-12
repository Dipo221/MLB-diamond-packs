# MLB Diamond Packs：專案員工手冊

> 每次開新對話，先讀完這份手冊。遊戲規則與數值在 `GAME_DESIGN.md`，改規則先改那份。
> 這是使用者自己的遊戲專案（延伸自課堂作業 HW12 的 MLB 球員卡），不是作業。

## 1. 專案目的

單人的 MLB 球員卡收集遊戲（網頁）：開卡包收集風格 D 的球員卡；玩每日挑戰和棒球知識問答賺金幣，到卡店買各種卡包（2026-12-07 改版，對戰已拿掉）。

- 名字一律用英文，不用中文譯名；介面用繁體中文、台灣用語，數據縮寫保留英文。
- 數據一律用 **2026 球季**，全部來自 MLB Stats API，**不可以自己編數字或原因**。
- 主要使用者只有自己，不做玩家對戰、不做付費抽卡。

## 2. 使用者會說的話 → 要做的事

| 使用者說 | 要做的事 |
|---|---|
| 「畫插畫」／「繼續畫」 | 第 5 節，從 `scripts/art_todo.py` 列出的第一位開始 |
| 「幫 XXX 多畫一個版本」 | 第 5 節，存成下一個編號 |
| 「修改 XXX 的圖：…」 | 只改局部就用修圖（保留臉和動作），整張不滿意才重畫；原圖先改名 `_old-NN` 備份，新圖存回同一個檔名；交辦句在 `art/交辦句_給Antigravity.md` |
| 「加球員：XXX」 | 寫進 `data/pool_must.txt` → `build_pool.py` → `build_cards.py`，把被擠掉的球員告訴使用者 |
| 「更新數據」 | `fetch_league.py` → `build_pool.py` → `build_cards.py`（會改卡池，先問使用者）；問答資料再跑 `fetch_quiz_extra.py --refresh` → `build_quiz.py`；卡背資料跑 `fetch_cardback.py --refresh` |
| 「改規則／改機率」 | 先改 `GAME_DESIGN.md`，使用者同意後再改程式 |
| 「整理 Gemini App 提示詞」 | `python3 scripts/gemini_prompts.py --last N`（或指定 slug），產生 `art/提示詞_給GeminiApp.md` 並建好空資料夾；使用者畫完後逐張檢查（無字、無隊徽、無浮水印）再跑 `build_cards.py` |
| 「改 XX 隊的球衣」 | 改 `data/uniforms.txt` 那一行（不用重跑任何腳本，`art_todo.py` 會直接讀） |
| 「XXX 有 YYY 的特色」 | 寫進 `data/player_notes.txt`；已經畫好的圖要補，就加到 `art/修改清單.md` 的待修改 |
| 「推上 GitHub」 | 先列出要推的檔案給使用者確認，再 commit 與 push |

## 3. 資料夾結構

```
MLB-diamond-packs/
├── AGENTS.md / CLAUDE.md     ← 本手冊；CLAUDE.md 用 @AGENTS.md 載入
├── GAME_DESIGN.md            ← 遊戲規則與數值（先改這裡）
├── index.html css/ js/ fonts/ ← 網頁遊戲（純前端，不需要建置）
│   └── js/card.js            ← 卡面用 canvas 畫；卡上的字只在這裡產生
├── data/
│   ├── league-2026.json      ← fetch_league.py 產生，不可手改
│   ├── teams.json            ← 30 隊縮寫與配色
│   ├── pool_must.txt         ← 一定要收進卡池的球員
│   ├── player_notes.txt      ← 球員個人外型特色（例：Luzardo 戴眼鏡），使用者確認過、手動維護
│   ├── uniforms.txt          ← 每隊代表性制服（球衣、球褲、襪子），手動維護、使用者確認過
│   ├── pool.json             ← build_pool.py 產生的卡池
│   ├── cards.json            ← build_cards.py 產生，網頁讀這份
│   ├── battle-2026.json      ← build_battle.py 產生（對戰已拿掉，只剩 build_season.py 要用）
│   ├── season-2026.json      ← build_season.py 產生：2026 每一場比賽（比分、先發打線、先發投手）、分區
│   ├── quiz-2026.json        ← build_quiz.py 產生：知識問答用（主力球員、球隊戰績、對戰成績、連勝、開幕戰、每場比分；個人資料、獎項、逐月、球種、季後賽）
│   └── cardback/<id>.json    ← fetch_cardback.py 產生：卡背（個人資料、2026 細項、球種／熱區、進階、生涯、榮譽），一位一份
├── art/
│   ├── <slug>/*.png          ← 正式插畫（無字），一位球員可以有多個版本
│   ├── _reference/           ← 風格 D 參考圖（HW12 的定稿卡）；style-swatch.png 是給 Gemini App 的畫風樣本（只有局部、沒有全身姿勢）
│   ├── _bg/                  ← 頁面背景（主頁 homeA／B／C、shop、dex、quiz、park；scripts/draw_bg.py 畫，_api-* 候選不上傳）
│   ├── 交辦句_給Antigravity.md
│   └── 提示詞_給GeminiApp.md  ← gemini_prompts.py 產生，使用者在 Gemini App 手動畫用
├── art-local/                ← 本機 GPU 的實驗圖（不進 git、不進遊戲）
├── scripts/                  ← fetch_league / fetch_lineups / fetch_cardback / fetch_quiz_extra / build_pool / build_cards / build_battle / build_season / build_quiz / art_todo / gemini_prompts / make_web_art
├── js/main.js                ← 啟動、切換頁面（卡店／圖鑑／主頁／問答／球場；設定從主頁 ⚙ 進去）、選單、每頁背景、設定
├── js/ach.js                 ← 隱藏成就（26 個清單、檢查、成就頁、領取；存檔 `state.ach`）
├── js/home.js                ← 主頁（記分板、王牌卡、今日任務、收集進度、最近開到的卡；風格 A／B／C 存 localStorage `mdp-home-style`）
├── js/store.js               ← 存檔（mdp-save-v2）、稀有度階梯、限量編號、卡包、金幣、賣卡
├── js/shop.js js/sell.js     ← 卡店（免費卡包、卡包櫃、機率）；賣卡確認、一鍵賣重複卡
├── js/dex.js                 ← 圖鑑（依球隊、空位）、卡片詳細、卡片等級說明
├── js/quiz.js js/quizgen.js  ← 問答畫面（三種模式、計時、獎勵）；出題（全部從 quiz-2026.json 自動出）
├── js/card.js js/pack.js     ← 卡面 canvas（含限量卡外觀）；開包動畫、限量卡動態特效
├── js/cardback.js            ← 卡背（網頁元素，分頁照卡的等級開放）
├── js/binder.js              ← 卡冊（九宮格、三種樣式每頁自選、編輯、整頁下載 PNG）
├── js/park.js                ← 球場頁首頁（列出玩法），點進去是子頁面
├── js/derby.js js/derbyplay.js js/derbyrules.js ← 全壘打大賽（球場子頁面）：全壘打大賽的選卡和紀錄；打擊畫面（canvas）；規則和金幣（不碰畫面，node 可以跑模擬）
├── js/scout.js js/scoutrules.js ← 球探任務（球場子頁面）；規則、任務板、金幣、帶回卡包（不碰畫面，node 可以跑）
├── js/tutorial.js js/teams.js js/ui.js js/app.js ← 新手引導；中文隊名與分區；共用小工具；共用狀態
└── local-gpu/                ← ComfyUI 安裝與 Z-Image 生圖腳本
```

- slug：英文全名轉小寫、空白換 `-`、去掉重音與標點（例：`Cristopher Sánchez` → `cristopher-sanchez`）。
- 插畫檔名：`gemini-01.png`、`gemini-02.png`…（Antigravity 畫的），`local-01.png`…（本機畫、使用者挑過的）。檔名含 `hw12` 的是暫用圖。

## 4. 數據流程

```
MLB Stats API → fetch_league.py → league-2026.json → build_pool.py → pool.json → build_cards.py → cards.json → 網頁
                                               └→ build_battle.py → battle-2026.json（對手陣容、臨時球員、模擬用比率）
MLB Stats API → fetch_lineups.py → data/cache/lineups-2026.json、schedule-2026.json（每場先發打線、賽程比分分區，不進 git）──┘
                                    battle-2026.json ＋ data/cache/ → build_season.py → season-2026.json（每場比賽）
MLB Stats API → fetch_quiz_extra.py → data/cache/quiz-extra-2026.json（主力球員個人資料、獎項、逐月、球種；季後賽；2026 各大獎）──┐
                        league-2026.json ＋ season-2026.json ＋ quiz-extra → build_quiz.py → quiz-2026.json（知識問答）
MLB Stats API（people、stats）＋ cards.json → fetch_cardback.py → data/cardback/<id>.json（卡背）
```

- 任何 JSON 都不可手改，要改就改腳本或 `pool_must.txt` 再重跑。
- 卡面數字就是真實 2026 數據。
- 問答題目全部由 `js/quizgen.js` 從 `quiz-2026.json` 自動出，不手寫、不編數字；季中被交易的球員（`tr`）不出「哪一隊」「隊內」的題目。

## 5. 畫插畫（Antigravity／Gemini 的工作）

插畫只畫「卡片的插圖區」，**卡框、名字、數據都由遊戲程式畫**，所以圖裡不能有任何字。

0. **先看 `art/修改清單.md`**：有「待修改」的項目就先照清單修圖，做完才畫新的球員（`art_todo.py` 開頭也會提醒）。
1. 跑 `python3 scripts/art_todo.py`，拿到下一位球員的隊色、背號、打投、守位，以及「制服」那一行（球衣、球褲、襪子）；有「個人特色」那一行的一定要畫出來（例如眼鏡）。
2. 附上參考圖 `art/_reference/style-d-card.png`，**只學它插圖區的畫風**，不要畫它的卡框和字。
3. 畫風（風格 D，和 HW12 相同）：
   - 人物：粗黑、有粗細變化的美式漫畫墨線；帽簷下、頸部、手臂下緣、球衣皺褶用大塊濃黑陰影；中間調用清楚的 Ben-Day 網點；動作軌跡旁少量俐落的黑色弧形速度線。
   - 背景：1950 年代石版印刷感的球場，灰藍天空、米黃雲朵、看台、燈架、紅土內野、低飽和草皮，細緻網點。
   - 比例：寫實偏英雄漫畫的正常頭身；臉是風格化漫畫五官，不畫照片級真人臉。
4. 內容：
   - 制服**照 `art_todo.py` 列出的「制服」畫**（來自 `data/uniforms.txt`，不要自己換款式）＋背號；彩色球衣配白褲（或米白、條紋褲），**不要配灰褲**。
   - **不畫隊徽、隊名字樣、帽子上的字母、聯盟商標**。
   - 第一版（`gemini-01`）穿代表性制服；使用者要多畫版本（`gemini-02`…）時才換其他款式。
   - 動作：打者揮棒（依左右打）、投手跨步出手（依左右投）。二刀流的 `gemini-01` 畫打擊；投手版另外存成 `pitch-01.png`（`build_cards.py` 放進卡片的投手面，不算收藏版本）。
   - **打者不要畫從背後（捕手方向）看的揮完棒**：這個角度兩手縮在下巴旁，6 位右打都被畫成左右手顛倒。用正面斜角或側面，讓臉和握棒看得清楚；右打是右手在上（靠球棒粗端）、左手在下，左打相反。畫完檢查哪隻手在上。
   - **擊球的球**：畫「擊中瞬間」時，球要剛離開球棒**粗端（棒頭）**、往揮棒方向飛出去，後面拖速度線；不要把球黏在球棒中段（12/11 Cowser、Kurtz、Caglianone、Gelof、Hicks 都畫錯過）。
   - **投手正面抬腿的方向**：從正面斜角畫抬腿時，左投朝**畫面左邊**投、右投朝**畫面右邊**投（12/11 Skubal 試錯定下來的）。
   - **同一位球員的不同版本，動作要跟之前的版本不一樣**。
   - 左投（或左打）可以先畫右手版本再水平鏡像以節省額度（使用者同意）。鏡像後要檢查：畫面裡看得到的背號數字不能變成反字；有看得到的數字就不要用鏡像。另外，原圖本身必須是「站位＋握棒都一致」的右打/右投，鏡像才會對（12/11 Karros 原圖手就錯，翻了也不對）。
   - 構圖：**橫式約 6:5**，人物在中間偏下，頭頂留一點天空（右上角會蓋背號、下緣會蓋名字橫幅）。
5. **不可以有**：任何字、字母、數字以外的文字（背號可以）、擬聲字、浮水印、卡框。
6. 檢查：把圖讀回來放大看帽子、胸口、背景看板有沒有字母或隊徽；有就重畫，最多 3 次，還不行就停下來問使用者。
7. 通過後存成 `art/<slug>/gemini-NN.png`，跑 `python3 scripts/build_cards.py`（會自動轉一份遊戲用的小 WebP 到 `art/<slug>/web/`，要一起進 git），在第 8 節記一行。
8. 碰到生圖額度上限（HTTP 429）就停，告訴使用者畫到哪一位。

## 6. 本機 GPU（ComfyUI＋Z-Image Turbo）

- 安裝：`bash local-gpu/install_comfyui.sh`（裝在 `~/ComfyUI`，RTX 5060 Ti 16GB，一張約 14 秒）。
- 生圖：先啟動 ComfyUI，再 `python3 local-gpu/zimage_generate.py <slug> -n 4`，輸出到 `art-local/<slug>/`。
- 本機畫的圖**要使用者挑過**才可以搬進 `art/<slug>/local-NN.png`。
- 下一步：用 `art/*/gemini-*.png` 累積 15–20 張後，訓練風格 D 的 LoRA。

## 7. 規則

- 不畫 MLB 與球隊官方隊徽、隊名字樣、聯盟商標；球員畫成風格化插畫。
- 開卡、稀有度只能由遊戲程式擲（`crypto.getRandomValues`），AI 不可以替使用者改存檔或指定結果。
- 存檔在瀏覽器 localStorage；不要寫任何會上傳存檔的功能。

## 8. 目前狀態

- 2026-12-03：建立專案；抓 2026 全聯盟資料（1472 位球員、30 隊）；依規則選出 50 位卡池；寫好 `GAME_DESIGN.md`。
- 2026-12-03：原型 1 完成：開包動畫、圖鑑、卡片詳細、下載 PNG、每日卡包、存檔匯出匯入。
- 2026-12-03：本機裝好 ComfyUI＋Z-Image Turbo，試畫 Judge 3 張、Skenes 2 張（`art-local/`）：有復古漫畫感，但墨線和陰影比風格 D 淡，帽子上偶爾有字母 → 需要風格 LoRA。
- 插畫：只有 HW12 三位的暫用圖，其餘 47 位待畫。
- 2026-12-03：開包改成「手指滑過去撕開」＋合成音效（使用者要求）；設定頁加動畫預覽。存檔維持匯出／匯入檔案（使用者選 A）。
- 2026-12-03：原型 2 完成：組隊（13 格、二刀流可同時 DH＋SP）、挑戰地圖、逐打席模擬、3 戰 2 勝、獎勵。模擬校準到每場 4.45 分（真實 4.48）。
- 本機試畫使用者覺得不像本人、瑕疵多 → 正式插畫改用 Gemini，本機 GPU 暫停（`local-gpu/` 保留）。
- 2026-12-03：Antigravity 完成 6 位正式無字風格 D 插畫（`gemini-01.png`）：`aaron-judge`、`paul-skenes`、`shohei-ohtani`（3 位 HW12 暫用圖全數取代）、`pete-crow-armstrong`、`bobby-witt-jr`、`yordan-alvarez`，進度 6 / 50；第 7 位 `jacob-misiorowski` 碰到生圖額度上限（HTTP 429）暫停。
- 2026-12-03：對手打線改成「2026 真實常用打線」（使用者要求），依 2,429 場先發打線統計守位與棒次。
- 2026-12-03：Antigravity 接續完成 5 位正式無字風格 D 插畫（`gemini-01.png`）：`jacob-misiorowski`、`elly-de-la-cruz`、`cam-schlittler`、`cristopher-sanchez`、`otto-lopez`，累計進度 11 / 50；碰到生圖額度上限（HTTP 429）暫停。
- 2026-12-03：Antigravity 生圖額度不夠用，使用者另外用 Gemini App 手動畫（上傳 `art/pete-crow-armstrong/gemini-01.png` 當畫風參考，提示詞依第 5 節）。先從最後一位 `jake-mccarthy` 試畫（`gemini-01.jpeg`），檢查無字、無隊徽、無浮水印，通過。
- 2026-12-03：McCarthy 那張的姿勢、角度幾乎照抄參考圖 Crow-Armstrong（使用者發現）→ Gemini App 改用 `art/_reference/style-swatch.png`（已完成插畫的局部拼成），提示詞依批次輪流分配 6 種揮棒、4 種投球瞬間和鏡頭角度（`scripts/gemini_prompts.py`）。
- 2026-12-03：試畫 Wood、Rafaela：Wood 被畫成白人、球衣偏暗紅、打擊區畫錯邊、記分板有假字 → 退件（改名 `_rejected-01.jpeg`，build_cards 會跳過、不進 git）。Rafaela 通過（裁掉 Gemini 自己加的外框）。提示詞改成：第 2 張圖上傳球員本人照片（使用者自己找；MLB 官方大頭照網址只拿到預設圖）、身高體重寫進提示詞、球衣用鮮豔的隊色、明講站在本壘板哪一側、記分板空白、不要外框；畫風樣本拿掉有記分板的那塊。
- 2026-12-03：Wood 用新流程重畫（畫風樣本＋球員照片，Gemini App 選 Neon、思考程度高）：膚色、髮型、球衣顏色都對，通過。插畫進度 14 / 50。
- 2026-12-03：Ben Rice 退件（多了本人沒有的八字鬍、球棒朝鏡頭太突兀、有外框）。八字鬍來自畫風樣本裡 Skenes 的臉 → 樣本改成完全不放臉；拿掉「球棒朝鏡頭」動作；提示詞要求鬍子照照片；洋基改穿白底細條紋主場制服（使用者要求，`TEAM_UNIFORM`）。
- 2026-12-03：Ben Rice 用無臉樣本＋條紋制服重畫，通過（沒鬍子、無外框、無字）。插畫進度 15 / 50。
- 2026-12-03：使用者比較後覺得 Antigravity 畫的臉比 Gemini App 像本人 → **之後插畫以 Antigravity 為主，等額度恢復再畫**；Gemini App 流程（`gemini_prompts.py`）保留當備案。Gemini App 已畫的 4 位：`jake-mccarthy`、`ceddanne-rafaela`、`james-wood`、`ben-rice`。這 4 位先留著用（使用者選）；**Antigravity 畫完其餘 46 位後，再重畫這 4 位，取代 Gemini App 的版本**。
- 2026-12-03：定下 30 隊代表性制服 `data/uniforms.txt`（使用者確認；洛磯、教士的彩色球衣配素白褲）。`art_todo.py` 會附上每位的整套制服。已畫的 Witt、Sánchez、Crow-Armstrong 款式跟表不同 → 保留當其他款式版本，之後請 Antigravity 照表再畫一版 `gemini-02`；Gemini App 畫的灰褲 3 張（Rafaela、Wood、McCarthy）在最後重畫那輪改。
- 2026-12-03：Antigravity 接續完成 7 位正式無字風格 D 插畫（全部照 `data/uniforms.txt` 制服，`gemini-01.png`）：`brice-turang`、`chris-sale`、`randy-arozarena`、`dylan-cease`、`jesus-luzardo`、`alex-bregman`、`gabriel-moreno`，累計進度 22 / 50；第 23 位 `kevin-mcgonigle` 碰到生圖額度上限（HTTP 429）暫停並已自動排下一次計時器接力。
- 2026-12-03：新增 `data/player_notes.txt`（個人特色）與 `art/修改清單.md`（Antigravity 額度重置自動開畫時，先修清單上的圖）。第一項：Luzardo 要戴眼鏡（使用者提供）。
- 2026-12-03：難度問題使用者決定做「球季挑戰」（GAME_DESIGN.md §6.6），已完成：接手一隊的真實賽程、對手派當天真實先發、一輪一輪打、每輪之間可換陣容、不能重打、里程碑與超越真實戰績獎勵。先發改成 5 人輪值（系列賽第 1～3 戰輪流）。同一位球員可以同時在兩隊（使用者決定）。隊伍加成（§6.7）和弱球員（§3.1）等插畫多了、擴充卡池時一起做。
- 2026-12-03：組隊畫面的 17 格改成直接顯示自己的球員卡（`renderCard` 縮圖，滑鼠移上去放大；使用者要求）。
- 2026-12-03：重複卡系統「鑽石碎片」完成（GAME_DESIGN.md §4.5，使用者同意）：分解 COMMON 1／RARE 3／LEGEND 10，5 碎片換一包、升級 15／40（卡面不加記號）、30 碎片指定兌換還沒有的球員；隊伍裡的卡和每位球員最後一張不能分解。圖示是冰藍斷裂鑽石＋金色閃光（`js/shard.js`）。
- 2026-12-03：碎片系統補三項（使用者要求，同一位球員之後會有不同動作的插畫）：收藏鎖 ♥（存在卡片實體的 `fav`，不能分解）、一鍵分解改成「同球員＋同稀有度＋同插畫版本」才算重複、分解確認改成卡片縮圖可取消勾選。
- 2026-12-03：手機版檢查（模擬 390×844、360×740 觸控，從撕卡包、圖鑑、分解、組隊、挑戰、球季到設定全部走一遍，無錯誤、無橫向捲動）。修正：上方列改不透明並在手機上收成兩行、圖鑑篩選列換行、長視窗的按鈕固定在底部、挑戰地圖分級改上下排、對戰預覽改上下排、比分板與成績表縮窄、卡片詳細改直排、卡包不再貼齊螢幕邊；觸控螢幕不放大球場上的卡（`@media (hover: hover)`）。手機專用的設定集中在 style.css 最後的 `@media (max-width: 700px)`。
- 2026-12-03：遊戲放上 GitHub（公開 repo＋Pages：https://dipo221.github.io/MLB-diamond-packs/）。手機上開卡、卡片詳細可以用手指拖曳卡片左右翻、光紋跟著閃，放開彈回；拖過不算點擊；有視窗打開時背景不會跟著捲（使用者手機實測要求）。
- 2026-12-03：使用者用 Samsung 瀏覽器實測背景仍會捲（Chrome 正常）→ 改用程式鎖背景（`js/scrolllock.js`：有 `.overlay` 打開就把 body 設成 position: fixed，關掉捲回原位）＋卡片上 touchmove preventDefault，不只靠 CSS 的 touch-action／overflow。
- 2026-12-03：「我的隊伍」點格子後的選球員視窗（`openPicker`）改成疊卡：一次一張大卡、後面傾斜疊著；左右滑（電腦可拖曳、◀ ▶、鍵盤左右鍵）換卡，下方「選這張」放進格子；右上「全部」切成格子總覽，點一張跳回疊卡。同球員＋同稀有度＋同插畫只算一張（×N），依 WAR 排序，打開時停在這格目前的卡。已經排在其他格的球員不列出（使用者覺得「選了會移過來」容易排亂）；二刀流 DH／守備＋先發不算衝突，照樣列出。
- 2026-12-03：開卡包頁重新排版（使用者手機實測覺得卡包太大、不知道能往下滑）：每日卡包能領時在最上方出現橫幅；手機上卡包縮到約半個螢幕寬，第一眼就看到包數和「開 1 包」，碎片區露出一截提示可以往下滑；點卡包也能開（`touch-action: manipulation`，在卡包上也能捲頁面）；沒卡包時開包按鈕換成「領每日卡包／用碎片換／去對戰」。撕卡包畫面在手機上卡包縮小、往下移，卡片從開口出來時也先縮小。
- 2026-12-03：Antigravity 自動接力完成 `art/修改清單.md` 待修改 1 項（`jesus-luzardo` 局部修圖加上眼鏡並拿掉鬍子，原圖備份為 `_old-01.png`）與新球員第 23 位 `kevin-mcgonigle`（`gemini-01.png`，照制服表），累計進度 23 / 50；碰到每日生圖額度上限（HTTP 429，約 23 小時 55 分後重置）暫停，已自動排明天約 18:04 接力。
- 2026-12-04：使用者有 AI Studio 金鑰 → 新增 `scripts/gemini_api_draw.py`（Gemini API 直接畫，共用 gemini_prompts 的提示詞）。試畫 Tatis Jr.：Pro（0.134 美元／張）背後多畫了名字、有外框；Nano Banana 2.1（0.0336 美元／張）無字無框、長相像，換 4 種動作也穩定。共花約 0.27 美元。用 API 畫還是繼續等 Antigravity，等使用者決定。
- 2026-12-04：Antigravity 每日額度重置自動接力，改採單次生圖不自行重試的省額度流程，一輪 9 戰 9 勝完成 9 位正式無字風格 D 插畫（全數照 `data/uniforms.txt` 制服，`gemini-01.png`）：`fernando-tatis-jr`、`miguel-vargas`、`junior-caminero`、`tarik-skubal`、`pete-alonso`、`dillon-dingler`、`drew-rasmussen`、`geraldo-perdomo`、`parker-messick`，累計進度 32 / 50（還差 18 位）；第 33 位 `reid-detmers` 碰到 5 小時額度上限（HTTP 429，約 4 小時 48 分後重置）暫停，已自動排今晚約 23:07 接力。
- 2026-12-04：使用者檢查 Antigravity 新畫的 9 位後要求修改，用 Gemini API（2.1）處理：白襪代表制服改黑色球衣＋條紋褲（白底條紋跟洋基太像）、守護者改紅色球衣（`data/uniforms.txt`）；Vargas 照新制服重畫（加人中小鬍子）、Alonso 濃鬍改淡鬍渣、Messick 帽子改紅，三張已換上（原圖 `_old-01`）；Skubal 拿掉鬍子（第一次連下巴一起改，下巴太厚被退件 → 只改鬍子就好，不要特別強調臉型；第二次只拿掉鬍子，使用者確認已換上）。個人特色記在 `data/player_notes.txt`。API 累計約 0.47 美元。
- 2026-12-04：試「本人照片只參考臉」：使用者把照片放 `art/_reference/photos/<slug>.jpg`（有版權，gitignore 不上傳），`gemini_api_draw.py` 會自動當第 2 張參考圖。McCarthy 有照片才畫出招牌長捲髮、臉也比較像 → 冷門或畫不像的球員就請使用者找照片。第一次畫成右打 → 提示詞範本加上「左打：左手在上、右手在下，是右打的鏡像」，重畫通過，已換上（原 Gemini App 灰褲版備份 `_old-01.jpeg`）。重畫若副檔名改變，`store.js` 的 lockNewArt 會把舊存檔的卡重新鎖到現有插畫。API 累計約 0.60 美元。
- 2026-12-04：新增 `scripts/fetch_photos.py`：用 MLB 球員編號查 Wikidata 自動抓自由授權照片到 `art/_reference/photos/`（來源與授權記在 `_sources.json`，整個資料夾不上傳）。50 位中 37 位有照片，人工看過後 23 位臉夠清楚可用（加上使用者給的 McCarthy 共 24 位）；13 位拍太遠或看不清臉，移到 `_unusable/`；13 位 Wikidata 沒照片。要重畫這 26 位時才請使用者找照片。維基太快會回 429，腳本每張間隔 3 秒並自動重試。
- 2026-12-04：Antigravity 23:07 自動接力，採單次生圖不自行重試＋有臉部參考照（`art/_reference/photos/`）就一併附上的流程，一輪 13 戰 13 勝完成 13 位正式無字風格 D 插畫（全數照 `data/uniforms.txt` 制服，`gemini-01.png`）：`reid-detmers`（附照）、`brandon-lowe`（附照）、`yoshinobu-yamamoto`、`jj-wetherholt`（附照）、`jackson-chourio`、`andy-pages`、`chase-meidroth`、`michael-harris-ii`、`ezequiel-duran`、`carson-benge`（附照）、`carter-jensen`、`mason-miller`（附照）、`rafael-devers`，累計進度 45 / 50（只差最後 5 位！）；第 46 位 `louis-varland` 碰到 5 小時額度上限（HTTP 429，約 4 小時 38 分後重置）暫停，已自動排明天凌晨約 04:07 接力。
- 2026-12-05：Claude 用 Gemini API（2.1，附自動抓的本人照片）重畫 Gemini App 灰褲版的 `james-wood`、`ben-rice`，各畫擊球瞬間與全壘打甩棒兩張，使用者選甩棒那張（臉清楚、全身入鏡，也不會左右打畫反），已換上 `gemini-01.png`（原圖備份 `_old-01.jpeg`）。Rice 那張四周有米色外框，已裁掉。API 累計約 0.74 美元。
- 2026-12-05：使用者發現「揮完棒的背影（從捕手方向看）」那個動作畫的 6 位右打（`andy-pages`、`ezequiel-duran`、`elly-de-la-cruz`、`randy-arozarena`、`alex-bregman`、`pete-alonso`）都畫成左右手顛倒（揮完棒右手在下）→ `gemini_prompts.py` 把這個動作換成「揮完棒收尾（側面）」，並寫明哪隻手在上。6 位用 Gemini API（2.1，附本人照片；Pages、Bregman、Duran 的照片是使用者找的）各畫擊中瞬間與甩棒兩張，使用者選定後換上 `gemini-01.png`（原圖備份 `_old-01`，Alonso 是 `_old-02`）；Bregman 頭盔畫成紫色，用局部修改改成寶藍色。API 累計約 1.18 美元。
- 2026-12-05：二刀流卡加投手面（使用者要求：大谷排投手時卡面還是打者很怪）。`build_cards.py` 把 TWP 的卡面數據改成打者四格，投手季別、數據和 `pitch-*` 插畫放在 `pitch`；`card.js` 的 `renderCard(..., role)`／`asRole`，投手格（先發、牛棚）自動顯示投手面；圖鑑、開卡包翻開後插畫左上角有 ⇄ 可以切換（使用者要求只放圖示、小一點），下載照當下那一面。大谷投手圖用 Gemini API（`gemini_api_draw.py --pitcher`）畫 2 張，使用者選跨步拉臂那張（出手瞬間那張畫錯）。API 累計約 1.24 美元。
- 2026-12-05：Antigravity 04:07 自動接力一次全部收尾完成（全程未觸發 429，接力計時器任務正式結束）：
  1. 補齊最後 5 位新球員達成 **50 / 50**（`gemini-01.png`，打者全採側面清楚呈現右手在上握棒、嚴格照 `data/uniforms.txt`）：`louis-varland`、`luke-keaschall`、`jhoan-duran`、`henry-bolte`、`adrian-morejon`（局部微調轉頭向左盯捕手）。
  2. 重畫取代最後 1 位 Gemini App 灰褲版：`ceddanne-rafaela`（紅衣白褲＋側面右打握棒，原檔備份 `_old-01.jpeg`）。
  3. 為先前制服款式與 `data/uniforms.txt` 不同的 3 位保留原 `gemini-01.png`，照表加畫 `gemini-02.png`：`bobby-witt-jr`（皇家淺粉藍球衣，附照）、`cristopher-sanchez`（費城人白底紅條紋主場，附照）、`pete-crow-armstrong`（小熊白底藍條紋主場＋單手左打收棒）。
- 2026-12-05：使用者檢視 Antigravity 最後 9 張，都通過。Rafaela：Gemini App 舊版使用者覺得不算太灰，放回 `gemini-01.jpeg`，Antigravity 新畫的紅衣白褲改成 `gemini-02.png`（兩版都留）。Morejon 臉不像（自動抓的照片不能用，改用使用者給的照片）＋想試教士主場白底咖啡細條紋：用 API（新增 `--uniform "球衣|褲子|襪子|背號顏色"`，只影響這次、不改制服表）畫咖啡色、條紋各 2 張；咖啡色兩張使用者覺得顏色不是教士的咖啡色，不用；條紋跨步拉臂當 `gemini-01`、抬腿當 `gemini-02`，原 Antigravity 版備份 `_old-01.png`。**左右手要讓使用者判斷**：Claude 這次又把兩張正確的左投看成右投（McCarthy 之後第二次），不要只憑 Claude 的判斷改提示詞或退件。API 累計約 1.38 美元。
- 2026-12-05：使用者發現 Judge（背面揮完棒那款）也是左右手顛倒，但喜歡這張 → 用 API 局部修改只重畫握棒的手（`--edit`，右手在上靠球棒粗端、左手在下握棒尾），改 2 張，使用者選第 2 張換上（原圖備份 `_old-01.png`）。整張重畫不必要時，左右手錯誤可以先試局部修改。API 累計約 1.44 美元。
- 2026-12-05：圖鑑改版（GAME_DESIGN §4.6）：只顯示已擁有的球員、畫面上不寫卡池總數（上方「收集 N」、開卡包頁、設定頁都拿掉 50）；打者／投手分頁（二刀流兩邊都有，投手頁顯示投手面）、守位快選（只出現有球員的守位）、排序預設最近抽到、卡片（手機一排 3）／清單兩種顯示，切換列黏在上方列底下。碎片「指定兌換」改「隨機兌換一位新球員」（`craftRandom`），設定頁的開包動畫預覽只用已擁有的球員。
- 2026-12-05：卡池擴充到 150 位（使用者決定：每隊 5 位、原 50 位全保留、Antigravity 為主 API 補、畫好才上線、隊伍加成一起做）。`build_pool.py` 保留現有卡池、每隊依 WAR 補到 5 位、分明星／主力／角色三等；`cards.json` 寫全部 150 位（畫圖腳本要讀），遊戲只用有插畫的；開卡依星等加權（`store.js` 的 `TIER_ODDS` 10／30／60%）；隊伍加成（§6.7）做進模擬與「我的隊伍」畫面，實測 4 位 ＋5% 一季約多 3 勝。之後使用者決定：Judge 等 `pool_must.txt` 三位固定當明星；加明星保底（每 10 包內一位，`STAR_PITY`）。新 100 位的照片用 `fetch_photos.py` 自動抓：29 位臉清楚可用，36 位太遠／背面／臉被擋移到 `_unusable/`，35 位 Wikidata 沒照片 → 沒照片的先照模型認得的長相畫，畫出來不像再請使用者找照片（`fetch_photos.py` 改成也跳過 `_unusable/` 裡的，不會重抓）。
- 2026-12-05：Antigravity 接力完成新卡池前 10 位正式無字風格 D 插畫（全數照 `data/uniforms.txt` 制服，`gemini-01.png`，有照片皆附臉部參考）：`seiya-suzuki`（附照）、`isaac-paredes`、`jacob-degrom`、`chase-burns`、`corbin-carroll`（附照）、`jackson-merrill`、`max-muncy`（附照）、`luis-arraez`、`bryan-woo`（局部修圖移除多餘棒球）、`payton-tolle`，累計進度 **60 / 150**（還差 90 位）；第 11 位 `zack-wheeler` 碰到生圖額度上限（HTTP 429，約 4 小時 48 分後重置）暫停。
- 2026-12-05：使用者審 Antigravity 這批：`luis-arraez` 左打畫成右打 → 原圖水平翻轉＋API 修回背號；`jackson-merrill`（附使用者照片）重畫，v1＝擊球（API 修球的方向、咖啡色調淺）、v2＝仰角揮棒翻成左打再修背號；`payton-tolle`（附使用者照片）改穿紅襪白色主場重畫，v1／v2 都是跨步拉臂；`chase-burns`（附使用者照片）重畫後帽子改紅。提示詞：跨步投球寫明手套側的腳在前（Tolle 前後腳畫反）、紅人固定紅帽（`CAP`）、白色球衣背號用隊色；`data/uniforms.txt`：紅襪改白色主場、教士咖啡色調淺。API 累計約 1.95 美元。
- 2026-12-05：使用者決定教士改條紋主場（`data/uniforms.txt` SD），咖啡色那款當另一個版本；Tatis、Miller、Merrill 的條紋版列進 `art/修改清單.md` 給 Antigravity 畫。
- 2026-12-05：使用者要求拿掉設定頁的「開包動畫預覽」（連同 `demoPulls`、GAME_DESIGN §7 第 8 點），設定頁只留音效開關；球季挑戰對手先發的成績改到名字下一行；球季成績表太寬時只在表格內左右滑（`.tbl-scroll`，名字欄固定），不再撐寬整頁讓區塊寬窄不一。
- 2026-12-05：圖鑑排序拿掉「依球隊」（使用者：照字母排找不到人），改加「依稀有度」（依最好那張 LEGEND→RARE→COMMON，分組標題用稀有度顏色）與「收藏優先」（有收藏的在上面，兩種都有時分「♥ 收藏／其他」）；有收藏的球員縮圖左上角加 ♥（GAME_DESIGN §4.6）。
- 2026-12-05：牛棚只放後援投手（使用者要求，GAME_DESIGN §6.1）：先發投手 2026 救援 ≥10 場或佔出賽 20% 以上才加 `RP`（`build_cards.py`，目前 Montero、Alvarez）；野手上去投的（Sanoja）不算投手；二刀流不能進牛棚。舊存檔牛棚裡不符合的人在 `renderBattle` 讀隊伍時清空。這次 `cards.json` 只改了 eligible，沒把工作區裡還沒提交的新插畫帶進去。
- 2026-12-05：Antigravity 16:10 自動接力完成 8 張正式無字風格 D 插畫（全部檢查無字無隊徽並更新 `cards.json`）：
  1. 清空 `art/修改清單.md` 全部 3 項教士白底咖啡條紋主場版（原咖啡色版均保留不動，全數附臉部參考照）：`fernando-tatis-jr`（`gemini-02.png`，局部修除胸口多餘字母與袖標）、`mason-miller`（`gemini-02.png`）、`jackson-merrill`（`gemini-03.png`）。
  2. 完成 5 位新球員（`gemini-01.png`，全數照最新 `data/uniforms.txt` 制服）：`zack-wheeler`、`willson-contreras`（紅襪白色主場）、`matt-olson`（附照）、`trevor-rogers`（卡池資料無背號，正面素面無號）、`cade-cavalli`，累計進度 **65 / 150**（還差 85 位）。
  3. 第 6 位新球員 `zach-neto` 碰到生圖週額度上限（HTTP 429，約 **145 小時 39 分**後重置，約 2026-12-11 18:01）暫停；因距離重置超過 6 天，暫未自動排程，待使用者決定是否排 6 天後接力或改用 API。
- 2026-12-05：使用者審 Antigravity 16:10 這批：Wheeler、Contreras、Olson、教士條紋 3 張通過（Wheeler 鞋上小勾勾不用修）。`cade-cavalli`、`trevor-rogers` 依使用者照片用 API 重畫：Cavalli 用抬腿那張，裁邊後修成紅帽、長褲不露襪子；Rogers v1＝跨步拉臂、v2＝抬腿那張畫成右投 → 水平翻轉＋修回背號 28。`build_cards.py` 加 `NUMBER_FIX`（Rogers 資料沒有背號，使用者給 28）；提示詞 `CAP`：國民紅帽、金鶯黑帽白前片橘帽簷。API 累計約 2.15 美元。
- 2026-12-05：使用者不認識 Wade Meckler → 新增 `data/pool_swap.txt`（「舊球員 -> 新球員」，`build_pool.py` 讀），天使改收菊池雄星 Yusei Kikuchi（左投 #16，WAR 1.1，角色）。
- 2026-12-05：使用者用壓縮檔提供 60 張照片，現在還沒畫的 85 位全部有照片（`art/_reference/photos/`，不推）。API 帽子顏色逐隊檢查：`CAP` 加費城人、紅雀紅帽，馬林魚黑帽，小熊皇家藍（使用者確認；遊騎兵維持海軍藍）；`NAME_FIX` 修自動配色名（小熊藍不是紫、道奇／馬林魚的紅不是粉紅、響尾蛇沙色）。用 API 畫 Alcantara、Pallante、Gore 各 1 張驗證帽子，使用者通過直接當 `gemini-01`；Gausman 自動抓的是年輕時的照片，改用使用者給的今年照片重畫，v1＝抬腿、v2＝跨步。API 累計約 2.35 美元。
- 2026-12-07：**大改版**（GAME_DESIGN 全部重寫，使用者逐項決定）：對戰（組隊、挑戰地圖、球季挑戰、模擬）和鑽石碎片全部拿掉（`battle.js`、`season.js`、`sim.js`、`shard.js`、`tests/` 刪除）；新存檔 `mdp-save-v2`（舊存檔不沿用，開局 10 包＋300 金幣）。畫面改卡店（主頁）／問答／圖鑑／設定。稀有度改 6 階（COMMON→RARE→LEGEND→翡翠/99→黑金/10→1/1，限量照球員算、編號不回收）；限量卡使用者從三版選「整張換紙色」，各階有專屬卡面與動態特效。卡店 5 種卡包（新人包＝200＋6×已擁有人數，每天 5 包）、賣卡（一鍵賣不列限量卡）。圖鑑公開（沒抽到的留空位、預設依球隊、每隊一排）。知識問答：`build_quiz.py` 產生資料、`quizgen.js` 約 33 種題型（球員、球隊、比賽、線索題）、每日挑戰（日期固定 10 題）／連勝挑戰／快問快答，沒有每天金幣上限。新手引導三步（`tutorial.js`）。卡背、卡冊、隱藏成就還沒做（§10 第 6 步）。
- 2026-12-07：開完卡可以直接收藏（翻牌後「♡ 收藏」、結果牆每張 ♡）。限量卡動態特效改成「圖案固定在卡上、只有光在動」（使用者：翡翠像浮在卡片上）：切面／金箔／微字／星星的位置由 `card.js` 的 `emeraldFacets`、`goldFlakes`、`holoFilm`、`sparkleSpots` 產生，卡面和網頁遮罩共用同一批。
- 2026-12-07：問答金幣調高（每日最多 600、連勝每題 6、快問每題 3；使用者：存檔是自己的，進度可以快一點）。新增闖關「2026 球季之路」（GAME_DESIGN §6.6）：30 隊自由選關（使用者不要地圖）、每關 5 題都跟那一隊有關（`quizgen.js` 的 `stage()`，用 `focus` 限定球隊；闖關專用題型 `whichTeam`、`divRank`、`teamRuns`、`teamHomeAway`）、難度看已過幾關、30 隊都過開季後賽 4 關、世界大賽三星送限量包（`store.js` 的 `giftPack`）。存檔 `camp.stars`。
- 2026-12-07：卡背完成（GAME_DESIGN §4.7）：卡片詳細「↻ 翻到卡背」；上面固定基本資料（背號、守位、左右打投、生日、身高體重、出生地），分頁 2026／細項／球種或熱區／生涯／榮譽／證書，COMMON 只開 2026、RARE 加細項、LEGEND 以上全開、限量卡多證書；限量卡卡背換紙色。資料 `fetch_cardback.py` 抓卡池 150 位（`data/cardback/`）。
- 2026-12-07：問答第 2 階段（GAME_DESIGN §6.4）：`fetch_quiz_extra.py` 抓主力 593 位的生日、國籍、身高、初登場、選秀、大聯盟獎項、逐月、球種，和 2026 季後賽 11 組系列賽、季後賽個人成績、各大獎得主；新題型 18 種（國籍、年齡、身高、新人、初登場、選秀、2026 得主、明星賽、得獎次數、主要球種、球速、哪個月、世界大賽冠軍、系列賽、橫掃、季後賽比分、季後賽排行）；線索題多「來自哪個國家」；闖關季後賽 4 關前 3 題出那一輪的真實季後賽題目。每日挑戰 12/8 起才出新題型。
- 2026-12-07：Antigravity 測試生圖額度時成功擠出 1 張完成第 70 位 `zach-neto`（`gemini-01.png`，附臉部參考照、紅衣白褲＋正面斜角右打擊球瞬間，檢查無字無隊徽通過並已跑 `build_cards.py`），累計進度 **70 / 150**（還差 80 位）；但接著畫第 71 位 `ranger-suarez` 立刻再度觸發同一個週額度上限（HTTP 429，剩餘 **97 小時 18 分**，仍為 **2026-12-11 18:01** 重置）暫停。
- 2026-12-07：卡冊完成（GAME_DESIGN §4.8）：圖鑑「📒 卡冊」進入；3×3 九宮格、頁數不限、每頁自己的標題；三種樣式每頁自選（A 皮革活頁夾、B 米色剪貼簿〔預設〕、C 深色展示框；使用者：三種都做讓玩家切換）；編輯模式可換位置、拿掉、刪頁；點卡開卡片詳細；整頁下載 PNG；賣掉的卡自動拿出卡冊。存檔 `state.binder`。
- 2026-12-09：球場頁＋全壘打大賽（GAME_DESIGN §12.1）：上方第 5 頁「球場」；選打者卡（力量看全壘打數、準度看 OPS）和餵球投手（控球看 WHIP，可以不選＝發球機），稀有度只影響金幣倍率；捕手視角 canvas，點螢幕揮棒（pointerdown 算時機），10 個出局數；第一次玩先練 3 球。紀錄存在 `state.derby`，卡片詳細也看得到。自動測試用 `?dbytest` 開 `window.__dby`（`__dby.skip()` 跳過開場）。
- 2026-12-09：全壘打大賽畫面改版（GAME_DESIGN §12.1 畫面和音效）：外野看台＋大螢幕是插畫 `art/_park/stadium-night.jpg`（提示詞和圖上量好的位置在 `art/_park/README.md`，程式裡是 `derbyplay.js` 的 `STADIUM`，換圖要重量）；打者背影印名字背號、投手印隊名背號；開場 VS、大螢幕、全壘打鏡頭、煙火、金幣飛行。
- 2026-12-10：全壘打大賽時機放寬、出局種類變多（平飛、滾地、內野高飛、界外）、自動校正早晚（GAME_DESIGN §12.1）。校正值存在 localStorage `mdp-derby-cal`（每支手機自己的，不在存檔裡）。打者握棒照主審視角照片調：雙手在頭旁邊離本壘遠的那側，抬起手肘那隻手握上面。
- 2026-12-09：使用者要試 ChatGPT 網頁版手動畫：`gemini_prompts.py --chatgpt` 產生 `art/提示詞_給ChatGPT.md`（從卡池**最後面**往前取 10 位，跟 Antigravity 從前面畫不重疊），存成 `art/<slug>/gpt-01.*`。**Antigravity 畫之前先看該球員資料夾有沒有 `gpt-01`，有就跳過。**
- 2026-12-10：ChatGPT 網頁版試畫菊池：畫風差太多（滿版網點、改了又太平），不用。改回 Gemini App（Nano Banana 3）＋本人照片：畫風跟系列一致，`yusei-kikuchi/gemini-01.jpeg` 直接用。`gemini_prompts.py` 的 Gemini App 版說明改成用本機照片、從卡池最後面往前排。`jj-bleday`：Gemini App 畫的球在打者身後、改不好 → API 修成球往左上飛（打擊方向），存 `gemini-01.png`（原圖 `_old-app-src.jpeg`）。Gemini App 再畫 6 位（Schmitt、H. Brown、Eldridge、Carrigg、Jump、Abbott），使用者審過都通過。提示詞：打者頭盔跟 `CAP` 同色（紅人等紅頭盔）。API 累計約 2.52 美元。
- 2026-12-10：`gemini_api_draw.py` 加 `--model 3`（Nano Banana 3，官方價格跟 2.1 一樣 0.0336 美元／張；Antigravity 自己也不確定用哪個模型）。同一提示詞畫 `sal-stewart` 比較：3 畫風較乾淨、臉較像，但這張畫成左打、球的位置錯、鞋上有勾勾標誌；2.1 那張使用者選用（`gemini-01.png`）。再比 `kyle-karros`（甩棒）：兩張都通過，使用者覺得 2.1 顏色比較像 → 2.1 當 v1、3 當 v2。API 預設仍是 2.1。API 累計約 2.65 美元。
- 2026-12-10：使用者覺得 Karros v2（Nano Banana 3）的洛磯紫偏藍 → 提示詞 `PRIMARY_FIX` 把洛磯主色改成 #4B2E83（只影響生圖，卡框不變），`data/uniforms.txt` 洛磯球衣寫明「真正的紫色、不是海軍藍或藍紫」。
- 2026-12-10：`hunter-goodman` 用 API 畫 2.1（v1）和 3（v2），洛磯紫修正有效。**使用者決定：同一位球員的其他版本（v2 以後）可以用 Nano Banana 3 畫**（`gemini_api_draw.py --model 3`；畫風較乾淨、全身構圖，跟系列差不多）；第一版仍以 Antigravity／Gemini App／API 2.1 為主。**同一位球員的各版本動作必須不一樣**（使用者要求；畫新版本前先看既有版本用了哪個動作，`--pose` 換一個；**左右手畫反時不要用翻轉救**：翻轉會連握棒上下手一起反，使用者看還是錯 → 直接換動作重畫）。Karros：v1 甩棒（2.1）、v2 擊球瞬間、v3 準備抬腿（3）；Goodman：v1 收尾（2.1）、v2 甩棒（3）；同動作的舊 v2 留本機 `_old-02-samepose`。API 累計約 2.89 美元。
- 2026-12-10：用 Nano Banana 3 幫 5 位明星畫第二版（動作跟 v1 不同）：Judge 甩棒、大谷（打者）甩棒、Skenes 抬腿、Skubal 抬腿、山本抬腿。退件：大谷準備揮棒（畫成右打＋胸前草寫字）、Skubal 跨步（畫成右投）、山本出手瞬間（跟 v1 太像）。API 累計約 3.16 美元。
- 2026-12-10：使用者指出左投抬腿正面應該朝另一邊 → `PIT_POSES` 抬腿動作的鏡頭改成依投球手寫明從一壘側（左投）或三壘側（右投）看。只寫一壘／三壘側沒用（還是朝右）→ 再寫明本壘在畫面哪一邊：**正面抬腿時左投朝畫面左邊、右投朝右邊**（使用者規則）。Skubal 重畫後使用者確認正確，當 v2（之前朝右的留本機 `_old-02-faceright`）。API 累計約 3.23 美元。
- 2026-12-10：`colton-cowser` Gemini App 畫的球黏在球棒中段 → API 局部修改（3）讓球往左上飛出去，使用者選這張（原圖留本機 `_old-app-src.jpeg`）。API 累計約 3.29 美元。
- 2026-12-10：Gemini App（Nano Banana 3）一批 10 位裝好（`gemini-01.jpeg`，使用者已看過）：marsee、wacha、dubon、lambert、eury-perez、langeliers、jacob-young、lindor、christian-scott、framber-valdez → 92 / 150。Gemini App 說明檔下一批從 landen-roupp 開始。
- 2026-12-10：Gemini App 再裝 3 位（montero、andrew-alvarez、roupp）；`nick-kurtz` 球黏在球棒中段 → API 局部修改讓球往左上飛（同 Cowser 做法，原圖留本機）。API 累計約 3.33 美元。
- 2026-12-10：金幣調高約 2.5 倍（每日、連勝、快問、闖關、全壘打大賽；GAME_DESIGN §5.3、§6.2、§6.6、§12.1）。例行賽隨機一天的比賽只問誰贏。球場頁改成首頁＋子頁面（`park.js`），加**球探任務**（§12.2，`scout.js`／`scoutrules.js`）：存檔 `state.scout`（`board` 當天任務板、`runs` 派出去的任務，跨天也留著）；派出去的卡不能賣（`store.js` 的 `scoutSerials`）。測試時可在頁面裡改 `app.state.scout.runs[i].end` 讓任務馬上回來。
- 2026-12-10：夜間卡改成**只有背景變夜晚、球員保持原本亮度**（使用者看過比較圖選 D 版，GAME_DESIGN §4.1 `sky`）。每張插畫要有去背遮罩 `art/<slug>/_mask-<檔名>.png`（`scripts/make_masks.py`，rembg isnet-general-use，裝在 `~/.venvs/rembg`，本機跑、免費）；`build_cards.py` 會先自動補缺的遮罩（重畫過的也會重做）再寫進 cards.json 的 `mask`。沒有遮罩的插畫夜間版退回舊的整張調色。
- 2026-12-10：使用者指出雙城深藍球衣是舊款，現在主要是**灰色條紋**（紅字深藍外框背號、紅腰帶）→ `data/uniforms.txt` MIN 改灰色條紋配同款條紋褲；`gemini_prompts.py` 加 `NUM_COLOR` 指定背號顏色。Jeffers 的 Gemini App 深藍圖用 API 局部修改換成灰色條紋（原圖留本機）；Keaschall 深藍留 v1，用 Nano Banana 3 畫灰色條紋 v2（準備抬腿）。API 累計約 3.39 美元。
- 2026-12-10：Gemini App 再裝 8 位（langford、jordan-walker、buxton、julio-rodriguez、caglianone、rumfield、leahy、urena）→ 105 / 150。Caglianone 球黏球棒 → API 局部修改讓球往左上飛；Langford Gemini App 畫成手相反、API 抬腿版又畫成左打 → API 擊球瞬間（pose 0）通過。API 累計約 3.49 美元。
- 2026-12-11：介面改版（GAME_DESIGN §11）：加**主頁**（`js/home.js`），手機選單移到下方（卡店、圖鑑、中間圓形主頁、問答、球場），電腦維持上方；設定從主頁 ⚙ 進去。主頁三種風格（A 休息室、B 球場大螢幕、C 收藏家桌子）在設定選；每頁背景插畫 `art/_bg/`（`scripts/draw_bg.py`，Gemini API 2.1 畫 14 張選 7 張，約 0.47 美元，API 累計約 3.96 美元）。卡店的今日挑戰／球探橫幅拿掉（改在主頁「今日任務」）。王牌卡存 `state.ace`。新手引導已在 2026-12-11 重做（見下一行）。
- 2026-12-11：`zack-gelof` 球黏球棒 → API 修（往右上飛）；`noah-cameron` Gemini App 一次過 → 107 / 150。打者動作 0「擊中球的瞬間」改寫成「球剛離開棒頭、往揮棒方向飛」（之前 4 張都畫成球黏在球棒中段）。API 上限使用者已調高，累計約 4.00 美元。
- 2026-12-11：隱藏成就完成（GAME_DESIGN §4.9，`js/ach.js`）：26 個，入口在主頁「收集進度」；沒達成只顯示 ？？？＋星數；達成跳通知、「主頁」紅點、今日任務多一格，到成就頁領取（卡包領了直接開）。每次 `refresh()` 檢查；**開卡包動畫播完才算那些卡**（`app.seenUpTo`，pack.js 播完更新），打全壘打大賽時也先不檢查。存檔 `state.ach`（`got`、`claimed`、`n` 計數：每日全對天數、球探完成／全符合／帶回卡包，從上線後算）。「整隊到齊」改成 5 位全部（有幾隊只上線 1～2 位）。
- 2026-12-11：Gemini App 一位一位畫（Claude 用 SendUserFile 把畫風樣本＋照片傳給使用者，提示詞貼在對話）：sanoja、brooks-lee（App 兩次握棒錯 → API 抬腿版）、canzone → 110 / 150。`gemini_prompts.py` 動作改成依球員 id 固定分配（原本照批次順序，一次畫一位時打者永遠拿到動作 0）。API 累計約 4.03 美元。
- 2026-12-11：再裝 kirk、taj-bradley、andres-gimenez → 113 / 150。Giménez：App 畫成完整右打、API 抬腿版抬錯腳 → 使用者提議把 App 圖左右翻轉（背號 0 對稱，翻了不用修）。**翻轉可用的條件**：原圖是完整、一致的反手（站位＋握棒都對得上），而且背號對稱或之後再修背號；Karros 失敗是因為原圖本身手和站位對不上。API 累計約 4.07 美元。
- 2026-12-11：新手引導重做（GAME_DESIGN §11.1，`js/tutorial.js`）：主線照順序（歡迎視窗 → 免費卡包 → 開包 → 王牌卡 → 問答 → 買卡包；下一步在別頁時先指選單上那一頁，`away`），其他玩法第一次進去才跳小提示（圖鑑、球場、球探、第一次解開成就）。直接按被指的東西也算看過。舊版引導走完的存檔全部當作看過（`tut.v2`）；設定有「重新看新手引導」。上方列 z-index 改 8（手機下方選單在它裡面，要蓋過引導被指的東西）。
- 2026-12-11：使用者用 Gemini App 一次畫 10 位（Webb、Soto、Mitchell、Aranda、岡本、Hicks、Nick Martinez、Reynolds、Gilbert、村上）→ 123 / 150。左右手錯 3 張（Soto 整張右打、Hicks 和 Reynolds 握法反）→ API（Nano Banana 3）換動作重畫；Hicks 擊中瞬間版球又黏在棒子中段 → API edit 移到棒頭左上方。API 累計約 4.23 美元。
- 2026-12-11：再裝 sean-burke（App）、riley-greene、alec-burleson → 126 / 150。Greene、Burleson 在 App 左右手反 → API pose 2；Burleson API 又畫成完整右打 → 左右翻轉＋API edit 只修鏡像背號（edit 自己加了米色外框，本機裁掉再縮回原尺寸）。**API edit 可能自己加外框，修完要看四邊。** API 累計約 4.33 美元。
- 2026-12-11：Antigravity（後端已自動升級為 `gemini-nano-banana-3`）18:55 接力完成 **9 位**新球員正式無字風格 D 插畫（全部附本人參考照、`cj-abrams` 起全面改用 `style-swatch.png` 避免照抄背面揮棒、均已補完去背遮罩與 WebP 並更新 `cards.json`）：`ranger-suarez`、`steven-kwan`、`cj-abrams`（初稿背面揮完棒退件重畫正面甩棒）、`jake-bauers`、`ty-france`、`brayan-rocchio`、`gunnar-henderson`、`nolan-arenado`（裁除米色細邊）、`cody-bellinger`，累計進度 **135 / 150**（只剩最後 15 位！）；第 10 位 `jazz-chisholm-jr` 碰到 5 小時額度上限（HTTP 429，約 4 小時 30 分後重置）暫停，已自動排今晚約 **00:00** 接力。
- 2026-12-11：使用者檢查 Antigravity 的 9 位：只有 ty-france 左右手反 → API（Nano Banana 3）pose 2 重畫（原圖 `_rejected-ag-hands.png`）。API 累計約 4.37 美元。
- 2026-12-12：Antigravity 00:00 自動接力一輪再完成 **11 位**新球員正式無字風格 D 插畫（全數附本人照片＋`style-swatch.png`、已自動補遮罩與 WebP 並更新 `cards.json`）：`jazz-chisholm-jr`、`gavin-williams`、`tristan-peters`、`braxton-ashcraft`、`nolan-mclean`（局部清除胸口隊名字樣）、`chase-delauter`、`sonny-gray`、`dansby-swanson`、`jeremy-pena`、`shane-baz`（金鶯白前片橘帽簷黑帽）、`mike-trout`，累計進度 **146 / 150**（只剩最後 4 位！）；第 12 位 `oneil-cruz` 碰到 5 小時額度上限（HTTP 429，約 4 小時 39 分後重置）暫停，已依使用者要求取消自動排程。
- 2026-12-12：**150 / 150 全員有插畫**。Antigravity 沒照交辦句在 dansby-swanson 停，多畫了 Trout、Baz、Peña，和使用者 App 畫的重疊 → 使用者決定兩張都留（Antigravity 當 gemini-01、App 當 gemini-02.jpeg）。App 另畫 Jung、Rodriguez、Baldwin、Cruz。修正：tristan-peters 畫成右打 → 翻轉＋API 修背號；dansby-swanson 球黏在棒上 → API edit；Baldwin、Cruz 甩棒姿勢看起來像右打（左腳在前）→ 翻轉＋API 修背號（甩棒時球棒已離手，翻轉不會有握法問題）。API 累計約 4.50 美元。
- 下一步：插畫全部完成；之後只有使用者要求時才畫第二版（不同動作，Nano Banana 3）或修圖。
- 2026-12-11：卡片等級頁（GAME_DESIGN §4.3）：還沒開到過的等級不給看卡面，改成等級顏色外框的「？」剪影卡（`.tg-lock`），文字照舊。存檔新增 `tiers`（開到過的等級，賣掉也算；舊存檔用現有卡＋`ed` 補），在 `playOpening` 播完才記，不爆雷。
- 2026-12-11：iPhone（iOS 26 Safari）手機下方選單捲動後卡在畫面中間 → 手機時 `main.js` 把 `<nav>` 從 sticky 的上方列搬到 body 最外層（電腦寬度搬回上方列）。WebKit 本身也有 fixed bottom:0 在網址列縮放時跑位的 bug，搬出來後要請 iPhone 使用者再確認。
- 2026-12-11：手機進遊戲、開包很慢（朋友開 10 包卡片翻不開）：插畫原圖 PNG 一張 0.7～1.6 MB，開 10 包要下載 20 MB 以上，開包時要等插畫下載完才能翻。→ `make_web_art.py` 轉成寬 800 的 WebP（一張約 75 KB，158 張 258 MB → 12.5 MB），`card.js` 的 `artImage()` 先讀 `web/*.webp`、沒有才讀原圖；`playOpening` 開始時照順序先下載這次所有卡的插畫。模擬 3 Mbps：主頁 27.6 秒 → 3.7 秒、開 10 包下載 20.6 MB → 0.8 MB、每張不用再等。原圖不動（下載、重畫、遮罩用）。
- 2026-12-11：用 Playwright WebKit（Safari 引擎，`p.devices["iPhone 15"]`）測一輪：沒有 JS 錯誤、各頁沒有橫向捲動。修兩個：(1) 開包翻開後名字＋按鈕蓋住卡片下緣（iPhone 看得到的高度只有 568～740，而且 iOS 的 vh 比看得到的還高）→ 手機的開包卡片改用 `dvh` 算大小、放高一點；(2) 開包時底下頁面的新手引導小框透出來 → `body:has(#opening:not(.hidden)) .coach` 藏起來。**注意**：這台的無頭 WebKit 不畫 3D（rotateY、backface-visibility 都無效），卡片翻面前會看到鏡像的正面，是測試環境的限制、不是遊戲的 bug；iOS 網址列縮放造成的 fixed 跑位也測不出來。WebKit 缺的 libavif16／libgav1／libyuv 用 `apt-get download` 解到 scratchpad 的 webkit 複本裡，不用 sudo。
- 2026-12-12：手機開包翻開後，卡片跟名字中間空太大（使用者回報）→ pack.js 先把名字＋按鈕做好、量高度（`--ui-h`），overlay 加 `.carding`，卡片＋文字當成一組放在畫面正中間、中間固定留 18px。單包、十包（多一顆「全部翻開」）、名字兩行都會自動對齊，不用分兩種版面；只在手機的 media query 裡，電腦版沒變。
