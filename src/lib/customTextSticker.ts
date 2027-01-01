import { MANGA_INK, MANGA_SHADOW_FILL, sanitizeHex } from '@/lib/mangaVectorStyle';
import type { CustomTextFontId, DecorItemInstance } from '@/types/canvas';

/**
 * 輕量「自訂短字／字母貼紙」配件輔助模組（Milestone 12.5 CP5）。
 * - 限制 1..12 字元（支援中／日／韓／英數與常見符號），嚴格跳脫 XML 防注入；
 * - 內建 3 款跨平台安全字型風格（圓體／黑體／明體，免載入額外字型檔）；
 * - 採「雙層疊加 <text>」（底層粗圓角描邊＋上層實心填色），100% 相容 iOS Safari / LINE Canvas 2D。
 */

export const MAX_CUSTOM_TEXT_LENGTH = 12;
export const DEFAULT_CUSTOM_STICKER_TEXT = 'LOVE';
export const DEFAULT_CUSTOM_TEXT_FONT: CustomTextFontId = 'rounded';

export interface CustomTextFontSpec {
  id: CustomTextFontId;
  fontFamily: string;
  fontWeight: string;
  fontStyle?: 'normal' | 'italic';
  letterSpacing: string;
  strokeWidth: number;
}

export const CUSTOM_TEXT_FONT_SPECS: Record<CustomTextFontId, CustomTextFontSpec> = {
  rounded: {
    id: 'rounded',
    fontFamily:
      'ui-rounded, "Hiragino Maru Gothic ProN", "PingFang TC", "Apple SD Gothic Neo", "Microsoft JhengHei", sans-serif',
    fontWeight: '800',
    letterSpacing: '0.6',
    strokeWidth: 7.5,
  },
  block: {
    id: 'block',
    fontFamily:
      '"Noto Sans TC", "PingFang TC", "Microsoft JhengHei", "Hiragino Kaku Gothic ProN", "Apple SD Gothic Neo", "Malgun Gothic", "Helvetica Neue", Arial, sans-serif',
    fontWeight: '900',
    letterSpacing: '0.9',
    strokeWidth: 7.8,
  },
  serif: {
    id: 'serif',
    fontFamily:
      'Georgia, "Times New Roman", "Songti TC", "Yu Mincho", "Batang", serif',
    fontWeight: '700',
    letterSpacing: '0.9',
    strokeWidth: 6.5,
  },
};

export const CUSTOM_TEXT_FONT_LIST: CustomTextFontId[] = [
  'rounded',
  'block',
  'serif',
];

export function normalizeCustomTextFont(raw: unknown): CustomTextFontId {
  if (raw === 'rounded' || raw === 'block' || raw === 'serif') {
    return raw;
  }
  return DEFAULT_CUSTOM_TEXT_FONT;
}

/** 清理並裁切自訂短字內容（移除換行與控制字元，按字碼點安全裁切至 12 字元以防截斷 Emoji/CJK） */
export function sanitizeCustomStickerText(
  raw: string | undefined,
  options?: { allowEmpty?: boolean }
): string {
  const cleaned = (raw ?? '')
    .replace(/[\r\n\t\u0000-\u001F\u007F]/g, ' ')
    .replace(/\s{2,}/g, ' ');
  const trimmed = cleaned.trim();
  const sliced = Array.from(trimmed).slice(0, MAX_CUSTOM_TEXT_LENGTH).join('');
  if (sliced.length === 0) {
    return options?.allowEmpty ? '' : DEFAULT_CUSTOM_STICKER_TEXT;
  }
  return sliced;
}

/** 嚴格跳脫 SVG / XML 特殊字元防止注入與語法毀損 */
export function escapeSvgXmlText(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** 估算寬字元等效單位以動態縮放字級（讓 1..12 字皆俐落落在貼紙寬度內） */
function estimateVisualUnits(text: string): number {
  let units = 0;
  for (const ch of Array.from(text)) {
    const cp = ch.codePointAt(0) ?? 0;
    const isWide =
      cp >= 0x2e80 || // CJK / Kana / Hangul / fullwidth / emoji
      ch === 'W' ||
      ch === 'M';
    units += isWide ? 1.65 : 1;
  }
  return Math.max(2, units);
}

/** 產出雙色文字貼紙之純 SVG 向量內容（底層厚圓角描邊＋上層字體填色，相容 iOS Safari） */
export function renderCustomTextStickerDecor(item: DecorItemInstance): string {
  const text = sanitizeCustomStickerText(item.customText);
  const fontId = normalizeCustomTextFont(item.textFontStyle);
  const spec = CUSTOM_TEXT_FONT_SPECS[fontId];
  const fillColor = sanitizeHex(item.color, '#E87996');
  const strokeColor = sanitizeHex(item.accentColor ?? '#FFFFFF', '#FFFFFF');

  const units = estimateVisualUnits(text);
  const fontSize = Math.max(15, Math.min(31, Math.round(118 / units)));
  const outerStroke = Number((spec.strokeWidth * (fontSize / 28)).toFixed(1));
  const safeXml = escapeSvgXmlText(text);
  const italicAttr = spec.fontStyle === 'italic' ? ' font-style="italic"' : '';
  const sharedAttrs = `x="0" y="1" text-anchor="middle" dominant-baseline="central" font-family='${spec.fontFamily}' font-size="${fontSize}" font-weight="${spec.fontWeight}" letter-spacing="${spec.letterSpacing}"${italicAttr}`;

  // 外細描黑邊（確保白底描邊在純白背景仍具貼紙輪廓）＋ 輔色貼紙厚白/彩邊 ＋ 主色字體本體
  return `
    <text ${sharedAttrs} fill="none" stroke="${MANGA_INK}" stroke-opacity="0.32" stroke-width="${(outerStroke + 1.8).toFixed(1)}" stroke-linejoin="round" stroke-linecap="round">${safeXml}</text>
    <text ${sharedAttrs} fill="${strokeColor}" stroke="${strokeColor}" stroke-width="${outerStroke.toFixed(1)}" stroke-linejoin="round" stroke-linecap="round">${safeXml}</text>
    <text ${sharedAttrs} fill="${fillColor}">${safeXml}</text>
  `;
}

export function renderCustomTextStickerShadow(item: DecorItemInstance): string {
  const text = sanitizeCustomStickerText(item.customText);
  const units = estimateVisualUnits(text);
  const halfW = Math.min(64, Math.max(24, Math.round(units * 7.5)));
  return `
    <rect x="${-halfW}" y="-14" width="${halfW * 2}" height="30" rx="14" fill="${MANGA_SHADOW_FILL}" fill-opacity="0.14"/>
  `;
}
