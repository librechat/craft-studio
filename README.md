# 推活 B8 硬卡套（咕卡）試妝工作室

純前端靜態網頁工具，讓推活／咕卡玩家上傳偶像小卡照片（**100% 本機瀏覽器運算，絕不上傳伺服器**），於 B8 標準比例硬卡套上即時試妝與配色。

* **線上預覽（GitHub Pages）：** https://librechat.github.io/craft-studio/
* **開發進度與規格文件：**
  * [專案設計與開發路線圖](docs/PROJECT_PLAN.md)
  * [委外美術與素材交稿規格書](docs/ASSET_SPEC.md)

## 目前已完成功能（Milestone 0 ～ Milestone 4）
* **純靜態零後端架構：** Next.js (App Router) + TypeScript + Tailwind CSS (`output: 'export'`)。
* **本機小卡上傳、構圖與取色：**
  * 內建無版權示範小卡免上傳體驗；本機上傳全程採用 `URL.createObjectURL`。
  * 支援 B8 內框（`69:98`）內直接拖移小卡位置與 `100%～300%` 縮放（絕不露白邊），並可隨時點擊「重新抓色」僅採樣目前可視區域。
  * 獨立解耦之 OKLab 感知取色模組（`src/lib/colorExtractor.ts`），自動提取 3 個主要色票。
* **OKLCH 應援配色引擎（60 : 30 : 10）：**
  * 透過 `culori` 自動生成 **王道舞台風 / 日系溫柔莫蘭迪風 / 暗黑學院風** 3 套方案，妥善處理純黑白灰無彩色邊界與 `clampChroma` sRGB 色域裁切，並以 CIEDE2000 歸類台灣手作材料色名。
  * 雙分頁配色工作室（「整卡應援配方」vs.「單件換色」），支援自訂應援基準色與最近 5 個套用自訂色記憶。
* **兩層式 SVG B8 卡套構圖編輯器（3 套風格）：**
  * **絲帶痛卡套風 / 奶油膠浮雕風 / 韓系貼紙咕卡風**（兩層 SVG 含 `multiply` 立體陰影，保留中央 65% 臉部安全區）。
  * 底層邊框不可移動但支援分區獨立換色（含奶油膠單色／雙色交錯）。
  * 模組化表層裝飾配件可自然超出卡框外緣，點擊高亮邊框即可直接拖拉移動、縮放（`50%～300%`）、旋轉、左上複製、右上刪除；支援配件列表順序輪替高亮。
* **純 Native Canvas 2D 施工圖匯出與社群分享：**
  * 捨棄 `html-to-image`，以純 Native Canvas 2D 合成 `1080×1350` PNG 施工圖（含小卡裁切、兩層 SVG `multiply` 陰影與出血邊、60:30:10 色票、精簡材料清單與網站浮水印），並針對 iOS Safari / LINE / IG 內建瀏覽器提供長按存圖防呆。
  * 支援 **Threads / X / Instagram / LINE** 分享頁跳轉並自動帶入推活分享短文。

## 本機開發

```bash
npm install
npm run dev
```

開啟 http://localhost:3000 即可預覽。

```bash
npm test          # 執行 Vitest 單元測試
npm run typecheck # 執行 TypeScript 型別檢查
npm run build     # 產出純靜態 out/ 目錄
```
