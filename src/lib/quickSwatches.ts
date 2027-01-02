import { sanitizeHex } from '@/lib/mangaVectorStyle';
import type {
  AccessoryTypeId,
  BorderSegmentState,
  RibbonBorderConfig,
} from '@/types/canvas';
import type { ColorPalette } from '@/types/color';

/** 快捷選色條預設內建之三款常用金屬色（金、銀、玫瑰金） */
export const DEFAULT_METALLIC_QUICK_HEXES = [
  '#D4AF37', // 金
  '#C8D0D8', // 銀
  '#E0A29A', // 玫瑰金
] as const;

const METALLIC_HEX_SET: ReadonlySet<string> = new Set(DEFAULT_METALLIC_QUICK_HEXES);

export interface PaintedColorHistory {
  /** 最近使用順序（最新在前，大寫 #RRGGBB） */
  order: string[];
  /** 各色票於本次編輯階段的實際使用次數（超過 5 色時優先汰換低頻金屬色） */
  counts: Record<string, number>;
}

export const EMPTY_PAINTED_COLOR_HISTORY: PaintedColorHistory = {
  order: [],
  counts: {},
};

/** 材質／類型感知之配件初始配色（避免全部套主色而與外框緞帶撞色） */
const WHITE_BASE_ACCESSORIES: ReadonlySet<AccessoryTypeId> = new Set([
  'brush_pearl_chain',
  'brush_lace_trim',
  'brush_lace_double',
  'pearl_corner',
  'pearl_dot',
  'ribbon_lace_corner',
  'ribbon_lace_up',
  'wing_angel',
  'clear_bubble',
  'clear_bubble_single',
  'clear_ice_cube',
  'clear_water_drop',
]);

const SECONDARY_BASE_ACCESSORIES: ReadonlySet<AccessoryTypeId> = new Set([
  'brush_ribbon_pleat',
  'brush_ribbon_flat',
  'bow_tie',
  'headwear_cat_ears',
  'headwear_bunny_ears',
  'headwear_dog_ears',
  'headwear_fox_ears',
  'shell_scallop',
  'shell_conch',
  'sticker_washi_tape',
  'sweet_macaron',
  'flower_daisy',
]);

/**
 * 依配件材質屬性與當前 60:30:10 應援配色推導不撞色的聰明初始顏色：
 * - 珍珠／蕾絲／天使翅膀／透明件：純白 #FFFFFF（於任何底色緞帶上都立體顯眼）
 * - 雙色主件（蝴蝶結／寶石扣／皇冠）：主輔對比雙色
 * - 領結／耳飾／貝殼／紙膠帶等：30% 輔色（與 60% 主緞帶區隔）
 * - 金屬鍊／水鑽／十字架／甜點水果／貼紙等：10% 點綴色（跳色點亮）
 */
export function resolveSmartAccessoryColors(
  typeId: AccessoryTypeId,
  palette: ColorPalette | undefined,
  fallbackHex: string
): { color: string; accentColor?: string } {
  const primary = sanitizeHex(palette?.swatches.primary.hex ?? fallbackHex, '#E87996');
  const secondary = sanitizeHex(palette?.swatches.secondary.hex ?? '#FFF5F8', '#FFF5F8');
  const accent = sanitizeHex(palette?.swatches.accent.hex ?? '#D4AF37', '#D4AF37');

  if (typeId === 'bow') {
    return { color: secondary, accentColor: primary };
  }
  if (typeId === 'bijou_brooch') {
    return { color: primary, accentColor: accent };
  }
  if (typeId === 'cream_crown') {
    return { color: accent, accentColor: primary };
  }
  if (WHITE_BASE_ACCESSORIES.has(typeId)) {
    return { color: '#FFFFFF' };
  }
  if (SECONDARY_BASE_ACCESSORIES.has(typeId)) {
    return { color: secondary };
  }
  return { color: accent };
}

/**
 * 切換三層絲帶邊框設定時，判斷應該自動選中哪一個剛開啟的新邊框分區。
 * 關閉邊框層時回傳 null（由呼叫端決定是否清除已消失的選取目標）。
 */
export function resolveAutoSelectedBorderSegment(
  prevConfig: RibbonBorderConfig,
  patch: Partial<RibbonBorderConfig>,
  nextSegments: BorderSegmentState[]
): string | null {
  let candidate: string | null = null;
  if (patch.outerLace === true && !prevConfig.outerLace) {
    candidate = 'ribbon_lace_skirt';
  } else if (patch.ribbonLayers === 2 && prevConfig.ribbonLayers !== 2) {
    candidate = 'ribbon_mid';
  } else if (
    patch.ribbonLayers === 'fabric' &&
    prevConfig.ribbonLayers !== 'fabric'
  ) {
    candidate = 'ribbon_outer';
  } else if (
    patch.innerTrim !== undefined &&
    patch.innerTrim !== 'none' &&
    patch.innerTrim !== prevConfig.innerTrim
  ) {
    candidate = 'ribbon_inner';
  }

  if (!candidate) return null;
  return nextSegments.some((seg) => seg.id === candidate) ? candidate : null;
}

/** 由既有自訂色陣列初始化上色歷史（重整還原時相容） */
export function createPaintedColorHistoryFromList(
  hexes: string[]
): PaintedColorHistory {
  const order: string[] = [];
  const counts: Record<string, number> = {};
  for (const raw of hexes) {
    const clean = sanitizeHex(raw, '');
    if (!clean || counts[clean]) continue;
    order.push(clean);
    counts[clean] = 1;
  }
  return { order, counts };
}

/** 記錄使用者實際套用至物件的顏色（更新最新排序並累加使用頻率次數） */
export function recordPaintedColor(
  history: PaintedColorHistory,
  hex: string,
  maxTracked = 24
): PaintedColorHistory {
  const normalized = sanitizeHex(hex, '');
  if (!normalized) return history;
  const nextOrder = [
    normalized,
    ...history.order.filter((c) => c.toUpperCase() !== normalized),
  ].slice(0, maxTracked);
  const nextCounts = {
    ...history.counts,
    [normalized]: (history.counts[normalized] ?? 0) + 1,
  };
  return { order: nextOrder, counts: nextCounts };
}

/**
 * 組合情境快選色條顯示的兩組色票：
 * 1. 目前的 3 個應援配方色（60% / 30% / 10%）
 * 2. 擴充快捷色（上限 maxExtra = 5）：
 *    - 預設先納入「金、銀、玫瑰金」三款金屬色（自動避開與當前 3 配方色重疊者）
 *    - 使用者新增最近使用色時，若總數 <= 5 則完整保留三款金屬色
 *    - 超過 5 色後，優先汰換使用頻率最低的金屬色（同頻率依 玫瑰金 → 銀 → 金 汰換；若某金屬色高頻使用，則保留該金屬色並汰換較舊的低頻自訂色）
 */
export function buildQuickStripColors(
  recipeHexes: string[],
  history: PaintedColorHistory,
  maxExtra = 5
): { recipeColors: string[]; extraColors: string[] } {
  const recipeColors: string[] = [];
  const recipeSet = new Set<string>();

  for (const raw of recipeHexes) {
    const clean = sanitizeHex(raw, '');
    if (clean && !recipeSet.has(clean)) {
      recipeSet.add(clean);
      recipeColors.push(clean);
    }
  }

  interface Candidate {
    hex: string;
    isMetallic: boolean;
    count: number;
    /** 愈小愈新（0 = 最新使用；未使用之預設金屬色給較大序號：金 1000、銀 1001、玫瑰金 1002） */
    recencyRank: number;
  }

  const pool: Candidate[] = [];
  const seen = new Set<string>();

  history.order.forEach((raw, idx) => {
    const clean = sanitizeHex(raw, '');
    if (!clean || recipeSet.has(clean) || seen.has(clean)) return;
    seen.add(clean);
    pool.push({
      hex: clean,
      isMetallic: METALLIC_HEX_SET.has(clean),
      count: history.counts[clean] ?? 1,
      recencyRank: idx,
    });
  });

  DEFAULT_METALLIC_QUICK_HEXES.forEach((hex, idx) => {
    if (recipeSet.has(hex) || seen.has(hex)) return;
    seen.add(hex);
    pool.push({
      hex,
      isMetallic: true,
      count: 0,
      recencyRank: 1000 + idx,
    });
  });

  // 超過 maxExtra（5）時逐一汰換：優先汰換使用頻率最低的金屬色（除非該金屬色頻率高於最舊非金屬色）
  while (pool.length > maxExtra) {
    const metallics = pool.filter((c) => c.isMetallic);
    const nonMetallics = pool.filter((c) => !c.isMetallic);

    const worstMetallic = metallics.reduce<Candidate | null>((worst, cur) => {
      if (!worst) return cur;
      if (cur.count !== worst.count) return cur.count < worst.count ? cur : worst;
      return cur.recencyRank > worst.recencyRank ? cur : worst;
    }, null);

    const worstNonMetallic = nonMetallics.reduce<Candidate | null>((worst, cur) => {
      if (!worst) return cur;
      if (cur.count !== worst.count) return cur.count < worst.count ? cur : worst;
      return cur.recencyRank > worst.recencyRank ? cur : worst;
    }, null);

    let toEvict: Candidate;
    if (worstMetallic && worstNonMetallic) {
      // 金屬色使用頻率 <= 最低頻非金屬色時優先汰換低頻金屬色；若金屬色高頻使用則改汰換較舊低頻非金屬色
      toEvict =
        worstMetallic.count <= worstNonMetallic.count
          ? worstMetallic
          : worstNonMetallic;
    } else {
      toEvict = (worstMetallic ?? worstNonMetallic)!;
    }

    const evictIdx = pool.indexOf(toEvict);
    if (evictIdx === -1) break;
    pool.splice(evictIdx, 1);
  }

  return {
    recipeColors,
    extraColors: pool.map((c) => c.hex),
  };
}
