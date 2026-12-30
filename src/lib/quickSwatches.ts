import { sanitizeHex } from '@/lib/mangaVectorStyle';
import type {
  AccessoryTypeId,
  BorderSegmentState,
  RibbonBorderConfig,
} from '@/types/canvas';
import type { ColorPalette } from '@/types/color';

/** 材質／類型感知之配件初始配色（避免全部套主色而與外框緞帶撞色） */
const WHITE_BASE_ACCESSORIES: ReadonlySet<AccessoryTypeId> = new Set([
  'chain_draped',
  'chain_vertical_u',
  'chain_horizontal',
  'pearl_corner',
  'pearl_dot',
  'ribbon_lace_trim',
  'ribbon_lace_corner',
  'ribbon_lace_up',
  'wing_angel',
  'clear_bubble',
  'clear_ice_cube',
  'clear_water_drop',
]);

const SECONDARY_BASE_ACCESSORIES: ReadonlySet<AccessoryTypeId> = new Set([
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
    patch.innerTrim !== undefined &&
    patch.innerTrim !== 'none' &&
    patch.innerTrim !== prevConfig.innerTrim
  ) {
    candidate = 'ribbon_inner';
  }

  if (!candidate) return null;
  return nextSegments.some((seg) => seg.id === candidate) ? candidate : null;
}

/** 記錄使用者實際套用至物件的顏色（去重、最新在前、最多保留 maxCount 筆） */
export function pushRecentPaintedColor(
  recent: string[],
  hex: string,
  maxCount = 12
): string[] {
  const normalized = sanitizeHex(hex, '');
  if (!normalized) return recent;
  const filtered = recent.filter((c) => c.toUpperCase() !== normalized);
  return [normalized, ...filtered].slice(0, maxCount);
}

/**
 * 組合情境快選色條顯示的兩組色票：
 * 1. 目前的 3 個應援配方色（60% / 30% / 10%）
 * 2. 除了這 3 個應援配方色之外，最近實際使用過的最多 3 個顏色
 */
export function buildQuickStripColors(
  recipeHexes: string[],
  recentPaintedHexes: string[],
  maxRecent = 3
): { recipeColors: string[]; recentNonRecipeColors: string[] } {
  const recipeColors: string[] = [];
  const recipeSet = new Set<string>();

  for (const raw of recipeHexes) {
    const clean = sanitizeHex(raw, '');
    if (clean && !recipeSet.has(clean)) {
      recipeSet.add(clean);
      recipeColors.push(clean);
    }
  }

  const recentNonRecipeColors: string[] = [];
  const seenRecent = new Set<string>();
  for (const raw of recentPaintedHexes) {
    const clean = sanitizeHex(raw, '');
    if (!clean || recipeSet.has(clean) || seenRecent.has(clean)) continue;
    seenRecent.add(clean);
    recentNonRecipeColors.push(clean);
    if (recentNonRecipeColors.length >= maxRecent) break;
  }

  return { recipeColors, recentNonRecipeColors };
}
