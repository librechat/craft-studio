import { ACCESSORY_REGISTRY } from '@/data/accessories';
import {
  createBuiltinOverlayState,
  isBuiltinOverlayPresetId,
} from '@/data/overlayPresets';
import {
  buildRibbonBorderSegments,
  clampDecorPosition,
  clampDecorScale,
  createTemplateDesign,
  pushRecentCustomColor,
} from '@/data/templates';
import { clampFabricTileScale } from '@/lib/borderRenderers';
import {
  clampOverlayZoom,
  clampPhotoZoom,
  DEFAULT_OVERLAY_TRANSFORM,
  DEFAULT_PHOTO_TRANSFORM,
} from '@/lib/carrierGeometry';
import {
  normalizeCustomTextFont,
  sanitizeCustomStickerText,
} from '@/lib/customTextSticker';
import {
  clampPathBrushScale,
  isPathBrushType,
  sanitizeDecorCurvePath,
} from '@/lib/pathBrushRenderer';
import { clampOverlayOpacity, clampTintStrength } from '@/lib/imageTint';
import {
  normalizeRibbonBorderConfig,
  normalizeRibbonPattern,
} from '@/lib/ribbonPatterns';
import type {
  AccessoryTypeId,
  BuiltinOverlayPresetId,
  CanvasBackgroundId,
  CardDesignState,
  CustomAccessoryAsset,
  CustomFabricTextureState,
  CustomOverlayState,
  PhotoTransform,
  RibbonPatternId,
  TemplateStyleId,
} from '@/types/canvas';
import type { PaletteStyleId } from '@/types/color';

const IDB_DB_NAME = 'craftstudio-local-cache';
const IDB_DB_VERSION = 1;
const STORE_STATE = 'workspace_state';
const STORE_BLOBS = 'media_blobs';
const STATE_KEY = 'latest';

export const MEDIA_KEY_PHOTOCARD = 'photocard';
export const MEDIA_KEY_OVERLAY = 'overlay';
export const MEDIA_KEY_FABRIC_TEXTURE = 'fabric_texture';

export function buildCustomAssetMediaKey(assetId: string): string {
  return `asset:${assetId}`;
}

export interface PersistedCustomAssetMeta {
  assetId: string;
  name: string;
  naturalWidth: number;
  naturalHeight: number;
  aspectRatio: number;
}

export interface PersistedCustomOverlayMeta {
  /** 若為內建預設透明片則直接記錄 presetId，不需於 IndexedDB 重複存 Blob */
  presetId?: BuiltinOverlayPresetId;
  fileName: string;
  naturalWidth: number;
  naturalHeight: number;
  opacity: number;
  tintColor: string | null;
  tintStrength: number;
  transform: PhotoTransform;
}

export interface PersistedCustomFabricTextureMeta {
  fileName: string;
  naturalWidth: number;
  naturalHeight: number;
  tileScale: number;
}

export interface PersistedWorkspaceSnapshot {
  version: 1;
  savedAt: number;
  design: CardDesignState;
  supportSeedHex: string;
  supportSeedSource: 'extracted' | 'custom';
  activePaletteStyleId: PaletteStyleId;
  activeCuratedPaletteId?: string | null;
  customRecipeHexes?: [string, string, string] | null;
  isCustomRecipeActive?: boolean;
  canvasBg?: CanvasBackgroundId;
  recentCustomColors: string[];
  photoMeta: {
    hasUploadedPhoto: boolean;
    fileName?: string;
    transform: PhotoTransform;
  };
  customAssetsMeta: PersistedCustomAssetMeta[];
  customOverlayMeta: PersistedCustomOverlayMeta | null;
  customFabricTextureMeta?: PersistedCustomFabricTextureMeta | null;
}

export interface RestoredLocalWorkspace {
  design: CardDesignState;
  supportSeedHex: string;
  supportSeedSource: 'extracted' | 'custom';
  activePaletteStyleId: PaletteStyleId;
  activeCuratedPaletteId: string | null;
  customRecipeHexes: [string, string, string] | null;
  isCustomRecipeActive: boolean;
  canvasBg: CanvasBackgroundId;
  recentCustomColors: string[];
  photo: {
    blob: Blob;
    fileName?: string;
    transform: PhotoTransform;
  } | null;
  photoTransform: PhotoTransform;
  customAssets: Array<
    Omit<CustomAccessoryAsset, 'objectUrl'> & {
      blob: Blob;
    }
  >;
  customOverlay:
    | (Omit<CustomOverlayState, 'objectUrl'> & {
        /** 本機上傳透明片為 Blob；內建預設透明片為 null（直接由 presetId 還原） */
        blob: Blob | null;
      })
    | null;
  customFabricTexture:
    | (Omit<CustomFabricTextureState, 'objectUrl'> & {
        blob: Blob;
      })
    | null;
  hasAnyRestoredMedia: boolean;
}

const VALID_TEMPLATES = new Set<TemplateStyleId>([
  'ribbon_ita',
  'cream_glue',
  'korean_guka',
]);
const VALID_PALETTES = new Set<PaletteStyleId>([
  'idol_stage',
  'morandi_soft',
  'dark_academy',
  'y2k_sweet_cool',
  'macaron_duo',
]);

function isHex6(val: unknown): val is string {
  return typeof val === 'string' && /^#[0-9A-Fa-f]{6}$/.test(val.trim());
}

/**
 * 清理並驗證從本機快取讀回的狀態快照，確保損毀或舊版資料絕不導致畫布報錯；
 * 同時移除已遺失對應 Blob 的 custom_image 實例，維持狀態一致。
 */
export function sanitizeRestoredSnapshot(
  raw: unknown,
  availableAssetIds: Set<string>
): Omit<
  RestoredLocalWorkspace,
  | 'photo'
  | 'customAssets'
  | 'customOverlay'
  | 'customFabricTexture'
  | 'hasAnyRestoredMedia'
> | null {
  if (!raw || typeof raw !== 'object') return null;
  const snap = raw as Partial<PersistedWorkspaceSnapshot>;
  if (snap.version !== 1 || !snap.design || typeof snap.design !== 'object') {
    return null;
  }

  const templateId = snap.design.templateId;
  if (!templateId || !VALID_TEMPLATES.has(templateId)) return null;

  const activePaletteStyleId: PaletteStyleId =
    snap.activePaletteStyleId && VALID_PALETTES.has(snap.activePaletteStyleId)
      ? snap.activePaletteStyleId
      : 'idol_stage';

  const supportSeedHex = isHex6(snap.supportSeedHex)
    ? snap.supportSeedHex.toUpperCase()
    : '#E87996';
  const supportSeedSource: 'extracted' | 'custom' =
    snap.supportSeedSource === 'custom' ? 'custom' : 'extracted';

  // 還原底層邊框（以範本結構或三層絲帶結構為底，套用合法色碼與緞帶花色）
  const baseTemplate = createTemplateDesign(templateId);
  const ribbonBorderConfig =
    templateId === 'ribbon_ita'
      ? normalizeRibbonBorderConfig(snap.design.ribbonBorderConfig)
      : undefined;
  const skeletonSegments =
    templateId === 'ribbon_ita' && ribbonBorderConfig
      ? buildRibbonBorderSegments(ribbonBorderConfig)
      : baseTemplate.borderSegments;
  const rawBorders = Array.isArray(snap.design.borderSegments)
    ? snap.design.borderSegments
    : [];
  const borderById = new Map<
    string,
    { color?: string; pattern?: RibbonPatternId }
  >();
  for (const seg of rawBorders) {
    if (seg && typeof seg.id === 'string') {
      const pat = normalizeRibbonPattern(seg.pattern);
      borderById.set(seg.id, {
        ...(isHex6(seg.color) ? { color: seg.color.toUpperCase() } : {}),
        ...(pat !== 'solid' ? { pattern: pat } : {}),
      });
    }
  }
  const borderSegments = skeletonSegments.map((seg) => {
    const saved = borderById.get(seg.id);
    return {
      ...seg,
      color: saved?.color ?? seg.color,
      ...(saved?.pattern ? { pattern: saved.pattern } : {}),
    };
  });

  // 還原表層裝飾配件（同時保留向量配件與具有有效 Blob 的自定義上傳配件）
  const rawItems = Array.isArray(snap.design.decorItems)
    ? snap.design.decorItems
    : [];
  const decorItems = rawItems
    .filter((item) => {
      if (!item || typeof item !== 'object') return false;
      if (typeof item.instanceId !== 'string' || typeof item.typeId !== 'string') {
        return false;
      }
      if (item.typeId === 'custom_image') {
        return (
          typeof item.customAssetId === 'string' &&
          availableAssetIds.has(item.customAssetId)
        );
      }
      // 過濾已下架或版本升級後不存在的舊配件 ID，避免讀取本機舊暫存時渲染崩潰
      return Object.prototype.hasOwnProperty.call(ACCESSORY_REGISTRY, item.typeId);
    })
    .slice(0, 60)
    .map((item) => {
      const pos = clampDecorPosition(
        Number.isFinite(item.x) ? item.x : 190,
        Number.isFinite(item.y) ? item.y : 60
      );
      const scale = isPathBrushType(item.typeId)
        ? clampPathBrushScale(Number.isFinite(item.scale) ? item.scale : 1)
        : clampDecorScale(Number.isFinite(item.scale) ? item.scale : 1);
      const rotation = Number.isFinite(item.rotation)
        ? Math.round(item.rotation)
        : 0;
      const color = isHex6(item.color) ? item.color.toUpperCase() : '#E87996';
      const accentColor = isHex6(item.accentColor)
        ? item.accentColor.toUpperCase()
        : undefined;
      const pattern = normalizeRibbonPattern(item.pattern);
      const accentPattern = normalizeRibbonPattern(item.accentPattern);
      const def = ACCESSORY_REGISTRY[item.typeId as AccessoryTypeId];
      const flipX = Boolean(item.flipX) && !def?.disableFlip;

      return {
        ...item,
        x: pos.x,
        y: pos.y,
        scale,
        rotation,
        ...(flipX ? { flipX: true } : { flipX: undefined }),
        color,
        ...(accentColor ? { accentColor } : {}),
        ...(pattern !== 'solid' ? { pattern } : {}),
        ...(accentPattern !== 'solid' ? { accentPattern } : {}),
        ...(item.typeId === 'custom_image'
          ? {
              tintEnabled: Boolean(item.tintEnabled),
              tintStrength: clampTintStrength(
                typeof item.tintStrength === 'number' ? item.tintStrength : 0.8
              ),
            }
          : {}),
        ...(item.typeId === 'sticker_custom_text'
          ? {
              customText: sanitizeCustomStickerText(item.customText),
              textFontStyle: normalizeCustomTextFont(item.textFontStyle),
            }
          : {}),
        ...(isPathBrushType(item.typeId)
          ? {
              curvePath: sanitizeDecorCurvePath(item.curvePath, item.typeId),
            }
          : {}),
      };
    });

  let recentCustomColors: string[] = [];
  if (Array.isArray(snap.recentCustomColors)) {
    for (const hex of [...snap.recentCustomColors].reverse()) {
      if (typeof hex === 'string') {
        recentCustomColors = pushRecentCustomColor(recentCustomColors, hex, 5);
      }
    }
  }

  const rawPhotoTf = snap.photoMeta?.transform;
  const photoTransform: PhotoTransform =
    rawPhotoTf &&
    Number.isFinite(rawPhotoTf.zoom) &&
    Number.isFinite(rawPhotoTf.offsetX) &&
    Number.isFinite(rawPhotoTf.offsetY)
      ? {
          zoom: clampPhotoZoom(rawPhotoTf.zoom),
          offsetX: rawPhotoTf.offsetX,
          offsetY: rawPhotoTf.offsetY,
        }
      : DEFAULT_PHOTO_TRANSFORM;

  const rawCustomHexes = snap.customRecipeHexes;
  const customRecipeHexes: [string, string, string] | null =
    Array.isArray(rawCustomHexes) &&
    rawCustomHexes.length === 3 &&
    isHex6(rawCustomHexes[0]) &&
    isHex6(rawCustomHexes[1]) &&
    isHex6(rawCustomHexes[2])
      ? [
          rawCustomHexes[0].toUpperCase(),
          rawCustomHexes[1].toUpperCase(),
          rawCustomHexes[2].toUpperCase(),
        ]
      : null;

  const rawBg = snap.canvasBg as string | undefined;
  const canvasBg: CanvasBackgroundId =
    rawBg === 'craft_mat' ||
    rawBg === 'navy_velvet' ||
    rawBg === 'forest_velvet' ||
    rawBg === 'pure_white'
      ? rawBg
      : rawBg === 'dark_velvet'
        ? 'navy_velvet'
        : 'craft_mat';

  return {
    design: {
      templateId,
      borderSegments,
      decorItems,
      ...(ribbonBorderConfig ? { ribbonBorderConfig } : {}),
    },
    supportSeedHex,
    supportSeedSource,
    activePaletteStyleId,
    activeCuratedPaletteId:
      typeof snap.activeCuratedPaletteId === 'string'
        ? snap.activeCuratedPaletteId
        : null,
    customRecipeHexes,
    isCustomRecipeActive: Boolean(snap.isCustomRecipeActive && customRecipeHexes),
    canvasBg,
    recentCustomColors,
    photoTransform,
  };
}

/** 計算目前還原出的自定義資產最大編號，避免新上傳資產 ID 碰撞 */
export function computeNextCustomAssetSeq(assetIds: string[]): number {
  let maxSeq = 0;
  for (const id of assetIds) {
    const match = /^custom-asset-(\d+)$/.exec(id);
    if (match) {
      const n = Number.parseInt(match[1], 10);
      if (Number.isFinite(n) && n > maxSeq) maxSeq = n;
    }
  }
  return maxSeq + 1;
}

/** 開啟本機 IndexedDB（不支援或私密模式受限時安全回傳 null） */
function openLocalCacheDb(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || typeof window.indexedDB === 'undefined') {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const req = window.indexedDB.open(IDB_DB_NAME, IDB_DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_STATE)) {
          db.createObjectStore(STORE_STATE);
        }
        if (!db.objectStoreNames.contains(STORE_BLOBS)) {
          db.createObjectStore(STORE_BLOBS);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
      req.onblocked = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

function idbGet<T>(
  db: IDBDatabase,
  storeName: string,
  key: string
): Promise<T | undefined> {
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(storeName, 'readonly');
      const req = tx.objectStore(storeName).get(key);
      req.onsuccess = () => resolve(req.result as T | undefined);
      req.onerror = () => resolve(undefined);
    } catch {
      resolve(undefined);
    }
  });
}

function idbPut(
  db: IDBDatabase,
  storeName: string,
  key: string,
  value: unknown
): Promise<boolean> {
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(storeName, 'readwrite');
      tx.objectStore(storeName).put(value, key);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
      tx.onabort = () => resolve(false);
    } catch {
      resolve(false);
    }
  });
}

function idbDelete(
  db: IDBDatabase,
  storeName: string,
  key: string
): Promise<boolean> {
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(storeName, 'readwrite');
      tx.objectStore(storeName).delete(key);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
      tx.onabort = () => resolve(false);
    } catch {
      resolve(false);
    }
  });
}

/** 儲存單一二進位媒體檔（小卡照片、自定義配件或透明片）至本機 IndexedDB（僅於上傳時寫入一次） */
export async function saveCachedMediaBlob(
  mediaKey: string,
  blob: Blob
): Promise<boolean> {
  const db = await openLocalCacheDb();
  if (!db) return false;
  try {
    return await idbPut(db, STORE_BLOBS, mediaKey, blob);
  } finally {
    db.close();
  }
}

/** 刪除單一本機快取媒體檔（移除自定義配件、透明片或切回示範小卡時呼叫） */
export async function deleteCachedMediaBlob(mediaKey: string): Promise<boolean> {
  const db = await openLocalCacheDb();
  if (!db) return false;
  try {
    return await idbDelete(db, STORE_BLOBS, mediaKey);
  } finally {
    db.close();
  }
}

/** 儲存工作區輕量 JSON 快照（含向量與自定義配件排版、配色、照片／透明片對位參數） */
export async function saveWorkspaceSnapshotToIdb(
  snapshot: PersistedWorkspaceSnapshot
): Promise<boolean> {
  const db = await openLocalCacheDb();
  if (!db) return false;
  try {
    return await idbPut(db, STORE_STATE, STATE_KEY, snapshot);
  } finally {
    db.close();
  }
}

/** 從本機 IndexedDB 完整還原上次的工作區狀態＋上傳過的小卡照片、自定義配件與全版透明片 */
export async function loadWorkspaceFromIdb(): Promise<RestoredLocalWorkspace | null> {
  const db = await openLocalCacheDb();
  if (!db) return null;

  try {
    const rawSnapshot = await idbGet<PersistedWorkspaceSnapshot>(
      db,
      STORE_STATE,
      STATE_KEY
    );
    if (!rawSnapshot || rawSnapshot.version !== 1) return null;

    // 平行讀取所有需要的本機媒體 Blob（小卡照片、自定義配件庫、全版透明片）
    const assetMetas = Array.isArray(rawSnapshot.customAssetsMeta)
      ? rawSnapshot.customAssetsMeta
      : [];

    const isBuiltinOverlay = Boolean(
      rawSnapshot.customOverlayMeta &&
        isBuiltinOverlayPresetId(rawSnapshot.customOverlayMeta.presetId)
    );

    const [photoBlob, overlayBlob, fabricBlob, assetBlobEntries] = await Promise.all([
      rawSnapshot.photoMeta?.hasUploadedPhoto
        ? idbGet<Blob>(db, STORE_BLOBS, MEDIA_KEY_PHOTOCARD)
        : Promise.resolve(undefined),
      rawSnapshot.customOverlayMeta && !isBuiltinOverlay
        ? idbGet<Blob>(db, STORE_BLOBS, MEDIA_KEY_OVERLAY)
        : Promise.resolve(undefined),
      rawSnapshot.customFabricTextureMeta
        ? idbGet<Blob>(db, STORE_BLOBS, MEDIA_KEY_FABRIC_TEXTURE)
        : Promise.resolve(undefined),
      Promise.all(
        assetMetas.map(async (meta) => {
          const blob = await idbGet<Blob>(
            db,
            STORE_BLOBS,
            buildCustomAssetMediaKey(meta.assetId)
          );
          return { meta, blob };
        })
      ),
    ]);

    const restoredAssets: RestoredLocalWorkspace['customAssets'] = [];
    const availableAssetIds = new Set<string>();
    for (const entry of assetBlobEntries) {
      if (entry.blob instanceof Blob && entry.meta?.assetId) {
        availableAssetIds.add(entry.meta.assetId);
        restoredAssets.push({
          assetId: entry.meta.assetId,
          name: entry.meta.name || '自訂配件',
          naturalWidth: Math.max(1, entry.meta.naturalWidth || 128),
          naturalHeight: Math.max(1, entry.meta.naturalHeight || 128),
          aspectRatio: entry.meta.aspectRatio || 1,
          blob: entry.blob,
        });
      }
    }

    const sanitized = sanitizeRestoredSnapshot(rawSnapshot, availableAssetIds);
    if (!sanitized) return null;

    const restoredPhoto =
      photoBlob instanceof Blob
        ? {
            blob: photoBlob,
            fileName: rawSnapshot.photoMeta?.fileName,
            transform: sanitized.photoTransform,
          }
        : null;

    let restoredOverlay: RestoredLocalWorkspace['customOverlay'] = null;
    if (rawSnapshot.customOverlayMeta) {
      const om = rawSnapshot.customOverlayMeta;
      const tf =
        om.transform &&
        Number.isFinite(om.transform.zoom) &&
        Number.isFinite(om.transform.offsetX) &&
        Number.isFinite(om.transform.offsetY)
          ? {
              zoom: clampOverlayZoom(om.transform.zoom),
              offsetX: om.transform.offsetX,
              offsetY: om.transform.offsetY,
            }
          : DEFAULT_OVERLAY_TRANSFORM;
      const opacity = clampOverlayOpacity(
        typeof om.opacity === 'number' ? om.opacity : 1
      );
      const tintColor = isHex6(om.tintColor) ? om.tintColor.toUpperCase() : null;
      const tintStrength = clampTintStrength(
        typeof om.tintStrength === 'number' ? om.tintStrength : 0.78
      );

      if (isBuiltinOverlayPresetId(om.presetId)) {
        const presetState = createBuiltinOverlayState(om.presetId, {
          opacity,
          tintColor,
          tintStrength,
          transform: tf,
        });
        restoredOverlay = {
          presetId: presetState.presetId,
          fileName: presetState.fileName,
          naturalWidth: presetState.naturalWidth,
          naturalHeight: presetState.naturalHeight,
          opacity: presetState.opacity,
          tintColor: presetState.tintColor,
          tintStrength: presetState.tintStrength,
          transform: presetState.transform,
          blob: null,
        };
      } else if (overlayBlob instanceof Blob) {
        restoredOverlay = {
          blob: overlayBlob,
          fileName: om.fileName || 'overlay.png',
          naturalWidth: Math.max(1, om.naturalWidth || 345),
          naturalHeight: Math.max(1, om.naturalHeight || 490),
          opacity,
          tintColor,
          tintStrength,
          transform: tf,
        };
      }
    }

    const restoredFabricTexture: RestoredLocalWorkspace['customFabricTexture'] =
      rawSnapshot.customFabricTextureMeta && fabricBlob instanceof Blob
        ? {
            blob: fabricBlob,
            fileName: rawSnapshot.customFabricTextureMeta.fileName || 'fabric.png',
            naturalWidth: Math.max(
              1,
              rawSnapshot.customFabricTextureMeta.naturalWidth || 256
            ),
            naturalHeight: Math.max(
              1,
              rawSnapshot.customFabricTextureMeta.naturalHeight || 256
            ),
            tileScale: clampFabricTileScale(
              typeof rawSnapshot.customFabricTextureMeta.tileScale === 'number'
                ? rawSnapshot.customFabricTextureMeta.tileScale
                : 1
            ),
          }
        : null;

    return {
      ...sanitized,
      photo: restoredPhoto,
      customAssets: restoredAssets,
      customOverlay: restoredOverlay,
      customFabricTexture: restoredFabricTexture,
      hasAnyRestoredMedia: Boolean(
        restoredPhoto ||
          restoredAssets.length > 0 ||
          (restoredOverlay && restoredOverlay.blob) ||
          restoredFabricTexture
      ),
    };
  } catch {
    return null;
  } finally {
    db.close();
  }
}

/** 清空全部本機 IndexedDB 快取（包含所有暫存圖片與工作區狀態） */
export async function clearAllLocalCacheIdb(): Promise<void> {
  const db = await openLocalCacheDb();
  if (!db) return;
  try {
    await new Promise<void>((resolve) => {
      try {
        const tx = db.transaction([STORE_STATE, STORE_BLOBS], 'readwrite');
        tx.objectStore(STORE_STATE).clear();
        tx.objectStore(STORE_BLOBS).clear();
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
        tx.onabort = () => resolve();
      } catch {
        resolve();
      }
    });
  } finally {
    db.close();
  }
}
