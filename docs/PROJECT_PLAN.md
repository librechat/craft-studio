# 推活 B8 硬卡套（咕卡）裝飾配方產生器 — 專案設計與工作流程紀錄

> **建立日期：** 2026-12-22  
> **專案目錄：** `e:\CraftStudio`  
> **狀態：** Milestone 8.5（手機／窄版一屏雙區 App 工作台與全站精簡頂欄重構）已完成，下一步為 Milestone 9（多語言支援）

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
- [ ] **批次 2C（奶油膠／其他實體參考圖精修，待提供參考圖後補充）：** 奶油膠擠花細節精修（含貝殼／玫瑰花嘴）及其他暫緩候選件（如愛心鑰匙圈扣環等）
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
- [x] **手機／窄版（`< 1024px`）一屏雙區 App 式工作台：** 上半部固定可視 B8 畫布（優先佔據 ~55%+ 空間、零捲動即時預覽）＋ 下半部精簡 35% 高度獨立捲動工具抽屜（支援「收合／展開工具區」按鈕，方便全螢幕細調畫布）＋ 底部固定 4 格分頁列：**邊框 / 配件 / 調色盤 / 透明片**
- [x] **操作細節定案調整：**
  * 將原「主色重配」按鈕移至「2. 套用風格配方」旁並更名為「**一鍵套色**」（直接將當前顯示之 60:30:10 配方重套整卡並保留排版，重抓圖色仍由上方「重新抓色」負責）
  * 移除實務上極少使用之「位置微調方向鍵（`← ↑ ↓ →`）」，全數改由畫布直覺拖移操作
  * 調色盤「單件換色」精簡移除獨立「底層邊框分區」列，一律由「正在上色」卡片清楚提示目前目標（奶油膠單／雙色切換改置於風格／邊框區）
  * 手機端直接點擊畫布上的配件或邊框時自動聯動切入「調色盤 → 單件換色」；從配件庫點選使用中配件輪替高亮時則維持停留在配件分頁不被打斷；工具收合時維持全螢幕拖移不被打斷
  * 移除畫板上方之選取狀態／操作引導公告條，避免手機端選取配件時擠壓畫板跳動
- [x] **跨裝置驗證：** 驗證手機窄版、平板與桌機寬版建置、單元測試與型別檢查皆零錯誤

### Milestone 8.6：操作歷史紀錄（復原 Undo ／ 反復原 Redo）
> 定位：補齊編輯器必備的防誤觸防線，讓玩家在調色、拖拉縮放配件、切換邊框或一鍵套色時可安心試驗並快速回復。
- [ ] **有限步數歷史堆疊（上限 10 步）：** 建立純前端快照堆疊（Past / Future，最多保留 10 筆操作紀錄以兼顧記憶體與操作流暢度），涵蓋以下變更操作：
  * 配件新增、刪除、複製、拖移位置、縮放、旋轉（拖拉／滑桿操作需於放開滑鼠／手指時合併為單一步驟，避免拖動過程塞爆歷史）
  * 單件／邊框換色、雙色通道換色、套用 60:30:10 風格配方、一鍵套色、切換卡套邊框風格與重置排版
  * 卡套內透明片切換／透明度／偏色／對位調整（可依實作評估是否納入同一歷史堆疊）
- [ ] **復原／反復原操作介面與快捷鍵：**
  * 於工作區精簡放置「復原（Undo）」與「反復原（Redo）」按鈕（無歷史時停用灰階顯示，桌機與手機皆好按且不佔畫布空間）
  * 桌機支援標準鍵盤快捷鍵（`Ctrl+Z` / `Cmd+Z` 復原、`Ctrl+Y` / `Cmd+Shift+Z` 反復原，避免干擾輸入框原生編輯）
- [ ] **與本機暫存連動：** 執行復原／反復原後同步更新 M7 本機暫存快照，重整後仍維持回復後的狀態

### Milestone 9：多語言支援（繁中／日／韓／英）
- [ ] 導入純前端靜態友善的多語系架構（i18n 字典＋語系切換器），支援繁體中文（台灣）、日本語、한국어、English
- [ ] 涵蓋介面文案、CIEDE2000 材料色名、施工圖／1:1 描圖底紙 Canvas 文字與社群分享預設短文

### Milestone 10：Google 廣告版位（AdSense）
- [ ] 規劃不干擾畫布操作與手機體驗的 Google AdSense 廣告版位配置（桌機／手機響應式安全區域）
- [ ] 補上隱私權政策／Cookie 聲明與靜態站點廣告腳本載入設定

### Milestone 11：台灣蝦皮分潤連結與採購清單（台灣平台擴散起跑點）
- [ ] **Checkpoint 1：** 建立抗死鏈分潤賣場設定檔（`src/data/affiliateShops.json`，預留多國區域結構，可搭配 `/go/*` 自訂轉址），介面新增採購按鈕導向對應台灣蝦皮分潤網址（含 `target="_blank" rel="sponsored noopener noreferrer"` 與埋點）
- [ ] **Checkpoint 2：** 更新 M4 社群分享功能，讓自動帶入的分享內文同步包含對應採購／工具網址
- [ ] 補齊數據埋點（`upload_image`、`select_style`、`export_png`、`click_affiliate_link`）與靜態部署驗證，正式啟動台灣社群平台擴散

### Milestone 12：國外分潤網店串接
- [ ] 依 M9 多語系對應各國常用手作材料網店聯盟分潤（日語：Amazon JP / 樂天、韓語：Coupang Partners 等、英語：Amazon Associates）
- [ ] 驗證各語系採購按鈕、分享內文採購網址與分潤揭露聲明

### Milestone 13（長期目標）：多尺寸與多品項推活版型擴充
> 定位：網站正式上線並完成台灣／海外分潤營運後之中長期擴充目標。
- [ ] 抽象化載體幾何規格（從單一 B8 硬卡套抽離為可擴充之 `CarrierGeometry` 登錄檔），讓預覽、取色、兩層 SVG、施工圖與 1:1 描圖底紙皆可動態適配不同外型與實體尺寸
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
* **2026-12-26：** 新增 **Milestone 8.6（操作歷史紀錄：復原 Undo ／ 反復原 Redo，上限 10 步）** 至專案計畫。
