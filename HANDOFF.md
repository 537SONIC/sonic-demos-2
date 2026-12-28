## 2026-12-28｜demo2.537sonic.cc 已驗證兩輪掃描與發布順序

[正式執行](https://github.com/537SONIC/sonic-demos-2/actions/runs/52224631936) 使用 main 的 `eb0d337a`。兩輪各掃描 1,671 個檔案及附件，均無新增異常或解析錯誤。發布工作已確認 Pages 來源為 GitHub Actions，並成功部署。已從正式網址讀回首頁及引用摘要，摘要有 1,671 筆站內路徑與 741 筆跨站目標。

[正常對照與分輪測試](https://github.com/537SONIC/sonic-demos-2/actions/runs/52224706617)、[封裝與部署阻擋測試](https://github.com/537SONIC/sonic-demos-2/actions/runs/52224911639) 使用獨立唯讀分支，沒有變更正式內容。測試頁只在指定輪次引用不存在的講義。第一輪失敗而第二輪通過、第一輪通過而第二輪失敗，兩種情況下的封裝和發布工作都由 GitHub 標記為 skipped。正常對照允許進入下一步。故障測試的紅色狀態符合預期，兩輪報告的驗證步驟均成功。

後續維護請先查正式執行的兩輪報告。任一輪失敗都要修正再重跑，切勿改由分支直接發布。這次驗證涵蓋掃描器與發布順序，沿用既有未解析引用基準。

## 2026-12-28｜demo2.537sonic.cc 全站連結與文件檢查

正式工作流程為 site-quality.yml。已確認 Pages 由 GitHub Actions 發布，請維持此設定。
- 工作流程在每次 PR 及正式發布檢查兩輪。檢查內容與限制見 AGENTS.md。報告保留七天。直接執行方式為 python3 .github/quality/check.py _site reports，先安裝同目錄 requirements.txt。
- 主站負責驗證 SONIC-downloads 的下載資料、檔案大小與 SHA-256，並掃描下載的文件與壓縮檔。三個 Demo 各自掃描本站並讀取其他站的引用摘要。摘要 site-quality-v1.sha256 只提供雜湊，不包含私人檔案位置或 QR Code 原文。
- 四站首次安裝時，只有指定安裝前版本可以在摘要尚未發布時使用 initial 內的比對資料。之後讀不到摘要就會擋下發布。需要保留的動態資源請在實機另行操作。
- 接手時查最近一次發布的兩輪報告、核對正式站摘要及 Pages 來源。若有跨站刪檔衝突，先清除來源站對舊檔的引用，再重新發布。
