import rawCuratedPalettes from '@/data/curatedPalettes.json';
import {
  buildColorPaletteFromHexes,
  getCiede2000Distance,
  normalizeInputHex,
} from '@/lib/colorEngine';
import type { ColorPalette, PaletteStyleId } from '@/types/color';

export type CuratedPaletteMood = 'sweet' | 'fresh' | 'dreamy' | 'cool' | 'vintage';

export type CuratedHueGroup =
  | 'red'
  | 'pink'
  | 'orange_coral'
  | 'yellow_gold'
  | 'green'
  | 'mint_teal'
  | 'sky_blue'
  | 'royal_navy'
  | 'purple_lavender'
  | 'magenta_berry'
  | 'brown_milk_tea'
  | 'neutral_mono';

export type CuratedPaletteSource = 'colorhunt' | 'sanzo_wada' | 'craft_curated';

/** 每個分類呈現於 UI 的固定數量（3 格 × 2 排，永遠只挑最合拍且互不撞臉的前 6 名） */
export const CURATED_DISPLAY_LIMIT = 6;

/** 嚴格「最搭」色差門檻：CIEDE2000 <= 6.0（色相、明度、彩度皆高度貼合） */
export const BEST_MATCH_DELTA_E_THRESHOLD = 6.0;

/** 單一分類最多標記「最搭」的張數上限，確保視覺焦點精準、不洗版 */
export const MAX_BEST_MATCH_PER_MOOD = 2;

export interface CuratedPaletteSeed {
  id: string;
  name: string;
  tagline: string;
  mood: CuratedPaletteMood;
  hueGroup: CuratedHueGroup;
  /** 用於對應套版上色邏輯（例如深底對比或馬卡龍雙色） */
  mappingStyleId: PaletteStyleId;
  source: CuratedPaletteSource;
  /** 60% 主色、30% 配色、10% 點綴 */
  hexes: [string, string, string];
}

export const CURATED_MOOD_LABELS: Array<{
  id: CuratedPaletteMood;
  label: string;
}> = [
  { id: 'sweet', label: '甜美粉嫩' },
  { id: 'fresh', label: '清爽氣泡' },
  { id: 'dreamy', label: '夢幻星空' },
  { id: 'cool', label: '酷帥暗黑' },
  { id: 'vintage', label: '復古奶茶' },
];

export const CURATED_HUE_GROUPS: CuratedHueGroup[] = [
  'red',
  'pink',
  'orange_coral',
  'yellow_gold',
  'green',
  'mint_teal',
  'sky_blue',
  'royal_navy',
  'purple_lavender',
  'magenta_berry',
  'brown_milk_tea',
  'neutral_mono',
];

/**
 * 由獨立設定檔 src/data/curatedPalettes.json 載入 120 組策展配色庫
 * （5 大風格分類 × 12 大常見應援色系均勻覆蓋 × 每色系 2 組差異化搭配），
 * 結合 Color Hunt 熱門色票、和田三造《配色辭典》與台灣推活手作常見色系；日後可直接編輯 JSON 無痛擴充。
 */
export const CURATED_PALETTE_SEEDS: CuratedPaletteSeed[] =
  rawCuratedPalettes as CuratedPaletteSeed[];

export interface RankedCuratedPalette {
  seed: CuratedPaletteSeed;
  palette: ColorPalette;
  /** 與目前選定主色的最小 CIEDE2000 感知色差（越小越合拍） */
  matchDeltaE: number;
  /** 是否通過嚴格「最搭」標準（色差 <= 6.0、且位於該分類前 2 名且貼近第 1 名） */
  isBestMatch: boolean;
}

/** 判斷兩組策展配色是否過於雷同（避免 Top 6 出現數組幾乎一樣的撞臉配色） */
function isNearDuplicatePalette(
  a: CuratedPaletteSeed,
  b: CuratedPaletteSeed
): boolean {
  const primaryDiff = getCiede2000Distance(a.hexes[0], b.hexes[0]);
  const secondaryDiff = getCiede2000Distance(a.hexes[1], b.hexes[1]);
  return primaryDiff < 12 && secondaryDiff < 15;
}

interface RawRankedEntry {
  seed: CuratedPaletteSeed;
  matchDeltaE: number;
}

/** 內部純計算：依色差排序並防撞臉挑出指定分類前 limit 組（不含跨分類全局兜底判斷） */
function computeMoodTopEntries(
  safeSeed: string,
  mood: CuratedPaletteMood,
  limit: number
): RawRankedEntry[] {
  const filtered = CURATED_PALETTE_SEEDS.filter((item) => item.mood === mood);

  const scored = filtered
    .map((seed) => {
      // 僅比對佔比最大的 60% 主色與 30% 配色，避免 10% 黑白金點綴飾件誤搶「最搭」標記
      const dPrimary = getCiede2000Distance(safeSeed, seed.hexes[0]);
      const dSecondary = getCiede2000Distance(safeSeed, seed.hexes[1]) * 1.15;
      const matchDeltaE = Number(Math.min(dPrimary, dSecondary).toFixed(2));
      return { seed, matchDeltaE };
    })
    .sort((a, b) => a.matchDeltaE - b.matchDeltaE);

  // 第一輪：優先選出色差最小且彼此不撞臉的多元組合
  const picked: RawRankedEntry[] = [];
  const skipped: RawRankedEntry[] = [];

  for (const cand of scored) {
    if (picked.length >= limit) break;
    const tooSimilar = picked.some((chosen) =>
      isNearDuplicatePalette(chosen.seed, cand.seed)
    );
    if (tooSimilar) {
      skipped.push(cand);
    } else {
      picked.push(cand);
    }
  }

  // 若嚴格去重後不足 limit 組，依色差名次補齊至固定數量
  for (const fallback of skipped) {
    if (picked.length >= limit) break;
    picked.push(fallback);
  }

  return picked;
}

/**
 * 檢查 5 個分類顯示的共 30 組候選色票中，是否全部皆不滿足嚴格門檻（ΔE <= 6.0）；
 * 若全部都不滿足，回傳全體 30 組中色差排名第 1 的唯一 seed ID（同分取最左側分類）作為兜底「最搭」。
 */
function resolveGlobalFallbackBestSeedId(
  safeSeed: string,
  limit: number
): string | null {
  let globalBestId: string | null = null;
  let globalMinDelta = Number.POSITIVE_INFINITY;

  for (const { id: moodId } of CURATED_MOOD_LABELS) {
    const entries = computeMoodTopEntries(safeSeed, moodId, limit);
    for (const entry of entries) {
      if (entry.matchDeltaE <= BEST_MATCH_DELTA_E_THRESHOLD) {
        // 至少有一個分類滿足嚴格 <= 6.0，不需啟用全局兜底
        return null;
      }
      if (entry.matchDeltaE < globalMinDelta) {
        globalMinDelta = entry.matchDeltaE;
        globalBestId = entry.seed.id;
      }
    }
  }

  return globalBestId;
}

/**
 * 依目前選定的主色 Hex，於指定分類全部收藏中以 CIEDE2000 感知色差排序，
 * 並以防撞臉去重挑出最合拍的前 `limit` 組（預設 6 組，對應 3×2 整齊排版）。
 * 若全部 5 分類 30 組皆無色差 <= 6.0，則自動為全體第 1 名標示「最搭」。
 */
export function getRankedCuratedPalettes(
  seedHex: string,
  mood: CuratedPaletteMood,
  limit: number = CURATED_DISPLAY_LIMIT
): RankedCuratedPalette[] {
  const safeSeed = normalizeInputHex(seedHex);
  const picked = computeMoodTopEntries(safeSeed, mood, limit);
  const topDelta = picked[0]?.matchDeltaE ?? Number.POSITIVE_INFINITY;
  const globalFallbackId = resolveGlobalFallbackBestSeedId(safeSeed, limit);

  return picked.map(({ seed, matchDeltaE }, idx) => {
    const isStrictMatch =
      idx < MAX_BEST_MATCH_PER_MOOD &&
      matchDeltaE <= BEST_MATCH_DELTA_E_THRESHOLD &&
      matchDeltaE <= topDelta + 2.5;
    const isFallbackWinner =
      globalFallbackId !== null && seed.id === globalFallbackId;

    return {
      seed,
      matchDeltaE,
      isBestMatch: isStrictMatch || isFallbackWinner,
      palette: buildColorPaletteFromHexes({
        curatedId: seed.id,
        styleId: seed.mappingStyleId,
        name: seed.name,
        tagline: seed.tagline,
        primaryHex: seed.hexes[0],
        secondaryHex: seed.hexes[1],
        accentHex: seed.hexes[2],
        inputHex: safeSeed,
      }),
    };
  });
}

/**
 * 展開更多靈感配色時決定預設開啟的分類：
 * 依由左到右順序打開第一個含有「最搭」（含嚴格 <= 6.0 或全體第 1 名兜底）的分類。
 */
export function pickDefaultCuratedMood(seedHex: string): CuratedPaletteMood {
  for (const { id } of CURATED_MOOD_LABELS) {
    const items = getRankedCuratedPalettes(seedHex, id);
    if (items.some((item) => item.isBestMatch)) {
      return id;
    }
  }
  return CURATED_MOOD_LABELS[0].id;
}

/** 回傳目前主色下哪些分類含有嚴格「最搭」配色（供分類按鈕小圓點提示） */
export function getBestMatchMoodSet(seedHex: string): Set<CuratedPaletteMood> {
  const matched = new Set<CuratedPaletteMood>();
  for (const { id } of CURATED_MOOD_LABELS) {
    const items = getRankedCuratedPalettes(seedHex, id);
    if (items.some((item) => item.isBestMatch)) {
      matched.add(id);
    }
  }
  return matched;
}

/** 依 curatedId 取得對應策展配色（若不存在回傳 null） */
export function getCuratedPaletteById(
  curatedId: string,
  inputHex?: string
): ColorPalette | null {
  const found = CURATED_PALETTE_SEEDS.find((s) => s.id === curatedId);
  if (!found) return null;
  return buildColorPaletteFromHexes({
    curatedId: found.id,
    styleId: found.mappingStyleId,
    name: found.name,
    tagline: found.tagline,
    primaryHex: found.hexes[0],
    secondaryHex: found.hexes[1],
    accentHex: found.hexes[2],
    inputHex: inputHex ?? found.hexes[0],
  });
}
