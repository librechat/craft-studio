# 推活 B8 硬卡套（咕卡）裝飾配方產生器 — 專案設計與工作流程紀錄

> **建立日期：** 2026-12-22  
> **專案目錄：** `e:\CraftStudio`  
> **狀態：** Milestone 4 已完成，準備進入 Milestone 5

---

## 1. 專案背景與商業目標

打造一款「**零即時客服、零實體庫存、零主機維護成本**」的小規模副業網頁工具：

* **核心價值：** 追星族／推活玩家上傳偶像小卡照片，系統在瀏覽器端自動提取主色、套用色彩學生成 B8 硬卡套裝飾配色與即時試妝預覽，並匯出「可分享的構圖施工圖（PNG）」與「一鍵採買材料清單」。
* **變現與擴散模式：**
  1. **自然擴散：** 玩家匯出附帶低調網站浮水印的「小卡試妝＋配色施工圖」分享至 X / Threads / IG / LINE。
  2. **聯盟行銷變現（抗死鏈設計）：** 不綁定容易下架的單一低價小商品，透過設定檔對應至高分潤大型手作材料賣場分類頁或綜合套組（導流蝦皮分潤），並於社群分享預設內文中帶入採購／工具連結。

---

## 2. 技術棧與關鍵技術決議

### 核心技術棧
* **前端框架：** Next.js (App Router) + TypeScript + Tailwind CSS（設定 `output: 'export'` 純靜態部署於 Vercel / Cloudflare Pages，零後端成本）
* **色彩運算：** `culori`（OKLCH 色彩空間運算＋CIEDE2000 色差歸類，將於 Milestone 3 導入優化）
* **隱私與版權原則（強制）：** 上傳的小卡照片**全程僅於瀏覽器本機端處理**（`URL.createObjectURL` / Canvas），絕不上傳至任何伺服器；UI 上須明確標示隱私聲明。
* **介面語言與排版：** 繁體中文（台灣推活／咕卡用語），Mobile-first 響應式設計。

### 關鍵技術決議（已定案）
1. **採用兩層式 SVG 架構（UI 預覽與 PNG 匯出單一來源）：**
   * **裝飾主體層（`decorSvg`）：** 負責底層邊框與模組化配件向量渲染。預覽時即時反映各部件顏色，匯出時直接注入具體 `#RRGGBB` 色碼。
   * **光影立體層（`shadowSvg`）：** 預覽時透過 CSS `mix-blend-mode: multiply` 疊加立體感；PNG 匯出時以 Canvas `ctx.globalCompositeOperation = 'multiply'` 重現一致質感。
   * **共用 B8 座標系：** `viewBox="0 0 380 505"`（外框比例 `76:101`，內框小卡可視範圍 `69:98` 置中，並定義中央約 `65%` 臉部安全可視區）。
2. **不使用 `html-to-image`，改採純 Native Canvas 2D 合成 PNG：**
   * 避開 `html-to-image` 底層 `<foreignObject>` 在 iOS Safari 與 LINE / IG 內建瀏覽器常見的空白、破圖、字型遺失與 `mix-blend-mode` 失效問題。
   * 直接以 Native Canvas 2D 繪製背景、小卡 `object-cover` 裁切、兩層 SVG 向量圖、色票 Hex、精簡材料清單與浮水印，並提供「直接下載／Web Share API／長按預覽圖儲存」三層防呆體驗。
3. **取色模組解耦設計：**
   * 本機圖片取色定義獨立介面與模組，Milestone 1 先完成基礎 3 主色提取，Milestone 3 再無縫升級／串接 OKLCH 應援配色引擎。
4. **分層部件互動與模組化架構（Milestone 2 核心升級）：**
   * **底層邊框（緞帶／奶油膠擠花／細鑽框）：** 固定不可移動，但拆分為多個獨立可上色區段（`BorderSegment`，例如雙層緞帶的外層／內層、多色擠花的交錯花瓣）。
   * **裝飾配件（蝴蝶結、珍珠鏈、愛心／星星／皇冠、貼紙等）：** 以配件登錄檔（Accessory Registry）模組化管理，支援**點擊選取高亮邊框 → 點擊色票換色、移動位置、增減數量**，方便未來擴充新款式與管理。

---

## 3. 規劃資料夾結構

```text
e:\CraftStudio
├── docs/
│   └── PROJECT_PLAN.md             # 本專案規劃與進度紀錄（本檔）
├── next.config.ts                  # output: 'export', images: { unoptimized: true }
├── package.json
├── public/
│   └── demo-card.svg               # 預設無版權示範小卡圖（本機靜態檔，零 CORS 問題）
└── src/
    ├── app/
    │   ├── layout.tsx              # 字型、Metadata、OG 設定
    │   ├── page.tsx                # 主工具頁
    │   └── globals.css             # Tailwind 與預覽器基礎樣式
    ├── types/
    │   ├── color.ts                # 取色介面、色票、OKLCH 配色方案與材料色系型別
    │   ├── canvas.ts               # B8 幾何規格、邊框分區、模組化裝飾配件實例型別
    │   ├── affiliate.ts            # 抗死鏈分潤賣場與材料清單型別
    │   └── analytics.ts            # 數據埋點事件型別
    ├── data/
    │   ├── accessories.ts          # 模組化裝飾配件登錄檔（款式、預設尺寸、向量繪製器）
    │   ├── templates.ts            # 3 套卡套預設構圖（絲帶痛卡套 / 奶油膠浮雕 / 韓系貼紙咕卡）
    │   ├── colorFamilies.ts        # 標準手作材料色系基準表（供 Milestone 3 CIEDE2000 歸類）
    │   └── affiliateShops.json     # 蝦皮分潤綜合賣場設定檔（Milestone 5）
    ├── lib/
    │   ├── colorExtractor.ts       # 獨立取色模組（Milestone 1 基礎實作，可抽換）
    │   ├── colorEngine.ts          # OKLCH 60:30:10 應援配色引擎（Milestone 3）
    │   ├── svgRenderer.ts          # 兩層 SVG（decorSvg / shadowSvg）組裝器（UI 與匯出共用）
    │   ├── exportCard.ts           # Native Canvas 2D 施工圖合成器（Milestone 4）
    │   ├── shareHelpers.ts         # 社群分享（X / Threads / IG / LINE）整合工具（Milestone 4-5）
    │   ├── materialResolver.ts     # 依當前構圖與配色解析精簡材料與採購清單（Milestone 4-5）
    │   └── analytics.ts            # 統一埋點封裝（console.log 預留）
    └── components/
        ├── StudioWorkspace.tsx     # 中央工作區與主狀態管理
        ├── CardUploader.tsx        # 本機小卡上傳鍵、示範模式切換與隱私宣告
        ├── SwatchPanel.tsx         # 色票顯示與點擊上色互動（M1 基礎 -> M3 升級 OKLCH 方案）
        ├── B8Stage.tsx             # B8 雙層 SVG 互動預覽畫布（點擊選取高亮、拖拉移動）
        ├── LayerInspector.tsx      # 選中裝飾部件操作列（換色、位置微調、數量增減）
        ├── TemplateSwitcher.tsx    # 3 套構圖切換與底層邊框配色模式
        ├── ExportShareModal.tsx    # PNG 施工圖預覽、下載與社群分享頁（M4）
        └── ShoppingListPanel.tsx   # 蝦皮分潤採購按鈕與清單（M5）
```

---

## 4. 核心 TypeScript 型別設計（配合新版互動需求）

### 4.1 取色模組介面與配色型別（`src/types/color.ts`）

```ts
export interface ExtractedSwatch {
  id: string;
  hex: string;          // #RRGGBB
  weight: number;       // 像素佔比 0..1
  label?: string;       // 例：「主色 1」
}

/** 獨立取色模組契約：M1 先以 Canvas 像素聚類實作，未來可無痛抽換演算法 */
export interface ColorExtractor {
  name: string;
  extract(image: HTMLImageElement | ImageBitmap, count?: number): Promise<ExtractedSwatch[]>;
}

// --- Milestone 3（OKLCH 應援配色引擎）擴充型別 ---
export type PaletteStyleId = 'idol_stage' | 'morandi_soft' | 'dark_academy';
export type ColorRole = 'primary' | 'secondary' | 'accent';

export interface PaletteSwatch {
  role: ColorRole;
  ratio: 60 | 30 | 10;
  label: string;
  hex: string;
  materialColorName: string;
  recommendedTextHex: '#18181B' | '#FAFAFA';
}

export interface ColorPalette {
  styleId: PaletteStyleId;
  name: string;
  tagline: string;
  inputHex: string;
  isAchromaticInput: boolean;
  swatches: {
    primary: PaletteSwatch;
    secondary: PaletteSwatch;
    accent: PaletteSwatch;
  };
}
```

### 4.2 B8 畫布、不可移動底層邊框與模組化裝飾配件（`src/types/canvas.ts`）

```ts
export type TemplateStyleId = 'ribbon_ita' | 'cream_glue' | 'korean_guka';

/** 目前點擊選取的對象（用於高亮邊框與套用色票） */
export type SelectedTarget =
  | { kind: 'border_segment'; segmentId: string }
  | { kind: 'decor_item'; instanceId: string }
  | null;

/** 固定底層邊框的分區定義（不可移動，但可分部分獨立換色） */
export interface BorderSegmentState {
  id: string;           // 例：'ribbon_outer', 'ribbon_inner', 'cream_odd', 'cream_even'
  label: string;        // 例：「外層緞帶」、「內層蕾絲邊」、「奶油膠 A 色」、「奶油膠 B 色」
  color: string;        // #RRGGBB
  opacity?: number;
}

/** 模組化裝飾配件類型（登錄檔 Key，未來可持續擴充） */
export type AccessoryTypeId =
  | 'bow'
  | 'pearl_corner'
  | 'cream_heart'
  | 'cream_star'
  | 'cream_crown'
  | 'sticker_sparkle'
  | 'sticker_butterfly'
  | 'sticker_letter_tag';

/** 單一可互動裝飾配件實例（支援換色、移動位置、增減數量） */
export interface DecorItemInstance {
  instanceId: string;   // 唯一實例 ID（用於選取、移動、刪除）
  typeId: AccessoryTypeId;
  label: string;
  x: number;            // B8 viewBox X 座標 (0..380)
  y: number;            // B8 viewBox Y 座標 (0..505)
  scale: number;        // 預設 1
  rotation: number;     // 角度 -180..180
  color: string;        // 主填色 #RRGGBB
  accentColor?: string; // 選用點綴色（如珍珠／鑲邊）
}

/** 配件模組規格定義（方便統一管理款式、數量上限與渲染） */
export interface AccessoryDefinition {
  typeId: AccessoryTypeId;
  name: string;
  category: TemplateStyleId | 'universal';
  materialCategory: string; // 對應材料清單分類
  defaultScale: number;
  maxCount: number;         // 單張卡套建議最大數量
  hitRadius: number;        // 點擊與高亮框半徑
}

/** 完整畫布設計狀態 */
export interface CardDesignState {
  templateId: TemplateStyleId;
  borderSegments: BorderSegmentState[];
  decorItems: DecorItemInstance[];
}
```

### 4.3 抗死鏈分潤與分享型別（`src/types/affiliate.ts`）

```ts
export type MaterialCategory =
  | 'b8_toploader'
  | 'ribbon_lace'
  | 'pearl_chain'
  | 'cream_glue'
  | 'resin_charms'
  | 'rhinestone_strip'
  | 'deco_stickers';

export interface AffiliateShop {
  id: string;
  shopName: string;
  platform: 'shopee';
  category: MaterialCategory;
  affiliateUrl: string; // Placeholder URL，後續替換為實際蝦皮分潤短網址
  badge?: string;
}

export type SocialPlatform = 'x' | 'threads' | 'instagram' | 'line';
```

---

## 5. 分階段開發路線圖（Milestones & Checkpoints）

### Milestone 0：專案初始化
- [x] 初始化 Next.js (App Router) + TypeScript + Tailwind CSS 專案結構
- [x] 設定 `next.config.ts` 純靜態輸出（`output: 'export'`、`images: { unoptimized: true }`）
- [x] 設定繁體中文字型、基本版面樣式與單元測試環境（Vitest）
- [x] 確認開發伺服器與靜態建置可正常運行

### Milestone 1：基礎網站製作（含免上傳示範模式）
- [x] **Checkpoint 1：** 介面 — 網站中間顯示 B8 比例工作區域（預設載入無版權示範小卡圖，附隱私聲明）
- [x] **Checkpoint 2：** 介面 — 本機小卡上傳鍵，上傳後工作區域以 B8 內框比例（`69:98`）`object-cover` 置中顯示小卡圖片（全程本機端 `URL.createObjectURL`）
- [x] **Checkpoint 3：** 功能 — 小卡上傳後，透過獨立取色模組（`src/lib/colorExtractor.ts`）於本機提取 3 個主要色票（僅採樣 B8 內框 `69:98` 置中可視範圍，排除裁切外緣），架構上保持介面解耦以利日後替換
- [x] **Checkpoint 4：** 介面 — 於工作區周邊顯示取出的 3 個主色色票（含 Hex 色碼與點擊選定狀態）

### Milestone 2：卡套設計構圖（3 套可即時換色的兩層式向量構圖）
- [x] **Checkpoint 1：** 點擊畫布上的分層部件時，高亮該部件邊框（選取態），再點擊色票即可完成即時換色
- [x] **Checkpoint 2：** 建立模組化裝飾配件系統（`accessories.ts` + 兩層 SVG `decorSvg` / `shadowSvg`），集中管理款式、顏色、位置與數量
- [x] **Checkpoint 3：** 實作 3 套構圖的底層邊框（絲帶痛卡套／奶油膠擠花／韓系細鑽框）——不支援移動，但支援分部分獨立換色（例如雙層緞帶內外層、雙色／多色交錯擠花）
- [x] **Checkpoint 4：** 其他裝飾部件（蝴蝶結、珍珠鏈、愛心／星星／皇冠、貼紙等）支援：**換色、畫布上直接拖拉移動／縮放／旋轉、高亮框左上複製／右上刪除、配件列表顯示畫板數量＋單一新增鍵＋點選輪替高亮**；自訂色盤確定套用到部件後自動記憶**最近 5 個使用過的自訂色**

### Milestone 3：取色配色模組優化（OKLCH 應援配色引擎）
- [x] 導入 `culori` 實作 `src/lib/colorEngine.ts`（嚴格遵守 60% 主色 : 30% 配色 : 10% 點綴）
- [x] 實作 3 套應援配色方案：**王道舞台風、日系溫柔莫蘭迪風、暗黑學院風**
- [x] 妥善處理無彩色（`h === undefined` 純黑白灰）邊界與 `clampChroma` sRGB 色域裁切，並補齊單元測試
- [x] 以 CIEDE2000 將色票歸類至對應手作材料色系名稱，並整合進色票面板（支援一鍵套用整套配色，亦保留單獨點部件換色彈性）

### Milestone 4：PNG 施工圖匯出（僅施工圖與分享）
- [x] **Checkpoint 1：** 以純 Native Canvas 2D（不用 `html-to-image`）合成 `1080×1350` PNG 施工圖，包含 B8 試妝成品（兩層 SVG 含 `multiply` 陰影）、色票 Hex、精簡材料清單與角落低調浮水印；支援桌面下載與 iOS Safari / LINE 長按存圖防呆
- [x] **Checkpoint 2：** 實作社群分享功能（X、Threads、IG、LINE）：點擊後跳轉至對應分享流程／分享頁，提供 PNG 施工圖並自動帶入一句簡短推活分享內文
  > **實作備註：** X、Threads、LINE 支援帶入預填文字的分享連結（Web Intent），手機端同時整合原生 `navigator.share({ files, text })` 帶圖分享；針對 Instagram 網頁版不支援外部帶圖跳轉的平台限制，提供一鍵複製內文＋存圖／開啟 IG 引導，確保 4 大平台體驗流暢。

### Milestone 5：採購清單與分潤串接
- [ ] **Checkpoint 1：** 建立抗死鏈分潤賣場設定檔（`src/data/affiliateShops.json`），介面新增採購按鈕／材料採買區，點擊後導向對應蝦皮分潤網址（含 `target="_blank" rel="sponsored noopener noreferrer"` 與埋點）
- [ ] **Checkpoint 2：** 更新 Milestone 4 的社群分享功能，讓自動帶入的分享內文同步包含對應採購／工具網址
- [ ] 補齊數據埋點（`upload_image`、`select_style`、`export_png`、`click_affiliate_link`）與最終靜態輸出驗證

### Milestone 6：進階擴散與分潤維運優化（極輕量 Edge／免資料庫延伸）
- [ ] **Checkpoint 1（配方分享連結＋動態 OG Image）：**
  * 將使用者的卡套配方參數（套版、色碼、配件配置，不含私人小卡照片）編碼至 URL Query String，讓朋友點開連結即可直接還原該配方繼續編輯（免資料庫）。
  * 搭配免費額度的 Edge Function / Cloudflare Worker，依 URL 配方參數即時生成客製化預覽圖（動態 OG Image），讓使用者把連結貼到 Threads / LINE / X 時自動顯示專屬配色的預覽卡片。
- [ ] **Checkpoint 2（分潤短網址集中轉址）：**
  * 透過 Cloudflare Pages Functions 或 `_redirects` 轉址檔，將蝦皮分潤網址集中管理為站內短路徑（例如 `/go/ribbon`、`/go/cream-glue`），不需在前端 JSON 直接暴露分潤網址，並降低未來更換賣場連結的維護成本（同樣免自建後端主機與資料庫）。

### Milestone 7：細修打磨與素材生態擴充
- [ ] **Checkpoint 1（取色與配色演算法深化）：** 調研目前業界常見的圖片主色提取（如色彩顯著性加權、膚色／背景過濾、APCA／色彩和諧規則）與應援配色策略，持續優化抓色精準度與配色美感。
- [ ] **Checkpoint 2（範例圖導入與配件種類擴充）：** 導入已知的各類推活卡套範例圖與參考造型，系統性擴充更多元的裝飾配件款式與風格版型。

---

## 6. 變更紀錄
* **2026-12-22：** 調整 Milestone 順序為 M0～M5；確認 M2 加入部件點擊高亮換色、底層邊框分區換色（不可移動）與裝飾配件模組化（換色／移動／增減數量）；確認採用兩層式 SVG 與純 Native Canvas 2D（捨棄 `html-to-image`）。
* **2026-12-22：** 完成 Milestone 0（專案初始化）；新增 Milestone 6（URL 配方參數分享＋Edge 動態 OG Image、分潤集中自訂轉址 `/go/*`）。
* **2026-12-22：** 完成 Milestone 1（置中 B8 工作區、無版權示範小卡、本機上傳與 object-cover 裁切、獨立解耦 Canvas K-Means++ 取色模組與 3 主色票介面）；並優化取色採樣範圍僅限 `69:98` 置中可視區（`computeObjectCoverCrop` 亦供 M4 匯出共用）。
* **2026-12-22：** 完成 Milestone 2（3 套兩層式 SVG 構圖與 Multiply 陰影、點選部件高亮換色、不可移動分區底層邊框、模組化配件登錄檔與拖拉移動／縮放旋轉／數量增減）。
* **2026-12-22：** 依回饋完成 Milestone 2 互動優化：配件高亮邊框整合左上複製／右上刪除／右下縮放／頂部旋轉把手（`overflow-visible` 避免邊角裁切）；新增最近 5 個確定套用之自訂色記憶；右側配件列表改為顯示畫板數量＋單一新增鍵＋點擊順序輪替高亮；配件縮放上限調高至 `300%`。
* **2026-12-22：** 建立委外美術與素材交稿規格書 `docs/ASSET_SPEC.md`（涵蓋精緻兩層 SVG、擴充配件／卡套版型與混用靜態 PNG/SVG 貼紙規格及 WebKit 避雷指南）。
* **2026-12-22：** 解除表層配件卡框裁切限制：`decorSvg` 與 `shadowSvg` 改為 `overflow-visible` 置於外殼外層並加寬工作區出血留白；`buildTwoLayerSvgStrings` 內建 `90px` 匯出出血邊以確保超出卡框之蝴蝶結／貼紙於 PNG 匯出時完整保留。
* **2026-12-22：** 更換小卡圖片時保留畫板當前排版與設計以利比對多張小卡；分離「主色重配（僅重配顏色、保留排版）」與「重置排版（還原預設構圖）」兩顆按鈕。
* **2026-12-22：** 支援上傳小卡照片於 B8 內框內直接拖移平移與 100%～300% 縮放（絕不露白邊，移除多餘對齊模式切換），於「本機提取主色票」旁新增「重新抓色」按鈕以依目前可視裁切區重新採樣，並讓「主色重配」自動先重新抓色再套用；合併大小蝴蝶結為單一模組化配件 `bow`（蝴蝶結）。
* **2026-12-22：** 完成 Milestone 3（`culori` OKLCH 60:30:10 應援配色引擎：王道舞台風／日系溫柔莫蘭迪風／暗黑學院風、無彩色降級與 `clampChroma` 色域裁切、CIEDE2000 手作材料色名歸類、OKLab 感知取色器升級）；並依 UX 檢討採行方案 A 消除選色模式混淆：右側拆為頂部雙分頁「整卡應援配方（本機 3 主色並列第 4 格自訂主色→OKLCH 套用）」與「單件換色（點畫布自動切入、含底層邊框快選，顏料色塊一律不高亮外框）」。
* **2026-12-22：** 新增 Milestone 7（取色與配色演算法深化調研、導入範例圖擴充配件種類）並推送 Milestone 3 至 GitHub。
* **2026-12-22：** 完成 Milestone 4（純 Native Canvas 2D 合成 `1080×1350` PNG 施工圖，含小卡平移縮放對齊、兩層 SVG `multiply` 陰影＋出血邊、60:30:10 色票、精簡材料清單與角落浮水印；建立 `ExportShareModal` 支援下載、系統帶圖分享、LINE/iOS 長按存圖防呆與 X / Threads / IG / LINE 帶文跳轉分享）。
