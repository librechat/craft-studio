import {
  clampChroma,
  clampRgb,
  converter,
  differenceCiede2000,
  formatHex,
  parse,
  type Oklch,
} from 'culori';
import {
  MATERIAL_COLOR_ANCHORS,
  type MaterialColorAnchor,
} from '@/data/colorFamilies';
import {
  DEFAULT_LOCALE,
  getLocalizedMaterialAnchorName,
  type Locale,
} from '@/i18n';
import { getContrastingTextHex } from '@/lib/colorExtractor';
import type {
  ColorPalette,
  ColorRole,
  MaterialColorFamily,
  OklchTuple,
  PaletteStyleId,
  PaletteSwatch,
} from '@/types/color';

const toOklch = converter('oklch');
const ciede2000 = differenceCiede2000();

/** 低於此彩度視為無彩色（純黑／純白／中性灰，或 h === undefined） */
const ACHROMATIC_CHROMA_THRESHOLD = 0.015;

export const PALETTE_STYLE_ORDER: PaletteStyleId[] = [
  'idol_stage',
  'morandi_soft',
  'dark_academy',
  'y2k_sweet_cool',
  'macaron_duo',
];

function clampNumber(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function normalizeHue(hue: number): number {
  return ((hue % 360) + 360) % 360;
}

/** 計算由 fromHue 走向 targetHue 的最短角度差（-180..180） */
function shortestHueDelta(fromHue: number, targetHue: number): number {
  let delta = (normalizeHue(targetHue) - normalizeHue(fromHue) + 540) % 360 - 180;
  if (delta === -180) delta = 180;
  return delta;
}

function isYellowishHue(hue: number): boolean {
  const h = normalizeHue(hue);
  return h >= 68 && h <= 118;
}

function isCoolHue(hue: number): boolean {
  const h = normalizeHue(hue);
  return h >= 185 && h <= 315;
}

/**
 * Milestone 8 必做打磨 #1：OKLCH 明度色相偏轉（Hue Shifting）。
 * 模擬真實光影色彩心理：調亮（deltaL > 0）微微向暖光（~92° 暖金）偏轉；
 * 調暗（deltaL < 0）微微向冷影（~268° 靛藍紫）偏轉，消除同色相漸層的呆板塑膠感。
 */
export function shiftHueForLightness(
  hue: number,
  deltaL: number,
  maxShiftDeg = 13
): number {
  if (!Number.isFinite(deltaL) || Math.abs(deltaL) < 0.01) {
    return normalizeHue(hue);
  }
  const targetAnchor = deltaL > 0 ? 92 : 268;
  const distToAnchor = shortestHueDelta(hue, targetAnchor);
  const strength = clampNumber(Math.abs(deltaL) * 0.45, 0, 1);
  const shift = clampNumber(
    distToAnchor * strength * 0.28,
    -maxShiftDeg,
    maxShiftDeg
  );
  return normalizeHue(hue + shift);
}

/**
 * Milestone 8 必做打磨 #2：暗黃／黃綠泥巴色防呆（Muddy Yellow Trap Guard）。
 * 當黃色或黃綠（72°..118°）被壓暗至 L < 0.66 時，直接降明度在 sRGB 中容易變成髒橄欖褐；
 * 自動將偏暖黃引導至焦糖琥珀（~58°）、偏黃綠引導至高級森綠（~138°）。
 */
export function guardMuddyYellowHue(hue: number, targetL: number): number {
  const h = normalizeHue(hue);
  if (targetL >= 0.66 || h < 72 || h > 118) {
    return h;
  }
  const depth = clampNumber((0.66 - targetL) / 0.22, 0.25, 1);
  if (h <= 98) {
    // 暖黃／檸檬黃壓暗 → 往暖焦糖琥珀（56°）偏轉
    const delta = shortestHueDelta(h, 56);
    return normalizeHue(h + delta * 0.62 * depth);
  }
  // 黃綠壓暗 → 往清透森綠（140°）偏轉
  const delta = shortestHueDelta(h, 140);
  return normalizeHue(h + delta * 0.58 * depth);
}

/** 驗證並正規化輸入色碼為 #RRGGBB（異常輸入退回預設櫻花粉） */
export function normalizeInputHex(input: string, fallback = '#E87996'): string {
  const parsed = parse(input.trim());
  if (!parsed) return fallback;
  const clamped = clampRgb(parsed);
  return (formatHex(clamped) ?? fallback).toUpperCase();
}

/**
 * 將目標 OKLCH 數值經由 `clampChroma(..., 'oklch', 'rgb')` 安全裁切至 sRGB 色域並回傳 Hex 與實際 OKLCH。
 * 妥善處理無彩色（c 接近 0 時 h 設為 undefined，絕不輸出 NaN）。
 */
export function oklchToGamutSafeColor(
  l: number,
  c: number,
  h: number | undefined
): { hex: string; oklch: OklchTuple } {
  const safeL = clampNumber(Number.isFinite(l) ? l : 0.6, 0.04, 0.99);
  const safeC = clampNumber(Number.isFinite(c) ? c : 0, 0, 0.37);
  const safeH =
    safeC < 0.001 || h === undefined || !Number.isFinite(h)
      ? undefined
      : normalizeHue(h);

  const raw: Oklch = {
    mode: 'oklch',
    l: safeL,
    c: safeC,
    h: safeH,
  };

  const gamutMapped = clampChroma(raw, 'oklch', 'rgb');
  const hex = (formatHex(clampRgb(gamutMapped)) ?? '#808080').toUpperCase();
  const verified = toOklch(hex);

  const finalC = verified?.c ?? 0;
  const finalH =
    finalC < 0.002 || verified?.h === undefined || !Number.isFinite(verified.h)
      ? undefined
      : Number(normalizeHue(verified.h).toFixed(2));

  return {
    hex,
    oklch: {
      l: Number((verified?.l ?? safeL).toFixed(4)),
      c: Number(finalC.toFixed(4)),
      h: finalH,
    },
  };
}

/**
 * 以 CIEDE2000 感知色差比對最相近之手作材料色名與採購大類（支援 4 語系，供 M4/M5/M11 清單使用）
 */
export function classifyMaterialColor(
  hex: string,
  locale: Locale = DEFAULT_LOCALE
): {
  id: string;
  family: MaterialColorFamily;
  name: string;
  deltaE: number;
} {
  const safeHex = normalizeInputHex(hex);
  let bestAnchor: MaterialColorAnchor = MATERIAL_COLOR_ANCHORS[0];
  let bestDelta = Number.POSITIVE_INFINITY;

  for (const anchor of MATERIAL_COLOR_ANCHORS) {
    const d = ciede2000(safeHex, anchor.hex);
    if (d < bestDelta) {
      bestDelta = d;
      bestAnchor = anchor;
    }
  }

  return {
    id: bestAnchor.id,
    family: bestAnchor.family,
    name: getLocalizedMaterialAnchorName(bestAnchor.id, locale, bestAnchor.name),
    deltaE: Number(bestDelta.toFixed(2)),
  };
}

/** 計算兩色間的 CIEDE2000 感知色差 */
export function getCiede2000Distance(hexA: string, hexB: string): number {
  return ciede2000(normalizeInputHex(hexA), normalizeInputHex(hexB));
}

function buildPaletteSwatch(
  role: ColorRole,
  ratio: 60 | 30 | 10,
  label: string,
  l: number,
  c: number,
  h: number | undefined
): PaletteSwatch {
  const { hex, oklch } = oklchToGamutSafeColor(l, c, h);
  const material = classifyMaterialColor(hex);
  return {
    role,
    ratio,
    label,
    hex,
    oklch,
    materialFamily: material.family,
    materialColorName: material.name,
    recommendedTextHex: getContrastingTextHex(hex),
  };
}

/**
 * Milestone 8 必做打磨 #3：色票間最小感知對比度防呆（Contrast Guard）。
 * 若新生成的配色／點綴色與既有角色色差過近（實體緞帶與蝴蝶結會糊成一團），自動依明度方向微調拉開清晰層次。
 */
function buildContrastedSwatch(
  role: ColorRole,
  ratio: 60 | 30 | 10,
  label: string,
  l: number,
  c: number,
  h: number | undefined,
  existingHexes: string[],
  minDeltaE = 14
): PaletteSwatch {
  let candidate = buildPaletteSwatch(role, ratio, label, l, c, h);
  const minDist = () =>
    existingHexes.reduce(
      (best, ex) => Math.min(best, getCiede2000Distance(candidate.hex, ex)),
      Number.POSITIVE_INFINITY
    );

  if (existingHexes.length === 0 || minDist() >= minDeltaE) {
    return candidate;
  }

  // 優先嘗試往拉開明度的方向微調（亮色再亮或轉深，深色再深或轉亮）
  const adjustments = [
    { dl: 0.14, dc: -0.015 },
    { dl: -0.16, dc: 0.01 },
    { dl: 0.24, dc: -0.03 },
    { dl: -0.26, dc: 0.015 },
  ];

  let bestCandidate = candidate;
  let bestDist = minDist();

  for (const adj of adjustments) {
    const nextL = clampNumber(l + adj.dl, 0.18, 0.96);
    const nextC = clampNumber(c + adj.dc, 0.008, 0.22);
    const nextH =
      h !== undefined
        ? guardMuddyYellowHue(shiftHueForLightness(h, adj.dl), nextL)
        : undefined;
    const trial = buildPaletteSwatch(role, ratio, label, nextL, nextC, nextH);
    const d = existingHexes.reduce(
      (acc, ex) => Math.min(acc, getCiede2000Distance(trial.hex, ex)),
      Number.POSITIVE_INFINITY
    );
    if (d > bestDist) {
      bestDist = d;
      bestCandidate = trial;
    }
    if (d >= minDeltaE) {
      return trial;
    }
  }

  candidate = bestCandidate;
  return candidate;
}

/** 由三個具體 Hex 快速組裝標準 60:30:10 ColorPalette（供 Color Hunt 策展庫與使用者「自訂配方」共用） */
export function buildColorPaletteFromHexes(options: {
  curatedId?: string;
  isCustomRecipe?: boolean;
  styleId: PaletteStyleId;
  name: string;
  tagline: string;
  primaryHex: string;
  secondaryHex: string;
  accentHex: string;
  inputHex?: string;
}): ColorPalette {
  const toSwatch = (
    role: ColorRole,
    ratio: 60 | 30 | 10,
    label: string,
    rawHex: string
  ): PaletteSwatch => {
    const hex = normalizeInputHex(rawHex);
    const parsed = toOklch(hex);
    const c = parsed?.c ?? 0;
    const h =
      c < 0.002 || parsed?.h === undefined || !Number.isFinite(parsed.h)
        ? undefined
        : Number(normalizeHue(parsed.h).toFixed(2));
    const material = classifyMaterialColor(hex);
    return {
      role,
      ratio,
      label,
      hex,
      oklch: {
        l: Number((parsed?.l ?? 0.6).toFixed(4)),
        c: Number(c.toFixed(4)),
        h,
      },
      materialFamily: material.family,
      materialColorName: material.name,
      recommendedTextHex: getContrastingTextHex(hex),
    };
  };

  const safeInput = normalizeInputHex(options.inputHex ?? options.primaryHex);
  const parsedInput = toOklch(safeInput);
  const isAchromaticInput =
    parsedInput?.h === undefined ||
    !Number.isFinite(parsedInput.h) ||
    (parsedInput?.c ?? 0) < ACHROMATIC_CHROMA_THRESHOLD;

  const prefix = options.isCustomRecipe ? '自訂' : '策展';

  return {
    styleId: options.styleId,
    ...(options.curatedId ? { curatedId: options.curatedId } : {}),
    ...(options.isCustomRecipe ? { isCustomRecipe: true } : {}),
    name: options.name,
    tagline: options.tagline,
    inputHex: safeInput,
    isAchromaticInput,
    swatches: {
      primary: toSwatch('primary', 60, `主色 60%｜${prefix}主調`, options.primaryHex),
      secondary: toSwatch('secondary', 30, `配色 30%｜${prefix}搭配`, options.secondaryHex),
      accent: toSwatch('accent', 10, `點綴 10%｜${prefix}亮點`, options.accentHex),
    },
  };
}

/** 風格 1｜王道舞台風：高辨識度應援色（收斂螢光）＋ 依冷暖動態平衡重心 ＋ 香檳金／極光鄰近點綴 */
function buildIdolStagePalette(
  inputHex: string,
  inputL: number,
  inputC: number,
  inputH: number | undefined,
  isAchromaticInput: boolean
): ColorPalette {
  if (isAchromaticInput || inputH === undefined) {
    if (inputL < 0.35) {
      return {
        styleId: 'idol_stage',
        name: '王道舞台風',
        tagline: '絲絨黑舞台底色 × 暖珍珠白 × 香檳金星光點綴',
        inputHex,
        isAchromaticInput: true,
        swatches: {
          primary: buildPaletteSwatch('primary', 60, '主色 60%｜舞台絲絨黑', 0.24, 0.012, 265),
          secondary: buildPaletteSwatch('secondary', 30, '配色 30%｜暖珍珠白', 0.96, 0.012, 78),
          accent: buildPaletteSwatch('accent', 10, '點綴 10%｜香檳金輔料', 0.8, 0.105, 86),
        },
      };
    }
    if (inputL > 0.82) {
      return {
        styleId: 'idol_stage',
        name: '王道舞台風',
        tagline: '星光珍珠白 × 深海軍藍平衡重心 × 香檳金點綴',
        inputHex,
        isAchromaticInput: true,
        swatches: {
          primary: buildPaletteSwatch('primary', 60, '主色 60%｜星光珍珠白', 0.96, 0.01, 78),
          secondary: buildPaletteSwatch('secondary', 30, '配色 30%｜深海軍藍', 0.3, 0.075, 262),
          accent: buildPaletteSwatch('accent', 10, '點綴 10%｜香檳金輔料', 0.8, 0.11, 86),
        },
      };
    }
    return {
      styleId: 'idol_stage',
      name: '王道舞台風',
      tagline: '質感銀霜灰 × 深海軍藍穩重心 × 香檳金點綴',
      inputHex,
      isAchromaticInput: true,
      swatches: {
        primary: buildPaletteSwatch(
          'primary',
          60,
          '主色 60%｜銀霜應援灰',
          clampNumber(inputL, 0.56, 0.72),
          0.014,
          255
        ),
        secondary: buildPaletteSwatch('secondary', 30, '配色 30%｜深海軍藍', 0.3, 0.072, 262),
        accent: buildPaletteSwatch('accent', 10, '點綴 10%｜香檳金輔料', 0.8, 0.11, 86),
      },
    };
  }

  const yellow = isYellowishHue(inputH);
  const cool = isCoolHue(inputH);

  // 60% 主色：保持清晰應援辨識度，同時抑制過刺眼螢光彩度
  const primaryL = yellow
    ? clampNumber(inputL, 0.77, 0.86)
    : clampNumber(inputL, 0.54, 0.72);
  const primaryC = clampNumber(inputC, 0.12, 0.195);
  const primaryH = guardMuddyYellowHue(inputH, primaryL);
  const primary = buildPaletteSwatch(
    'primary',
    60,
    '主色 60%｜應援舞台色',
    primaryL,
    primaryC,
    primaryH
  );

  // 30% 配色：依主色明度與冷暖動態決定平衡重心（冷色調搭星光冷白／午夜藍；暖色調搭暖珍珠白／深海軍藍）
  const useDarkAnchor = primaryL >= 0.74;
  const secondary = useDarkAnchor
    ? buildContrastedSwatch(
        'secondary',
        30,
        '配色 30%｜深海軍藍重心',
        0.29,
        0.074,
        cool ? normalizeHue(inputH + 14) : 262,
        [primary.hex],
        18
      )
    : cool
      ? buildContrastedSwatch(
          'secondary',
          30,
          '配色 30%｜星光冷白平衡',
          0.965,
          0.012,
          248,
          [primary.hex],
          18
        )
      : buildContrastedSwatch(
          'secondary',
          30,
          '配色 30%｜暖珍珠白平衡',
          0.965,
          0.014,
          82,
          [primary.hex],
          18
        );

  // 10% 點綴：黃／金主色搭珊瑚玫瑰暖光；藍紫冷色搭冷香檳金或極光鄰近色；粉紅暖色搭香檳金
  const isNearGold = inputH >= 64 && inputH <= 112;
  const accent = isNearGold
    ? buildContrastedSwatch(
        'accent',
        10,
        '點綴 10%｜珊瑚暖光點綴',
        0.65,
        0.155,
        normalizeHue(inputH - 48),
        [primary.hex, secondary.hex],
        16
      )
    : cool
      ? buildContrastedSwatch(
          'accent',
          10,
          '點綴 10%｜極光香檳星光',
          0.83,
          0.095,
          88,
          [primary.hex, secondary.hex],
          14
        )
      : buildContrastedSwatch(
          'accent',
          10,
          '點綴 10%｜香檳金輔料',
          0.81,
          0.105,
          86,
          [primary.hex, secondary.hex],
          14
        );

  return {
    styleId: 'idol_stage',
    name: '王道舞台風',
    tagline: useDarkAnchor
      ? '清晰應援主色 × 深海軍藍穩重心 × 暖光點綴'
      : cool
        ? '清澈應援主色 × 星光冷白平衡 × 香檳星光點綴'
        : '高辨識應援主色 × 暖珍珠白平衡 × 香檳金點綴',
    inputHex,
    isAchromaticInput: false,
    swatches: {
      primary,
      secondary,
      accent,
    },
  };
}

/** 風格 2｜日系溫柔莫蘭迪風：暖調色相微偏粉霧主色 ＋ 微染溫潤奶油米白 ＋ 冷影偏轉深階同色緞帶（含暗黃防髒修正） */
function buildMorandiSoftPalette(
  inputHex: string,
  inputL: number,
  inputC: number,
  inputH: number | undefined,
  isAchromaticInput: boolean
): ColorPalette {
  if (isAchromaticInput || inputH === undefined) {
    return {
      styleId: 'morandi_soft',
      name: '日系溫柔莫蘭迪風',
      tagline: '燕麥霧灰奶茶 × 奶油米白 × 深可可緞帶收邊',
      inputHex,
      isAchromaticInput: true,
      swatches: {
        primary: buildPaletteSwatch('primary', 60, '主色 60%｜燕麥霧奶調', 0.82, 0.018, 68),
        secondary: buildPaletteSwatch('secondary', 30, '配色 30%｜奶油米白', 0.96, 0.014, 84),
        accent: buildPaletteSwatch('accent', 10, '點綴 10%｜焦糖可可緞帶', 0.5, 0.045, 55),
      },
    };
  }

  const yellow = isYellowishHue(inputH);
  // 60% 主色：柔霧高明度低彩度，並隨明度拉高套用自然暖偏轉
  const primaryL = yellow ? 0.855 : 0.795;
  const primaryC = clampNumber(inputC * 0.42, 0.048, 0.084);
  const primaryH = shiftHueForLightness(inputH, primaryL - inputL, 8);
  const primary = buildPaletteSwatch(
    'primary',
    60,
    '主色 60%｜粉霧莫蘭迪',
    primaryL,
    primaryC,
    primaryH
  );

  // 30% 配色：奶油米白（維持在白／奶油色系，微微融合主色溫度更和諧）
  const secondaryH = normalizeHue(84 + shortestHueDelta(84, inputH) * 0.14);
  const secondary = buildContrastedSwatch(
    'secondary',
    30,
    '配色 30%｜奶油米白',
    0.962,
    0.013,
    secondaryH,
    [primary.hex],
    12
  );

  // 10% 點綴：深一階同色系低飽和緞帶（導入冷影 Hue Shifting ＋ 暗黃防髒轉焦糖琥珀）
  const accentL = yellow ? 0.56 : 0.49;
  const accentC = clampNumber(inputC * 0.58, 0.068, 0.115);
  const shiftedAccentH = shiftHueForLightness(inputH, accentL - primaryL, 12);
  const accentH = guardMuddyYellowHue(shiftedAccentH, accentL);
  const accent = buildContrastedSwatch(
    'accent',
    10,
    '點綴 10%｜深階同色緞帶',
    accentL,
    accentC,
    accentH,
    [primary.hex, secondary.hex],
    18
  );

  return {
    styleId: 'morandi_soft',
    name: '日系溫柔莫蘭迪風',
    tagline: '低飽和粉霧主色 × 奶油米白 × 偏轉深階同色緞帶',
    inputHex,
    isAchromaticInput: false,
    swatches: {
      primary,
      secondary,
      accent,
    },
  };
}

/** 風格 3｜暗黑學院風：冷影偏轉炭黑基底 ＋ 高對比應援配色 ＋ 依冷暖搭配純白蕾絲／冷銀／復古金飾 */
function buildDarkAcademyPalette(
  inputHex: string,
  inputL: number,
  inputC: number,
  inputH: number | undefined,
  isAchromaticInput: boolean
): ColorPalette {
  if (isAchromaticInput || inputH === undefined) {
    const isLightNeutral = inputL > 0.78;
    return {
      styleId: 'dark_academy',
      name: '暗黑學院風',
      tagline: '暗夜炭黑基底 × 銀白高對比層次 × 金屬蕾絲點綴',
      inputHex,
      isAchromaticInput: true,
      swatches: {
        primary: buildPaletteSwatch('primary', 60, '主色 60%｜暗夜炭黑底', 0.21, 0.01, 265),
        secondary: isLightNeutral
          ? buildPaletteSwatch('secondary', 30, '配色 30%｜冷白學院對比', 0.9, 0.01, 255)
          : buildPaletteSwatch('secondary', 30, '配色 30%｜霧銀絲絨對比', 0.66, 0.016, 260),
        accent: isLightNeutral
          ? buildPaletteSwatch('accent', 10, '點綴 10%｜冷銀金屬件', 0.76, 0.014, 250)
          : buildPaletteSwatch('accent', 10, '點綴 10%｜純白蕾絲／銀飾', 0.97, 0.004, 255),
      },
    };
  }

  const yellow = isYellowishHue(inputH);
  // 60% 主色：微帶應援冷影色相的炭黑基底（Hue Shifting 往冷靛方向微收，比純死黑更有質感）
  const primaryL = 0.22;
  const primaryC = 0.024;
  const primaryH = shiftHueForLightness(inputH, primaryL - inputL, 14);
  const primary = buildPaletteSwatch(
    'primary',
    60,
    '主色 60%｜炭黑深色底',
    primaryL,
    primaryC,
    primaryH
  );

  // 30% 配色：應援色作為高對比視覺重心
  const secondaryL = yellow
    ? clampNumber(inputL, 0.77, 0.85)
    : clampNumber(inputL, 0.58, 0.72);
  const secondaryC = clampNumber(inputC, 0.13, 0.205);
  const secondaryH = guardMuddyYellowHue(inputH, secondaryL);
  const secondary = buildContrastedSwatch(
    'secondary',
    30,
    '配色 30%｜應援高對比色',
    secondaryL,
    secondaryC,
    secondaryH,
    [primary.hex],
    22
  );

  // 10% 點綴：亮色配冷銀灰，深中色配純白蕾絲／銀飾
  const accent =
    secondary.oklch.l >= 0.76
      ? buildContrastedSwatch(
          'accent',
          10,
          '點綴 10%｜冷銀金屬飾件',
          0.86,
          0.012,
          255,
          [primary.hex, secondary.hex],
          14
        )
      : buildContrastedSwatch(
          'accent',
          10,
          '點綴 10%｜純白蕾絲／銀飾',
          0.97,
          0.005,
          255,
          [primary.hex, secondary.hex],
          16
        );

  return {
    styleId: 'dark_academy',
    name: '暗黑學院風',
    tagline: '冷影炭黑基底 × 高對比應援色 × 純白蕾絲銀飾',
    inputHex,
    isAchromaticInput: false,
    swatches: {
      primary,
      secondary,
      accent,
    },
  };
}

/**
 * 風格 4｜甜酷撞色 Y2K（Milestone 8 新增，基於 Matsuda 分裂互補高對比理論）：
 * 鮮明甜酷主色 60% × 分裂互補撞色（H ± 148°）30% × 液態銀／暗黑金屬收邊 10%
 */
function buildY2kSweetCoolPalette(
  inputHex: string,
  inputL: number,
  inputC: number,
  inputH: number | undefined,
  isAchromaticInput: boolean
): ColorPalette {
  if (isAchromaticInput || inputH === undefined) {
    return {
      styleId: 'y2k_sweet_cool',
      name: '甜酷撞色 Y2K',
      tagline: '極致酷黑基底 × 電音芭比粉撞色 × 液態銀金屬件',
      inputHex,
      isAchromaticInput: true,
      swatches: {
        primary: buildPaletteSwatch('primary', 60, '主色 60%｜Y2K 酷黑', 0.23, 0.014, 275),
        secondary: buildPaletteSwatch('secondary', 30, '配色 30%｜電音甜粉撞色', 0.68, 0.205, 352),
        accent: buildPaletteSwatch('accent', 10, '點綴 10%｜液態未來銀', 0.91, 0.008, 250),
      },
    };
  }

  const yellow = isYellowishHue(inputH);
  // 60% 主色：鮮明有張力的 Y2K 甜酷主色（彩度高但仍鎖在耐看區間）
  const primaryL = yellow
    ? clampNumber(inputL, 0.8, 0.87)
    : clampNumber(inputL, 0.56, 0.72);
  const primaryC = clampNumber(Math.max(inputC * 1.12, 0.145), 0.145, 0.215);
  const primary = buildPaletteSwatch(
    'primary',
    60,
    '主色 60%｜Y2K 鮮明主色',
    primaryL,
    primaryC,
    inputH
  );

  // 30% 配色：Matsuda 分裂互補撞色（挑不會落入髒褐／土黃的那一側 ±148°）
  const splitA = normalizeHue(inputH + 148);
  const splitB = normalizeHue(inputH - 148);
  const isMurkyZone = (h: number) => h >= 55 && h <= 108;
  const chosenSplitH = isMurkyZone(splitA) && !isMurkyZone(splitB) ? splitB : splitA;
  const secondaryL = isYellowishHue(chosenSplitH)
    ? 0.84
    : primaryL > 0.68
      ? 0.58
      : 0.76;
  const secondaryC = clampNumber(primaryC * 0.92, 0.13, 0.195);
  const secondary = buildContrastedSwatch(
    'secondary',
    30,
    '配色 30%｜分裂互補撞色',
    secondaryL,
    secondaryC,
    guardMuddyYellowHue(chosenSplitH, secondaryL),
    [primary.hex],
    22
  );

  // 10% 點綴：液態未來銀（主色較深）或深炭酷黑（主／副色偏亮時壓住 Y2K 街頭重心）
  const avgL = (primary.oklch.l + secondary.oklch.l) * 0.5;
  const accent =
    avgL >= 0.67
      ? buildContrastedSwatch(
          'accent',
          10,
          '點綴 10%｜酷黑金屬框',
          0.21,
          0.016,
          270,
          [primary.hex, secondary.hex],
          24
        )
      : buildContrastedSwatch(
          'accent',
          10,
          '點綴 10%｜液態未來銀',
          0.92,
          0.008,
          250,
          [primary.hex, secondary.hex],
          20
        );

  return {
    styleId: 'y2k_sweet_cool',
    name: '甜酷撞色 Y2K',
    tagline: '高能量應援主色 × 分裂互補撞色 × 液態銀黑金屬',
    inputHex,
    isAchromaticInput: false,
    swatches: {
      primary,
      secondary,
      accent,
    },
  };
}

/**
 * 風格 5｜馬卡龍糖果雙色（Milestone 8 新增，基於小林重順 Pale/Light 鄰近糖果色調）：
 * 夢幻糖果主色 60% × 鄰近柔和跳色雙搭（H ± 56°）30% × 糖霜白／莓果收邊點綴 10%
 */
function buildMacaronDuoPalette(
  inputHex: string,
  inputL: number,
  inputC: number,
  inputH: number | undefined,
  isAchromaticInput: boolean
): ColorPalette {
  if (isAchromaticInput || inputH === undefined) {
    return {
      styleId: 'macaron_duo',
      name: '馬卡龍糖果雙色',
      tagline: '棉花糖粉櫻 × 蘇打奶藍雙色 × 糖霜珍珠點綴',
      inputHex,
      isAchromaticInput: true,
      swatches: {
        primary: buildPaletteSwatch('primary', 60, '主色 60%｜棉花糖粉櫻', 0.84, 0.095, 355),
        secondary: buildPaletteSwatch('secondary', 30, '配色 30%｜蘇打奶藍雙色', 0.85, 0.088, 228),
        accent: buildPaletteSwatch('accent', 10, '點綴 10%｜覆盆莓果收邊', 0.56, 0.135, 352),
      },
    };
  }

  const yellow = isYellowishHue(inputH);
  // 60% 主色：夢幻高明度馬卡龍粉彩（比莫蘭迪清甜鮮嫩、但絕不刺眼）
  const primaryL = yellow ? 0.885 : 0.835;
  const primaryC = clampNumber(Math.max(inputC * 0.66, 0.088), 0.085, 0.128);
  const primaryH = shiftHueForLightness(inputH, primaryL - inputL, 7);
  const primary = buildPaletteSwatch(
    'primary',
    60,
    '主色 60%｜糖果馬卡龍主色',
    primaryL,
    primaryC,
    primaryH
  );

  // 30% 配色：鄰近馬卡龍雙色（偏移 ±58° 創造「粉×紫／藍×薄荷／黃×蜜桃」雙色擠花感）
  const duoPlus = normalizeHue(inputH + 58);
  const duoMinus = normalizeHue(inputH - 58);
  // 避開偏黃綠（105°..132°）這種較難搭粉彩的區間，優先走粉藍／紫／桃／薄荷甜區
  const isAwkwardLime = (h: number) => h >= 104 && h <= 134;
  const duoH = isAwkwardLime(duoPlus) && !isAwkwardLime(duoMinus) ? duoMinus : duoPlus;
  const secondaryL = isYellowishHue(duoH) ? 0.89 : 0.845;
  const secondaryC = clampNumber(primaryC * 0.94, 0.082, 0.122);
  const secondary = buildContrastedSwatch(
    'secondary',
    30,
    '配色 30%｜馬卡龍鄰近雙色',
    secondaryL,
    secondaryC,
    duoH,
    [primary.hex],
    14
  );

  // 10% 點綴：深一階果醬糖心收邊（穩住高明度雙馬卡龍的立體焦點，含暗黃防髒保護）
  const accentL = 0.54;
  const accentC = clampNumber(primaryC * 1.25, 0.115, 0.16);
  const accentH = guardMuddyYellowHue(
    shiftHueForLightness(inputH, accentL - primaryL, 10),
    accentL
  );
  const accent = buildContrastedSwatch(
    'accent',
    10,
    '點綴 10%｜果醬糖心點綴',
    accentL,
    accentC,
    accentH,
    [primary.hex, secondary.hex],
    22
  );

  return {
    styleId: 'macaron_duo',
    name: '馬卡龍糖果雙色',
    tagline: '清甜粉彩主色 × 鄰近馬卡龍雙搭 × 果醬糖心收邊',
    inputHex,
    isAchromaticInput: false,
    swatches: {
      primary,
      secondary,
      accent,
    },
  };
}

/**
 * OKLCH 應援配色引擎主入口（Milestone 8：升級 5 套風格 ＋ Hue Shifting ＋ 暗黃防髒 ＋ 最小對比防呆）：
 * 輸入單一應援主色 Hex，在 OKLCH 空間依 60:30:10 比例自動生成 5 套配色方案。
 */
export function generateSupportPalettes(
  inputHex: string
): Record<PaletteStyleId, ColorPalette> {
  const safeHex = normalizeInputHex(inputHex);
  const parsed = toOklch(safeHex);
  const inputL = parsed?.l ?? 0.65;
  const inputC = parsed?.c ?? 0;
  const rawH = parsed?.h;
  const isAchromaticInput =
    rawH === undefined || !Number.isFinite(rawH) || inputC < ACHROMATIC_CHROMA_THRESHOLD;
  const safeH = isAchromaticInput ? undefined : normalizeHue(rawH);

  return {
    idol_stage: buildIdolStagePalette(safeHex, inputL, inputC, safeH, isAchromaticInput),
    morandi_soft: buildMorandiSoftPalette(safeHex, inputL, inputC, safeH, isAchromaticInput),
    dark_academy: buildDarkAcademyPalette(safeHex, inputL, inputC, safeH, isAchromaticInput),
    y2k_sweet_cool: buildY2kSweetCoolPalette(safeHex, inputL, inputC, safeH, isAchromaticInput),
    macaron_duo: buildMacaronDuoPalette(safeHex, inputL, inputC, safeH, isAchromaticInput),
  };
}

export function generateSupportPaletteList(inputHex: string): ColorPalette[] {
  const map = generateSupportPalettes(inputHex);
  return PALETTE_STYLE_ORDER.map((id) => map[id]);
}
