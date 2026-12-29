# 屋脊漫遊｜537 PLAY 改版

識別 `rooftop` · 無限延伸版與共用載入程式

改版前先讀根目錄 AGENTS.md、本專案最新交接與[公開規範](https://537sonic.cc/arcade/publishing/)（[隨庫版](../.github/arcade/POLICY.md)）。有權讀取長期記憶時，依開工索引核對 WORKFLOW-010、WORKFLOW-006。

依既有授權範圍維護。保留歷代版本、網址、共用素材與播放相容性。 新遊戲由原作提供 DEMO、就緒與同局接手。舊遊戲在下次改版時逐步轉換。先查四站共用檔，再依[上傳前檢查](../.github/arcade/README.md)紀錄遊戲區、537 TV、獨立放映室與 Works 的處理結果。

本資料夾同時放五個版本：

- `index.html` 與 `tape-aab03ce44c.js` 是第 5 版（2026-12-30），修正掛帶、手把、足球花紋與手部穿模。配樂的樂器單音、環境聲與音效的錄音，以及雲圖都在 `shared/`。街區在 sonic-demos-3 的同名資料夾：有更動的 294 格在 `files-e3fd19ac/`，其餘沿用第 2 到 4 版的 `files-dbbcb10d/`。3D 模型沿用 `shared/town-models-v1.js` 指向的共用檔。
- `v4/index.html` 是第 4 版的固定網址。它和 `arcade-20261227/games/RAMBLE4/` 仍會讀取 `tape-56fc88ec9a.js` 與 `shared/`，不可刪除。
- `tape-276c07ac72.js` 是第 4 版上線當天的前一份程式，差別只有說話框的修正。放映室的入口頁換用新程式之前還會讀取它，之後就沒有網頁使用，要刪除仍須先取得 SONIC 的同意。
- `v3/index.html` 是第 3 版的固定網址。它和 `arcade-20261227/games/RAMBLE3/` 仍會讀取 `tape-b99fd6f5df.js` 與 `shared/`，不可刪除。
- `v2/index.html` 是第 2 版的固定網址。它和 `arcade-20261227/games/RAMBLE2/` 仍會讀取 `tape-d17549bd12.js` 與 `shared/`，不可刪除。
- `v1/index.html` 是第 1 版的固定網址。它和 `arcade-20261227/games/G19/` 仍會讀取 `tape-b6933182a7.js`、`files-b9e8cdb8/` 與 `shared/`，這些檔案不可刪除。第 2 到 5 版也讀取 `files-b9e8cdb8/assets/pixel-palette.json`。

五個版本的 537 PLAY 銜接頁共用 `arcade-20261227/games/G19/hand.js`。修改這個檔案時，五個版本的接手與返回都要試過。
