# 上傳前檢查

[公開規範](https://537sonic.cc/arcade/publishing/) ｜ [隨庫版本](POLICY.md) ｜ [本庫上架位置](projects.json)

用 Python 3.11 以上、Pillow 及含 ffprobe 的 FFmpeg。從庫根目錄執行。先把要送出的程式與素材加到 Git 暫存區，工具不會幫你提交或刪檔。

1. 先讀 AGENTS.md 和專案交接。新增遊戲時，在 projects.json 新增 path、slug、title、kind、note。課堂限定加上 `"restricted":true`。遊戲目錄建立 AGENTS.md，寫上 slug 及公開規範的完整網址。單獨檔案寫入根目錄 AGENTS.md，附原檔名。
2. 執行 `python3 .github/arcade/preflight.py --prepare`。產生根目錄 arcade-assets.json，列出本次需確認的路徑及摘要。此步驟不代表驗收通過。
3. 在 releases.json 以這些路徑為鍵，填入實際判定及驗證結果。不要把示例當作驗收。每次程式更新後要重算 digest。只改說明文件不必重新填寫遊戲驗收。
4. 執行 `git add -- arcade-assets.json .github/arcade/releases.json`，接著執行 `python3 .github/arcade/preflight.py --staged`。修正錯誤、核對相似內容，檢視 `git diff --cached --stat`。多個提交要用 `--base origin/main` 比對尚未上架的整批變更。未通過不推送。
5. 開 Pull Request，待上架檢查成功才合併。直接推 main 時，從分支發布的 Pages 可能先行更新。需要管理員啟用必要狀態檢查才能在分支端強制執行。請勿把事後通知視為發布前核准。

## 紀錄格式

下例僅說明欄位。分類為 game、program、classroom、material 或 platform。三個去向 arcade、tv、deck 各填 listed、unchanged 或 excluded。課堂限定與純教材三者均用 excluded。program 要另填 duration、resume 和 cover 的驗收布林值。新教材也須說明排除的原因。一般 Blog 文章及既有非遊戲頁文字調整免填。

```json
{
  "play/example": {
    "category": "game",
    "version": "v2",
    "policy": "0.1.48",
    "digest": "換成指令列出的摘要",
    "source": "play/example/index.html",
    "reason": "能操控角色，完成一局後會計分",
    "arcade": "listed",
    "tv": "listed",
    "deck": "unchanged",
    "works": "沿用原索引並更新版本",
    "ready": true, "demo": true, "takeover": true, "versions": true, "cover": true,
    "tests": "填入桌面、觸控、同局接手、回直播及舊版網址的實測結果"
  }
}
```

## 比對範圍

- 核對目前 Git 版本與基準版本內的檔案及常見內嵌資料。排除開發工具、測試、操作文件和指紋清單本身。跨站讀取各站 /arcade-assets.json。只有新增份數會觸發相同內容錯誤。改名搬移不增加份數。
- 解析連續 Base64（解碼後至少 512 bytes）和有界的 gzip 內容。影像及影片比對採樣只能提示近似，不涵蓋所有編碼、壓縮包、裁切及混剪。無法解碼或不同用途要由人員複核。
- 查找共用位置時，在有權讀取的來源庫執行 `python3 .github/arcade/preflight.py --find SHA256`。公開指紋不含路徑。核對正式網址、版本、授權與跨站讀取後才採用。
- 規範更新時，經授權的維護者只發布審閱過的公開文字。以主站 arcade/publishing/policy.md 為準，更新各庫 .github/arcade/POLICY.md、projects.json 的 policy 與 policy_sha256，確認主站及三站內容相符。診斷規則與檢查結果不應包含任何憑證或私人連結。

主站 Pages 每次在建置目錄重算公開指紋，以便一般網站更新也能反映在公開清單中。三個 Demo 站直接從分支讀取，因此必須連同指紋一起提交。各站會依前一版 SHA-256 沿用未改動素材的視覺指紋。

同步時從各庫根目錄執行 `python3 .github/arcade/publish_policy.py 已審閱的公開版檔案 指定的SHA256`。先更新主站，再以相同檔案和摘要更新三個 Demo。不要把私人資料檔傳給這支程式。
