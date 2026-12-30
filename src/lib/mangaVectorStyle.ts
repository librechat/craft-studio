/**
 * Milestone 6.5｜日系向量插畫／黑白漫畫線稿風格共用色彩與描邊計算模組
 *
 * 美術原則：
 * 1. 未上色狀態（#FFFFFF）下，所有邊框與配件均呈現「俐落黑邊 + 純白填充 + 細緻漫畫摺線」；
 * 2. 套用任何應援色或金屬色（金／銀／玫瑰金／黑／白）時，自動計算對比安全的內摺線、高光與賽璐璐陰影色，
 *    避免深黑填色吃掉線條細節，同時完全不使用 <feGaussianBlur> / <text> / <foreignObject>，確保 iOS Safari 匯出 100% 銳利。
 */

/** 統一漫畫墨線色（溫潤深炭黑，兼具黑白漫銳利度與插畫柔和質感） */
export const MANGA_INK = '#1F1A22';

/** 統一 Multiply 光影層暗紫色調 */
export const MANGA_SHADOW_FILL = '#2A1B2E';

/** 嚴格校驗 Hex 色碼，避免非預期字串進入 SVG 標記 */
export function sanitizeHex(hex: string, fallback = '#FFFFFF'): string {
  return /^#[0-9A-Fa-f]{6}$/.test(hex) ? hex.toUpperCase() : fallback;
}

/** 計算 sRGB 相對感知亮度（0..1） */
export function getHexLuminance(hex: string): number {
  const safe = sanitizeHex(hex, '#FFFFFF');
  const r = Number.parseInt(safe.slice(1, 3), 16) / 255;
  const g = Number.parseInt(safe.slice(3, 5), 16) / 255;
  const b = Number.parseInt(safe.slice(5, 7), 16) / 255;
  return 0.299 * r + 0.587 * g + 0.114 * b;
}

/** 簡易色彩明暗位移（用於同色系賽璐璐高光／暗部） */
export function shiftHexBrightness(hex: string, delta: number): string {
  const safe = sanitizeHex(hex, '#FFFFFF');
  const r = Math.max(0, Math.min(255, Number.parseInt(safe.slice(1, 3), 16) + delta));
  const g = Math.max(0, Math.min(255, Number.parseInt(safe.slice(3, 5), 16) + delta));
  const b = Math.max(0, Math.min(255, Number.parseInt(safe.slice(5, 7), 16) + delta));
  const toHex = (n: number) => n.toString(16).padStart(2, '0').toUpperCase();
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

/** 將底色與目標色做線性混合（t=0 全底色，t=1 全目標色） */
export function mixHex(baseHex: string, targetHex: string, t: number): string {
  const a = sanitizeHex(baseHex, '#FFFFFF');
  const b = sanitizeHex(targetHex, '#FFFFFF');
  const clamped = Math.max(0, Math.min(1, t));
  const ar = Number.parseInt(a.slice(1, 3), 16);
  const ag = Number.parseInt(a.slice(3, 5), 16);
  const ab = Number.parseInt(a.slice(5, 7), 16);
  const br = Number.parseInt(b.slice(1, 3), 16);
  const bg = Number.parseInt(b.slice(3, 5), 16);
  const bb = Number.parseInt(b.slice(5, 7), 16);
  const toHex = (n: number) => Math.round(n).toString(16).padStart(2, '0').toUpperCase();
  return `#${toHex(ar + (br - ar) * clamped)}${toHex(ag + (bg - ag) * clamped)}${toHex(ab + (bb - ab) * clamped)}`;
}

export interface MangaFillTokens {
  /** 主填色 */
  fill: string;
  /** 外輪廓墨線色（維持銳利黑邊） */
  ink: string;
  /** 內部細節／摺皺線色（淺～中色用墨黑；深黑填色自動轉柔和亮線防糊） */
  detailInk: string;
  detailInkOpacity: number;
  /** 賽璐璐暗部色（純白未上色時不髒灰，保持俐落漫畫白底） */
  shade: string;
  shadeOpacity: number;
  /** 亮面高光色 */
  tint: string;
  tintOpacity: number;
  /** 漫畫白色反光條透明度 */
  glintOpacity: number;
  /** 是否為未上色純白狀態 */
  isUncoloredWhite: boolean;
  /** 是否為極深／純黑填色 */
  isVeryDark: boolean;
}

/**
 * 依單一輸入色產生一致的日系向量插畫／漫畫線稿繪圖 token。
 * - 輸入 `#FFFFFF`（未上色）：純白填充 + 俐落黑邊 + 清晰黑摺線 + 乾淨無灰濁感；
 * - 輸入漆黑 `#1F1D24`：保有銳利輪廓，內摺線自動改為細白線勾勒立體感；
 * - 輸入任一應援色／金屬色：完整呈現日系賽璐璐明暗層次與漫畫亮點。
 */
export function buildMangaTokens(rawHex: string, fallback = '#FFFFFF'): MangaFillTokens {
  const fill = sanitizeHex(rawHex, fallback);
  const lum = getHexLuminance(fill);
  const isUncoloredWhite = fill === '#FFFFFF';
  const isVeryDark = lum < 0.22;

  return {
    fill,
    ink: isVeryDark ? '#110E14' : MANGA_INK,
    detailInk: isVeryDark ? '#FFFFFF' : MANGA_INK,
    detailInkOpacity: isVeryDark ? 0.56 : isUncoloredWhite ? 0.88 : 0.72,
    shade: isUncoloredWhite
      ? '#FFFFFF'
      : isVeryDark
        ? '#0A080D'
        : mixHex(fill, '#1F1A22', 0.16),
    shadeOpacity: isUncoloredWhite ? 0 : isVeryDark ? 0.38 : 0.24,
    tint: isUncoloredWhite
      ? '#FFFFFF'
      : isVeryDark
        ? '#FFFFFF'
        : mixHex(fill, '#FFFFFF', 0.55),
    tintOpacity: isUncoloredWhite ? 0 : isVeryDark ? 0.18 : 0.5,
    glintOpacity: isUncoloredWhite ? 0 : isVeryDark ? 0.78 : 0.88,
    isUncoloredWhite,
    isVeryDark,
  };
}
