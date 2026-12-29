# sonic-demos-2

SONIC 網站（537sonic.cc）的大型互動展示，接續 [537SONIC/sonic-demos](https://github.com/537SONIC/sonic-demos)。前一個 Repo 在 2026-12-23 已經接近 GitHub Pages 單一網站 1 GB 的上限，因此之後新增的大型作品放在這裡。

> **2026-12-27 起不再新增大型作品。** 全站合計約 890 MiB，接近 1 GB 上限。新作品請放 [537SONIC/sonic-demos-3](https://github.com/537SONIC/sonic-demos-3)（https://demo3.537sonic.cc/ ）。既有作品留在這裡，網址不變。

- 網址：https://demo2.537sonic.cc/
- 部署：`main` 分支根目錄，GitHub Pages（Deploy from a branch）。`CNAME` 與 `.nojekyll` 不可刪除。
- 每個作品一個資料夾，命名 `<主題>-<YYYYMMDD>/`，作品原檔照原樣放，不修改。
- 新增作品時，同步更新下方表格與 `index.html` 清單。
- 主站的介紹頁、Works 索引仍放在 537SONIC/537sonic.cc，並以絕對網址連到這裡。
- `sonic-demos` 的既有作品留在原處，網址不變。
- 新增大型檔案之前先計算全站大小，合計要低於 1 GB，單一檔案要低於 100 MB。

| 資料夾 | 內容 | 主站介紹頁 |
|---|---|---|
| `arcade-20261227/` | 537 PLAY × 537 TV 的遊戲接手程式、動畫與影音播放檔。選片、節目表及封面放在主站，依需要讀取本目錄與既有原作。SONICAST 第 4 集沿用 `sonicast-20261227/` 的原片。 | https://537sonic.cc/arcade/ |
| `sonicast-20261227/` | SONICAST 影集《我的上司是喪屍》第 4 集起的影片檔（720p MP4，第 4 集約 77 MB），由頻道頁載入。第 1 到 3 集在 sonic-demos 的 `sonicast/` | https://537sonic.cc/share/sonicast/ |
| `rooftop-ramble-endless-20261227/` | 《屋脊漫遊》無限延伸版第 4 版，放映室第 19 卷。用《橘勢不妙》v10 的模型與引擎重做，兩隻小貓一直往前走，12 種主題、650 格街區隨機接續，走過的路不再回來。像素畫風與動畫描邊可以切換。第 4 版新增照片與旅途相簿、天氣，以及真實錄音的配樂與環境聲。這裡放網頁、錄音與程式（每一版約 8 MB），街區與第 2、3 版的配樂約 74 MB 在 sonic-demos-3 的同名資料夾，小貓走近時才載入。網址加上 `?fps=1` 會量 60 秒的流暢度，結果只留在使用者的裝置。第 3 版在 `v3/`，仍使用 `tape-b99fd6f5df.js`。第 2 版在 `v2/`，仍使用 `tape-d17549bd12.js`。第 1 版在 `v1/`，仍使用本資料夾的 `tape-b6933182a7.js` 與 `files-b9e8cdb8/`（約 41 MB），不可刪除。放映室第 12 卷的版本仍在 sonic-demos 的 `rooftop-ramble-glb-20261216/` | https://537sonic.cc/share/tape-deck-20261209/?collection=games&tape=19 |
| `fiona-annie-live2d-20261226/` | 《Fiona × Annie》手繪 Live2D 雙人可動人偶錄影工坊：單檔約 390 KB，內嵌 Fiona（比例修正版 19 圖層）與 Annie（原比例 15 圖層），支援 WebGL 網格變形、彈簧物理、單人／雙人同台、麥克風與音檔即時對嘴、10 種動作快捷鍵、純舞台 MP4／WebM 錄影及分層 PSD 匯出 | https://537sonic.cc/share/fiona-annie-live2d-20261226/ |
| `cm108g-become-judy-series-20261226/` | 《Become Judy: From One Person to a Company》，CM108G 大學部英文授課管理學全學期八集 3D 互動連續劇（第 1–18 週與 12 月 7 日分支劇情）。含 Three.js 劇場引擎、138 件 CC0 3D 物件、190 條英文配音（約 36 分鐘）、17 個互動決策檢核點與學習筆記匯出，合計約 24 MB | https://537sonic.cc/class/cm108g-1151/series/ |
| `air-shot-20261226/` | 《空氣投籃》Air Shot，十二個生活場景的 3D 投籃遊戲，把紙團、襪子和手邊的東西投進垃圾桶。單一檔案約 4.6 MB，目前是 v3（12-26 換版），前一版在 `v2/`；`film/` 是兩分鐘直式宣傳短片（MP4）與封面。中英文介面，字型授權在 `licenses/` | https://537sonic.cc/share/air-shot-20261226/ |
| `excuse-me-20261224/` | 《借過》十二關第一人稱趕路限時遊戲 R2.4，更新兩輪場景物件和機場行李箱判定。[12 月 25 日版](excuse-me-20261224/v1/) 及 [版本清單](excuse-me-20261224/versions.json)。故事原型與原創想法 Fiona Tien，關卡設計與遊戲企畫 Sonic Wu | https://537sonic.cc/share/excuse-me-20261224/ |
| `orange-situation-20261218/v9.2.1/` | 《橘勢不妙》v9.2.1，2026-12-23 到 12-26 的線上版，七張可以搭車往返的地圖。多檔版（`index.html`＋`assets/`＋`town/`），合計約 40 MB，搭車時才載入該地圖。最新版與 v7.1.1 以前的舊版在 sonic-demos 的 `orange-situation-20261218/` | https://537sonic.cc/share/orange-situation-20261218/ |
| `taiwan-rider-23-20261226/` | 《騎在台灣》第 23 版第 5 階段修訂 5。調整著色程式暖機、車流與雨夜街景繪製。另修正逢甲攤位燈切換，預先準備北宜巡邏車與雨傘材質，並讓騎士後襬貼合褲頭。載入時，內嵌 SVG 隨車身組裝、街景和光影三個階段切換，支援減少動態效果。量測頁可比較第 22、23 版。 | https://537sonic.cc/share/taiwan-rider-20261121/ |
| `taiwan-rider-22-20261225/` | 《騎在台灣》第 22 版。更新夕照、田野雲影、隧道曝光及雨夜倒影，含兩版流暢度比較與連續 1 公里量測。 | https://537sonic.cc/share/taiwan-rider-20261121/ |
| `taiwan-rider-21-20261224/` | 《騎在台灣》第 21 版，環島與六個關卡，約 27 MB。`fps.html` 是流暢度量測頁，結果只留在使用者的裝置。第 19、20 版仍在原處 | https://537sonic.cc/share/taiwan-rider-20261121/ |
| `yzu-3d-v7-20261224/` | 元智大學 3D 模型館第七版，36 件模型、185 個視角。原檔 `YZU-3D-v7.html` 以 `index.html` 發布，約 52.6 MB，檢視器、模型與材質均已內嵌 | https://537sonic.cc/share/yzu-3d-v7-20261224/ |
| `teaching-journey-run-2026-20261225/` | 《跑過一年》，2026 授課歷程動畫第二版，把 147 場課做成跨城市的立體跑道，約 4.2 MB。第一版《一年，147 場課》在 sonic-demos | https://537sonic.cc/share/teaching-journey-2026-20261225/ |
| `yzu-plein-air-20261225/` | 元智寫生，3D 校園的油畫版。11 個取景、5 種光線，約 28.6 MB | https://537sonic.cc/works/campus-3d/ |
| `gm769a-semester-review-20261225/` | 《讓生意運轉起來》，GM769A 新商業模式 2026 秋季課程回顧影片。19 個個案、25 幅世界名畫，12 分 40 秒，約 33 MB。需要 WebGL2 | https://537sonic.cc/share/gm769a-semester-review-20261225/ |
| `gm769a-semester-review-antigravity-20261225/` | 《從方塊到圓滑》，同一門課的 AntiGravity 版本，3 分 58 秒，約 10 MB。畫面與配樂都放在同一個資料夾 | https://537sonic.cc/share/gm769a-semester-review-20261225/ |
| `judy-restaurant-closing-20261225/` | CM108G 第 16 週延伸影片播放器，Judy 說明兩間韓式餐廳歇業的原因，18 分 4 秒，約 84 MB。`captions/tracks.json` 列出中、英、日、越四個字幕檔，新增語言時加一個 VTT 檔與一筆清單即可。影片著作權屬於 YouTube 頻道「韓國女生 Judy」 | https://537sonic.cc/class/cm108g-1151/handouts/CM108G_W16_Real_Case_Judy_Restaurants_Closed.html |
