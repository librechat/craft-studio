import type { MaterialCategory } from './affiliate';

export type TemplateStyleId = 'ribbon_ita' | 'cream_glue' | 'korean_guka';

export type SelectedTarget =
  | { kind: 'border_segment'; segmentId: string }
  | { kind: 'decor_item'; instanceId: string }
  | { kind: 'custom_overlay' }
  | null;

/** 推活載體規格 ID（目前啟用 B8 硬卡套；預留未來擴充明信片套／名牌套／應援扇／徽章托） */
export type CarrierId = 'b8_toploader';

/** 載體外殼幾何形狀（預留圓形徽章托與團扇等非矩形載體擴充） */
export type CarrierShape = 'rounded_rect' | 'circle' | 'uchiwa';

/** SVG viewBox 座標系中的圓角矩形區段 */
export interface CarrierRect {
  x: number;
  y: number;
  width: number;
  height: number;
  rx: number;
}

/** 通用載體幾何規格（預覽、取色、兩層 SVG、施工圖與 1:1 描圖底紙共用單一來源） */
export interface CarrierGeometry {
  id: CarrierId;
  /** 簡短規格代碼（如 'B8'、'A6'、'58mm'） */
  code: string;
  /** 載體顯示名稱（預留供多語系依 id 對應翻譯） */
  name: string;
  /** 外殼幾何形狀 */
  shape: CarrierShape;
  /** 邏輯 SVG 座標系寬高（以 5 units/mm 基準換算） */
  viewBoxWidth: number;
  viewBoxHeight: number;
  /** 實體外框尺寸（mm，供 1:1 描圖底紙與材料清單規格） */
  physicalOuterMm: { width: number; height: number };
  /** 實體內框可視／裁剪尺寸（mm，供 1:1 描圖底紙精準裁剪） */
  physicalInnerMm: { width: number; height: number };
  /** 外框圓角（SVG viewBox 單位） */
  outerRx: number;
  /** 外框比例（對應 physicalOuterMm） */
  outerRatio: { width: number; height: number };
  /** 內框比例（對應 physicalInnerMm） */
  innerRatio: { width: number; height: number };
  /** 內框小卡／透明片可視槽（SVG viewBox 座標系） */
  innerSlot: CarrierRect;
  /** 中央臉部／主角安全可視區（SVG viewBox 座標系） */
  safeFaceZone: CarrierRect;
  /** 兩層 SVG 匯出預設四周外擴出血（SVG viewBox 單位） */
  exportBleed: number;
}

/** 向下相容別名（所有新程式碼建議直接使用 CarrierGeometry） */
export type B8Geometry = CarrierGeometry;

/** 緞帶／布套花色與材質樣式（套用於絲帶邊框分區與緞帶類配件；gold_edge／stripe 保留向後相容舊連結） */
export type RibbonPatternId =
  | 'solid'
  | 'gold_edge'
  | 'plaid'
  | 'gingham'
  | 'stripe'
  | 'polka_dot'
  | 'sheer_organdy'
  | 'custom_texture';

/** 絲帶卡套最內圈滾邊款式（無／細緞帶／細蕾絲） */
export type RibbonInnerTrimStyle = 'none' | 'satin' | 'lace';

/** 絲帶卡套中層樣式（單層緞帶裙／雙層緞帶裙／平布套邊框） */
export type RibbonMiddleStyle = 1 | 2 | 'fabric';

/** 絲帶痛卡套三層可組合邊框設定（Milestone 8.7＋布套擴充） */
export interface RibbonBorderConfig {
  /** 底層｜大蕾絲裙邊（選配，超出 B8 卡套外緣） */
  outerLace: boolean;
  /** 中層｜緞帶裙或平布套（必選：1 單層、2 雙層、或 'fabric' 無皺褶平布套） */
  ribbonLayers: RibbonMiddleStyle;
  /** 最內圈｜細帶滾邊（選配：不壓邊／細緞帶／細蕾絲） */
  innerTrim: RibbonInnerTrimStyle;
}

/** 自訂上傳材質紋理（可用於平布套與所有緞帶邊框／配件；僅存於瀏覽器記憶體與本機 IndexedDB，絕不上傳伺服器） */
export interface CustomFabricTextureState {
  objectUrl: string;
  /** 離屏縮放之內嵌 DataURL（供 SVG <pattern> 與 Canvas 2D 匯出 100% 離線渲染，絕不嵌入 blob: URL） */
  dataUrl?: string;
  fileName: string;
  naturalWidth: number;
  naturalHeight: number;
  /** 紋理磚塊縮放倍率（0.4..2.5，預設 1） */
  tileScale: number;
}

/** 傳遞給向量渲染引擎（邊框與緞帶類配件）之自訂材質上下文 */
export interface CustomTextureRenderContext {
  href: string;
  naturalWidth: number;
  naturalHeight: number;
  tileScale: number;
}

/** 固定底層邊框分區（不可移動，但支援分部分獨立換色與緞帶花色） */
export interface BorderSegmentState {
  id: string;
  label: string;
  color: string;
  opacity?: number;
  /** 緞帶花色（僅絲帶邊框之緞帶分區生效；未指定視為 'solid'） */
  pattern?: RibbonPatternId;
}

/** 模組化裝飾配件分類（供可展開精簡圖示配件庫分組使用） */
export type AccessoryGroupId =
  | 'path_brushes'
  | 'scatter_stamps'
  | 'ribbons_chains'
  | 'wings_headwear'
  | 'fruits_sweets'
  | 'charms_metals'
  | 'stickers_deco';

/** Milestone 12.6：兩點路徑筆刷款式（6 款可拉弧筆刷 ＋ 兩點直線紙膠帶） */
export type PathBrushTypeId =
  | 'brush_pearl_chain'
  | 'brush_metal_chain'
  | 'brush_lace_trim'
  | 'brush_lace_double'
  | 'brush_ribbon_pleat'
  | 'brush_ribbon_flat'
  | 'sticker_washi_tape';

/** Milestone 12.6 Phase 2：散點印章模式專用高頻小配件（點擊畫布連續點放） */
export type ScatterStampTypeId =
  | 'pearl_dot'
  | 'rhinestone_gem'
  | 'flower_daisy'
  | 'flower_rose'
  | 'clear_bubble_single'
  | 'sticker_sparkle'
  | 'sticker_doodle_heart'
  | 'sticker_music_single'
  | 'sticker_music_note'
  | 'cream_heart'
  | 'cream_star';

/** 二次貝茲兩點拉弧路徑（相對配件中心 (item.x, item.y) 之局部座標偏移，支援整條拖移與三點拉調） */
export interface DecorCurvePath {
  sx: number;
  sy: number;
  cx: number;
  cy: number;
  ex: number;
  ey: number;
}

/** 模組化裝飾配件類型（登錄檔 Key，便於擴充管理） */
export type AccessoryTypeId =
  | PathBrushTypeId
  | 'bow'
  | 'bow_tie'
  | 'ribbon_lace_up'
  | 'ribbon_lace_corner'
  | 'ribbon_rose'
  | 'pearl_corner'
  | 'pearl_dot'
  | 'rhinestone_gem'
  | 'bijou_brooch'
  | 'cream_heart'
  | 'cream_star'
  | 'cream_crown'
  | 'wing_angel'
  | 'wing_devil'
  | 'headwear_cat_ears'
  | 'headwear_bunny_ears'
  | 'headwear_dog_ears'
  | 'headwear_fox_ears'
  | 'headwear_angel_halo'
  | 'headwear_devil_horns'
  | 'fruit_strawberry'
  | 'fruit_cherry'
  | 'fruit_lemon'
  | 'sweet_gummy_bear'
  | 'sweet_candy'
  | 'sweet_lollipop'
  | 'sweet_macaron'
  | 'flower_daisy'
  | 'flower_rose'
  | 'shell_scallop'
  | 'shell_conch'
  | 'clear_bubble'
  | 'clear_bubble_single'
  | 'clear_ice_cube'
  | 'clear_water_drop'
  | 'charm_cross'
  | 'charm_heart_lock'
  | 'charm_safety_pin'
  | 'charm_button'
  | 'sticker_sparkle'
  | 'sticker_butterfly'
  | 'sticker_letter_tag'
  | 'sticker_doodle_heart'
  | 'sticker_music_single'
  | 'sticker_music_note'
  | 'sticker_word_cute'
  | 'sticker_word_angel'
  | 'sticker_custom_text'
  | 'custom_image';

/** 內建卡套透明片預設款式（拍立得白邊／蕾絲窗框／星幻閃膜／雷射全息膜） */
export type BuiltinOverlayPresetId =
  | 'polaroid_frame'
  | 'lace_window'
  | 'holo_sparkle'
  | 'holo_prism';

/** 畫布與匯出設計圖共用的背景主題（單一來源連動） */
export type CanvasBackgroundId =
  | 'craft_mat'
  | 'navy_velvet'
  | 'forest_velvet'
  | 'pure_white';

/** 輕量自訂短字貼紙字體風格（跨平台安全字型：圓體／黑體／明體，零外部下載） */
export type CustomTextFontId = 'rounded' | 'block' | 'serif';

/** 雙色配件之目前選色通道（主色／輔色） */
export type DecorColorChannel = 'primary' | 'accent';

/** 使用者本機上傳之臨時自定義配件圖檔（僅存於瀏覽器記憶體，絕不上傳伺服器） */
export interface CustomAccessoryAsset {
  assetId: string;
  name: string;
  objectUrl: string;
  naturalWidth: number;
  naturalHeight: number;
  /** 寬高比 (naturalWidth / naturalHeight)，保留非正方形配件原始比例 */
  aspectRatio: number;
}

/** 內框小卡照片或卡套內透明片的平移與縮放狀態（座標單位對應 B8 內框 345×490） */
export interface PhotoTransform {
  zoom: number;    // 底圖 1.00..3.00；透明片 0.50..3.00
  offsetX: number; // 水平偏移（正值往右移）
  offsetY: number; // 垂直偏移（正值往下移）
}

/** 畫布內層拖拉／縮放控制目標：切換控制「偶像小卡底圖」或「卡套內透明片」 */
export type InnerLayerControlMode = 'photo' | 'overlay';

/** 全版透明片狀態（支援內建 3 款透明片與本機自定義上傳；塞於 B8 內框、位於底圖之上與所有裝飾之下） */
export interface CustomOverlayState {
  /** 若為內建預設透明片則標記對應 presetId；undefined 表示使用者本機上傳檔案 */
  presetId?: BuiltinOverlayPresetId;
  objectUrl: string;
  fileName: string;
  naturalWidth: number;
  naturalHeight: number;
  /** 透明度 0..1（上傳預設 1，沿用圖片自身透明度，可依需求拉低） */
  opacity: number;
  /** null 表示保留原圖顏色；#RRGGBB 表示疊加偏色濾鏡 */
  tintColor: string | null;
  /** 偏色濾鏡強度 0..1（預設 0.78） */
  tintStrength: number;
  /** 透明片在 B8 內框（69:98）中的縮放與平移對位變換 */
  transform: PhotoTransform;
}

/** 單一可互動裝飾配件實例（支援換色、移動位置、增減數量；亦相容使用者上傳自訂配件） */
export interface DecorItemInstance {
  instanceId: string;
  typeId: AccessoryTypeId;
  label: string;
  x: number;
  y: number;
  scale: number;
  rotation: number;
  color: string;
  accentColor?: string;
  /** 緞帶類配件主層花色（未指定視為 'solid'） */
  pattern?: RibbonPatternId;
  /** 雙色緞帶類配件（如雙層蝴蝶結）內層輔色花色（未指定視為 'solid'） */
  accentPattern?: RibbonPatternId;
  /** 水平鏡像翻轉（自訂文字配件禁用，避免文字左右顛倒） */
  flipX?: boolean;
  /** 當 typeId === 'custom_image' 時指向對應 CustomAccessoryAsset.assetId */
  customAssetId?: string;
  /** 當 typeId === 'custom_image' 時：false 保留原圖色彩，true 時套用偏色濾鏡（無額外邊框） */
  tintEnabled?: boolean;
  /** 當 typeId === 'custom_image' 時之偏色濾鏡強度（0.2..1，預設 0.8） */
  tintStrength?: number;
  /** 當 typeId === 'sticker_custom_text' 時之自訂短字內容（1..12 字） */
  customText?: string;
  /** 當 typeId === 'sticker_custom_text' 時之貼紙字體風格 */
  textFontStyle?: CustomTextFontId;
  /** 當 typeId 屬 PathBrushTypeId 時之二次貝茲兩點拉弧局部路徑（相對 item.x / item.y） */
  curvePath?: DecorCurvePath;
}

export interface AccessoryDefinition {
  typeId: AccessoryTypeId;
  name: string;
  /** 精簡短標（2～4 字，供圖示磚格下方顯示） */
  shortName: string;
  /** 配件庫分類群組（可摺疊展開） */
  group: AccessoryGroupId;
  category: TemplateStyleId | 'universal';
  materialCategory: MaterialCategory;
  defaultScale: number;
  maxCount: number;
  hitRadius: number;
  /** 圖示縮圖預覽之 SVG viewBox（預設 "-46 -46 92 92"，長條鍊條可自訂以完整呈現） */
  previewViewBox?: string;
  /** 是否支援雙色獨立換色（例：雙層蝴蝶結外層主色＋內層輔色） */
  dualColor?: {
    primaryLabel: string;
    accentLabel: string;
    defaultAccentColor: string;
  };
  /** 是否支援緞帶花色／紋理（素色／滾金線／學院格／棋盤格／條紋／微透雪紡） */
  supportsRibbonPattern?: boolean;
  /** 是否禁用水平翻轉（如自訂文字貼紙避免左右鏡像顛倒） */
  disableFlip?: boolean;
  /** 是否為 Milestone 12.6 兩點拉弧路徑筆刷（於畫布拖曳起終點繪製，選中後顯示起點／弧度／終點拉點） */
  isPathBrush?: boolean;
  /** 若為 true 表示僅支援兩點直線連線（不顯示中段彎曲弧度控制點，如紙膠帶） */
  isStraightPathBrush?: boolean;
  /** 是否為 Milestone 12.6 Phase 2 散點印章小配件（點選後點擊畫布即可連續點放） */
  isScatterStamp?: boolean;
  /** 舊版相容停用標記（仍可渲染舊連結／舊快取，但不於新配件庫顯示） */
  deprecated?: boolean;
  /** 新增同款配件時預設的邊緣安全落點（避開中央 65% 臉部區） */
  spawnSlots: Array<{ x: number; y: number; rotation: number }>;
  renderDecor: (
    item: DecorItemInstance,
    options?: { customTexture?: CustomTextureRenderContext | null }
  ) => string;
  renderShadow: (item: DecorItemInstance) => string;
}

export interface TemplateDefinition {
  id: TemplateStyleId;
  name: string;
  shortName: string;
  badge: string;
  description: string;
  featuredAccessories: AccessoryTypeId[];
  supportsDualBorderToggle?: boolean;
  /** 暫時於前端風格選單隱藏（仍保留渲染與舊版分享連結相容，如奶油膠暫緩精修） */
  hidden?: boolean;
}

export interface CardDesignState {
  /** 載體規格 ID（未指定時預設 'b8_toploader'，向下相容既有分享連結與暫存檔） */
  carrierId?: CarrierId;
  templateId: TemplateStyleId;
  borderSegments: BorderSegmentState[];
  decorItems: DecorItemInstance[];
  /** 絲帶痛卡套專屬三層邊框結構（未指定時預設為單層緞帶＋內圈細緞帶、無底層大蕾絲） */
  ribbonBorderConfig?: RibbonBorderConfig;
}
