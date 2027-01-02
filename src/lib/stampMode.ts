import type { AccessoryTypeId, ScatterStampTypeId } from '@/types/canvas';

/**
 * Milestone 12.6 Phase 2：散點印章模式（Scatter Stamp Mode）與桌機拖曳放置純函式核心。
 * - 集中管理 11 款高頻散點小件（珍珠、水鑽、小花、玫瑰花、單顆泡泡、星芒、塗鴉愛心、單八分音符、雙八分音符、立體愛心、立體星星）
 * - 提供「小／中／大」三段印章尺寸、可選微隨機傾角（±16°）與桌機拖曳 MIME 識別常數
 */

export const SCATTER_STAMP_TYPE_IDS: readonly ScatterStampTypeId[] = [
  'pearl_dot',
  'rhinestone_gem',
  'flower_daisy',
  'flower_rose',
  'clear_bubble_single',
  'sticker_sparkle',
  'sticker_doodle_heart',
  'sticker_music_single',
  'sticker_music_note',
  'cream_heart',
  'cream_star',
] as const;

const SCATTER_STAMP_SET = new Set<string>(SCATTER_STAMP_TYPE_IDS);

export function isScatterStampType(typeId: string): typeId is ScatterStampTypeId {
  return SCATTER_STAMP_SET.has(typeId);
}

export type StampSizePreset = 'small' | 'medium' | 'large';

/** 散點印章三段精簡尺寸（小 65% / 中 90% / 大 125%） */
export const STAMP_SIZE_PRESETS: ReadonlyArray<{
  id: StampSizePreset;
  scale: number;
}> = [
  { id: 'small', scale: 0.65 },
  { id: 'medium', scale: 0.9 },
  { id: 'large', scale: 1.25 },
] as const;

export const DEFAULT_STAMP_SIZE_PRESET: StampSizePreset = 'medium';

export function getStampScaleForPreset(preset: StampSizePreset): number {
  return STAMP_SIZE_PRESETS.find((p) => p.id === preset)?.scale ?? 0.9;
}

/**
 * 計算印章蓋下時的自然手作傾角（開啟隨機傾角時落在 -16°..+16°，關閉時維持水平 0°）。
 * 支援注入 rng 方便單元測試驗證邊界。
 */
export function computeStampRotation(
  randomAngleEnabled: boolean,
  rng: () => number = Math.random
): number {
  if (!randomAngleEnabled) return 0;
  const raw = Math.max(0, Math.min(1, rng()));
  return Math.round((raw * 2 - 1) * 16);
}

/** 桌機配件庫拖曳放置至畫布使用之自訂 MIME 型別 */
export const ACCESSORY_DRAG_MIME = 'application/x-mirudeck-accessory';

export function isValidDraggableAccessoryType(
  raw: string | null | undefined,
  registryKeys: ReadonlySet<string>
): raw is AccessoryTypeId {
  return typeof raw === 'string' && raw.length > 0 && registryKeys.has(raw);
}
