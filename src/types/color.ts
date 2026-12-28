import type { CarrierGeometry } from './canvas';

export interface ExtractedSwatch {
  id: string;
  hex: string;
  weight: number;
  label?: string;
}

/** 獨立取色模組契約：M1 先以 Canvas 本機取色實作，未來（M3 等）可無痛抽換演算法 */
export interface ColorExtractor {
  name: string;
  extract(
    image: HTMLImageElement | ImageBitmap,
    count?: number,
    photoTransform?: { zoom: number; offsetX: number; offsetY: number },
    carrier?: CarrierGeometry
  ): Promise<ExtractedSwatch[]>;
}

export type PaletteStyleId =
  | 'idol_stage'
  | 'morandi_soft'
  | 'dark_academy'
  | 'y2k_sweet_cool'
  | 'macaron_duo';

export type ColorRole = 'primary' | 'secondary' | 'accent';

/** 對應手作材料常見販售色系（供 M3 CIEDE2000 最鄰近歸類） */
export type MaterialColorFamily =
  | 'red'
  | 'pink'
  | 'orange_coral'
  | 'yellow_gold'
  | 'green_mint'
  | 'blue_sky'
  | 'navy_royal'
  | 'purple_lavender'
  | 'brown_milk_tea'
  | 'white_cream'
  | 'silver_gray'
  | 'black_charcoal';

export interface OklchTuple {
  l: number;
  c: number;
  h: number | undefined;
}

export interface PaletteSwatch {
  role: ColorRole;
  ratio: 60 | 30 | 10;
  label: string;
  hex: string;
  oklch: OklchTuple;
  materialFamily: MaterialColorFamily;
  materialColorName: string;
  recommendedTextHex: '#18181B' | '#FAFAFA';
}

export interface ColorPalette {
  styleId: PaletteStyleId;
  /** 若來自 Color Hunt 策展備選庫，攜帶唯一策展 ID（用於 UI 高亮與區分引擎方案） */
  curatedId?: string;
  /** 若為使用者於第 6 格自訂之 60:30:10 配方，標記為 true */
  isCustomRecipe?: boolean;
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
