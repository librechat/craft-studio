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

/** 模組化裝飾配件類型（登錄檔 Key，便於擴充管理） */
export type AccessoryTypeId =
  | 'bow'
  | 'pearl_corner'
  | 'cream_heart'
  | 'cream_star'
  | 'cream_crown'
  | 'sticker_sparkle'
  | 'sticker_butterfly'
  | 'sticker_letter_tag'
  | 'custom_image';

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

/** 自定義全版透明片狀態（塞於 B8 硬卡套內框、位於底圖之上與所有裝飾之下，支援移動／縮放／透明度／偏色濾鏡） */
export interface CustomOverlayState {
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
  category: TemplateStyleId | 'universal';
  materialCategory: MaterialCategory;
  defaultScale: number;
  maxCount: number;
  hitRadius: number;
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
