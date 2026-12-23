import { ACCESSORY_REGISTRY } from '@/data/accessories';
import {
  clampDecorPosition,
  clampDecorScale,
  createTemplateDesign,
  pushRecentCustomColor,
} from '@/data/templates';
import type {
  AccessoryTypeId,
  CardDesignState,
  CustomOverlayState,
  DecorItemInstance,
  TemplateStyleId,
} from '@/types/canvas';
import type { PaletteStyleId } from '@/types/color';

/** URL 查詢參數名稱（?r=v1_...） */
export const RECIPE_QUERY_PARAM = 'r';

/** 本機瀏覽器自動暫存鍵 */
export const LOCAL_RECIPE_STORAGE_KEY = 'craftstudio:b8-recipe:v1';

const RECIPE_FORMAT_PREFIX = 'v1_';
const MAX_PARAM_LENGTH = 4096;
const MAX_DECODED_ITEMS = 40;

export interface SharedRecipePayload {
  design: CardDesignState;
  supportSeedHex: string;
  supportSeedSource: 'extracted' | 'custom';
  activePaletteStyleId: PaletteStyleId;
  recentCustomColors?: string[];
}

export type DecodeRecipeResult =
  | { ok: true; recipe: SharedRecipePayload }
  | { ok: false; error: string };

export interface NonShareableCustomSummary {
  customDecorCount: number;
  hasCustomOverlay: boolean;
  hasAny: boolean;
}

const TEMPLATE_TO_CODE: Record<TemplateStyleId, string> = {
  ribbon_ita: 'r',
  cream_glue: 'c',
  korean_guka: 'k',
};

const CODE_TO_TEMPLATE: Record<string, TemplateStyleId> = {
  r: 'ribbon_ita',
  c: 'cream_glue',
  k: 'korean_guka',
};

const PALETTE_TO_CODE: Record<PaletteStyleId, string> = {
  idol_stage: 's',
  morandi_soft: 'm',
  dark_academy: 'd',
  y2k_sweet_cool: 'y',
  macaron_duo: 'a',
};

const CODE_TO_PALETTE: Record<string, PaletteStyleId> = {
  s: 'idol_stage',
  m: 'morandi_soft',
  d: 'dark_academy',
  y: 'y2k_sweet_cool',
  a: 'macaron_duo',
};

type ShareableAccessoryTypeId = Exclude<AccessoryTypeId, 'custom_image'>;

const ACCESSORY_TO_CODE: Record<ShareableAccessoryTypeId, string> = {
  bow: 'b',
  pearl_corner: 'p',
  cream_heart: 'h',
  cream_star: 's',
  cream_crown: 'c',
  sticker_sparkle: 'k',
  sticker_butterfly: 'f',
  sticker_letter_tag: 'l',
};

const CODE_TO_ACCESSORY: Record<string, ShareableAccessoryTypeId> = {
  b: 'bow',
  p: 'pearl_corner',
  h: 'cream_heart',
  s: 'cream_star',
  c: 'cream_crown',
  k: 'sticker_sparkle',
  f: 'sticker_butterfly',
  l: 'sticker_letter_tag',
};

function stripHashHex(hex: string, fallback = 'E87996'): string {
  const clean = hex.trim().replace(/^#/, '').toUpperCase();
  return /^[0-9A-F]{6}$/.test(clean) ? clean : fallback;
}

function parseHex6(raw: string | undefined): string | null {
  if (!raw) return null;
  const clean = raw.trim().replace(/^#/, '').toUpperCase();
  return /^[0-9A-F]{6}$/.test(clean) ? `#${clean}` : null;
}

function normalizeRotation(deg: number): number {
  if (!Number.isFinite(deg)) return 0;
  let next = Math.round(deg) % 360;
  if (next > 180) next -= 360;
  if (next < -180) next += 360;
  return next;
}

/** 跨瀏覽器與 Node 皆安全之 ASCII Base64URL 編碼（無 + / = 符號，貼上 LINE / Threads / 噗浪絕不斷鏈） */
function encodeAsciiBase64Url(input: string): string {
  let base64: string;
  if (typeof btoa === 'function') {
    base64 = btoa(input);
  } else {
    base64 = Buffer.from(input, 'utf8').toString('base64');
  }
  return base64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function decodeAsciiBase64Url(encoded: string): string | null {
  if (!encoded || !/^[A-Za-z0-9_-]+$/.test(encoded)) return null;
  const base64 = encoded.replace(/-/g, '+').replace(/_/g, '/');
  const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
  try {
    if (typeof atob === 'function') {
      return atob(padded);
    }
    return Buffer.from(padded, 'base64').toString('utf8');
  } catch {
    return null;
  }
}

/** 統計畫板上無法寫入網址之本機上傳圖片數量（用於分享前友善提醒） */
export function countNonShareableCustomLayers(
  design: CardDesignState,
  customOverlay: CustomOverlayState | null
): NonShareableCustomSummary {
  const customDecorCount = design.decorItems.filter(
    (item) => item.typeId === 'custom_image'
  ).length;
  const hasCustomOverlay = Boolean(customOverlay);
  return {
    customDecorCount,
    hasCustomOverlay,
    hasAny: customDecorCount > 0 || hasCustomOverlay,
  };
}

/**
 * 將卡套配方壓縮序列化為短小且對所有社群平台安全的 URL 參數（v1_...）。
 * 僅編碼內建風格、配色、邊框色碼與內建向量配件；絕不包含私人小卡照片與本機上傳圖片。
 */
export function encodeRecipeToParam(payload: SharedRecipePayload): string {
  const tplCode = TEMPLATE_TO_CODE[payload.design.templateId] ?? 'r';
  const palCode = PALETTE_TO_CODE[payload.activePaletteStyleId] ?? 's';
  const seedHex = stripHashHex(payload.supportSeedHex, 'E87996');
  const seedSrc = payload.supportSeedSource === 'custom' ? 'c' : 'e';

  const borderPart = payload.design.borderSegments
    .map((seg) => stripHashHex(seg.color, 'E87996'))
    .join(',');

  const itemsPart = payload.design.decorItems
    .filter((item): item is DecorItemInstance & { typeId: ShareableAccessoryTypeId } =>
      item.typeId !== 'custom_image'
    )
    .slice(0, MAX_DECODED_ITEMS)
    .map((item) => {
      const code = ACCESSORY_TO_CODE[item.typeId];
      const pos = clampDecorPosition(item.x, item.y);
      const scalePct = Math.round(clampDecorScale(item.scale) * 100);
      const rot = normalizeRotation(item.rotation);
      const color = stripHashHex(item.color, 'E87996');
      const accent = item.accentColor ? parseHex6(item.accentColor) : null;
      return accent
        ? `${code},${pos.x},${pos.y},${scalePct},${rot},${color},${accent.slice(1)}`
        : `${code},${pos.x},${pos.y},${scalePct},${rot},${color}`;
    })
    .join(';');

  const compact = `1|${tplCode}|${palCode}|${seedHex}|${seedSrc}|${borderPart}|${itemsPart}`;
  return `${RECIPE_FORMAT_PREFIX}${encodeAsciiBase64Url(compact)}`;
}

/**
 * 安全解析 URL ?r= 參數並還原完整配方狀態（嚴格驗證型別、色碼、座標與數量上限，不拋例外）。
 */
export function decodeRecipeFromParam(rawParam: string): DecodeRecipeResult {
  const trimmed = rawParam.trim();
  if (!trimmed || trimmed.length > MAX_PARAM_LENGTH) {
    return { ok: false, error: '配方連結過長或格式空白' };
  }
  if (!trimmed.startsWith(RECIPE_FORMAT_PREFIX)) {
    return { ok: false, error: '不支援的配方版本格式' };
  }

  const decoded = decodeAsciiBase64Url(trimmed.slice(RECIPE_FORMAT_PREFIX.length));
  if (!decoded) {
    return { ok: false, error: '配方連結編碼不完整或已遭截斷' };
  }

  const parts = decoded.split('|');
  if (parts.length !== 7 || parts[0] !== '1') {
    return { ok: false, error: '配方資料欄位不完整' };
  }

  const [, tplCode, palCode, seedRaw, seedSrcRaw, borderRaw, itemsRaw] = parts;
  const templateId = CODE_TO_TEMPLATE[tplCode];
  const activePaletteStyleId = CODE_TO_PALETTE[palCode];
  const supportSeedHex = parseHex6(seedRaw);

  if (!templateId || !activePaletteStyleId || !supportSeedHex) {
    return { ok: false, error: '配方風格或基準色無效' };
  }

  const supportSeedSource: 'extracted' | 'custom' =
    seedSrcRaw === 'c' ? 'custom' : 'extracted';

  // 以範本預設邊框為骨架，安全套回各區段顏色
  const baseDesign = createTemplateDesign(templateId);
  const borderHexList = borderRaw ? borderRaw.split(',') : [];
  const borderSegments = baseDesign.borderSegments.map((seg, idx) => {
    const parsed = parseHex6(borderHexList[idx]);
    return parsed ? { ...seg, color: parsed } : seg;
  });

  // 還原內建向量配件並嚴格夾緊座標、縮放、角度與各類型上限
  const decorItems: DecorItemInstance[] = [];
  const perTypeCount = new Map<ShareableAccessoryTypeId, number>();

  if (itemsRaw.length > 0) {
    const tokens = itemsRaw.split(';').slice(0, MAX_DECODED_ITEMS);
    for (const token of tokens) {
      if (!token) continue;
      const fields = token.split(',');
      if (fields.length < 6) continue;

      const typeId = CODE_TO_ACCESSORY[fields[0]];
      if (!typeId) continue;

      const def = ACCESSORY_REGISTRY[typeId];
      const usedCount = perTypeCount.get(typeId) ?? 0;
      if (usedCount >= def.maxCount) continue;

      const xNum = Number(fields[1]);
      const yNum = Number(fields[2]);
      const scalePct = Number(fields[3]);
      const rotNum = Number(fields[4]);
      const color = parseHex6(fields[5]);
      if (
        !Number.isFinite(xNum) ||
        !Number.isFinite(yNum) ||
        !Number.isFinite(scalePct) ||
        !Number.isFinite(rotNum) ||
        !color
      ) {
        continue;
      }

      const seq = usedCount + 1;
      perTypeCount.set(typeId, seq);
      const pos = clampDecorPosition(xNum, yNum);
      const scale = clampDecorScale(scalePct / 100);
      const rotation = normalizeRotation(rotNum);
      const accentColor = parseHex6(fields[6]) ?? undefined;

      decorItems.push({
        instanceId: `${typeId}-${seq}`,
        typeId,
        label: `${def.name} #${seq}`,
        x: pos.x,
        y: pos.y,
        scale,
        rotation,
        color,
        ...(accentColor ? { accentColor } : {}),
      });
    }
  }

  return {
    ok: true,
    recipe: {
      design: {
        templateId,
        borderSegments,
        decorItems,
      },
      supportSeedHex,
      supportSeedSource,
      activePaletteStyleId,
    },
  };
}

/** 組合完整可分享之配方網址（保留原頁路徑，清除舊查詢參數後寫入 ?r=...） */
export function buildRecipeShareUrl(
  baseUrl: string,
  payload: SharedRecipePayload
): string {
  const param = encodeRecipeToParam(payload);
  try {
    const url = new URL(baseUrl);
    url.search = '';
    url.hash = '';
    url.searchParams.set(RECIPE_QUERY_PARAM, param);
    return url.toString();
  } catch {
    const cleanBase = baseUrl.split('?')[0].split('#')[0];
    return `${cleanBase}?${RECIPE_QUERY_PARAM}=${param}`;
  }
}

/** 從任意網址查詢字串讀取 ?r= 原始值 */
export function extractRecipeParamFromSearch(search: string): string | null {
  try {
    const params = new URLSearchParams(search);
    const val = params.get(RECIPE_QUERY_PARAM);
    return val && val.trim().length > 0 ? val.trim() : null;
  } catch {
    return null;
  }
}

interface StoredRecipeEnvelope {
  version: 1;
  savedAt: number;
  encoded: string;
  recentCustomColors?: string[];
}

/** 將目前工作區配方自動暫存至瀏覽器 localStorage（安全容錯，私密瀏覽不拋錯） */
export function saveRecipeToStorage(
  payload: SharedRecipePayload,
  storage?: Pick<Storage, 'setItem'> | null
): boolean {
  const targetStorage =
    storage ?? (typeof window !== 'undefined' ? window.localStorage : null);
  if (!targetStorage) return false;

  try {
    const envelope: StoredRecipeEnvelope = {
      version: 1,
      savedAt: Date.now(),
      encoded: encodeRecipeToParam(payload),
      recentCustomColors: (payload.recentCustomColors ?? []).slice(0, 5),
    };
    targetStorage.setItem(LOCAL_RECIPE_STORAGE_KEY, JSON.stringify(envelope));
    return true;
  } catch {
    return false;
  }
}

/** 從瀏覽器 localStorage 還原上次自動暫存的配方與最近自訂色 */
export function loadRecipeFromStorage(
  storage?: Pick<Storage, 'getItem'> | null
): SharedRecipePayload | null {
  const targetStorage =
    storage ?? (typeof window !== 'undefined' ? window.localStorage : null);
  if (!targetStorage) return null;

  try {
    const raw = targetStorage.getItem(LOCAL_RECIPE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredRecipeEnvelope>;
    if (parsed?.version !== 1 || typeof parsed.encoded !== 'string') {
      return null;
    }

    const decoded = decodeRecipeFromParam(parsed.encoded);
    if (!decoded.ok) return null;

    let recent: string[] = [];
    if (Array.isArray(parsed.recentCustomColors)) {
      for (const hex of [...parsed.recentCustomColors].reverse()) {
        if (typeof hex === 'string') {
          recent = pushRecentCustomColor(recent, hex, 5);
        }
      }
    }

    return {
      ...decoded.recipe,
      recentCustomColors: recent,
    };
  } catch {
    return null;
  }
}

/** 清除本機暫存配方 */
export function clearSavedRecipeFromStorage(
  storage?: Pick<Storage, 'removeItem'> | null
): void {
  const targetStorage =
    storage ?? (typeof window !== 'undefined' ? window.localStorage : null);
  if (!targetStorage) return;
  try {
    targetStorage.removeItem(LOCAL_RECIPE_STORAGE_KEY);
  } catch {
    // ignore storage restriction
  }
}
