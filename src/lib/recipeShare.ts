import { ACCESSORY_REGISTRY } from '@/data/accessories';
import { LANG_QUERY_PARAM, type Locale } from '@/i18n';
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
import {
  DEFAULT_CUSTOM_TEXT_FONT,
  normalizeCustomTextFont,
  sanitizeCustomStickerText,
} from '@/lib/customTextSticker';
import { clampOverlayOpacity, clampTintStrength } from '@/lib/imageTint';
import {
  clampPathBrushScale,
  isPathBrushType,
  resolveItemCurvePath,
  sanitizeDecorCurvePath,
} from '@/lib/pathBrushRenderer';
import {
  DEFAULT_RIBBON_BORDER_CONFIG,
  normalizeRibbonBorderConfig,
  normalizeRibbonPattern,
} from '@/lib/ribbonPatterns';
import type {
  AccessoryTypeId,
  BuiltinOverlayPresetId,
  CardDesignState,
  CustomFabricTextureState,
  CustomOverlayState,
  CustomTextFontId,
  DecorItemInstance,
  RibbonBorderConfig,
  RibbonPatternId,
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

export interface SharedBuiltinOverlayPayload {
  presetId: BuiltinOverlayPresetId;
  opacity: number;
  tintColor: string | null;
  tintStrength: number;
}

export interface SharedRecipePayload {
  design: CardDesignState;
  supportSeedHex: string;
  supportSeedSource: 'extracted' | 'custom';
  activePaletteStyleId: PaletteStyleId;
  /** 若使用者選用內建 3 款透明片之一，一併編碼進分享連結（本機上傳檔絕不寫入網址） */
  builtinOverlay?: SharedBuiltinOverlayPayload | null;
  recentCustomColors?: string[];
}

export type DecodeRecipeResult =
  | { ok: true; recipe: SharedRecipePayload }
  | { ok: false; error: string };

export interface NonShareableCustomSummary {
  customDecorCount: number;
  hasCustomOverlay: boolean;
  hasCustomFabricTexture: boolean;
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
  bow_tie: 'bt',
  ribbon_lace_up: 'rl',
  ribbon_lace_corner: 'rc',
  ribbon_rose: 'rr',
  pearl_corner: 'p',
  pearl_dot: 'pd',
  rhinestone_gem: 'rg',
  bijou_brooch: 'bj',
  cream_heart: 'h',
  cream_star: 's',
  cream_crown: 'c',
  wing_angel: 'wa',
  wing_devil: 'wd',
  headwear_cat_ears: 'hc',
  headwear_bunny_ears: 'hb',
  headwear_dog_ears: 'hd',
  headwear_fox_ears: 'hf',
  headwear_angel_halo: 'ha',
  headwear_devil_horns: 'hh',
  fruit_strawberry: 'fs',
  fruit_cherry: 'fc',
  fruit_lemon: 'fl',
  sweet_gummy_bear: 'sg',
  sweet_candy: 'sc',
  sweet_lollipop: 'sl',
  sweet_macaron: 'sm',
  flower_daisy: 'nd',
  flower_rose: 'nr',
  shell_scallop: 'ns',
  shell_conch: 'nc',
  clear_bubble: 'tb',
  clear_bubble_single: 'to',
  clear_ice_cube: 'ti',
  clear_water_drop: 'tw',
  charm_cross: 'mx',
  charm_heart_lock: 'ml',
  charm_safety_pin: 'mp',
  charm_button: 'mb',
  sticker_sparkle: 'k',
  sticker_butterfly: 'f',
  sticker_letter_tag: 'l',
  sticker_doodle_heart: 'kh',
  sticker_music_single: 'kn',
  sticker_music_note: 'km',
  sticker_washi_tape: 'kt',
  sticker_word_cute: 'kc',
  sticker_word_angel: 'ka',
  sticker_custom_text: 'tx',
  brush_pearl_chain: 'bp',
  brush_metal_chain: 'bm',
  brush_lace_trim: 'bl',
  brush_lace_double: 'bd',
  brush_ribbon_pleat: 'br',
  brush_ribbon_flat: 'bf',
};

const CODE_TO_ACCESSORY: Record<string, ShareableAccessoryTypeId> = Object.fromEntries(
  Object.entries(ACCESSORY_TO_CODE).map(([typeId, code]) => [
    code,
    typeId as ShareableAccessoryTypeId,
  ])
);

const OVERLAY_PRESET_TO_CODE: Record<BuiltinOverlayPresetId, string> = {
  polaroid_frame: 'pf',
  lace_window: 'lw',
  holo_sparkle: 'hs',
  holo_prism: 'hp',
};

const CODE_TO_OVERLAY_PRESET: Record<string, BuiltinOverlayPresetId> = {
  pf: 'polaroid_frame',
  lw: 'lace_window',
  hs: 'holo_sparkle',
  hp: 'holo_prism',
};

const TEXT_FONT_TO_CODE: Record<CustomTextFontId, string> = {
  rounded: 'r',
  block: 'b',
  serif: 's',
};

const CODE_TO_TEXT_FONT: Record<string, CustomTextFontId> = {
  r: 'rounded',
  h: 'rounded', // 舊版手寫代碼向下相容降級為圓體
  b: 'block',
  s: 'serif',
};

const PATTERN_TO_CODE: Partial<Record<RibbonPatternId, string>> = {
  gold_edge: 'g',
  plaid: 'p',
  gingham: 'k',
  stripe: 't',
  polka_dot: 'd',
  sheer_organdy: 'o',
};

const CODE_TO_PATTERN: Record<string, RibbonPatternId> = {
  g: 'gold_edge',
  p: 'plaid',
  k: 'gingham',
  t: 'stripe',
  d: 'polka_dot',
  o: 'sheer_organdy',
};

function encodeHexWithPattern(
  hex: string,
  pattern?: RibbonPatternId,
  fallback = 'E87996'
): string {
  const cleanHex = stripHashHex(hex, fallback);
  const norm = normalizeRibbonPattern(pattern);
  const code = PATTERN_TO_CODE[norm];
  if (!code) return cleanHex;
  return `${cleanHex}~${code}`;
}

function parseHexWithPattern(raw: string | undefined): {
  hex: string | null;
  pattern: RibbonPatternId | undefined;
} {
  if (!raw) return { hex: null, pattern: undefined };
  const [hexPart, patCode] = raw.split('~');
  const hex = parseHex6(hexPart);
  const pattern = patCode ? CODE_TO_PATTERN[patCode] : undefined;
  return { hex, pattern };
}

function isDefaultRibbonBorderConfig(cfg: RibbonBorderConfig): boolean {
  return (
    cfg.outerLace === DEFAULT_RIBBON_BORDER_CONFIG.outerLace &&
    cfg.ribbonLayers === DEFAULT_RIBBON_BORDER_CONFIG.ribbonLayers &&
    cfg.innerTrim === DEFAULT_RIBBON_BORDER_CONFIG.innerTrim
  );
}

function encodeRibbonBorderConfig(cfg: RibbonBorderConfig): string {
  const lace = cfg.outerLace ? '1' : '0';
  const layers =
    cfg.ribbonLayers === 2 ? '2' : cfg.ribbonLayers === 'fabric' ? 'f' : '1';
  const trim = cfg.innerTrim === 'none' ? 'n' : cfg.innerTrim === 'lace' ? 'l' : 's';
  return `${lace}${layers}${trim}`;
}

function decodeRibbonBorderConfig(raw: string | undefined): RibbonBorderConfig {
  if (!raw || raw.length < 3) {
    return { ...DEFAULT_RIBBON_BORDER_CONFIG };
  }
  const outerLace = raw[0] === '1';
  const ribbonLayers: RibbonBorderConfig['ribbonLayers'] =
    raw[1] === '2' ? 2 : raw[1] === 'f' ? 'fabric' : 1;
  const innerTrim =
    raw[2] === 'n' ? 'none' : raw[2] === 'l' ? 'lace' : 'satin';
  return { outerLace, ribbonLayers, innerTrim };
}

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

/** 統計畫板上無法寫入網址之本機上傳圖片數量（內建透明片可正常隨網址分享，不計入） */
export function countNonShareableCustomLayers(
  design: CardDesignState,
  customOverlay: CustomOverlayState | null,
  customFabricTexture: CustomFabricTextureState | null = null
): NonShareableCustomSummary {
  const customDecorCount = design.decorItems.filter(
    (item) => item.typeId === 'custom_image'
  ).length;
  const hasCustomOverlay = Boolean(customOverlay && !customOverlay.presetId);
  const usesCustomTextureOnBoard =
    design.borderSegments.some((seg) => seg.pattern === 'custom_texture') ||
    design.decorItems.some(
      (item) =>
        item.pattern === 'custom_texture' || item.accentPattern === 'custom_texture'
    );
  const hasCustomFabricTexture = Boolean(
    usesCustomTextureOnBoard && customFabricTexture
  );
  return {
    customDecorCount,
    hasCustomOverlay,
    hasCustomFabricTexture,
    hasAny: customDecorCount > 0 || hasCustomOverlay || hasCustomFabricTexture,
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
    .map((seg) => encodeHexWithPattern(seg.color, seg.pattern, 'E87996'))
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
      const color = encodeHexWithPattern(item.color, item.pattern, 'E87996');
      const accentHex = item.accentColor ? parseHex6(item.accentColor) : null;
      const accentPat = normalizeRibbonPattern(item.accentPattern);
      const accentPatShareable = Boolean(PATTERN_TO_CODE[accentPat]);
      const accentToken =
        accentHex || accentPatShareable
          ? encodeHexWithPattern(accentHex ?? '#FFFFFF', accentPat, 'FFFFFF')
          : '';
      const def = ACCESSORY_REGISTRY[item.typeId];
      const flagsToken = item.flipX && !def?.disableFlip ? 'f' : '';
      let extraToken = '';
      if (item.typeId === 'sticker_custom_text') {
        extraToken = `${TEXT_FONT_TO_CODE[normalizeCustomTextFont(item.textFontStyle)]}:${encodeURIComponent(sanitizeCustomStickerText(item.customText))}`;
      } else if (isPathBrushType(item.typeId)) {
        const cp = resolveItemCurvePath(item);
        extraToken = `${Math.round(cp.sx)}~${Math.round(cp.sy)}~${Math.round(cp.cx)}~${Math.round(cp.cy)}~${Math.round(cp.ex)}~${Math.round(cp.ey)}`;
      }

      if (extraToken) {
        return `${code},${pos.x},${pos.y},${scalePct},${rot},${color},${accentToken},${flagsToken},${extraToken}`;
      }
      if (flagsToken) {
        return `${code},${pos.x},${pos.y},${scalePct},${rot},${color},${accentToken},${flagsToken}`;
      }
      if (accentToken) {
        return `${code},${pos.x},${pos.y},${scalePct},${rot},${color},${accentToken}`;
      }
      return `${code},${pos.x},${pos.y},${scalePct},${rot},${color}`;
    })
    .join(';');

  const baseCompact = `1|${tplCode}|${palCode}|${seedHex}|${seedSrc}|${borderPart}|${itemsPart}`;
  const overlay = payload.builtinOverlay;
  const overlayToken =
    overlay && isBuiltinOverlayPresetId(overlay.presetId)
      ? `${OVERLAY_PRESET_TO_CODE[overlay.presetId]},${Math.round(clampOverlayOpacity(overlay.opacity) * 100)},${overlay.tintColor ? parseHex6(overlay.tintColor)?.slice(1) ?? '' : ''},${Math.round(clampTintStrength(overlay.tintStrength) * 100)}`
      : '';

  const ribbonCfg =
    payload.design.templateId === 'ribbon_ita'
      ? normalizeRibbonBorderConfig(payload.design.ribbonBorderConfig)
      : null;
  const ribbonCfgToken =
    ribbonCfg && !isDefaultRibbonBorderConfig(ribbonCfg)
      ? encodeRibbonBorderConfig(ribbonCfg)
      : '';

  if (ribbonCfgToken) {
    return `${RECIPE_FORMAT_PREFIX}${encodeAsciiBase64Url(
      `${baseCompact}|${overlayToken}|${ribbonCfgToken}`
    )}`;
  }
  if (overlayToken) {
    return `${RECIPE_FORMAT_PREFIX}${encodeAsciiBase64Url(
      `${baseCompact}|${overlayToken}`
    )}`;
  }

  return `${RECIPE_FORMAT_PREFIX}${encodeAsciiBase64Url(baseCompact)}`;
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
  if ((parts.length < 7 || parts.length > 9) || parts[0] !== '1') {
    return { ok: false, error: '配方資料欄位不完整' };
  }

  const [
    ,
    tplCode,
    palCode,
    seedRaw,
    seedSrcRaw,
    borderRaw,
    itemsRaw,
    overlayRaw,
    ribbonCfgRaw,
  ] = parts;
  const templateId = CODE_TO_TEMPLATE[tplCode];
  const activePaletteStyleId = CODE_TO_PALETTE[palCode];
  const supportSeedHex = parseHex6(seedRaw);

  if (!templateId || !activePaletteStyleId || !supportSeedHex) {
    return { ok: false, error: '配方風格或基準色無效' };
  }

  const supportSeedSource: 'extracted' | 'custom' =
    seedSrcRaw === 'c' ? 'custom' : 'extracted';

  // 以範本預設邊框（或三層絲帶結構）為骨架，安全套回各區段顏色與緞帶花色
  const baseDesign = createTemplateDesign(templateId);
  const decodedRibbonConfig =
    templateId === 'ribbon_ita'
      ? decodeRibbonBorderConfig(ribbonCfgRaw)
      : undefined;
  const skeletonSegments =
    templateId === 'ribbon_ita' && decodedRibbonConfig
      ? buildRibbonBorderSegments(decodedRibbonConfig)
      : baseDesign.borderSegments;
  const borderTokens = borderRaw ? borderRaw.split(',') : [];
  const borderSegments = skeletonSegments.map((seg, idx) => {
    const { hex, pattern } = parseHexWithPattern(borderTokens[idx]);
    return {
      ...seg,
      ...(hex ? { color: hex } : {}),
      ...(pattern && pattern !== 'solid' ? { pattern } : {}),
    };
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
      const primaryParsed = parseHexWithPattern(fields[5]);
      if (
        !Number.isFinite(xNum) ||
        !Number.isFinite(yNum) ||
        !Number.isFinite(scalePct) ||
        !Number.isFinite(rotNum) ||
        !primaryParsed.hex
      ) {
        continue;
      }

      const seq = usedCount + 1;
      perTypeCount.set(typeId, seq);
      const pos = clampDecorPosition(xNum, yNum);
      const scale = isPathBrushType(typeId)
        ? clampPathBrushScale(scalePct / 100)
        : clampDecorScale(scalePct / 100);
      const rotation = normalizeRotation(rotNum);
      const accentParsed = parseHexWithPattern(fields[6]);
      const accentColor = accentParsed.hex ?? undefined;
      const flipX = fields[7] === 'f' && !def.disableFlip;

      let customText: string | undefined;
      let textFontStyle: CustomTextFontId | undefined;
      let curvePath: import('@/types/canvas').DecorCurvePath | undefined;
      if (typeId === 'sticker_custom_text') {
        const rawTextField = fields[8] ?? '';
        const colonIdx = rawTextField.indexOf(':');
        if (colonIdx > 0) {
          const fontCode = rawTextField.slice(0, colonIdx);
          const encodedText = rawTextField.slice(colonIdx + 1);
          textFontStyle = CODE_TO_TEXT_FONT[fontCode] ?? DEFAULT_CUSTOM_TEXT_FONT;
          try {
            customText = sanitizeCustomStickerText(decodeURIComponent(encodedText));
          } catch {
            customText = sanitizeCustomStickerText(encodedText);
          }
        } else {
          textFontStyle = DEFAULT_CUSTOM_TEXT_FONT;
          customText = sanitizeCustomStickerText(undefined);
        }
      } else if (isPathBrushType(typeId)) {
        const rawCurve = (fields[8] ?? '').split('~').map(Number);
        curvePath =
          rawCurve.length === 6
            ? sanitizeDecorCurvePath(
                {
                  sx: rawCurve[0],
                  sy: rawCurve[1],
                  cx: rawCurve[2],
                  cy: rawCurve[3],
                  ex: rawCurve[4],
                  ey: rawCurve[5],
                },
                typeId
              )
            : sanitizeDecorCurvePath(undefined, typeId);
      }

      decorItems.push({
        instanceId: `${typeId}-${seq}`,
        typeId,
        label: `${def.name} #${seq}`,
        x: pos.x,
        y: pos.y,
        scale,
        rotation,
        ...(flipX ? { flipX: true } : {}),
        color: primaryParsed.hex,
        ...(accentColor ? { accentColor } : {}),
        ...(primaryParsed.pattern && primaryParsed.pattern !== 'solid'
          ? { pattern: primaryParsed.pattern }
          : {}),
        ...(accentParsed.pattern && accentParsed.pattern !== 'solid'
          ? { accentPattern: accentParsed.pattern }
          : {}),
        ...(customText ? { customText } : {}),
        ...(textFontStyle ? { textFontStyle } : {}),
        ...(curvePath ? { curvePath } : {}),
      });
    }
  }

  // 選用第 8 欄：還原內建透明片預設（向後相容舊版 7 欄連結）
  let builtinOverlay: SharedBuiltinOverlayPayload | null = null;
  if (overlayRaw) {
    const [oCode, opStr, tintStr, strStr] = overlayRaw.split(',');
    const presetId = CODE_TO_OVERLAY_PRESET[oCode];
    if (presetId) {
      const opNum = Number(opStr);
      const strNum = Number(strStr);
      builtinOverlay = {
        presetId,
        opacity: Number.isFinite(opNum) ? clampOverlayOpacity(opNum / 100) : 1,
        tintColor: parseHex6(tintStr) ?? null,
        tintStrength: Number.isFinite(strNum)
          ? clampTintStrength(strNum / 100)
          : 0.78,
      };
    }
  }

  return {
    ok: true,
    recipe: {
      design: {
        templateId,
        borderSegments,
        decorItems,
        ...(decodedRibbonConfig ? { ribbonBorderConfig: decodedRibbonConfig } : {}),
      },
      supportSeedHex,
      supportSeedSource,
      activePaletteStyleId,
      ...(builtinOverlay ? { builtinOverlay } : {}),
    },
  };
}

/** 將分享連結還原之內建透明片載荷轉為完整 CustomOverlayState */
export function hydrateSharedBuiltinOverlay(
  shared: SharedBuiltinOverlayPayload | null | undefined
): CustomOverlayState | null {
  if (!shared || !isBuiltinOverlayPresetId(shared.presetId)) return null;
  return createBuiltinOverlayState(shared.presetId, {
    opacity: shared.opacity,
    tintColor: shared.tintColor,
    tintStrength: shared.tintStrength,
  });
}

/** 組合完整可分享之配方網址（保留原頁路徑，清除舊查詢參數後寫入 ?r=...，選配附帶 &lang=...） */
export function buildRecipeShareUrl(
  baseUrl: string,
  payload: SharedRecipePayload,
  locale?: Locale
): string {
  const param = encodeRecipeToParam(payload);
  try {
    const url = new URL(baseUrl);
    url.search = '';
    url.hash = '';
    url.searchParams.set(RECIPE_QUERY_PARAM, param);
    if (locale && locale !== 'zh-TW') {
      url.searchParams.set(LANG_QUERY_PARAM, locale);
    }
    return url.toString();
  } catch {
    const cleanBase = baseUrl.split('?')[0].split('#')[0];
    const langSuffix =
      locale && locale !== 'zh-TW' ? `&${LANG_QUERY_PARAM}=${locale}` : '';
    return `${cleanBase}?${RECIPE_QUERY_PARAM}=${param}${langSuffix}`;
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
