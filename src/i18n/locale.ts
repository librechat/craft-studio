import type { Locale, LocaleMeta } from './types';

export const DEFAULT_LOCALE: Locale = 'zh-TW';
export const LANG_QUERY_PARAM = 'lang';
export const LOCALE_STORAGE_KEY = 'craftstudio:locale:v1';

export const SUPPORTED_LOCALES: Locale[] = ['zh-TW', 'ja', 'ko', 'en'];

export const LOCALE_META: Record<Locale, LocaleMeta> = {
  'zh-TW': {
    code: 'zh-TW',
    shortLabel: '繁中',
    nativeName: '繁體中文',
    htmlLang: 'zh-Hant',
    canvasFontSans:
      '"Noto Sans TC", "PingFang TC", "Microsoft JhengHei", system-ui, -apple-system, sans-serif',
  },
  ja: {
    code: 'ja',
    shortLabel: '日本語',
    nativeName: '日本語',
    htmlLang: 'ja',
    canvasFontSans:
      '"Noto Sans JP", "Hiragino Sans", "Hiragino Kaku Gothic ProN", "Yu Gothic UI", "Meiryo", system-ui, sans-serif',
  },
  ko: {
    code: 'ko',
    shortLabel: '한국어',
    nativeName: '한국어',
    htmlLang: 'ko',
    canvasFontSans:
      '"Noto Sans KR", "Apple SD Gothic Neo", "Malgun Gothic", system-ui, -apple-system, sans-serif',
  },
  en: {
    code: 'en',
    shortLabel: 'EN',
    nativeName: 'English',
    htmlLang: 'en',
    canvasFontSans:
      'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
  },
};

/** 將任意網址參數或瀏覽器語系代碼標準化為受支援之 Locale（無法辨識回傳 null） */
export function parseLocaleTag(raw: string | null | undefined): Locale | null {
  if (!raw) return null;
  const norm = raw.trim().toLowerCase().replace(/_/g, '-');
  if (!norm) return null;

  if (
    norm === 'zh-tw' ||
    norm === 'zh-hant' ||
    norm === 'zh-hk' ||
    norm === 'zh-mo' ||
    norm === 'zh' ||
    norm.startsWith('zh-')
  ) {
    return 'zh-TW';
  }
  if (norm === 'ja' || norm === 'jp' || norm.startsWith('ja-')) {
    return 'ja';
  }
  if (norm === 'ko' || norm === 'kr' || norm.startsWith('ko-')) {
    return 'ko';
  }
  if (norm === 'en' || norm.startsWith('en-')) {
    return 'en';
  }
  return null;
}

/** 從 URL 查詢字串擷取 ?lang= 並驗證 */
export function extractLocaleFromSearch(search: string): Locale | null {
  try {
    const params = new URLSearchParams(search);
    return parseLocaleTag(params.get(LANG_QUERY_PARAM));
  } catch {
    return null;
  }
}

/**
 * 決定瀏覽器初始語系，嚴格依優先順序：
 * 1. URL ?lang= 參數（便於在 X 針對日／韓／英／繁中推文精準導流）
 * 2. localStorage 使用者先前手動選擇的語系
 * 3. 瀏覽器 navigator.languages / navigator.language 自動偵測（非中日韓時預設 English）
 */
export function detectInitialLocale(opts?: {
  search?: string;
  stored?: string | null;
  navigatorLanguages?: readonly string[];
}): Locale {
  const fromQuery = opts?.search
    ? extractLocaleFromSearch(opts.search)
    : typeof window !== 'undefined'
      ? extractLocaleFromSearch(window.location.search)
      : null;
  if (fromQuery) return fromQuery;

  let storedRaw = opts?.stored;
  if (storedRaw === undefined && typeof window !== 'undefined') {
    try {
      storedRaw = window.localStorage.getItem(LOCALE_STORAGE_KEY);
    } catch {
      storedRaw = null;
    }
  }
  const fromStorage = parseLocaleTag(storedRaw);
  if (fromStorage) return fromStorage;

  const navLangs =
    opts?.navigatorLanguages ??
    (typeof navigator !== 'undefined'
      ? navigator.languages?.length
        ? navigator.languages
        : navigator.language
          ? [navigator.language]
          : []
      : []);

  for (const tag of navLangs) {
    const matched = parseLocaleTag(tag);
    if (matched) return matched;
  }

  // 非中文／日文／韓文語系之國際訪客預設提供英文介面
  return navLangs.length > 0 ? 'en' : DEFAULT_LOCALE;
}

/** 將語系參數附加至分享連結（?lang=...），保留既有 ?r=... 等參數 */
export function appendLocaleToUrl(rawUrl: string, locale: Locale): string {
  try {
    const url = new URL(rawUrl);
    url.searchParams.set(LANG_QUERY_PARAM, locale);
    return url.toString();
  } catch {
    const sep = rawUrl.includes('?') ? '&' : '?';
    return `${rawUrl}${sep}${LANG_QUERY_PARAM}=${locale}`;
  }
}

/** 取得對應語系的 Canvas 2D 安全字型堆疊 */
export function getCanvasFontSans(locale: Locale = DEFAULT_LOCALE): string {
  return LOCALE_META[locale].canvasFontSans;
}

/** 簡單安全的 `{key}` 樣板插值工具 */
export function formatMessage(
  template: string,
  vars?: Record<string, string | number>
): string {
  if (!vars) return template;
  return template.replace(/\{(\w+)\}/g, (match, key) =>
    key in vars ? String(vars[key]) : match
  );
}
