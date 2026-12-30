# MiruDeck 獨立網域與 Google AdSense 啟用指南（Milestone 10）

目前網站的 AdSense 腳本載入器、安全廣告版位、4 語「關於與使用指南（`/about/`）」與「隱私權政策（`/privacy/`）」、OpenGraph 社群預覽圖、`robots.txt`、`sitemap.xml` 皆已全部就緒。  
在**未設定環境變數前，全站不會發出任何外部廣告請求，也不會出現空白廣告框**。

---

## 步驟 1：綁定正式頂層網域（Custom Domain）

> **重要提醒：** Google AdSense 審核要求使用**獨立頂層網域**（例如 `mirudeck.com`），無法直接以免費子網域 `*.pages.dev` 或 `*.github.io` 申請。

1. 在 Cloudflare Registrar（成本價，無續費加價）或其他網域商購買網域（例如 `mirudeck.com`）。
2. 進入 Cloudflare Dashboard → **Workers & Pages** → 點選 **`mirudeck`** 專案 → **Custom domains** → **Set up a custom domain**。
3. 輸入 `mirudeck.com`（可選加 `www.mirudeck.com` 並轉址至主網域），照畫面確認 DNS 自動設定並等待 SSL 憑證生效（約 1～5 分鐘）。
4. 進入專案 **Settings → Variables and Secrets → Production**，新增：
   * `NEXT_PUBLIC_SITE_URL` = `https://mirudeck.com/`
5. 重新觸發一次部署（或在下一個 git push 自動建置），確認 `https://mirudeck.com/sitemap.xml` 與 `https://mirudeck.com/robots.txt` 已指向正式網域。

---

## 步驟 2：提交 Google AdSense 網站審核

1. 登入 [Google AdSense](https://www.google.com/adsense/) → **網站（Sites）** → **新增網站**，輸入 `mirudeck.com`。
2. 記下 Google 提供的發布商 ID（格式如 `ca-pub-1234567890123456`）。
3. 建立檔案 `public/ads.txt`，貼入 Google AdSense 指定的授權賣方列（替換為你的真實發布商 ID）：
   ```text
   google.com, pub-1234567890123456, DIRECT, f08c47fec0942fa0
   ```
4. 在 Cloudflare Pages 的 **Production 環境變數**新增：
   * `NEXT_PUBLIC_ADSENSE_CLIENT` = `ca-pub-1234567890123456`
5. 推送 `public/ads.txt` 上 GitHub 觸發自動部署，確認：
   * `https://mirudeck.com/ads.txt` 可正常存取。
   * 檢視網頁原始碼 `<head>` 出現 `<meta name="google-adsense-account" content="ca-pub-...">`。
6. 回到 AdSense 後台點擊「要求審核」（通常需 3～14 天）。

---

## 步驟 3：審核通過後開啟兩個安全廣告版位

MiruDeck 刻意將廣告限制在**零干擾、防誤觸**的兩個安全區域（絕不出現在手機 `h-dvh` 固定畫布內，也絕不出現在匯出／底紙彈窗內）：

1. 在 AdSense 後台 → **廣告（Ads）** → **依廣告單元（By ad unit）** → 建立兩個 **多媒體廣告（Display ads）**：
   * **單元 A（桌機工作室下方橫幅）**：建議選「水平（Horizontal）」響應式，記下純數字 `data-ad-slot`。
   * **單元 B（關於指南／隱私頁尾）**：建議選「自動（Auto）」響應式，記下純數字 `data-ad-slot`。
2. 在 Cloudflare Pages **Production 環境變數**新增：
   * `NEXT_PUBLIC_ADSENSE_SLOT_STUDIO_FOOTER` = `<單元 A 的 Slot ID>`
   * `NEXT_PUBLIC_ADSENSE_SLOT_CONTENT` = `<單元 B 的 Slot ID>`
3. 觸發一次重新部署即可自動顯示廣告版位！

---

## 步驟 4：海外流量合規檢查（建議於開廣告時一併勾選）

由於 MiruDeck 支援繁中／日／韓／英四語並面向全球推廣：
* 在 Google AdSense 後台 → **隱私權與訊息（Privacy & messaging）** 中，開啟 Google 原生免費的 **歐洲法規（GDPR）** 與 **美國州級隱私權** 同意訊息，免額外寫前端套件即可滿足歐美訪客合規要求。
