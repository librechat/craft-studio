import {
  decodeRecipeFromParam,
  encodeRecipeToParam,
  type SharedRecipePayload,
} from '@/lib/recipeShare';
import type { CanvasBackgroundId, TemplateStyleId } from '@/types/canvas';

/**
 * 本機「我的配方收藏」多組命名草稿管理模組（Milestone 12.5 CP4）。
 * - 嚴格上限 5 組，純本機瀏覽器儲存，絕不上傳伺服器；
 * - 僅保存輕量配方編碼、名稱、色票預覽與畫布背景（完全不含私人小卡與自訂上傳圖檔 Blob）；
 * - 獨立於自動暫存，按「恢復預設／重置排版」時不會誤刪使用者的配方收藏。
 */

export const SAVED_RECIPES_STORAGE_KEY = 'mirudeck:saved-recipes:v1';
export const MAX_SAVED_RECIPES = 5;
export const MAX_SAVED_RECIPE_NAME_LENGTH = 24;

export interface SavedRecipeEntry {
  id: string;
  name: string;
  savedAt: number;
  templateId: TemplateStyleId;
  /** 3～5 顆精簡主色圓點預覽 */
  previewColors: string[];
  /** 使用既有版本化壓縮配方編碼（?r=v1_...），保證未來向下相容 */
  encodedRecipe: string;
  customRecipeHexes?: [string, string, string] | null;
  isCustomRecipeActive?: boolean;
  activeCuratedPaletteId?: string | null;
  canvasBg?: CanvasBackgroundId;
}

export interface SaveRecipeInput {
  name: string;
  payload: SharedRecipePayload;
  previewColors: string[];
  customRecipeHexes?: [string, string, string] | null;
  isCustomRecipeActive?: boolean;
  activeCuratedPaletteId?: string | null;
  canvasBg?: CanvasBackgroundId;
}

export type SaveRecipeResult =
  | { ok: true; entry: SavedRecipeEntry; list: SavedRecipeEntry[] }
  | { ok: false; reason: 'limit_reached' | 'storage_error'; list: SavedRecipeEntry[] };

function resolveStorage(
  storage?: Pick<Storage, 'getItem' | 'setItem'> | null
): Pick<Storage, 'getItem' | 'setItem'> | null {
  if (storage !== undefined) return storage;
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function isValidHex(val: unknown): val is string {
  return typeof val === 'string' && /^#[0-9A-Fa-f]{6}$/.test(val.trim());
}

/** 讀取本機已收藏之命名配方列表（安全容錯，損毀項目自動過濾） */
export function loadSavedRecipes(
  storage?: Pick<Storage, 'getItem'> | null
): SavedRecipeEntry[] {
  const target =
    storage !== undefined
      ? storage
      : typeof window !== 'undefined'
        ? window.localStorage
        : null;
  if (!target) return [];

  try {
    const raw = target.getItem(SAVED_RECIPES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    const valid: SavedRecipeEntry[] = [];
    for (const item of parsed) {
      if (!item || typeof item !== 'object') continue;
      const e = item as Partial<SavedRecipeEntry>;
      if (
        typeof e.id !== 'string' ||
        typeof e.name !== 'string' ||
        typeof e.encodedRecipe !== 'string'
      ) {
        continue;
      }
      // 驗證編碼可正常解碼
      const check = decodeRecipeFromParam(e.encodedRecipe);
      if (!check.ok) continue;

      const previewColors = Array.isArray(e.previewColors)
        ? e.previewColors.filter(isValidHex).map((h) => h.toUpperCase()).slice(0, 5)
        : [check.recipe.supportSeedHex];

      valid.push({
        id: e.id,
        name: e.name.trim().slice(0, MAX_SAVED_RECIPE_NAME_LENGTH) || 'Recipe',
        savedAt: typeof e.savedAt === 'number' ? e.savedAt : Date.now(),
        templateId: check.recipe.design.templateId,
        previewColors,
        encodedRecipe: e.encodedRecipe,
        customRecipeHexes:
          Array.isArray(e.customRecipeHexes) &&
          e.customRecipeHexes.length === 3 &&
          e.customRecipeHexes.every(isValidHex)
            ? [
                e.customRecipeHexes[0].toUpperCase(),
                e.customRecipeHexes[1].toUpperCase(),
                e.customRecipeHexes[2].toUpperCase(),
              ]
            : null,
        isCustomRecipeActive: Boolean(e.isCustomRecipeActive),
        activeCuratedPaletteId:
          typeof e.activeCuratedPaletteId === 'string'
            ? e.activeCuratedPaletteId
            : null,
        canvasBg:
          e.canvasBg === 'craft_mat' ||
          e.canvasBg === 'navy_velvet' ||
          e.canvasBg === 'forest_velvet' ||
          e.canvasBg === 'pure_white'
            ? e.canvasBg
            : (e.canvasBg as string | undefined) === 'dark_velvet'
              ? 'navy_velvet'
              : undefined,
      });

      if (valid.length >= MAX_SAVED_RECIPES) break;
    }

    return valid;
  } catch {
    return [];
  }
}

function writeSavedRecipes(
  list: SavedRecipeEntry[],
  storage?: Pick<Storage, 'getItem' | 'setItem'> | null
): boolean {
  const target = resolveStorage(storage);
  if (!target) return false;
  try {
    target.setItem(SAVED_RECIPES_STORAGE_KEY, JSON.stringify(list));
    return true;
  } catch {
    return false;
  }
}

/** 儲存一筆命名配方至本機收藏（最多 5 組，滿額回傳 limit_reached） */
export function saveRecipeToCollection(
  input: SaveRecipeInput,
  storage?: Pick<Storage, 'getItem' | 'setItem'> | null
): SaveRecipeResult {
  const current = loadSavedRecipes(storage);
  if (current.length >= MAX_SAVED_RECIPES) {
    return { ok: false, reason: 'limit_reached', list: current };
  }

  const encodedRecipe = encodeRecipeToParam(input.payload);
  const cleanName =
    Array.from(input.name.trim())
      .slice(0, MAX_SAVED_RECIPE_NAME_LENGTH)
      .join('') || `Recipe #${current.length + 1}`;
  const previewColors = Array.from(
    new Set(input.previewColors.filter(isValidHex).map((h) => h.toUpperCase()))
  ).slice(0, 5);

  const entry: SavedRecipeEntry = {
    id: `sr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name: cleanName,
    savedAt: Date.now(),
    templateId: input.payload.design.templateId,
    previewColors:
      previewColors.length > 0 ? previewColors : [input.payload.supportSeedHex],
    encodedRecipe,
    customRecipeHexes: input.customRecipeHexes ?? null,
    isCustomRecipeActive: Boolean(input.isCustomRecipeActive),
    activeCuratedPaletteId: input.activeCuratedPaletteId ?? null,
    ...(input.canvasBg ? { canvasBg: input.canvasBg } : {}),
  };

  const next = [entry, ...current].slice(0, MAX_SAVED_RECIPES);
  const wrote = writeSavedRecipes(next, storage);
  if (!wrote) {
    return { ok: false, reason: 'storage_error', list: current };
  }
  return { ok: true, entry, list: next };
}

/** 刪除指定 ID 之已收藏配方 */
export function deleteSavedRecipe(
  id: string,
  storage?: Pick<Storage, 'getItem' | 'setItem'> | null
): SavedRecipeEntry[] {
  const current = loadSavedRecipes(storage);
  const next = current.filter((entry) => entry.id !== id);
  writeSavedRecipes(next, storage);
  return next;
}

/** 還原一筆已收藏配方為可套用之 SharedRecipePayload */
export function decodeSavedRecipeEntry(
  entry: SavedRecipeEntry
): SharedRecipePayload | null {
  const decoded = decodeRecipeFromParam(entry.encodedRecipe);
  return decoded.ok ? decoded.recipe : null;
}
