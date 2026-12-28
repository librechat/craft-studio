import type { ColorPalette } from '@/types/color';
import { getLocalizedPaletteStyle } from './catalog';
import { getLocalizedCuratedPaletteText } from './curatedNames';
import { EN_MESSAGES } from './messages/en';
import { JA_MESSAGES } from './messages/ja';
import { KO_MESSAGES } from './messages/ko';
import { ZH_TW_MESSAGES } from './messages/zh-TW';
import type { Locale, Messages } from './types';

export * from './catalog';
export * from './curatedNames';
export * from './locale';
export type { Locale, LocaleMeta, Messages } from './types';

export const MESSAGES_BY_LOCALE: Record<Locale, Messages> = {
  'zh-TW': ZH_TW_MESSAGES,
  ja: JA_MESSAGES,
  ko: KO_MESSAGES,
  en: EN_MESSAGES,
};

export function getMessages(locale: Locale): Messages {
  return MESSAGES_BY_LOCALE[locale] ?? ZH_TW_MESSAGES;
}

/** 依語系統一解析任意配色方案名稱與簡介（支援 5 套 OKLCH 演算法、120 組靈感庫與自訂配方） */
export function getLocalizedPaletteInfo(
  palette: ColorPalette,
  locale: Locale
): { name: string; tagline: string } {
  if (palette.isCustomRecipe) {
    const m = getMessages(locale);
    return {
      name: m.palette.customRecipeName,
      tagline: m.palette.customRecipeTagline,
    };
  }
  if (palette.curatedId) {
    return getLocalizedCuratedPaletteText(palette.curatedId, locale, {
      name: palette.name,
      tagline: palette.tagline,
    });
  }
  const styleInfo = getLocalizedPaletteStyle(palette.styleId, locale);
  return { name: styleInfo.name, tagline: styleInfo.tagline };
}
