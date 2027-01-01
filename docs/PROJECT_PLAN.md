# 推活 B8 硬卡套（咕卡）裝飾配方產生器 — 專案設計與工作流程紀錄

> **建立日期：** 2026-12-22  
> **專案目錄：** `e:\CraftStudio`  
> **狀態：** Milestone 10～11（Cloudflare Pages 上線、AdSense 安全架構、4 語合規頁、純淨設計圖＋A4 描圖底紙整合材料／開工步驟與 4 語找材料／看教學架構）程式與測試皆已完成；已新增 **Milestone 12.5（畫布操作精簡與進階創作體驗升級）** 待實作，營運期可同步推進正式網域綁定與分潤短網址替換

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

### Milestone 5：1:1 實體尺寸描圖輔助底紙匯出
- [x] **Checkpoint 1：** 新增「匯出 1:1 描圖輔助底紙」按鈕（與彩色施工圖並列），以純 Native Canvas 2D 輸出 A4 300 DPI（`2480×3508 px`）可列印圖檔，確保實體比例精準（並內建純前端 A4 PDF 1.4 打包與 7-11 ibon 雲端列印一鍵導流）
- [x] **Checkpoint 2：** 底紙內含精準 **1:1 B8 內框裁剪虛線（`69×98mm`）** 與外框對齊線（`76×101mm`）、**5cm 實體校準尺規**（防超商 ibon／家用印表機自動縮放走樣）、淡化底框輪廓、配件編號定位標記點（①②③）與對應配件／色碼圖例，印出剪下塞進空硬卡套即可照著黏貼，完成後抽出換回偶像小卡

### Milestone 6：自定義配件上傳 ＋ 自定義全版透明片
- [x] **Checkpoint 1（自定義配件上傳）：** 支援使用者從本機上傳透明去背配件圖（全程 `URL.createObjectURL` 不上傳伺服器），加入畫板後沿用既有高亮框操作（移動、50%～300% 縮放、旋轉、複製、刪除），套用顏色時以離屏 Canvas 偏色濾鏡渲染
- [x] **Checkpoint 2（自定義全版透明片）：** 支援本機上傳全板透明覆蓋底圖，提供**透明度滑桿（0%～100%）**與**偏色濾鏡**功能
- [x] **Checkpoint 3（匯出相容）：** 確保彩色施工圖（M4）與 1:1 描圖輔助底紙（M5）皆完整且一致地繪出自定義配件與全版透明片（含偏色濾鏡與透明度，相容 iOS Safari／LINE）

### Milestone 6.5：常用固定素材盤點與高質感日系向量 SVG 重製擴充
> 美術定調：**日系向量插畫風（可參考日系黑白漫畫，未上色 `#FFFFFF` 狀態下統一為俐落黑邊 `#1F1A22` ＋ 純白填充）**；先走路線 A 由工程／向量精修建立統一標準，分兩批次推進。
- [x] **批次 1（基礎邊框、既有配件重製與介面升級）：**
  * 升級現有 3 套底層邊框質感（絲帶打褶＋透空蕾絲、奶油膠採用**荷葉邊浪花嘴**連續波浪擠花［貝殼／玫瑰紋路列為後續製作款］、韓系金屬爪鑽細框）
  * 重製所有既有配件為日系漫畫線稿向量風：**雙層蝴蝶結（支援外層主色＋內層輔色雙色換色）**、**垂墜長鍊條 & 橫向鍊條**（取代不實用的四角珠鍊）、立體愛心、立體星星、閃亮皇冠、星芒貼紙、精緻蝴蝶、純向量應援短字標
  * 新增 **3 款內建卡套透明片**（拍立得白邊、蕾絲窗框、閃膜），與 M6 自定義上傳透明片完全整合（支援透明度、縮放平移、偏色與 M4/M5 匯出）
  * 單件換色面板加入**常用金屬／基礎色列（金、銀、玫瑰金、黑、白）**與雙色配件主／輔色切換；配件選擇區改版為**可展開分類＋精簡 SVG 圖示磚格**
- [x] **批次 2A（貼紙與平面插畫圖案類全面擴充，共新增 33 款）：**
  * 珠鑽類：單顆珍珠、切面水鑽
  * 翅膀與頭飾：天使翅膀、惡魔翅膀、貓耳、兔耳、狗耳、狐狸耳、天使光圈、惡魔角
  * 水果與甜點（單主色換色）：草莓、櫻桃、檸檬片、軟糖小熊、糖果、棒棒糖、馬卡龍
  * 花卉、貝殼與透明件：小花、玫瑰花、扇貝、海螺、透明泡泡、透明冰塊、透明水滴
  * 吊飾與金屬件：哥德十字架、愛心鎖頭、金屬別針、可愛鈕扣
  * 貼紙與應援文字：塗鴉愛心、音符貼紙、紙膠帶、短字貼 `CUTE`、短字貼 `ANGEL`（100% 純向量路徑字體）
- [x] **批次 2B（絲帶痛卡套實拍參考升級）：**
  * 依實拍參考圖重製 `ribbon_ita` 底層邊框為「外側立體打褶粗緞帶裙邊（外擴立體盒褶）＋ 內側平整細緞帶滾邊（45° 斜接摺縫）」
  * 重製「雙層有尾蝴蝶結」（寬版挺括梯形摺翼＋撞色尾帶滾條，支援雙色獨立換色）並新增「無尾領結」（單色，便於多層疊加）與「X形細帶（交叉綁帶）」
  * 依實拍分析補齊完整實體緞帶靈魂零件：「寶石花盤扣（センターパーツ，寶石＋花框雙色）」、「金屬垂墜鍊／金屬U型鍊／金屬橫鍊（3 款金屬環鍊全補齊）」、「蕾絲花邊條＋三角蕾絲角飾」、「緞帶折玫瑰」（龍蝦扣列為暫緩項目）
- [ ] **批次 2C（奶油膠／其他實體參考圖精修，暫緩開放）：** 奶油膠擠花視覺與花嘴細節較複雜，於 M8.7 先暫時從前端風格選單隱藏並專注打磨緞帶卡套；日後待補足參考圖與貝殼／玫瑰花嘴質感後再重新開放，並補齊其他暫緩候選件（如愛心鑰匙圈扣環等）
- [ ] *（長期營運擴充備忘）* 奶油膠貝殼／玫瑰花嘴邊框變體、新風格底層邊框（全珍珠／毛絨等）與委外繪師進階素材替換（規格見 `docs/ASSET_SPEC.md`）

### Milestone 7：URL 配方分享 ＋ 本機自動暫存
- [x] **層級 A（純前端 URL 配方分享）：** 以緊湊版本化格式＋Base64URL（`?r=v1_...`）將卡套風格、OKLCH 配色與基準色、底層邊框色碼與內建向量配件位置／縮放／旋轉／顏色編碼至網址（不含私人小卡與本機上傳圖片），朋友點開連結即可一鍵還原同款配方並換上自己的小卡試妝
- [x] **分享文案帶入切換與複製入口：** 於頁尾與 M4 分享彈窗新增獨立「複製配方連結」鈕，並在社群分享彈窗提供「分享內文帶入同款配方網址」開關切換
- [x] **本機自動暫存（IndexedDB ＋ `localStorage`）：** 自動將工作區排版、配色、最近 5 個自訂色，以及使用者本機上傳的小卡照片（含縮放對位）、自定義配件圖檔與卡套內全版透明片（含透明度／偏色／縮放對位）全部暫存於瀏覽器本機 IndexedDB，重整不遺失且絕不上傳伺服器，並提供「恢復全新預設」一鍵清除全部快取
- [ ] *（選配進階｜層級 B）* 日後若切換部署至 Cloudflare Pages / Vercel，可延用相同 `?r=v1_...` 參數掛載免費額度 Edge Function 生成客製化動態 OG 預覽圖

### Milestone 8：取色與配色演算法強化
- [x] 完成業界吸色與配色演算法技術調研與利弊比較（紀錄於 `docs/COLOR_RESEARCH.md`）
- [x] **吸色模組升級（`saliency-fg-oklab-v3`）：** 導入過量化緊緻 OKLab 分群、上／左／右三邊背景指紋扣除、中央主角顯著性加權、人像膚色柔和降權，以及 3 格角色分工（焦點主色／前景跳色／氛圍底色）＋漸進色差與色相角去重，解決大背景吞併前景應援色與 3 色過近問題
- [x] **配色引擎升級（`oklch-craft-v2`）：** 全風格導入 OKLCH Hue Shifting（暖亮冷暗偏轉）、暗黃／黃綠泥巴色防呆與色票最小對比度防呆；動態優化「王道舞台風」冷暖重心，並擴充為 **5 套方案**（新增「甜酷撞色 Y2K」分裂互補與「馬卡龍糖果雙色」鄰近雙搭）
- [x] **Color Hunt／和田三造靈感備選配色盤：** 將策展庫抽離為獨立 JSON（`src/data/curatedPalettes.json`，收錄 **120 組**＝5 大分類 × 12 常見應援色系均勻各 2 組，參考 Color Hunt 與《配色辭典》），呈現時每分類以 CIEDE2000 色差＋防撞臉去重精選最合拍前 6 組（3×2），展開時自動開啟最左側含「最搭」之分類；並於 3×2 主配方格第 6 格提供「自訂配方」直接編輯 60/30/10 三色

### Milestone 8.5：手機／窄版 RWD 工作台體驗重構與全站介面精簡
> 定位：統一精簡桌機與手機頂欄，並解決手機／窄版（`< 1024px`）選物件／調色必須反覆上下捲動對照畫布的痛點。
- [x] **全站頂欄精簡（桌機＆手機一致）：** 移除佔空間的獨立上傳卡片與底部大匯出列，將「上傳小卡」與「匯出（收合選單：PNG 施工圖／1:1 描圖底紙／複製配方連結／分享社群）」改為單一精簡按鈕並列於頂欄右側（上傳於匯出左側）；底圖縮放／歸位整合至畫布下方精簡列，已上傳照片可於畫布標籤旁一鍵切回示範圖
- [x] **桌機寬版（`>= 1024px`）精簡三欄佈局：** 左欄專注「風格／配件」、中欄「B8 互動畫布」、右欄專注「調色盤／透明片」
- [x] **手機／窄版（`< 1024px`）一屏雙區 App 式工作台：** 上半部固定可視 B8 畫布（優先佔據 ~55%+ 空間、零捲動即時預覽）＋ 下半部精簡 35% 高度獨立捲動工具抽屜（支援「收合／展開工具區」按鈕，方便全螢幕細調畫布）＋ 底部固定 4 格分頁列：**邊框 / 配件 / 透明片 / 調色盤**
- [x] **操作細節定案調整：**
  * 將原「主色重配」按鈕移至「2. 套用風格配方」旁並更名為「**一鍵套色**」（直接將當前顯示之 60:30:10 配方重套整卡並保留排版，重抓圖色仍由上方「重新抓色」負責）
  * 移除實務上極少使用之「位置微調方向鍵（`← ↑ ↓ →`）」，全數改由畫布直覺拖移操作
  * 調色盤「單件換色」精簡移除獨立「底層邊框分區」列，一律由「正在上色」卡片清楚提示目前目標（奶油膠單／雙色切換改置於風格／邊框區）
  * 手機端直接點擊畫布上的配件或邊框時自動聯動切入「調色盤 → 單件換色」；從配件庫點選使用中配件輪替高亮時則維持停留在配件分頁不被打斷；工具收合時維持全螢幕拖移不被打斷
  * 移除畫板上方之選取狀態／操作引導公告條，避免手機端選取配件時擠壓畫板跳動
- [x] **跨裝置驗證：** 驗證手機窄版、平板與桌機寬版建置、單元測試與型別檢查皆零錯誤

### Milestone 8.6：操作歷史紀錄（復原 Undo ／ 反復原 Redo）
> 定位：補齊編輯器必備的防誤觸防線，讓玩家在調色、拖拉縮放配件、切換邊框或一鍵套色時可安心試驗並快速回復。
- [x] **有限步數歷史堆疊（上限 10 步）：** 建立零相依純函式歷史引擎（`src/lib/historyStack.ts`＋6 項單元測試）與通用 React Hook（`src/hooks/useUndoHistory.ts`），以單一原子快照統一管理可編輯工作區狀態（含 `design`、配色基準與風格、底圖平移縮放、自訂配件資產與卡套內透明片），涵蓋所有變更操作：
  * 配件新增、刪除、複製、拖移位置、縮放、旋轉（透過全域手勢邊界＋合併鍵自動將連續拖曳／滑桿／色盤拖動合併為單一步驟，放開即切分）
  * 單件／邊框換色、雙色通道換色、套用 60:30:10 風格配方、一鍵套色、切換卡套邊框風格與重置排版
  * 卡套內透明片切換／上傳／移除／透明度／偏色／對位調整（延遲釋放本機 ObjectURL 至卸載或恢復預設，確保復原絕不破圖）
- [x] **復原／反復原操作介面與快捷鍵：**
  * 於統一頂欄右側（「上傳小卡」左側）精簡配置分組式「復原／反復原」按鈕（桌機與手機一致位置、零佔用畫布空間、無歷史時灰階停用並附剩餘步數提示）
  * 桌機支援標準鍵盤快捷鍵（`Ctrl+Z` / `Cmd+Z` 復原、`Ctrl+Y` / `Cmd+Shift+Z` 反復原；自動避開文字輸入框與已開啟之匯出／底紙彈窗）
- [x] **與本機暫存連動：** 執行復原／反復原後自動觸發 M7 本機暫存（IndexedDB ＋ `localStorage`）與過期選取框清理，重整後維持回復狀態

### Milestone 8.7：絲帶卡套深度打磨（三層可組合邊框、緞帶花色紋理與精簡風格選單）
> 定位：先專注將主力「絲帶痛卡套」打磨至實體手作等級；奶油膠風格因立體擠花複雜度高，暫時從 UI 風格選單隱藏（保留底層渲染與舊網址向下相容，留待 M6.5 批次 2C 精修後重新開放）。
- [x] **精簡前端風格選單：** 透過 `VISIBLE_TEMPLATE_LIST` 暫時隱藏「奶油膠浮雕風」入口，風格切換聚焦於「絲帶痛卡套風」與「韓系貼紙咕卡風」（舊版 `?r=v1_...` 奶油膠連結仍可向下相容解析並附提示）
- [x] **絲帶卡套「三層可組合邊框」架構：**
  * **底層｜大蕾絲裙邊（Optional：無／開啟）：** 超出 B8 卡套外緣之寬版透空花瓣蕾絲裙邊（相容 `90px` 匯出出血邊），開啟時獨立成一分區（`ribbon_lace_skirt`）可單獨換色
  * **中層｜緞帶裙邊（Required：單層／雙層）：** 壓於 B8 卡套外緣之立體盒褶緞帶裙邊；切換為雙層時拆分為「外層緞帶裙邊（`ribbon_outer`）＋ 內層緞帶裙邊（`ribbon_mid`）」兩個獨立可換色與換花色分區
  * **最內圈｜細帶滾邊（Optional：無／細緞帶／細蕾絲）：** 緊貼內框邊緣之收邊滾條，支援不壓邊（無，並補上俐落收口縫線）或切換細緞帶／細蕾絲並獨立換色
- [x] **緞帶花色／紋理系統（套用於絲帶邊框＋緞帶類配件）：**
  * 建立零相依純向量引擎 `src/lib/ribbonPatterns.ts`（含 5 項單元測試），完整支援 **6 款花色**：**素色緞面**、**兩側滾金線**、**學院格紋**、**棋盤格**、**條紋**、**微透雪紡／歐根紗（`sheer_organdy`）**
  * 同時支援「絲帶邊框之緞帶分區（外層／內層裙邊與細緞帶內框）」與「緞帶類配件（雙層有尾蝴蝶結外／內雙層獨立花色、無尾領結、X 形細帶、緞帶折玫瑰）」，並於調色盤「單件換色」動態展開即時套色 6 格預覽縮圖列
  * 所有 SVG `<pattern>` 採唯一範圍 ID 與 `userSpaceOnUse`，並透過 `hoistSvgDefs` 提升至根層 `<defs>` 輸出，完整同步至 M4 PNG 施工圖、M5 1:1 底紙、M7 網址分享（向下相容舊連結）、M7 本機暫存、M8.6 Undo/Redo 與材料摘要清單

### Milestone 9：多語言支援（繁中／日／韓／英）
- [x] 導入純前端靜態友善的多語系架構（`src/i18n/` 嚴格型別字典＋`I18nProvider`＋頂欄精簡 `<LanguageSwitcher />`），支援 **繁體中文（`zh-TW`）、日本語（`ja`）、한국어（`ko`）、English（`en`）**，採單一靜態入口＋`?lang=ja|ko|en|zh-TW` 推廣直連＋`localStorage` 持久化＋瀏覽器語系自動偵測（非 CJK 瀏覽器預設進入 English）
- [x] 完整 4 語在地化涵蓋全站 UI、3 套風格、6 款緞帶花色、3 款內建透明片、全部 53 款配件與 7 大分類（含雙色部位名稱）、31 組 CIEDE2000 材料色名、5 套 OKLCH 風格與 **120 組靈感配色庫**、1080×1350 PNG 施工圖與 A4 1:1 描圖底紙 Canvas 字型與排版、各語系原創「動手做做法與推薦材料」標語，以及社群分享在地化短文／hashtag（`#推活`／`#硬質ケースデコ`／`#탑꾸`／`#toploaderdeco`）與 `&lang=` 配方分享連結；**台灣限定 7-11 ibon 按鈕僅於繁中顯示**，海外語系顯示在地化 A4 100% 實際大小列印教學
- [x] 補齊 `src/i18n/i18n.test.ts`（120 組靈感庫與 53 配件 100% 覆蓋率驗證）與 `e2e/i18n.spec.ts`（桌機 Chromium ＋ iPhone 13 Mobile WebKit 跨語系零溢位、切換持久化、ibon 區域顯示與瀏覽器自動偵測 E2E）
- [x] **後續校對與在地化細修（已完成程式與工具面；異模型／母語回饋可隨時迭代）：**
  * **緞帶／蕾絲採購單位四語在地化：** 依 B8 外框實際周長（約 `35.4cm`）與手折盒褶收縮倍率（約 `2.5×` → 手折需 `90～100cm`、現成打褶約 `55～65cm`、內框細滾邊約 `40～45cm`），於 `src/i18n/messages/*.ts` 改採「實際公分＋當地常見採購單位」雙標——繁中（台灣）：**碼**（1 碼＝36 吋 ≈ 91.4cm）、日文：**10cm / 1m**、韓文：**1마（碼）/ 1m**、英文：**yard (`yd`) / cm**
  * **三語文案品質防呆與視覺快檢工具：** (1) 於 `src/i18n/i18n.test.ts` 補齊全量字典／目錄／120 組靈感庫之「語系洩漏＋`{placeholder}` 一致性」自動單元測試（含防堵簡／繁中文詞彙滲入日文與日文全形 `・` 滲入韓文材料清單）；(2) 建立 `npm run i18n:review`（`scripts/export-i18n-review.mjs`）自動產出 `docs/I18N_REVIEW_TABLE.md` 四語對照審校表＋推活圈詞彙表＋異模型盲審 Prompt；(3) 建立 `npm run i18n:screenshots`（`scripts/capture-i18n-screenshots.mjs`）自動產出 4 語 × 桌機 1280px／手機 390px 共 8 張視覺快檢圖；(4) 完成日／韓／英三語獨立盲審（P0＋P1 全量套用：修正韓文材料清單日文 `・` 拼接 bug、消除日文翻譯腔與殘留中文詞 `香檳金` 等、去除 HARIBO／Blackpink／Barbie 等品牌商標、改用圈內道地用語 `フリルリボン風`／`保存・共有`／`바깥 와이드 레이스`／`Ruffle Ribbon Deco`／`Decoden Cream`／`Clear Overlay`／`Placement Guide`／`#polco`，並同步修正桌機與 390px 手機折行截斷）

### Milestone 10：獨立網域上線 ＋ Google 廣告版位（AdSense）
- [x] **Cloudflare Pages 免費上線與動態網域支援：** 選定通用品牌名稱 **`mirudeck`** 並成功部署至 Cloudflare Pages（`https://mirudeck.pages.dev/`，零主機費、根路徑 `/`、推上 `main` 自動重新部署）；實作 `src/lib/siteOrigin.ts`（含單元測試），讓 PNG 施工圖浮水印、1:1 A4 描圖底紙頁尾浮水印與社群分享首頁網址自動跟隨當前公開部署網域
- [x] **Google AdSense 安全廣告架構（環境變數控管、零干擾）：** 建立 `src/lib/adsense.ts`（含 5 項單元測試）、`<AdSenseSlot />` 與 `layout.tsx` 條件式 `<Script>` ＋ `<meta name="google-adsense-account">`，僅於設定合法 `NEXT_PUBLIC_ADSENSE_CLIENT`（`ca-pub-...`）與 Slot ID 時啟用（未設定時自動收合為 `null`、零留白且 100% 維持零外部請求隱私契約）；版位嚴格限定於「桌機工作室頁尾下方（`hidden lg:flex`）」與「`/about/`、`/privacy/` 頁尾」，絕不侵入行動端 `h-dvh` 固定畫布或匯出彈窗
- [x] **AdSense 審核必備 4 語合規與指南頁：** 新增全 4 語（`zh-TW` / `ja` / `ko` / `en`）精簡靜態頁面 `/about/`（四大步驟與含特色／列印規格之 FAQ，零技術術語）與 `/privacy/`（隱私權政策、本機零上傳保證、瀏覽器暫存清除說明、粗體「完全不包含」照片聲明、中性技術口吻之第三方 Cookie 與 Google AdSense 官方退出連結）；桌機與手機主頁皆附標準 `<a href>` 頁尾導覽（漸進增強：站內左鍵點選直接彈出 Panel 不離開畫布與復原歷史，Panel 內亦附「獨立頁面開啟」與 `Ctrl/⌘+點擊` 支援），頂欄 `?` 鈕直接彈出簡易使用說明 Panel，上傳小卡後自動切換至調色盤
- [x] **SEO、社群 OG 預覽卡與啟用文件：** 補齊向量 favicon（`src/app/icon.svg`）、1200×630 社群分享預覽圖（`public/og-cover.png`）、完整 OpenGraph / Twitter Card Metadata、靜態 `robots.txt` 與 `sitemap.xml`（`export const dynamic = 'force-static'`）、`.env.example` 與 `docs/ADSENSE_SETUP.md` 啟用指南；全站 4 語防洩漏測試（`i18n.test.ts`）與跨裝置 E2E（`e2e/info-and-seo.spec.ts`）皆已補齊驗證
- [ ] **正式獨立頂級網域與 AdSense 送審（營運期手動設定）：** 待流量驗證準備就緒時，購買正式網域（如 `mirudeck.com`）綁定至 Cloudflare Pages 專案，並依 `docs/ADSENSE_SETUP.md` 補上 `public/ads.txt` 與 Cloudflare Production 環境變數送審啟用

### Milestone 11：台灣蝦皮分潤與「動手做指南＆推薦材料道具」（台灣平台擴散起跑點）
- [x] **Checkpoint 1（設計圖精簡＋描圖底紙整合材料／步驟＋「找材料／看教學」並排入口）：**
  * 將 M4 1080×1350 PNG 精簡為純淨高畫質**設計圖**（置中放大畫布＋標題＋極簡底部色點與 `MiruDeck` 浮水印，消除與描圖底紙重複的規格／材料區塊），其餘材料表、施工細節、配件編號與開工步驟全面彙整至 **A4 1:1 描圖底紙**（同時支援 A4 PDF 與 300 DPI A4 PNG 輸出）
  * 升級 A4 1:1 描圖底紙下半部：保留 60:30:10 色票、底層邊框色碼與 ①②③ 定位表，並新增左右雙欄「**採買材料清單（附 `□` 勾選框）＆必備道具**」＋「**動手做開工步驟 1–4**」（依當前三層絲帶結構／風格／透明片動態生成），印出一張就能帶著採買與開工
  * 於 1:1 描圖底紙彈窗之「列印配色模式」下方新增「**動手做捷徑**」並排按鈕列：左側「**找材料**」（點擊展開這張草稿的精準材料清單＋4 項新手必備手作道具＋合作賣場外連與 `click_affiliate_link` 埋點）、右側「**看教學**」（依目前卡套結構動態生成 4 語抗死鏈 YouTube 教學搜尋捷徑）
  * 建立多語抗死鏈賣場設定檔 `src/data/affiliateShops.json`（已預建台灣蝦皮＋日本 Amazon JP＋韓國 Coupang＋歐美 Amazon 搜尋模板，日後取得正式分潤短網址只需替換 JSON `affiliateUrl` 即可）與純函式模組 `src/lib/craftGuide.ts`（含單元測試）
- [x] **兩層低調透明分潤揭露：** 於「找材料」展開區頂部加上 11px 低彩度四語合規註記（「部分為合作賣場連結，購買價格不變」／日韓英對應規範），並同步於 4 語 `/privacy/` 第 5 節外部連結條款補上中性說明（所有商場外連皆帶 `rel="sponsored noopener noreferrer"`）
- [ ] **正式分潤短網址替換與分享文案選配（營運期）：** 待申請完成台灣蝦皮分潤帳號後，將 `src/data/affiliateShops.json` 內之 `affiliateUrl` 替換為正式分潤短網址（可評估是否於社群分享內文附帶採購入口）

### Milestone 12：國外分潤網店串接
- [x] **底層多語賣場與教學架構已同步就緒：** `src/data/affiliateShops.json`、`src/lib/craftGuide.ts` 與 `StencilExportModal` 已支援日（Amazon JP）／韓（Coupang）／英（Amazon）4 語動態找材料、新手道具、抗死鏈 YouTube 教學搜尋與各國低調揭露標語
- [ ] 待各國聯盟帳號（Amazon Associates JP/US、Coupang Partners 等）申請通過後，將正式分潤連結填入 `src/data/affiliateShops.json` 並驗證追蹤成效

### Milestone 12.5：畫布操作精簡與進階創作體驗升級（競品借鑑迭代）
> 定位：吸收 `Sticker Pair Frame Maker`（`juice03-pair-frame.netlify.app`）中契合實體痛卡套／咕卡試妝情境的精華互動與功能，在不破壞本專案「純前端本機運算＋實體手作落地」定位與介面簡潔度的前提下，進一步提升構圖自由度與留存體驗。
> **實作原則（強制）：** 維持純滑鼠／觸控操作（**不新增**桌機鍵盤方向鍵微調監聽）；所有新增渲染效果皆須 100% 相容 iOS Safari／LINE WebView Native Canvas 2D（**嚴禁**依賴 `ctx.filter` 或 SVG `<foreignObject>`）；所有新增文案須完整補齊 4 語（`zh-TW` / `ja` / `ko` / `en`）並通過 `src/i18n/i18n.test.ts` 零語系洩漏檢查。

- [x] **Checkpoint 1（單一把手合併「縮放＋旋轉」＋正交角度磁吸回正）：**
  * **移除頂部旋轉柄：** 移除 `B8Stage.tsx` 選中配件框頂部的旋轉天線與旋轉圓鈕，將**右下角把手**升級為「**縮放＋旋轉二合一把手**」，避免配件置於卡緣上方時頂部天線超出畫布或與頂欄衝突，讓選取框維持精簡俐落。
  * **跟隨旋轉選取框與原子手勢：** 讓選取框 `<g>` 依 `rotate(rotation)` 跟隨配件轉動，使右下角拖曳時始終貼合手指／指標方向；拖曳過程中同時以距中心距離比計算 `scale`（`0.5`～`3.0`）與以中心夾角變化計算 `rotation`（`-180°`～`180°`），並透過單一原子 callback（如 `onTransformDecorItem(instanceId, scale, rotation)`）同步寫入，確保單次拖拉於 `useUndoHistory` 僅記為 **1 步**歷史紀錄。
  * **正交角度磁吸回正（防純縮放手抖歪斜）：** 旋轉角度進入 `0°`、`±90°`、`±180°` 之 `±5°` 範圍內時自動吸附對齊為精準正交角，即時數值浮標同步顯示縮放百分比與角度（例：`125% · 0°`，吸附回正時給予細微視覺高亮提示）。
  * **測試同步：** 更新 `e2e/` 與單元測試中涉及選取框把手的既有 selector 與操作驗證。

- [x] **Checkpoint 2（配件「水平翻轉 Flip」與「移至最上層 Bring to Front」）：**
  * **資料模型與向量變換：** 於 `DecorItemInstance`（`src/types/canvas.ts`）新增可選欄位 `flipX?: boolean`（預設 `false`）；更新 `buildDecorTransform`（`src/lib/svgRenderer.ts`）以支援局部水平鏡像（`translate(x y) rotate(deg) scale(flipX ? -scale : scale, scale)`，務必維持「先局部鏡像縮放、再旋轉平移」順序）；**自訂短字配件（Checkpoint 5）禁用水平翻轉**避免文字左右顛倒。
  * **統一配件繪製圖層順序（關鍵）：** `Bring to Front` 以將目標移至 `design.decorItems` 陣列尾端實現（已在最上層時按鈕停用或無操作）。同步統一 `B8Stage.tsx`、`exportCard.ts` 與 `stencilExport.ts` 中「配件投影層之後」的主體繪製順序——不再將 `custom_image` 強行隔離在所有內建配件之上的獨立高 z-index 層，改依 `design.decorItems` 統一順序逐項繪製（投影仍統一先繪於所有配件本體下方，維持 100% 原始 Alpha 不透灰），確保內建配件、自訂圖片與自訂文字之間皆可真正自由疊放前後順序。
  * **精簡操作入口：** 選取框空出的**左下角**可放置「水平翻轉」把手（文字配件不顯示），並於選中配件卡片／單件換色目標列右側精簡配置「**移至最上層**」與「**水平翻轉**」小圖示鈕（桌機與手機皆一鍵可達，免增加獨立面板或垂直高度）。
  * **全鏈路相容：** 確認 M4 PNG 設計圖、M5 A4 1:1 描圖底紙（含配件圖示與定位）、M7 URL 分享（`recipeShare.ts` 新增可選 `fx: 1`，向下相容舊連結；陣列順序即保留層級）、M7 本機暫存與 M8.6 Undo/Redo 全數同步支援。

- [x] **Checkpoint 3（自定義上傳配件維持「無描邊原圖＋可選偏色」與統一圖層）：**
  * **實測調整定案：** 實測後移除貼紙外框描邊模式，自定義上傳配件（`custom_image`）恢復為零外框干擾之「**原圖透明去背＋可選偏色濾鏡（`tintEnabled` / `tintStrength`＋一鍵恢復原色）**」，同時完整保留 CP2 統一 Z-Index、水平翻轉與置頂能力；全版透明片（`customOverlay`）亦共用同一套 `imageTint.ts` 偏色引擎。

- [x] **Checkpoint 4（本機「我的配方收藏」多組命名草稿）：**
  * **純本機輕量儲存：** 於瀏覽器本機（`localStorage` 或既有 IndexedDB 新增獨立 store）建立「我的配方收藏」管理模組（**上限 5 組**，絕不上傳伺服器；介面顯示 `n/5` 計數，滿 5 組時停用新增並提示先刪除舊收藏）。僅儲存輕量配方 JSON（風格、三層邊框設定、配色方案／基準色、內建向量與文字配件排版、內建透明片設定；**不含私人小卡照片與自訂上傳圖片 Blob**），方便同一套配方隨時套用到不同小卡上對比試妝；若當前畫布含有自訂圖片，儲存時顯示一行輕量提示說明僅保存配色與內建裝飾排版。
  * **互動流程：** 提供精簡「儲存目前配方」輸入列（可自訂名稱，留空則自動命名）與收藏卡片清單（每張顯示名稱、風格短標與 3～5 顆主色圓點）；點擊卡片直接套用至畫布（**保留目前小卡底圖**，且完整納入 `useUndoHistory` **可一鍵 Undo 復原**），每張卡片右側附刪除鈕；「恢復全新預設／重置排版」不可誤刪收藏清單，僅獨立提供管理／清除入口。
  * **不侵入行動端佈局：** 入口整合於調色盤「整卡應援配方」分頁摺疊區塊（或輕量彈窗／子區塊），維持手機端 `h-dvh` 固定畫布與 4 分頁結構不被壓縮。

- [x] **Checkpoint 5（輕量「自訂短字／字母貼紙」配件）：**
  * **新增內建文字貼紙配件 `sticker_custom_text`：** 歸類於 `stickers_deco` 分類，專為韓系咕卡／日系痛卡套貼上本命名字、團名縮寫或生日數字設計。
  * **精簡規格：**
    * 支援輸入 `1`～`12` 字元（繁中／日／韓／英數與常見符號，嚴格長度裁切與 XML 跳脫防注入），預設帶入溫馨短字（如 `LOVE`）。
    * 內建 3 款安全貼紙字體風格（圓體／黑體／明體），採用跨平台安全字型堆疊（免額外下載肥大字型檔）。
    * 沿用既有**雙色通道**（主色＝字體顏色、輔色＝貼紙外框描邊色，預設純白粗外框 `#FFFFFF`），直接共用既有色票與手機情境快選色條；選中此配件時同步於「貼紙與應援文字」分類與「單件換色」頂部顯示精簡編輯器（手機端直接點擊畫布文字貼紙亦自動跳轉至調色盤）。
    * **禁用水平翻轉**（避免文字鏡像）；預覽 SVG 使用 `<text paint-order="stroke fill">`、M4 PNG 與 M5 A4 1:1 底紙同步於 SVG／Native Canvas 2D 精準繪製（零 `<foreignObject>`）。
    * 支援 M7 URL 配方分享（編碼短字與字體風格代碼並嚴格驗證還原）、M5 1:1 描圖底紙定位表（呈現字樣與顏色）與材料清單（歸類至字母／文字貼紙）。

- [x] **Checkpoint 6（微調預設卡套塑膠微光澤 ＋ 新增「雷射全息膜」內建透明片）：**
  * **預設卡套塑膠微光澤微調：** 不新增任何反光控制滑桿；僅微調 `B8Stage.tsx`（`pvcGlossSheen`）與 `exportCard.ts`（斜向硬殼高光）預設參數，在既有柔和微反光基礎上增添一道細緻俐落的透明硬殼斜向光帶與邊緣微亮高光，呈現自然塑膠卡套質感而不遮蔽小卡色彩（1:1 A4 描圖底紙列印維持無反光）。
  * **追加內建透明片款式 `holo_prism`（雷射全息膜）：** 於 `src/data/overlayPresets.ts` 在既有 3 款（拍立得白邊、蕾絲窗框、星幻閃膜）基礎上新增「**雷射全息膜**」（斜向虹彩霓虹折射光帶＋邊緣細碎幾何棱鏡光斑，中央臉部區域維持低不透明度通透不擋臉），自動整合既有透明片透明度、縮放對位、偏色濾鏡、M4/M5 匯出、本機暫存、M7 URL 分享（新增編碼 `hp`）與 4 語翻譯。

- [x] **Checkpoint 7（角落圓形色票背景切換連動 PNG 設計圖 ＋ 雜誌風無框 5 色票）：**
  * **畫布背景快速切換（角落單一圓形色票彈出選單，連動匯出）：** 於 `B8Stage.tsx` 右上角配置單一圓形目前背景色票按鈕（與卡套拉開舒適留白距），點擊才彈出 4 款背景選單——**暖米格紋**（偏暖米黃手作墊，與純白明確區隔）、**深藍毛絨**（深海軍藍絲絨毛面紋理）、**墨綠毛絨**（深祖母綠絲絨毛面紋理）、**純白棚拍**（移除不需要的純黑絨布與透明去背）；匯出 1080×1350 PNG 設計圖時直接以純 Native Canvas 2D 合成對應毛絨／格紋／純白底紋（1:1 A4 描圖底紙維持純白紙面），並記憶於本機暫存。
  * **雜誌風無框 5 色票升級：** 維持現行 `1080×1350`（4:5）比例與 IG / X / Threads 三重居中縮圖安全區不變；將 `exportCard.ts` 底部「白底膠囊色票」改版為更輕盈的雜誌風「**無外框圓形色票（微細陰影＋細邊）＋ 正下方小號等寬 Hex 色碼**」，文字與邊線依當前畫布深／淺背景自動切換高對比深淺色。

- [x] **Checkpoint 8（全站工具欄極簡「減字降噪」＋ 畫布淨化與頂欄重置確認彈窗）：**
  * **All words to minimum 原則：** 全面盤點桌機左右欄、手機工具抽屜與各功能面板（`StudioWorkspace`、`LayerInspector`、`SwatchPanel`、`OverlayPanel`），精簡／移除重複性操作引導句、冗長副標與說明小字；能用圖示、色塊或 2～4 字精簡標籤直覺理解的介面元素一律去文字化，必要進階提示收斂至 hover `title` 或頂欄 `?` 簡易指南，同時維持完整無障礙 `aria-label` 與 4 語字典同步精簡。
  * **畫布頂部淨化與防誤觸重置彈窗：** 移除畫布上的「本機小卡／示範小卡」徽章、「示範圖」鈕與「臉部安全區」按鈕與疊層；將重置功能改為單一重整圖示鈕置於頂欄「上傳小卡」旁，點擊先跳二次確認彈窗確認是否清除小卡與畫布內容（保留「我的配方收藏」）。

- [x] **驗收門檻：** 全站 4 語字典與目錄覆蓋完成且零洩漏；補齊核心單元測試（含角度磁吸、翻轉變換、統一層級、配方收藏、自訂短字編解碼與跳脫、雷射透明片、毛絨背景連動匯出）與跨裝置 E2E；通過 `npm test`、`npm run typecheck`、`npm run build` 與 `npm run test:e2e`。

### Milestone 13（長期目標）：多尺寸與多品項推活版型擴充
> 定位：網站正式上線並完成台灣／海外分潤營運後之中長期擴充目標。
- [x] **底層架構先行完成：** 抽象化載體幾何規格（將原硬編碼 B8 尺寸抽離為可擴充之 `CarrierGeometry` 登錄檔 `src/lib/carrierGeometry.ts`，並將 `B8Stage`、取色、兩層 SVG 邊框／配件、PNG 施工圖、1:1 A4 描圖底紙與材料清單全數改為由載體幾何動態驅動；`b8Geometry.ts` 保留向下相容匯出）
- [ ] 依市場需求逐步擴充更多推活手作載體版型：
  * **明信片尺寸硬卡套**（如 A6 / B6 規格）
  * **普通證件／名牌套**（橫式／直式識別證套痛包改裝）
  * **應援扇透明保護套**（團扇圓形＋握柄幾何與安全區）
  * **徽章底座／痛包吧唧托**（常見 58mm / 75mm 圓形徽章托）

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
* **2026-12-23：** 依產品打磨優先策略重排路線圖為 M5～M12：M5 1:1 描圖輔助底紙 → M6 自訂配件與全版透明片 → M6.5 非程式素材盤點與質感升級 → M7 URL 配方分享 → M8 取色配色強化 → M9 多語言 → M10 Google 廣告版位 → M11 台灣蝦皮分潤上線擴散 → M12 國外分潤網店；新增長期目標 **M13（擴充多尺寸多品項推活版型：明信片卡套、普通名牌套、應援扇透明套、徽章底座）**。
* **2026-12-23：** 完成 Milestone 5（A4 一紙雙用 1:1 實體 B8 施工對照＋描圖輔助底紙）：實作零外部相依之純前端 A4 PDF 1.4 打包器（`pdfBuilder.ts`）與 300 DPI 左右並排排版（左：1:1 完整成品對照圖［可切換隱藏小卡護隱私］、右：1:1 `69×98mm` 裁剪描圖底紙與配件編號標記點，附 5cm 實體校準尺規、60:30:10 色票與對照表），並整合 `StencilExportModal` 提供彩色雙用／黑白省墨切換、A4 PDF 下載、一鍵下載並跳轉 7-11 ibon 雲端列印、PNG 與本機直接列印。
* **2026-12-23：** 完成 Milestone 6（自定義配件上傳＋自定義全版透明片）：新增離屏 Canvas 2D 偏色濾鏡引擎（`imageTint.ts`），支援本機上傳臨時去背配件與全版透明片並完整同步至 M4 PNG 施工圖與 M5 A4 1:1 雙用描圖底紙。
* **2026-12-23：** 依實測回饋精修 Milestone 6：(1) 偏色引擎改為逐像素 RGB 著色（`applyTintToRgbaPixels`）100% 原封不動保留原圖 Alpha 透明通道，並將自定義配件圖層移至 `shadowSvg` (`multiply`) 之上且取消選取框底色罩層，確保上傳配件完全使用圖片本身透明度、無額外透色修正；(2) 全版透明片改為符合實體手作邏輯之「塞入 B8 卡套內框（`69:98`）、僅位於底圖之上且位於 PVC 反光／邊框／所有配件之下」（上傳預設透明度 100%），並新增 `computeOverlayLayout` 支援 50%～300% 縮放與畫布直接拖移對位，於工作區頂部與下方新增「控制底圖／控制透明片」切換按鈕與快捷縮放歸位列（預覽、M4 PNG 與 M5 1:1 底紙同步一致）。
* **2026-12-23：** 精修配件與透明片操作流程：「混搭其他風格配件」更名為「更多配件」，選用後（數量 > 0）自動上移至「畫板小配件」；移除左欄透明片多餘按鈕，切至「控制透明片」且未選取配件時直接點擊右側配色盤即可套用透明片偏色。
* **2026-12-23：** 完成 Milestone 7（A 版純前端 URL 配方分享＋本機自動暫存）：建立零相依版本化 Base64URL 編解碼模組（`src/lib/recipeShare.ts`，`?r=v1_...`）與 IndexedDB 本機媒體快取引擎（`src/lib/localMediaCache.ts`），支援重整後連同上次上傳的小卡照片、自定義配件圖檔與全版透明片一併本機自動還原（僅於上傳／移除時寫入 Blob，拖拉零卡頓）；並於 M4 分享彈窗支援切換「分享內文帶入同款配方網址」（關閉時同步隱藏配方連結與複製配方連結鈕）。
* **2026-12-23：** 完成 Milestone 8（取色與配色演算法強化）：完成既存開源／配色網站調研報告（`docs/COLOR_RESEARCH.md`）；升級取色器為 `saliency-fg-oklab-v3`（過量化緊緻 OKLab 分群＋上左右三邊背景指紋扣除＋中心顯著性＋膚色降權＋3 格角色分工「焦點／跳色／氛圍」與漸進色差去重）；升級 OKLCH 配色引擎（導入暖亮冷暗 Hue Shifting、暗黃防髒修正與色票最小對比度防呆），擴充為 5 套方案（新增「甜酷撞色 Y2K」與「馬卡龍糖果雙色」）並於 3×2 第 6 格新增「自訂配方」與當前選色區置頂；策展靈感庫抽離為 `src/data/curatedPalettes.json` 並擴充至 **120 組全色輪均勻覆蓋**（5 分類 × 12 色系 × 各 2 組，參考 Color Hunt 與和田三造《配色辭典》），呈現時每分類依 CIEDE2000 色差＋防撞臉去重只取前 6 組（3×2）且展開自動切換至最左側含「最搭」分類。
* **2026-12-24：** 完成 Milestone 6.5 批次 1（日系向量插畫／黑白漫畫線稿標準升級）：建立共用線稿配色工具 `src/lib/mangaVectorStyle.ts`（未上色 `#FFFFFF` 統一為俐落黑邊 `#1F1A22`＋純白填充，深黑填色自動轉亮折線防糊）；升級 3 套底層邊框質感（打褶緞帶＋透空花瓣蕾絲、**荷葉邊浪花嘴**連續波浪奶油擠花［貝殼／玫瑰紋路列後續款］、金屬雙框切面爪鑽）；重製全套既有配件並將「雙層蝴蝶結」與「皇冠」升級為雙色獨立換色、新增「垂墜長鍊條」、「縱向雙掛鍊（U型鍊）」與「橫向鍊條」取代四角珠鍊（保留舊連結相容）；新增 3 款內建卡套透明片（拍立得白邊、蕾絲窗框、星幻閃膜，同步整合本機暫存、M7 網址分享與 M4/M5 匯出）；單件換色面板升級單排 6 色「常用色（金、銀、玫瑰金、黑、白、蕾絲米白）」與雙色通道切換；左欄配件區改版為「畫板使用中精簡圖示＋可展開分類黑白漫畫圖示配件庫」，所有新加入配件預設水平 `0°`。
* **2026-12-24：** 完成 **Milestone 6.5 批次 2A（貼紙與插畫圖案類全面擴充）**：於 `src/data/accessoryPacks/` 模組化新增 **33 款**日系向量插畫／黑白漫畫風貼紙與圖案配件（涵蓋珍珠、水鑽、天使／惡魔翅膀、6 款頭飾、水果、甜點、花卉、貝殼、透明件、金屬吊飾與塗鴉／音符／紙膠帶／短字貼，全數支援 M7 網址分享編碼），實體織物／擠花類（長飄帶蝴蝶結、緞帶、蕾絲、奶油擠花精修）留待後續依參考圖補充。
* **2026-12-25：** 完成 **Milestone 6.5 批次 2B（絲帶痛卡套實拍參考圖拆解與全面重製）**：對照實拍緞帶痛卡套與日系 `リボン硬質ケースデコ` 元件分析，將 `ribbon_ita` 邊框重製為「外側寬版立體盒褶粗緞帶裙邊（自然外擴超出卡套邊緣）＋ 內側平整細緞帶滾邊（含 45° 斜接角縫）」；將 `bow` 重製為寬版挺括梯形雙層有尾蝴蝶結（含尾端撞色滾條，雙色換色），並於 `src/data/accessoryPacks/ribbonCraft.ts` 新增「無尾領結（單色）」、「X形細帶（上下交疊馬甲綁帶）」，以及從實拍圖中補足之高頻靈魂零件：「寶石花盤扣（寶石＋金屬花框雙色）」、「金屬垂墜鍊／金屬U型鍊／金屬橫鍊」、「蕾絲花邊條＋三角蕾絲角飾」與「緞帶折玫瑰」（全站現有 52 款內建配件，全數支援 M7 網址分享）。
* **2026-12-25：** 完成 **Milestone 8.5（手機／窄版一屏雙區 App 工作台與全站精簡頂欄重構）**：將「上傳小卡」與「匯出（4 項收合選單）」精簡為頂欄右側兩顆按鈕（移除獨立上傳卡片與底部大匯出列）；抽離獨立 `OverlayPanel.tsx` 並將桌機三欄重組為「左欄風格／配件、中欄畫布、右欄調色盤／透明片」；手機／窄版（`< 1024px`）重構為上方固定等比可視畫布＋可一鍵收合展開的 35% 高度獨立捲動工具抽屜＋底部 4 分頁（邊框／配件／調色盤／透明片）；將「主色重配」搬移至「2. 套用風格配方」旁更名為「一鍵套色」、移除方向微調鍵、移除調色盤獨立「底層邊框分區」與畫板上方選取公告條，並區分「畫板點選自動切調色盤」與「配件庫輪替選取留在配件分頁」。
* **2026-12-26：** 新增 **Milestone 8.6（操作歷史紀錄：復原 Undo ／ 反復原 Redo，上限 10 步）** 與 **Milestone 8.7（絲帶卡套深度打磨：暫時隱藏奶油膠選單、三層可組合邊框、素色／滾金線／學院格紋／棋盤格／條紋／微透雪紡 6 款花色並支援緞帶類配件）**；同步更新 **Milestone 11／M9／M12** 將分潤清單升級為「動手做指南＋精準材料與必備道具清單」（各語系採原創標語）。
* **2026-12-26：** 完成 **Milestone 8.6（操作歷史紀錄：復原 Undo ／ 反復原 Redo，上限 10 步）**：以解耦三層架構實作——零相依純函式堆疊引擎 `src/lib/historyStack.ts`（含 6 項單元測試）、通用手勢合併＋快捷鍵 Hook `src/hooks/useUndoHistory.ts`，以及將 `StudioWorkspace.tsx` 內 10 項可編輯工作區欄位統一收斂為單一原子快照 `WorkspaceSnapshot`（日後 M8.7 擴充邊框與花色自動受歷史保護，無需額外接線）；頂欄新增精簡「復原／反復原」按鈕組並支援 `Ctrl+Z`／`Cmd+Z`／`Ctrl+Y`／`Cmd+Shift+Z`，延遲釋放自訂圖檔 ObjectURL 確保復原不破圖且自動同步 M7 本機暫存。
* **2026-12-27：** 完成 **Milestone 8.7（絲帶卡套深度打磨：三層可組合邊框、6 款緞帶花色紋理與暫時隱藏奶油膠選單）**：暫時透過 `VISIBLE_TEMPLATE_LIST` 隱藏奶油膠入口（保留舊網址相容）；建立獨立純向量花色引擎 `src/lib/ribbonPatterns.ts`（素色、兩側滾金線、學院格紋、棋盤格、條紋、微透雪紡／歐根紗＋根層 `<defs>` 提升 `hoistSvgDefs` 確保 iOS Safari／LINE Canvas 匯出相容）；重構絲帶邊框為可組合三層（底層大蕾絲裙邊開／關、中層單／雙層立體盒褶緞帶、最內圈無／細緞帶／細蕾絲），並開放雙層有尾蝴蝶結（外／內雙層獨立花色）、無尾領結、X 形細帶與緞帶折玫瑰套用全 6 款花色；同步擴充調色盤即時套色花色縮圖列、M7 URL 分享編碼、本機快取、材料摘要與 M8.6 Undo/Redo 完整支援（13 個測試檔、68 項測試全數通過）。
* **2026-12-27：** 建立完整端對端測試計畫 `docs/E2E_TEST_PLAN.md`、導入 **Playwright 自動化 E2E（6 支測試腳本涵蓋桌機 Chromium ＋ iPhone 13 Mobile WebKit，共 7 組案例）** 與 GitHub Actions CI（`.github/workflows/e2e.yml`）；並依實測回饋完成細節打磨：(1) 無內圈滾邊時中層緞帶內緣改呈現立體波浪褶裙收口；(2) 移除邊框頁重複之「底層邊框分區」清單；(3) 實作手機／窄版緊湊方案 A＋B（橫向分類膠囊＋共用跨裝置 `HorizontalScrollStrip` 支援滑鼠滾輪／拖曳／左右箭頭、5 欄配件格、單件換色「應援配方｜小卡主色」雙區色點與 50/50 自訂色＋最近自訂色列、整卡配方雙子分頁、三段式 0%/35%/62% 抽屜高度與選完自動回彈）。
* **2026-12-28：** 提前完成 M13 底層架構解耦——**抽離通用載體幾何登錄檔 `CarrierGeometry`**（`src/lib/carrierGeometry.ts`＋`carrierGeometry.test.ts`），於 `CardDesignState` 預留 `carrierId?: CarrierId`（預設 `b8_toploader` 向下相容），並將 `borderRenderers`、`svgRenderer`、`colorExtractor`、`exportCard`、`stencilExport`（含 A4 左右並排／寬版單張自動排版）、`materialResolver`、`B8Stage`、`StencilExportModal` 與 `StudioWorkspace` 全部改為動態讀取 `CarrierGeometry`，方便日後無痛擴充明信片套／證件套／應援扇／徽章托。
* **2026-12-28：** 完成 **Milestone 9（多語言支援：`zh-TW` / `ja` / `ko` / `en`）**：建立靜態輸出友善之 `src/i18n/` 模組（含 4 語 UI 字典、全量 53 配件／7 分類／3 風格／6 緞帶花色／3 內建透明片／31 材料色錨點／6 常用色與 **120 組靈感配色庫** 完整在地化、各語系 Canvas 字型堆疊與原創 DIY 推廣標語），頂欄加入精簡 `<LanguageSwitcher />`（支援 `?lang=` 推廣直連、`localStorage` 記憶與非 CJK 瀏覽器自動英文偵測），同步支援 1080×1350 PNG 施工圖、A4 1:1 描圖底紙（台灣限定 7-11 ibon 僅於繁中顯示）與 4 語社群分享 hashtag／`&lang=` 配方網址；全站通過 **15 支 Vitest（78 項）＋ TypeScript 零錯誤 ＋ Next.js 靜態建置 ＋ 13 項 Playwright E2E（桌機 Chromium ＋ 手機 WebKit）**。
* **2026-12-28：** 依競品調研（`akariamami.booth.pm` 等）與上線前評估補充路線圖待辦：(1) 於 **M9 後續細修**加入「緞帶／蕾絲四語採購單位雙標（台灣碼 / 日本 10cm・1m / 韓國 1마・1m / 歐美 yd・cm）」與「三語自動化洩漏檢查＋4 語對照審校表＋截圖快檢」；(2) 於 **M10** 併入「獨立頂層網域（Custom Domain）與 Cloudflare Pages 託管評估（滿足 AdSense 審核與根網域推廣需求）」；(3) 於 **M11 / M12** 納入「暫不繪製未驗證縫製紙型，改沿用 M5 1:1 底紙並動態導引免費 YouTube 教學搜尋捷徑」。
* **2026-12-28：** 完成 **Milestone 9 後續細修**：(1) 更新四語緞帶／蕾絲與細鑽邊框之在地化採購單位雙標（台灣碼 / 日本 1m・50cm / 韓國 1마・1m / 歐美 yd・cm）；(2) 擴充 `src/i18n/i18n.test.ts` 驗證全站 UI＋54 配件＋31 色名＋120 靈感庫零語系洩漏且 `{placeholder}` 100% 一致（80/80 通過）；(3) 新增 `npm run i18n:review` 產出 `docs/I18N_REVIEW_TABLE.md`（附推活圈詞彙表與異模型盲審 Prompt）；(4) 新增 `npm run i18n:screenshots` 實拍 8 張四語截圖，實測並修復手機 390px 日／韓／英頂欄標題截斷與桌機日／韓／英數處短標折行省略號（13/13 Playwright E2E 全過）。
* **2026-12-28：** 完成 **日／韓／英三語獨立母語盲審並全量套用 P0＋P1 升級與複驗**：修正 `src/lib/materialResolver.ts` 韓文花色拼接殘留日文全形 `・` 之程式 bug；全面升級 `src/i18n/messages/{ja,ko,en}.ts`、`catalog.ts` 與 `curatedNames.ts`（120 組色票全掃：清零日文殘留中文詞 `香檳金`／`内蔵`／`試着`／`自由色`／`閃膜`／`落書心` 等、去除 HARIBO／Blackpink／Barbie 等商標、統一韓文 `~어요` 語氣與圈內搭詞、將英文術語升級為歐美 K-pop 手作圈常用之 `Ruffle Ribbon Deco`／`Decoden Cream`／`Clear Overlay`／`Design Card`／`Placement Guide`／`#polco` 與修正 `nonShareableWarning` 單複數文法）；擴充 `src/i18n/i18n.test.ts` 封鎖新規詞彙，並補強 `OverlayPanel`／`SwatchPanel`／`LayerInspector` `shrink-0 whitespace-nowrap` 排版防折行；重跑審校表、Vitest（15 檔／80 項）、TypeScript、Next.js 靜態建置、8 張四語截圖視覺複驗與 13 項 Playwright E2E 全數通過。
* **2026-12-30：** 新增動態網域解析模組 `src/lib/siteOrigin.ts`（含 4 項單元測試，全站共 16 檔／84 項 Vitest 通過），讓 PNG 施工圖、A4 1:1 描圖底紙浮水印與社群分享首頁網址自動跟隨目前公開網域；並以通用品牌名 **`mirudeck`** 正式部署上線至 Cloudflare Pages（`https://mirudeck.pages.dev/`，根路徑 `/`、推 `main` 自動重新部署），保留未來升級 `mirudeck.com` 與子網域擴充其他工具之彈性。
* **2026-12-30：** 全面校正全站邊框、52 款內建配件與內建透明片 SVG 顯色與投影圖層順序：(1) 將 `B8Stage`、`exportCard`（PNG）與 `stencilExport`（A4 PDF）之 `multiply` 投影下移至各自主體層下方（邊框投影→邊框主體→配件投影→配件主體），徹底消除先前投影壓在物件正面造成純白變灰與選色失準的問題；(2) 移除實心邊框與配件上殘留之 `fill-opacity < 1`（原 `0.72`～`0.97`）與無上色灰底（`mangaVectorStyle.ts` `#ECE9F1`、`cream_crown` `#F4F2F7`、`ribbon_lace_up` 交叉灰圓等），確保未上色 `#FFFFFF` 100% 呈現純白實色黑線稿、上色與色票對準；(3) 透明類配件（泡泡／冰塊／水滴）保留專屬晶透半透明度並移除中心暗灰底影防透灰；(4) 修正微透雪紡（`sheer_organdy`）於蝴蝶結、領結、緞帶邊框與花色縮圖之內鎖邊位置，確保外輪廓始終維持俐落黑邊；補齊 `svgRenderer.test.ts` 全量純白／透明件／雪紡黑邊防呆驗證，通過 16 檔／85 項 Vitest ＋ TypeScript ＋ 靜態建置 ＋ 13 項 Playwright E2E。
* **2026-12-30：** 完成 **Milestone 10（Google AdSense 安全版位架構、4 語關於指南與隱私權政策、SEO 與社群 OG 預覽卡）**：(1) 建立 `src/lib/adsense.ts`（含 5 項單元測試）、`<AdSenseSlot />` 與 `layout.tsx` 條件式 AdSense 腳本與 `google-adsense-account` meta（未設環境變數時完全收合零外部請求，版位嚴格限定於桌機頁尾與資訊頁尾，不侵入行動端畫布與彈窗）；(2) 新增全 4 語靜態頁面 `/about/`（MiruDeck 關於、B8 實體尺寸規格、四步驟與 5 大 FAQ）與 `/privacy/`（本機零上傳保證、IndexedDB 清除方式、Google AdSense 與 DoubleClick Cookie 退出連結、分潤揭露），並提供桌機頁尾與手機「匯出」選單底部入口（採 `resolveStaticRoute()` 原生靜態導頁，避開 Next.js 16 Windows 靜態匯出 RSC `.txt` 預抓 404）；(3) 補齊 `src/app/icon.svg`、`public/og-cover.png`（1200×630）、`robots.txt`、`sitemap.xml`、`.env.example` 與 `docs/ADSENSE_SETUP.md`；通過 17 檔／90 項 Vitest（含 4 語指南與隱私頁零語系洩漏驗證）＋ TypeScript ＋ 靜態建置 ＋ 17 項跨裝置 Playwright E2E（桌機 Chromium ＋ iPhone 13 Mobile WebKit）。
* **2026-12-31：** 完成 **Milestone 10 UX 體驗打磨與手機互動防反覆跳頁升級**：(1) 簡化四語 `/about/`（保留四大步驟與含特色／列印規格之 FAQ）與 `/privacy/`（中性技術語氣、零工程術語、粗體「不包含」照片聲明並同步顯示於分享彈窗），採漸進增強設計——桌機／手機主頁皆保留標準 `<a href>` 頁尾導覽，站內左鍵點選直接彈出整合式 `StudioInfoModal`（不離開畫布與復原歷史，底部附「獨立頁面開啟」），頂欄 `?` 鈕直接開啟簡易使用說明；(2) 上傳本機小卡後自動切至「調色盤／整卡應援配方」；(3) 手機底部 4 分頁重排為「邊框／配件／透明片｜調色盤」（右側加視覺分隔線），並完成 P1＋P2 減少反覆切換升級：依配件材質給予不撞色「聰明預設色（`quickSwatches.ts`）」、開啟三層邊框新層時自動選中該分區、取消點畫布配件強跳調色盤分頁（點邊框保留跳轉），改於非調色盤分頁上方浮現「情境快選色條（`MobileQuickSwatchBar`，預設含 3 應援配方色 ＋ 金／銀／玫金 3 金屬色，超過 5 色後依頻率汰換低頻金屬色）」。
* **2026-12-31：** 完成 **Milestone 11 核心體驗重構（精簡設計圖＋A4 描圖底紙整合材料與開工步驟＋「找材料／看教學」並排入口）**：(1) 將 1080×1350 PNG 精簡為**無標題純淨設計圖**（僅保留嚴格居中於 IG 4:5／3:4 網格／1:1 縮圖與 X／Threads 三重安全區內之高解析 B8 畫布 ＋ 底部「配件中高頻使用的前 5 個色票」膠囊列與極低調 `MiruDeck` 浮水印，`collectTopDesignSwatches`）；(2) 將材料表、施工細節、配件定位與動態開工步驟全面集中至 **1:1 A4 描圖底紙**——配件定位表改為緊湊四欄式「編號＋配件向量圖示＋色票圓點（雙色配件並列雙點）＋名稱」（移除色碼／旋轉角度，單頁最高可納 **24 件**），底部左右雙欄自適應呈現「採買材料清單（附 `□` 勾選框，最多可列 9 項）＆必備道具」與依當前邊框結構動態生成之 1–4 步開工步驟，並強化描圖彈窗內之 **A4 PNG 圖檔**與 PDF 雙格式下載；(3) 建立 `src/data/affiliateShops.json`（4 語抗死鏈賣場設定：台灣蝦皮／日本 Amazon JP／韓國 Coupang／歐美 Amazon）與 `src/lib/craftGuide.ts`，於描圖彈窗**整個面板最底部**（全部列印指令與教學卡之下）新增並排之「**找材料**（點擊展開草稿材料＋4 項新手道具＋11px 低調合規揭露＋`sponsored` 外連埋點）」與「**看教學**（依卡套結構動態生成 4 語 YouTube 教學搜尋連結）」，並同步於 `/privacy/` 補上中性合作連結說明。
* **2027-01-01：** 完成 **Milestone 12.5（Checkpoints 1–8 全量實作＋跨裝置 UI 可用性實機檢驗與精修）**：新增 `transformGesture.ts`、`imageOutline.ts`、`customTextSticker.ts`、`savedRecipes.ts` 與第 4 款內建透明片 `holo_prism`（雷射全息膜）；升級 `B8Stage.tsx` 為單一右下角「縮放＋旋轉（`±5°` 直角磁吸）」把手＋左下角水平翻轉把手、跨內建／自訂圖／文字貼紙之統一 Z-Index 圖層、精緻 PVC 硬殼斜向光帶與 4 款畫布背景切換（手作格紋／深色絨布／純白／透明去背，同步連動 `1080×1350` PNG 設計圖匯出與雜誌風無框 5 色票）；升級 `SwatchPanel`／`LayerInspector`／`OverlayPanel` 納入「置頂圖層／水平翻轉」、貼紙描邊粗細滑桿（0–18px）、本機「我的配方收藏（最多 5 組，可復原且不隨重置刪除）」、自訂 1–12 字雙色文字貼紙（4 款跨平台字型）與全站減字降噪；實拍桌機 1280×860 與手機 390×844 多情境截圖並現場修復 5 項可用性細節（透明片啟用時頂列單行鎖定、深色絨布底圖縮放列暗色適配、文字貼紙縮圖放大、手機配方子分頁防擠壓、透明片說明行精簡）；全站通過 **23 檔／111 項 Vitest ＋ 4 語零洩漏審校 ＋ TypeScript ＋ Next.js 靜態建置 ＋ 23 項跨裝置 Playwright E2E（Desktop Chromium ＋ Mobile WebKit）**。
