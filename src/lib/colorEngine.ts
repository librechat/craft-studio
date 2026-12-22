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
];

function clampNumber(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function normalizeHue(hue: number): number {
  return ((hue % 360) + 360) % 360;
}

function isYellowishHue(hue: number): boolean {
  const h = normalizeHue(hue);
  return h >= 68 && h <= 118;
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

  // 以 OKLCH 保持明度與色相，只收斂彩度至合法 sRGB 色域，再保險夾緊 RGB 浮點誤差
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
 * 以 CIEDE2000 感知色差比對最相近之台灣手作材料色名與採購大類（供 M4/M5 清單使用）
 */
export function classifyMaterialColor(hex: string): {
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
    family: bestAnchor.family,
    name: bestAnchor.name,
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

/** 風格 1｜王道舞台風：高辨識度應援色（收斂螢光刺眼）＋暖白／深海軍藍平衡重心＋鄰近色或香檳金點綴 */
function buildIdolStagePalette(
  inputHex: string,
  inputL: number,
  inputC: number,
  inputH: number | undefined,
  isAchromaticInput: boolean
): ColorPalette {
  if (isAchromaticInput || inputH === undefined) {
    // 純黑／純白／中性灰專用舞台優雅降級方案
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
          accent: buildPaletteSwatch('accent', 10, '點綴 10%｜香檳金輔料', 0.80, 0.105, 86),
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
          secondary: buildPaletteSwatch('secondary', 30, '配色 30%｜深海軍藍', 0.30, 0.075, 262),
          accent: buildPaletteSwatch('accent', 10, '點綴 10%｜香檳金輔料', 0.80, 0.11, 86),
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
        secondary: buildPaletteSwatch('secondary', 30, '配色 30%｜深海軍藍', 0.30, 0.072, 262),
        accent: buildPaletteSwatch('accent', 10, '點綴 10%｜香檳金輔料', 0.80, 0.11, 86),
      },
    };
  }

  const yellow = isYellowishHue(inputH);
  // 60% 主色：保持偶像應援色清晰辨識度，同時抑制過刺眼的螢光彩度
  const primaryL = yellow
    ? clampNumber(inputL, 0.76, 0.86)
    : clampNumber(inputL, 0.54, 0.72);
  const primaryC = clampNumber(inputC, 0.115, 0.195);

  // 30% 配色：淺亮應援色配深海軍藍穩重心；其餘配暖白提亮畫面
  const useNavyAnchor = primaryL >= 0.74;
  const secondary = useNavyAnchor
    ? buildPaletteSwatch('secondary', 30, '配色 30%｜深海軍藍重心', 0.30, 0.068, 262)
    : buildPaletteSwatch('secondary', 30, '配色 30%｜暖珍珠白平衡', 0.965, 0.013, 82);

  // 10% 點綴：主色已偏黃／金時改用鄰近暖橘珊瑚色避免撞色，其餘配香檳金
  const isNearGold = inputH >= 65 && inputH <= 108;
  const accent = isNearGold
    ? buildPaletteSwatch(
        'accent',
        10,
        '點綴 10%｜鄰近暖光點綴',
        0.67,
        0.145,
        normalizeHue(inputH - 42)
      )
    : buildPaletteSwatch('accent', 10, '點綴 10%｜香檳金輔料', 0.81, 0.105, 86);

  return {
    styleId: 'idol_stage',
    name: '王道舞台風',
    tagline: useNavyAnchor
      ? '清晰應援主色 × 深海軍藍穩重心 × 鄰近暖光點綴'
      : '高辨識應援主色 × 暖白平衡重心 × 香檳金點綴',
    inputHex,
    isAchromaticInput: false,
    swatches: {
      primary: buildPaletteSwatch('primary', 60, '主色 60%｜應援舞台色', primaryL, primaryC, inputH),
      secondary,
      accent,
    },
  };
}

/** 風格 2｜日系溫柔莫蘭迪風：大幅降飽和拉高明度粉霧主色＋奶油米白＋深一階同色系緞帶點綴 */
function buildMorandiSoftPalette(
  inputHex: string,
  _inputL: number,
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
        accent: buildPaletteSwatch('accent', 10, '點綴 10%｜焦糖可可緞帶', 0.50, 0.045, 55),
      },
    };
  }

  const yellow = isYellowishHue(inputH);
  // 60% 主色：柔霧高明度低彩度
  const primaryL = yellow ? 0.86 : 0.80;
  const primaryC = clampNumber(inputC * 0.42, 0.048, 0.082);

  // 30% 配色：奶油米白
  const secondaryL = 0.96;
  const secondaryC = 0.014;
  const secondaryH = 84;

  // 10% 點綴：深一階同色系低飽和緞帶色
  const accentL = yellow ? 0.58 : 0.52;
  const accentC = clampNumber(inputC * 0.58, 0.065, 0.115);
  const accentH = normalizeHue(inputH + 6);

  return {
    styleId: 'morandi_soft',
    name: '日系溫柔莫蘭迪風',
    tagline: '低飽和粉霧主色 × 奶油米白 × 深一階同色系緞帶',
    inputHex,
    isAchromaticInput: false,
    swatches: {
      primary: buildPaletteSwatch('primary', 60, '主色 60%｜粉霧莫蘭迪', primaryL, primaryC, inputH),
      secondary: buildPaletteSwatch('secondary', 30, '配色 30%｜奶油米白', secondaryL, secondaryC, secondaryH),
      accent: buildPaletteSwatch('accent', 10, '點綴 10%｜深階同色緞帶', accentL, accentC, accentH),
    },
  };
}

/** 風格 3｜暗黑學院風：炭黑深色基底＋應援色高對比配色＋純白蕾絲／銀色金屬點綴 */
function buildDarkAcademyPalette(
  inputHex: string,
  inputL: number,
  inputC: number,
  inputH: number | undefined,
  isAchromaticInput: boolean
): ColorPalette {
  if (isAchromaticInput || inputH === undefined) {
    // 若輸入接近純白，30% 給冷白對比＋10% 給金屬亮銀；否則 30% 給霧銀＋10% 給純白蕾絲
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
          ? buildPaletteSwatch('secondary', 30, '配色 30%｜冷白學院對比', 0.90, 0.01, 255)
          : buildPaletteSwatch('secondary', 30, '配色 30%｜霧銀絲絨對比', 0.66, 0.016, 260),
        accent: isLightNeutral
          ? buildPaletteSwatch('accent', 10, '點綴 10%｜冷銀金屬件', 0.76, 0.014, 250)
          : buildPaletteSwatch('accent', 10, '點綴 10%｜純白蕾絲／銀飾', 0.97, 0.004, 255),
      },
    };
  }

  const yellow = isYellowishHue(inputH);
  // 60% 主色：微帶應援色相的炭黑基底（沉穩高級且與應援色呼應）
  const primaryL = 0.22;
  const primaryC = 0.022;

  // 30% 配色：應援色作為高對比亮點
  const secondaryL = yellow
    ? clampNumber(inputL, 0.76, 0.84)
    : clampNumber(inputL, 0.58, 0.72);
  const secondaryC = clampNumber(inputC, 0.125, 0.205);

  // 10% 點綴：純白蕾絲或冷銀金屬（若 30% 應援色本就偏亮則改用冷銀灰拉開層次）
  const accent =
    secondaryL >= 0.76
      ? buildPaletteSwatch('accent', 10, '點綴 10%｜冷銀金屬飾件', 0.86, 0.01, 255)
      : buildPaletteSwatch('accent', 10, '點綴 10%｜純白蕾絲／銀飾', 0.97, 0.005, 255);

  return {
    styleId: 'dark_academy',
    name: '暗黑學院風',
    tagline: '微調炭黑基底 × 高對比應援色 × 純白蕾絲銀飾',
    inputHex,
    isAchromaticInput: false,
    swatches: {
      primary: buildPaletteSwatch('primary', 60, '主色 60%｜炭黑深色底', primaryL, primaryC, inputH),
      secondary: buildPaletteSwatch(
        'secondary',
        30,
        '配色 30%｜應援高對比色',
        secondaryL,
        secondaryC,
        inputH
      ),
      accent,
    },
  };
}

/**
 * OKLCH 應援配色引擎主入口：
 * 輸入單一應援主色 Hex，在 OKLCH 空間依 60:30:10 比例自動生成 3 套配色方案。
 */
export function generateSupportPalettes(inputHex: string): Record<PaletteStyleId, ColorPalette> {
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
  };
}

export function generateSupportPaletteList(inputHex: string): ColorPalette[] {
  const map = generateSupportPalettes(inputHex);
  return PALETTE_STYLE_ORDER.map((id) => map[id]);
}
