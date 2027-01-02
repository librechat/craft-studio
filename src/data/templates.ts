import { ACCESSORY_REGISTRY, sanitizeHex } from '@/data/accessories';
import { DEFAULT_CARRIER_GEOMETRY } from '@/lib/carrierGeometry';
import {
  DEFAULT_CUSTOM_STICKER_TEXT,
  DEFAULT_CUSTOM_TEXT_FONT,
  normalizeCustomTextFont,
  sanitizeCustomStickerText,
} from '@/lib/customTextSticker';
import {
  buildLocalCurveFromWorldPoints,
  clampPathBrushScale,
  DEFAULT_CURVE_PATH_BY_TYPE,
  isPathBrushType,
  isStraightPathBrush,
  type Point2D,
} from '@/lib/pathBrushRenderer';
import {
  DEFAULT_RIBBON_BORDER_CONFIG,
  normalizeRibbonBorderConfig,
} from '@/lib/ribbonPatterns';
import type {
  AccessoryTypeId,
  BorderSegmentState,
  CardDesignState,
  CarrierGeometry,
  CustomAccessoryAsset,
  CustomTextFontId,
  DecorItemInstance,
  RibbonBorderConfig,
  TemplateDefinition,
  TemplateStyleId,
} from '@/types/canvas';
import type { ColorPalette } from '@/types/color';

export const TEMPLATE_DEFINITIONS: Record<TemplateStyleId, TemplateDefinition> = {
  ribbon_ita: {
    id: 'ribbon_ita',
    name: '絲帶痛卡套風',
    shortName: '絲帶痛卡套',
    badge: '風格 A',
    description:
      '三層可組合緞帶／蕾絲裙邊（大蕾絲底層、單／雙層緞帶裙邊、細緞帶或細蕾絲內框）與 6 款花色紋理。',
    featuredAccessories: [
      'bow',
      'bow_tie',
      'ribbon_lace_up',
      'bijou_brooch',
      'brush_pearl_chain',
      'brush_metal_chain',
    ],
  },
  cream_glue: {
    id: 'cream_glue',
    name: '奶油膠浮雕風',
    shortName: '奶油膠浮雕',
    badge: '風格 B',
    description: '四周荷葉邊浪花嘴奶油擠花（支援單色／雙色交錯）＋黃金三角立體重心配件。',
    featuredAccessories: ['cream_crown', 'cream_heart', 'cream_star'],
    supportsDualBorderToggle: true,
    hidden: true,
  },
  korean_guka: {
    id: 'korean_guka',
    name: '韓系貼紙咕卡風',
    shortName: '韓系貼紙咕卡',
    badge: '風格 B',
    description: '金屬鑲框切面爪鑽邊條＋對角線精緻蝴蝶／少女漫星芒與短字標構圖。',
    featuredAccessories: ['sticker_butterfly', 'sticker_sparkle', 'sticker_letter_tag'],
  },
};

export const TEMPLATE_LIST: TemplateDefinition[] = [
  TEMPLATE_DEFINITIONS.ribbon_ita,
  TEMPLATE_DEFINITIONS.cream_glue,
  TEMPLATE_DEFINITIONS.korean_guka,
];

/** 前端選單實際呈現之風格清單（暫時隱藏待精修之奶油膠，專注打磨絲帶與韓系貼紙） */
export const VISIBLE_TEMPLATE_LIST: TemplateDefinition[] = TEMPLATE_LIST.filter(
  (tpl) => !tpl.hidden
);

export interface PaletteSeedColors {
  primary: string;
  secondary: string;
  accent: string;
}

const DEFAULT_SEED: PaletteSeedColors = {
  primary: '#E87996',
  secondary: '#FFF5F8',
  accent: '#F3C969',
};

/** 將最多 3 個取出色票整理成套版預設種子色 */
export function buildSeedColors(hexList: string[]): PaletteSeedColors {
  const p = sanitizeHex(hexList[0] ?? DEFAULT_SEED.primary, DEFAULT_SEED.primary);
  const s = sanitizeHex(hexList[1] ?? DEFAULT_SEED.secondary, DEFAULT_SEED.secondary);
  const a = sanitizeHex(hexList[2] ?? DEFAULT_SEED.accent, DEFAULT_SEED.accent);
  return { primary: p, secondary: s, accent: a };
}

/** 依絲帶三層設定同步產出分區列表（保留既有分區顏色與花色，僅於新增分區時套入協調預設色） */
export function buildRibbonBorderSegments(
  config: RibbonBorderConfig,
  existingSegments: BorderSegmentState[] = [],
  defaults?: {
    primary?: string;
    secondary?: string;
    accent?: string;
  }
): BorderSegmentState[] {
  const cfg = normalizeRibbonBorderConfig(config);
  const byId = new Map(existingSegments.map((seg) => [seg.id, seg]));
  const primary = sanitizeHex(defaults?.primary ?? DEFAULT_SEED.primary, DEFAULT_SEED.primary);
  const secondary = sanitizeHex(
    defaults?.secondary ?? DEFAULT_SEED.secondary,
    DEFAULT_SEED.secondary
  );

  const segments: BorderSegmentState[] = [];

  if (cfg.outerLace) {
    const prev = byId.get('ribbon_lace_skirt');
    segments.push({
      id: 'ribbon_lace_skirt',
      label: '底層大蕾絲裙邊',
      color: prev?.color ?? '#FFFFFF',
    });
  }

  const prevOuter = byId.get('ribbon_outer');
  segments.push({
    id: 'ribbon_outer',
    label:
      cfg.ribbonLayers === 'fabric'
        ? '平布套邊框'
        : cfg.ribbonLayers === 2
          ? '外層緞帶裙邊'
          : '外側粗緞帶裙邊',
    color: prevOuter?.color ?? primary,
    opacity: prevOuter?.opacity ?? 1,
    ...(prevOuter?.pattern ? { pattern: prevOuter.pattern } : {}),
  });

  if (cfg.ribbonLayers === 2) {
    const prevMid = byId.get('ribbon_mid');
    const fallbackMid =
      (prevOuter?.color ?? primary).toUpperCase() === secondary.toUpperCase()
        ? '#FFFFFF'
        : secondary;
    segments.push({
      id: 'ribbon_mid',
      label: '內層緞帶裙邊',
      color: prevMid?.color ?? fallbackMid,
      opacity: prevMid?.opacity ?? 1,
      ...(prevMid?.pattern ? { pattern: prevMid.pattern } : {}),
    });
  }

  if (cfg.innerTrim !== 'none') {
    const prevInner = byId.get('ribbon_inner');
    segments.push({
      id: 'ribbon_inner',
      label: cfg.innerTrim === 'lace' ? '內側細蕾絲滾邊' : '內側細緞帶滾邊',
      color: prevInner?.color ?? '#FFFFFF',
      ...(cfg.innerTrim === 'satin' && prevInner?.pattern
        ? { pattern: prevInner.pattern }
        : {}),
    });
  }

  return segments;
}

/** 更新絲帶痛卡套三層邊框結構，保留既有分區配色與花色 */
export function updateRibbonBorderConfig(
  design: CardDesignState,
  patch: Partial<RibbonBorderConfig>,
  palette?: ColorPalette
): CardDesignState {
  if (design.templateId !== 'ribbon_ita') return design;
  const current = normalizeRibbonBorderConfig(design.ribbonBorderConfig);
  const nextConfig = normalizeRibbonBorderConfig({ ...current, ...patch });

  return {
    ...design,
    ribbonBorderConfig: nextConfig,
    borderSegments: buildRibbonBorderSegments(nextConfig, design.borderSegments, {
      primary: palette?.swatches.primary.hex,
      secondary: palette?.swatches.secondary.hex,
      accent: palette?.swatches.accent.hex,
    }),
  };
}

/** 依套版 ID 與 3 主色建立初始卡套設計（所有裝飾均避開中央 65% 臉部安全區） */
export function createTemplateDesign(
  templateId: TemplateStyleId,
  hexList: string[] = []
): CardDesignState {
  const { primary, secondary, accent } = buildSeedColors(hexList);

  if (templateId === 'ribbon_ita') {
    const defaultCfg: RibbonBorderConfig = { ...DEFAULT_RIBBON_BORDER_CONFIG };
    return {
      templateId,
      ribbonBorderConfig: defaultCfg,
      borderSegments: buildRibbonBorderSegments(defaultCfg, [], {
        primary,
        secondary,
        accent,
      }),
      decorItems: [
        {
          instanceId: 'ribbon_lace_up-1',
          typeId: 'ribbon_lace_up',
          label: '右側 X形細帶',
          x: 356,
          y: 252,
          scale: 2.08,
          rotation: 0,
          color: secondary,
        },
        {
          instanceId: 'ribbon_lace_up-2',
          typeId: 'ribbon_lace_up',
          label: '左側 X形細帶',
          x: 27,
          y: 250,
          scale: 2.08,
          rotation: 0,
          color: secondary,
        },
        {
          instanceId: 'brush_lace_trim-1',
          typeId: 'brush_lace_trim',
          label: '單邊蕾絲條 #1',
          x: 184,
          y: 442,
          scale: 2,
          rotation: 0,
          color: '#FFFFFF',
          curvePath: { sx: -157, sy: -2, cx: 32, cy: 44, ex: 156, ey: 2 },
        },
        {
          instanceId: 'bow_tie-1',
          typeId: 'bow_tie',
          label: '無尾領結 #1',
          x: 110,
          y: 12,
          scale: 3,
          rotation: -10,
          color: secondary,
        },
        {
          instanceId: 'bow-1',
          typeId: 'bow',
          label: '雙層有尾蝴蝶結 #1',
          x: 117,
          y: 5,
          scale: 1.8,
          rotation: -12,
          color: primary,
          accentColor: secondary,
        },
        {
          instanceId: 'bijou_brooch-1',
          typeId: 'bijou_brooch',
          label: '寶石花盤扣 #1',
          x: 116,
          y: 0,
          scale: 1.96,
          rotation: -11,
          color: primary,
          accentColor: accent,
        },
        {
          instanceId: 'rhinestone_gem-1',
          typeId: 'rhinestone_gem',
          label: '水鑽 #1',
          x: 316,
          y: 5,
          scale: 1,
          rotation: 0,
          color: accent,
        },
        {
          instanceId: 'rhinestone_gem-2',
          typeId: 'rhinestone_gem',
          label: '水鑽 #2',
          x: 374,
          y: 53,
          scale: 1,
          rotation: 0,
          color: accent,
        },
        {
          instanceId: 'ribbon_rose-1',
          typeId: 'ribbon_rose',
          label: '緞帶折玫瑰 #1',
          x: 127,
          y: 495,
          scale: 1.64,
          rotation: 0,
          color: primary,
        },
        {
          instanceId: 'ribbon_rose-2',
          typeId: 'ribbon_rose',
          label: '緞帶折玫瑰 #2',
          x: 260,
          y: 489,
          scale: 1.64,
          rotation: 0,
          color: secondary,
        },
        {
          instanceId: 'ribbon_rose-3',
          typeId: 'ribbon_rose',
          label: '緞帶折玫瑰 #3',
          x: 8,
          y: 432,
          scale: 1.64,
          rotation: 0,
          color: accent,
        },
        {
          instanceId: 'ribbon_rose-4',
          typeId: 'ribbon_rose',
          label: '緞帶折玫瑰 #4',
          x: 370,
          y: 440,
          scale: 1.64,
          rotation: 0,
          color: primary,
        },
        {
          instanceId: 'sticker_custom_text-1',
          typeId: 'sticker_custom_text',
          label: '自訂文字貼紙 #1',
          x: 243,
          y: 395,
          scale: 1.81,
          rotation: -20,
          color: accent,
          accentColor: '#FFFFFF',
          customText: 'LOVE',
          textFontStyle: 'rounded',
        },
      ],
    };
  }

  if (templateId === 'cream_glue') {
    return {
      templateId,
      borderSegments: [
        { id: 'cream_odd', label: '荷葉擠花 A 區', color: primary },
        { id: 'cream_even', label: '荷葉擠花 B 區', color: '#FFFFFF' },
      ],
      decorItems: [
        {
          instanceId: 'cream_crown-1',
          typeId: 'cream_crown',
          label: '閃亮皇冠',
          x: 70,
          y: 46,
          scale: 1,
          rotation: -16,
          color: accent,
          accentColor: primary,
        },
        {
          instanceId: 'cream_heart-1',
          typeId: 'cream_heart',
          label: '立體愛心',
          x: 320,
          y: 112,
          scale: 1,
          rotation: 14,
          color: primary,
        },
        {
          instanceId: 'cream_star-1',
          typeId: 'cream_star',
          label: '澎澎星星',
          x: 64,
          y: 438,
          scale: 1,
          rotation: -12,
          color: secondary,
        },
      ],
    };
  }

  // korean_guka
  return {
    templateId: 'korean_guka',
    borderSegments: [
      { id: 'rhinestone_base', label: '細鑽飾條底框', color: primary },
      { id: 'rhinestone_gems', label: '閃耀水鑽亮片', color: accent },
    ],
    decorItems: [
      {
        instanceId: 'sticker_butterfly-1',
        typeId: 'sticker_butterfly',
        label: '左上蝴蝶貼紙',
        x: 58,
        y: 74,
        scale: 1,
        rotation: -18,
        color: primary,
      },
      {
        instanceId: 'sticker_butterfly-2',
        typeId: 'sticker_butterfly',
        label: '右下蝴蝶貼紙',
        x: 322,
        y: 416,
        scale: 0.95,
        rotation: 16,
        color: secondary,
      },
      {
        instanceId: 'sticker_sparkle-1',
        typeId: 'sticker_sparkle',
        label: '右上星芒貼紙',
        x: 326,
        y: 66,
        scale: 1,
        rotation: 8,
        color: accent,
      },
      {
        instanceId: 'sticker_sparkle-2',
        typeId: 'sticker_sparkle',
        label: '左下星芒貼紙',
        x: 54,
        y: 424,
        scale: 0.92,
        rotation: -10,
        color: accent,
      },
      {
        instanceId: 'sticker_letter_tag-1',
        typeId: 'sticker_letter_tag',
        label: '字母貼留白標籤',
        x: 190,
        y: 466,
        scale: 1,
        rotation: 0,
        color: primary,
      },
    ],
  };
}

/**
 * 依目前 3 主色票重新幫畫板上的邊框與配件配色，
 * 嚴格保留使用者已調整好的配件位置、縮放、旋轉角度與增減數量（不重置排版）。
 */
export function recolorDesignPreservingLayout(
  design: CardDesignState,
  hexList: string[]
): CardDesignState {
  const { primary, secondary, accent } = buildSeedColors(hexList);
  const rolePalette = [primary, secondary, accent];

  const isCreamSingle =
    design.templateId === 'cream_glue' &&
    design.borderSegments.length >= 2 &&
    design.borderSegments[0].color.toUpperCase() ===
      design.borderSegments[1].color.toUpperCase();

  const nextBorderSegments = design.borderSegments.map((seg, idx) => {
    switch (seg.id) {
      case 'ribbon_lace_skirt':
        return { ...seg, color: '#FFFFFF' };
      case 'ribbon_outer':
        return { ...seg, color: primary };
      case 'ribbon_mid':
        return { ...seg, color: secondary };
      case 'ribbon_inner':
        return { ...seg, color: '#FFFFFF' };
      case 'cream_odd':
        return { ...seg, color: primary };
      case 'cream_even':
        return { ...seg, color: isCreamSingle ? primary : '#FFF5EB' };
      case 'rhinestone_base':
        return { ...seg, color: primary };
      case 'rhinestone_gems':
        return { ...seg, color: accent };
      default:
        return { ...seg, color: rolePalette[idx % rolePalette.length] };
    }
  });

  const typeCounters = new Map<AccessoryTypeId, number>();
  const nextDecorItems = design.decorItems.map((item) => {
    const seq = typeCounters.get(item.typeId) ?? 0;
    typeCounters.set(item.typeId, seq + 1);

    switch (item.typeId) {
      case 'bow':
        return {
          ...item,
          color: seq % 2 === 0 ? primary : secondary,
          accentColor: seq % 2 === 0 ? secondary : accent,
        };
      case 'bow_tie':
        return { ...item, color: seq % 2 === 0 ? secondary : primary };
      case 'ribbon_lace_up':
      case 'ribbon_lace_corner':
        return { ...item, color: '#FFFFFF' };
      case 'ribbon_rose':
        return { ...item, color: rolePalette[seq % rolePalette.length] };
      case 'bijou_brooch':
        return { ...item, color: primary, accentColor: accent };
      case 'brush_metal_chain':
        return { ...item, color: accent };
      case 'brush_pearl_chain':
      case 'brush_lace_trim':
      case 'brush_lace_double':
      case 'pearl_corner':
      case 'pearl_dot':
      case 'clear_bubble':
      case 'clear_bubble_single':
      case 'clear_ice_cube':
      case 'clear_water_drop':
        return { ...item, color: '#FFFFFF' };
      case 'brush_ribbon_pleat':
      case 'brush_ribbon_flat':
      case 'sticker_washi_tape':
        return { ...item, color: secondary };
      case 'rhinestone_gem':
      case 'headwear_angel_halo':
        return { ...item, color: accent };
      case 'cream_crown':
        return { ...item, color: accent, accentColor: primary };
      case 'cream_heart':
        return { ...item, color: primary };
      case 'cream_star':
        return { ...item, color: secondary };
      case 'sticker_butterfly':
        return { ...item, color: seq % 2 === 0 ? primary : secondary };
      case 'sticker_sparkle':
        return { ...item, color: accent };
      case 'sticker_letter_tag':
        return { ...item, color: primary };
      case 'sticker_custom_text':
        return { ...item, color: accent, accentColor: '#FFFFFF' };
      case 'custom_image':
        // 自定義上傳配件維持原色，僅在已主動開啟偏色濾鏡時才跟著更新偏色
        return item.tintEnabled
          ? { ...item, color: rolePalette[seq % rolePalette.length] }
          : item;
      default:
        return { ...item, color: rolePalette[seq % rolePalette.length] };
    }
  });

  return {
    ...design,
    borderSegments: nextBorderSegments,
    decorItems: nextDecorItems,
  };
}

/**
 * 依 Milestone 3 OKLCH 60:30:10 應援配色方案套色至目前畫板，
 * 嚴格遵守 60% 主色 : 30% 配色 : 10% 點綴比例，並保留使用者調整好的排版與配件數量。
 */
export function recolorDesignWithPalette(
  design: CardDesignState,
  palette: ColorPalette
): CardDesignState {
  const primary = sanitizeHex(palette.swatches.primary.hex);
  const secondary = sanitizeHex(palette.swatches.secondary.hex);
  const accent = sanitizeHex(palette.swatches.accent.hex);
  const isDark = palette.styleId === 'dark_academy';
  const isMorandi = palette.styleId === 'morandi_soft';
  const isY2k = palette.styleId === 'y2k_sweet_cool';
  const isMacaron = palette.styleId === 'macaron_duo';
  const rolePalette = [primary, secondary, accent];

  const isCreamSingle =
    design.templateId === 'cream_glue' &&
    design.borderSegments.length >= 2 &&
    design.borderSegments[0].color.toUpperCase() ===
      design.borderSegments[1].color.toUpperCase();

  const nextBorderSegments = design.borderSegments.map((seg, idx) => {
    switch (seg.id) {
      case 'ribbon_lace_skirt':
        return { ...seg, color: '#FFFFFF' };
      case 'ribbon_outer':
        return { ...seg, color: primary };
      case 'ribbon_mid':
        return { ...seg, color: secondary };
      case 'ribbon_inner':
        return {
          ...seg,
          color:
            design.ribbonBorderConfig?.ribbonLayers === 2
              ? isDark
                ? '#FFFFFF'
                : accent
              : secondary,
        };
      case 'cream_odd':
        return { ...seg, color: primary };
      case 'cream_even':
        return { ...seg, color: isCreamSingle ? primary : secondary };
      case 'rhinestone_base':
        return { ...seg, color: primary };
      case 'rhinestone_gems':
        return { ...seg, color: accent };
      default:
        return { ...seg, color: rolePalette[idx % rolePalette.length] };
    }
  });

  const typeCounters = new Map<AccessoryTypeId, number>();
  const nextDecorItems = design.decorItems.map((item) => {
    const seq = typeCounters.get(item.typeId) ?? 0;
    typeCounters.set(item.typeId, seq + 1);

    switch (item.typeId) {
      case 'bow': {
        // 暗黑學院風：主蝴蝶結用 30% 高對比應援色跳出，副蝴蝶結用 60% 炭黑；
        // 日系莫蘭迪／馬卡龍雙色：主副呈現柔和雙色與果醬深階收邊；
        // 甜酷 Y2K：主副交錯呈現鮮明撞色張力；王道舞台風：主色＋配色平衡。
        const bowColor = isDark
          ? seq % 2 === 0
            ? secondary
            : primary
          : isMorandi
            ? seq % 2 === 0
              ? primary
              : accent
            : isY2k
              ? seq % 2 === 0
                ? secondary
                : primary
              : isMacaron
                ? seq % 2 === 0
                  ? primary
                  : secondary
                : seq % 2 === 0
                  ? primary
                  : secondary;
        const bowAccent = isDark
          ? accent
          : seq % 2 === 0
            ? secondary
            : accent;
        return { ...item, color: bowColor, accentColor: bowAccent };
      }
      case 'bow_tie':
        return {
          ...item,
          color: isDark
            ? seq % 2 === 0
              ? primary
              : secondary
            : seq % 2 === 0
              ? secondary
              : primary,
        };
      case 'ribbon_lace_up':
        return { ...item, color: isDark ? accent : secondary };
      case 'ribbon_lace_corner':
        return { ...item, color: isDark ? accent : '#FFFFFF' };
      case 'ribbon_rose':
        return {
          ...item,
          color: isDark
            ? seq % 2 === 0
              ? secondary
              : primary
            : rolePalette[seq % rolePalette.length],
        };
      case 'bijou_brooch':
        return {
          ...item,
          color: isDark || isY2k ? secondary : primary,
          accentColor: accent,
        };
      case 'brush_metal_chain':
        return { ...item, color: accent };
      case 'brush_pearl_chain':
      case 'pearl_corner':
      case 'pearl_dot':
        return { ...item, color: isMorandi || isMacaron ? secondary : accent };
      case 'brush_lace_trim':
      case 'brush_lace_double':
        return { ...item, color: '#FFFFFF' };
      case 'brush_ribbon_pleat':
      case 'brush_ribbon_flat':
      case 'sticker_washi_tape':
        return { ...item, color: isDark || isY2k ? accent : secondary };
      case 'clear_bubble':
      case 'clear_bubble_single':
      case 'clear_ice_cube':
      case 'clear_water_drop':
        return { ...item, color: isDark ? accent : '#FFFFFF' };
      case 'rhinestone_gem':
      case 'headwear_angel_halo':
        return { ...item, color: accent };
      case 'cream_crown':
        return {
          ...item,
          color: accent,
          accentColor: isDark || isY2k ? secondary : primary,
        };
      case 'cream_heart':
        return { ...item, color: isDark ? secondary : primary };
      case 'cream_star':
        return { ...item, color: isDark ? accent : secondary };
      case 'sticker_butterfly':
        return {
          ...item,
          color:
            isDark || isY2k
              ? seq % 2 === 0
                ? secondary
                : accent
              : seq % 2 === 0
                ? primary
                : secondary,
        };
      case 'sticker_sparkle':
        return { ...item, color: accent };
      case 'sticker_letter_tag':
        return { ...item, color: isDark || isY2k ? secondary : primary };
      case 'sticker_custom_text':
        return {
          ...item,
          color: accent,
          accentColor: '#FFFFFF',
        };
      case 'custom_image':
        // 自定義配件若使用者未開啟偏色濾鏡則保留原圖色彩，避免套 OKLCH 風格時誤蓋原圖
        return item.tintEnabled
          ? { ...item, color: isDark ? secondary : primary }
          : item;
      default:
        return { ...item, color: rolePalette[seq % rolePalette.length] };
    }
  });

  return {
    ...design,
    borderSegments: nextBorderSegments,
    decorItems: nextDecorItems,
  };
}

/** 限制配件中心點落在載體畫布周邊合理工作範圍內（允許表層配件自然超出卡框邊緣） */
export function clampDecorPosition(
  x: number,
  y: number,
  carrier: CarrierGeometry = DEFAULT_CARRIER_GEOMETRY
): { x: number; y: number } {
  return {
    x: Math.round(Math.max(-12, Math.min(carrier.viewBoxWidth + 12, x))),
    y: Math.round(Math.max(-16, Math.min(carrier.viewBoxHeight + 16, y))),
  };
}

/** 限制縮放倍率（0.50..3.00，最高可放大至 300%） */
export function clampDecorScale(scale: number): number {
  return Number(Math.max(0.5, Math.min(3, scale)).toFixed(2));
}

/**
 * 點選右側配件種類時，依順序輪替高亮畫板上同款配件實例。
 * 若目前未選中該種類則選第 1 個；若已選中第 i 個則輪替到第 (i + 1) % n 個。
 */
export function getNextCyclingInstanceId(
  items: DecorItemInstance[],
  typeId: AccessoryTypeId,
  currentSelectedId: string | null,
  customAssetId?: string
): string | null {
  const matches = items.filter((item) =>
    customAssetId
      ? item.typeId === 'custom_image' && item.customAssetId === customAssetId
      : item.typeId === typeId
  );
  if (matches.length === 0) return null;
  const currentIdx = matches.findIndex((item) => item.instanceId === currentSelectedId);
  if (currentIdx === -1) return matches[0].instanceId;
  return matches[(currentIdx + 1) % matches.length].instanceId;
}

/** 新增一個使用者本機上傳之自定義配件實例（預設保留原色，點擊色票可開啟偏色濾鏡） */
export function addCustomAccessoryInstance(
  design: CardDesignState,
  asset: CustomAccessoryAsset,
  fallbackColor: string
): { design: CardDesignState; addedItem: DecorItemInstance | null } {
  const def = ACCESSORY_REGISTRY.custom_image;
  const sameAssetItems = design.decorItems.filter(
    (item) => item.typeId === 'custom_image' && item.customAssetId === asset.assetId
  );
  if (sameAssetItems.length >= def.maxCount) {
    return { design, addedItem: null };
  }

  let chosenSlot = def.spawnSlots[sameAssetItems.length % def.spawnSlots.length];
  let bestMinDistance = -1;
  for (const slot of def.spawnSlots) {
    let minDist = Number.POSITIVE_INFINITY;
    for (const existing of design.decorItems) {
      const dist = Math.hypot(existing.x - slot.x, existing.y - slot.y);
      if (dist < minDist) minDist = dist;
    }
    if (minDist > bestMinDistance) {
      bestMinDistance = minDist;
      chosenSlot = slot;
    }
  }

  const jitter = bestMinDistance < 18 ? ((sameAssetItems.length + 1) * 14) % 42 : 0;
  const clamped = clampDecorPosition(chosenSlot.x + jitter, chosenSlot.y + jitter * 0.5);

  const existingIds = new Set(design.decorItems.map((i) => i.instanceId));
  let seq = sameAssetItems.length + 1;
  while (existingIds.has(`${asset.assetId}-${seq}`)) {
    seq += 1;
  }

  const addedItem: DecorItemInstance = {
    instanceId: `${asset.assetId}-${seq}`,
    typeId: 'custom_image',
    customAssetId: asset.assetId,
    label: `${asset.name} #${seq}`,
    x: clamped.x,
    y: clamped.y,
    scale: 1,
    // 新加入畫板的配件預設一律保持水平（0°），與圖示方向一致
    rotation: 0,
    color: sanitizeHex(fallbackColor),
    tintEnabled: false,
    tintStrength: 0.8,
  };

  return {
    design: {
      ...design,
      decorItems: [...design.decorItems, addedItem],
    },
    addedItem,
  };
}

/** 維護最近使用且確定套用到部件上的自訂色（去重、最新在前、最多保留 5 個） */
export function pushRecentCustomColor(
  recent: string[],
  hex: string,
  maxCount = 5
): string[] {
  const normalized = sanitizeHex(hex, '');
  if (!normalized) return recent;
  const filtered = recent.filter((c) => c.toUpperCase() !== normalized);
  return [normalized, ...filtered].slice(0, maxCount);
}

/** 新增一個指定款式的裝飾配件（自動挑選尚未被佔用的安全邊緣落點並檢查上限） */
export function addAccessoryInstance(
  design: CardDesignState,
  typeId: AccessoryTypeId,
  color: string,
  accentColorOverride?: string
): { design: CardDesignState; addedItem: DecorItemInstance | null } {
  const def = ACCESSORY_REGISTRY[typeId];
  const sameTypeItems = design.decorItems.filter((item) => item.typeId === typeId);
  if (sameTypeItems.length >= def.maxCount) {
    return { design, addedItem: null };
  }

  // 找距離既有配件最遠的預設落點，避免新配件完全重疊
  let chosenSlot = def.spawnSlots[sameTypeItems.length % def.spawnSlots.length];
  let bestMinDistance = -1;
  for (const slot of def.spawnSlots) {
    let minDist = Number.POSITIVE_INFINITY;
    for (const existing of design.decorItems) {
      const dist = Math.hypot(existing.x - slot.x, existing.y - slot.y);
      if (dist < minDist) minDist = dist;
    }
    if (minDist > bestMinDistance) {
      bestMinDistance = minDist;
      chosenSlot = slot;
    }
  }

  // 若所有預設槽位都偏近，略做位移錯開
  const jitter = bestMinDistance < 18 ? ((sameTypeItems.length + 1) * 14) % 42 : 0;
  const clamped = clampDecorPosition(chosenSlot.x + jitter, chosenSlot.y + jitter * 0.5);

  // 產生唯一不碰撞實例 ID
  const existingIds = new Set(design.decorItems.map((i) => i.instanceId));
  let seq = sameTypeItems.length + 1;
  while (existingIds.has(`${typeId}-${seq}`)) {
    seq += 1;
  }

  const addedItem: DecorItemInstance = {
    instanceId: `${typeId}-${seq}`,
    typeId,
    label: `${def.name} #${seq}`,
    x: clamped.x,
    y: clamped.y,
    scale: def.defaultScale,
    // 新加入畫板的配件預設一律保持水平（0°），與圖示方向一致
    rotation: 0,
    color: sanitizeHex(color),
    ...(def.dualColor
      ? {
          accentColor: sanitizeHex(
            accentColorOverride ?? def.dualColor.defaultAccentColor,
            def.dualColor.defaultAccentColor
          ),
        }
      : {}),
    ...(typeId === 'sticker_custom_text'
      ? {
          customText: DEFAULT_CUSTOM_STICKER_TEXT,
          textFontStyle: DEFAULT_CUSTOM_TEXT_FONT,
        }
      : {}),
    ...(isPathBrushType(typeId)
      ? {
          curvePath: { ...DEFAULT_CURVE_PATH_BY_TYPE[typeId] },
        }
      : {}),
  };

  return {
    design: {
      ...design,
      decorItems: [...design.decorItems, addedItem],
    },
    addedItem,
  };
}

/** 於畫布指定座標直接放置一個配件（供 M12.6 Phase 2 散點印章連點與桌機拖曳放置共用） */
export function addAccessoryAtPoint(
  design: CardDesignState,
  typeId: AccessoryTypeId,
  color: string,
  x: number,
  y: number,
  options?: {
    scale?: number;
    rotation?: number;
    accentColorOverride?: string;
    carrier?: CarrierGeometry;
  }
): { design: CardDesignState; addedItem: DecorItemInstance | null } {
  const def = ACCESSORY_REGISTRY[typeId];
  if (!def) return { design, addedItem: null };
  const sameTypeItems = design.decorItems.filter((item) => item.typeId === typeId);
  if (sameTypeItems.length >= def.maxCount) {
    return { design, addedItem: null };
  }

  const clamped = clampDecorPosition(
    x,
    y,
    options?.carrier ?? DEFAULT_CARRIER_GEOMETRY
  );
  const existingIds = new Set(design.decorItems.map((i) => i.instanceId));
  let seq = sameTypeItems.length + 1;
  while (existingIds.has(`${typeId}-${seq}`)) {
    seq += 1;
  }

  const addedItem: DecorItemInstance = {
    instanceId: `${typeId}-${seq}`,
    typeId,
    label: `${def.name} #${seq}`,
    x: clamped.x,
    y: clamped.y,
    scale:
      typeof options?.scale === 'number'
        ? clampDecorScale(options.scale)
        : def.defaultScale,
    rotation:
      typeof options?.rotation === 'number'
        ? Math.round(Math.max(-180, Math.min(180, options.rotation)))
        : 0,
    color: sanitizeHex(color),
    ...(def.dualColor
      ? {
          accentColor: sanitizeHex(
            options?.accentColorOverride ?? def.dualColor.defaultAccentColor,
            def.dualColor.defaultAccentColor
          ),
        }
      : {}),
    ...(typeId === 'sticker_custom_text'
      ? {
          customText: DEFAULT_CUSTOM_STICKER_TEXT,
          textFontStyle: DEFAULT_CUSTOM_TEXT_FONT,
        }
      : {}),
    ...(isPathBrushType(typeId)
      ? {
          curvePath: { ...DEFAULT_CURVE_PATH_BY_TYPE[typeId] },
        }
      : {}),
  };

  return {
    design: {
      ...design,
      decorItems: [...design.decorItems, addedItem],
    },
    addedItem,
  };
}

/** 依配件類型減少 1 個實例（優先移除目前選中同款，否則移除該款最後 1 個） */
export function removeAccessoryByType(
  design: CardDesignState,
  typeId: AccessoryTypeId,
  preferredInstanceId?: string
): { design: CardDesignState; removedId: string | null } {
  if (preferredInstanceId) {
    const target = design.decorItems.find(
      (i) => i.instanceId === preferredInstanceId && i.typeId === typeId
    );
    if (target) {
      return {
        design: {
          ...design,
          decorItems: design.decorItems.filter((i) => i.instanceId !== target.instanceId),
        },
        removedId: target.instanceId,
      };
    }
  }

  for (let i = design.decorItems.length - 1; i >= 0; i--) {
    if (design.decorItems[i].typeId === typeId) {
      const removedId = design.decorItems[i].instanceId;
      return {
        design: {
          ...design,
          decorItems: design.decorItems.filter((item) => item.instanceId !== removedId),
        },
        removedId,
      };
    }
  }

  return { design, removedId: null };
}

/** 切換單一配件之水平鏡像翻轉狀態（文字貼紙等標記 disableFlip 者不變） */
export function toggleDecorFlipX(
  design: CardDesignState,
  instanceId: string
): CardDesignState {
  let changed = false;
  const nextItems = design.decorItems.map((item) => {
    if (item.instanceId !== instanceId) return item;
    if (ACCESSORY_REGISTRY[item.typeId]?.disableFlip) return item;
    changed = true;
    return {
      ...item,
      flipX: !item.flipX,
    };
  });
  return changed ? { ...design, decorItems: nextItems } : design;
}

/** 將單一配件移至表層最上層（陣列尾端），已位於最上層時回傳原參考 */
export function bringDecorItemToFront(
  design: CardDesignState,
  instanceId: string
): CardDesignState {
  const idx = design.decorItems.findIndex((i) => i.instanceId === instanceId);
  if (idx === -1 || idx === design.decorItems.length - 1) return design;
  const target = design.decorItems[idx];
  const nextItems = [
    ...design.decorItems.slice(0, idx),
    ...design.decorItems.slice(idx + 1),
    target,
  ];
  return { ...design, decorItems: nextItems };
}

/** 更新自訂文字貼紙之文字內容與／或字型風格 */
export function updateDecorCustomText(
  design: CardDesignState,
  instanceId: string,
  customText: string,
  textFontStyle?: CustomTextFontId
): CardDesignState {
  let changed = false;
  const nextItems = design.decorItems.map((item) => {
    if (item.instanceId !== instanceId || item.typeId !== 'sticker_custom_text') {
      return item;
    }
    const nextText = sanitizeCustomStickerText(customText, { allowEmpty: true });
    const nextFont =
      textFontStyle !== undefined
        ? normalizeCustomTextFont(textFontStyle)
        : normalizeCustomTextFont(item.textFontStyle);
    if (item.customText === nextText && item.textFontStyle === nextFont) {
      return item;
    }
    changed = true;
    return {
      ...item,
      customText: nextText,
      textFontStyle: nextFont,
    };
  });
  return changed ? { ...design, decorItems: nextItems } : design;
}

/** 新增一條兩點拉弧路徑筆刷配件（依世界起點／控制點／終點歸一化儲存至 decorItems） */
export function addPathBrushInstance(
  design: CardDesignState,
  typeId: import('@/types/canvas').PathBrushTypeId,
  color: string,
  start: Point2D,
  control: Point2D,
  end: Point2D,
  carrier: CarrierGeometry = DEFAULT_CARRIER_GEOMETRY,
  scaleOverride?: number
): { design: CardDesignState; addedItem: DecorItemInstance | null } {
  const def = ACCESSORY_REGISTRY[typeId];
  const sameTypeItems = design.decorItems.filter((i) => i.typeId === typeId);
  if (sameTypeItems.length >= def.maxCount) {
    return { design, addedItem: null };
  }

  const effectiveControl = isStraightPathBrush(typeId)
    ? { x: (start.x + end.x) * 0.5, y: (start.y + end.y) * 0.5 }
    : control;
  const local = buildLocalCurveFromWorldPoints(start, effectiveControl, end);
  const clamped = clampDecorPosition(local.x, local.y, carrier);
  const dx = local.x - clamped.x;
  const dy = local.y - clamped.y;

  const existingIds = new Set(design.decorItems.map((i) => i.instanceId));
  let seq = sameTypeItems.length + 1;
  while (existingIds.has(`${typeId}-${seq}`)) {
    seq += 1;
  }

  const addedItem: DecorItemInstance = {
    instanceId: `${typeId}-${seq}`,
    typeId,
    label: `${def.name} #${seq}`,
    x: clamped.x,
    y: clamped.y,
    scale:
      typeof scaleOverride === 'number'
        ? clampPathBrushScale(scaleOverride)
        : def.defaultScale,
    rotation: 0,
    color: sanitizeHex(color),
    curvePath: {
      sx: Math.round((local.curvePath.sx + dx) * 10) / 10,
      sy: Math.round((local.curvePath.sy + dy) * 10) / 10,
      cx: Math.round((local.curvePath.cx + dx) * 10) / 10,
      cy: Math.round((local.curvePath.cy + dy) * 10) / 10,
      ex: Math.round((local.curvePath.ex + dx) * 10) / 10,
      ey: Math.round((local.curvePath.ey + dy) * 10) / 10,
    },
  };

  return {
    design: {
      ...design,
      decorItems: [...design.decorItems, addedItem],
    },
    addedItem,
  };
}

/** 更新既有路徑筆刷配件之起點／控制點／終點（支援畫布三拉點即時微調） */
export function updateDecorCurvePath(
  design: CardDesignState,
  instanceId: string,
  start: Point2D,
  control: Point2D,
  end: Point2D,
  carrier: CarrierGeometry = DEFAULT_CARRIER_GEOMETRY
): CardDesignState {
  let changed = false;
  const nextItems = design.decorItems.map((item) => {
    if (item.instanceId !== instanceId || !isPathBrushType(item.typeId)) {
      return item;
    }
    const effectiveControl = isStraightPathBrush(item.typeId)
      ? { x: (start.x + end.x) * 0.5, y: (start.y + end.y) * 0.5 }
      : control;
    const local = buildLocalCurveFromWorldPoints(start, effectiveControl, end);
    const clamped = clampDecorPosition(local.x, local.y, carrier);
    const dx = local.x - clamped.x;
    const dy = local.y - clamped.y;
    changed = true;
    return {
      ...item,
      x: clamped.x,
      y: clamped.y,
      curvePath: {
        sx: Math.round((local.curvePath.sx + dx) * 10) / 10,
        sy: Math.round((local.curvePath.sy + dy) * 10) / 10,
        cx: Math.round((local.curvePath.cx + dx) * 10) / 10,
        cy: Math.round((local.curvePath.cy + dy) * 10) / 10,
        ex: Math.round((local.curvePath.ex + dx) * 10) / 10,
        ey: Math.round((local.curvePath.ey + dy) * 10) / 10,
      },
    };
  });
  return changed ? { ...design, decorItems: nextItems } : design;
}

/** 更新路徑筆刷粗細倍率（0.6..1.8） */
export function updatePathBrushScale(
  design: CardDesignState,
  instanceId: string,
  scale: number
): CardDesignState {
  const safe = clampPathBrushScale(scale);
  let changed = false;
  const nextItems = design.decorItems.map((item) => {
    if (item.instanceId !== instanceId || !isPathBrushType(item.typeId)) {
      return item;
    }
    if (item.scale === safe) return item;
    changed = true;
    return { ...item, scale: safe };
  });
  return changed ? { ...design, decorItems: nextItems } : design;
}
