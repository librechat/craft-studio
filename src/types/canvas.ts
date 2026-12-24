import type { MaterialCategory } from './affiliate';

export type TemplateStyleId = 'ribbon_ita' | 'cream_glue' | 'korean_guka';

export type SelectedTarget =
  | { kind: 'border_segment'; segmentId: string }
  | { kind: 'decor_item'; instanceId: string }
  | { kind: 'custom_overlay' }
  | null;

export interface B8Geometry {
  viewBoxWidth: 380;
  viewBoxHeight: 505;
  outerRatio: { width: 76; height: 101 };
  innerRatio: { width: 69; height: 98 };
  innerSlot: {
    x: number;
    y: number;
    width: number;
    height: number;
    rx: number;
  };
  safeFaceZone: {
    x: number;
    y: number;
    width: number;
    height: number;
    rx: number;
  };
}

/** 固定底層邊框分區（不可移動，但支援分部分獨立換色） */
export interface BorderSegmentState {
  id: string;
  label: string;
  color: string;
  opacity?: number;
}

/** 模組化裝飾配件分類（供可展開精簡圖示配件庫分組使用） */
export type AccessoryGroupId =
  | 'ribbons_chains'
  | 'gems_pearls'
  | 'wings_headwear'
  | 'fruits_sweets'
  | 'nature_transparent'
  | 'charms_metals'
  | 'stickers_deco';

/** 模組化裝飾配件類型（登錄檔 Key，便於擴充管理） */
export type AccessoryTypeId =
  | 'bow'
  | 'bow_tie'
  | 'ribbon_lace_up'
  | 'ribbon_lace_trim'
  | 'ribbon_lace_corner'
  | 'ribbon_rose'
  | 'chain_draped'
  | 'chain_vertical_u'
  | 'chain_horizontal'
  | 'chain_metal_draped'
  | 'chain_metal_u'
  | 'chain_metal_swag'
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
  | 'sticker_music_note'
  | 'sticker_washi_tape'
  | 'sticker_word_cute'
  | 'sticker_word_angel'
  | 'custom_image';

/** 內建卡套透明片預設款式（拍立得白邊／蕾絲窗框／閃膜） */
export type BuiltinOverlayPresetId =
  | 'polaroid_frame'
  | 'lace_window'
  | 'holo_sparkle';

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
  /** 當 typeId === 'custom_image' 時指向對應 CustomAccessoryAsset.assetId */
  customAssetId?: string;
  /** 自定義配件是否啟用偏色濾鏡（預設 false 保留原色；點擊色票時自動啟用） */
  tintEnabled?: boolean;
  /** 自定義配件偏色濾鏡強度 0..1（預設 0.8） */
  tintStrength?: number;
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
  /** 舊版相容停用標記（仍可渲染舊連結／舊快取，但不於新配件庫顯示） */
  deprecated?: boolean;
  /** 新增同款配件時預設的邊緣安全落點（避開中央 65% 臉部區） */
  spawnSlots: Array<{ x: number; y: number; rotation: number }>;
  renderDecor: (item: DecorItemInstance) => string;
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
}

export interface CardDesignState {
  templateId: TemplateStyleId;
  borderSegments: BorderSegmentState[];
  decorItems: DecorItemInstance[];
}
