import type { MaterialCategory } from './affiliate';

export type TemplateStyleId = 'ribbon_ita' | 'cream_glue' | 'korean_guka';

export type SelectedTarget =
  | { kind: 'border_segment'; segmentId: string }
  | { kind: 'decor_item'; instanceId: string }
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
  | 'sticker_letter_tag';

/** 內框小卡照片的平移與縮放狀態（座標單位對應 B8 內框 345×490） */
export interface PhotoTransform {
  zoom: number;    // 1.00 .. 3.00（1.0 = 完整填滿 69:98 內框）
  offsetX: number; // 水平偏移（正值往右移），會自動夾緊不露白邊
  offsetY: number; // 垂直偏移（正值往下移），會自動夾緊不露白邊
}

/** 單一可互動裝飾配件實例（支援換色、移動位置、增減數量） */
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
