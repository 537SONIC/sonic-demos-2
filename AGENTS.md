# sonic-demos-2｜537 PLAY 上架與改版

## 網站上線前的兩輪檢查

所有網站變更都先開 Pull Request，確認 Site quality / two rounds、遊戲上架檢查及相關測試通過才合併。移動或移除檔案前，先把新目的地上線，再更新四站引用、講義、QR Code 與下載索引。若其他站仍指向原檔，先更新引用站，最後移除原檔。保留原入口與存檔網域。

檢查程式在 .github/quality。每輪重新解析網站、講義、QR Code 與下載連結，按公開摘要交叉比對。兩輪報告都要通過，不能用第二輪掩蓋第一輪失敗。從 Actions 的 site-reports 下載報告，修正後重跑。勿把新問題加進 previous-unresolved。這份基準只記錄安裝前已存在、解析不到的來源與目標組合。部署後請檢查受影響的互動流程、動態網址、第三方短網址和紙本 QR Code。

Pages 的發布來源須為 GitHub Actions。若仍顯示 Deploy from a branch，推送 main 會直接發布；請先由管理員切換來源。不要手動重發未經掃描的成品。


1. 開始前先讀[公開規範](https://537sonic.cc/arcade/publishing/)、[隨庫版](.github/arcade/POLICY.md)、原作 AGENTS.md 與最新交接。有權讀取長期記憶時，另依開工索引讀 WORKFLOW-001、WORKFLOW-010、WORKFLOW-006。私人內容不得放入公開版。
2. 查[原作位置](.github/arcade/projects.json)。新作一開始就支援就緒、即時 DEMO、同局接手及共用入口。舊作下次改版時逐步轉換。保留版本與網址。課堂限定維持限制。分別核對 537 PLAY、537 TV、獨立卡帶放映室與 Works。
3. 加入素材前先查四站。依[上傳前檢查](.github/arcade/README.md)更新登錄及指紋，從根目錄執行 `python3 .github/arcade/preflight.py --staged`。確認內容和測試後，依授權提交。優先經 Pull Request 讓 Actions 在合併前檢查。
