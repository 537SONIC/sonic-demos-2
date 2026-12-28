## 2026-12-28｜demo2.537sonic.cc 全站連結與文件檢查

正式工作流程為 site-quality.yml。切換前請確認 Settings → Pages → Source 為 GitHub Actions，分支發布無法保證會等待檢查。
- 工作流程在每次 PR 及正式發布檢查兩輪。檢查內容與限制見 AGENTS.md。報告保留七天。直接執行方式為 python3 .github/quality/check.py _site reports，先安裝同目錄 requirements.txt。
- 主站負責驗證 SONIC-downloads 的下載資料、檔案大小與 SHA-256，並掃描下載的文件與壓縮檔。三個 Demo 各自掃描本站並讀取其他站的引用摘要。摘要 site-quality-v1.sha256 只提供雜湊，不包含私人檔案位置或 QR Code 原文。
- 四站首次安裝時，只有指定安裝前版本可以在摘要尚未發布時使用 initial 內的比對資料。之後讀不到摘要就會擋下發布。需要保留的動態資源請在實機另行操作。
- 接手時查最近一次發布的兩輪報告、核對正式站摘要及 Pages 來源。若有跨站刪檔衝突，先清除來源站對舊檔的引用，再重新發布。
