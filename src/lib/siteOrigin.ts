const HARDCODED_FALLBACK_SITE_URL = 'https://librechat.github.io/craft-studio/';

export interface LocationLike {
  protocol: string;
  origin: string;
  hostname: string;
  pathname: string;
}

/** 判斷是否為本機開發／自動化測試主機（避免把 localhost:3000 印進施工圖浮水印或分享貼文） */
export function isLocalDevHostname(hostname: string): boolean {
  const lower = hostname.trim().toLowerCase();
  if (!lower) return true;
  if (
    lower === 'localhost' ||
    lower === '127.0.0.1' ||
    lower === '0.0.0.0' ||
    lower === '::1' ||
    lower === '[::1]'
  ) {
    return true;
  }
  return lower.endsWith('.localhost') || lower.endsWith('.local');
}

/** 正規化站點網址：去除 query / hash，並確保以 `/` 結尾 */
export function normalizeSiteUrl(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return HARDCODED_FALLBACK_SITE_URL;
    }
    const cleanPath = parsed.pathname.endsWith('/')
      ? parsed.pathname
      : `${parsed.pathname}/`;
    return `${parsed.origin}${cleanPath}`;
  } catch {
    return HARDCODED_FALLBACK_SITE_URL;
  }
}

/** 將完整站點網址轉為精簡浮水印顯示文字（去除 https:// 與結尾斜線） */
export function formatWatermarkHost(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl.trim());
    const trimmedPath = parsed.pathname.replace(/\/+$/, '');
    return trimmedPath ? `${parsed.host}${trimmedPath}` : parsed.host;
  } catch {
    return 'librechat.github.io/craft-studio';
  }
}

function getEnvSiteUrl(override?: string): string | null {
  const candidate =
    override !== undefined ? override : process.env.NEXT_PUBLIC_SITE_URL;
  const trimmed = candidate?.trim();
  return trimmed ? trimmed : null;
}

export const DEFAULT_PUBLIC_SITE_URL: string = normalizeSiteUrl(
  getEnvSiteUrl() ?? HARDCODED_FALLBACK_SITE_URL
);

/**
 * 動態解析目前對外站點網址（供社群分享備援首頁連結與施工圖浮水印使用）：
 * 1. 若目前於公開部署網域瀏覽（如 *.pages.dev、自訂 .com、*.github.io/craft-studio），直接跟隨當下網域與路徑
 * 2. 若於本機開發（localhost / 127.0.0.1）或 SSR／測試環境，優先取 NEXT_PUBLIC_SITE_URL，否則退回預設公開網址
 */
export function resolvePublicSiteUrl(
  locationOverride?: LocationLike | null,
  envSiteUrlOverride?: string
): string {
  const loc =
    locationOverride !== undefined
      ? locationOverride
      : typeof window !== 'undefined'
        ? window.location
        : null;

  if (
    loc &&
    (loc.protocol === 'http:' || loc.protocol === 'https:') &&
    !isLocalDevHostname(loc.hostname)
  ) {
    return normalizeSiteUrl(`${loc.origin}${loc.pathname}`);
  }

  const envUrl = getEnvSiteUrl(envSiteUrlOverride);
  if (envUrl) {
    return normalizeSiteUrl(envUrl);
  }

  return HARDCODED_FALLBACK_SITE_URL;
}

/** 動態解析施工圖 PNG 與 A4 1:1 描圖底紙的浮水印顯示網址（例如 hakoloom.pages.dev 或 yoursite.com） */
export function resolveWatermarkHost(
  locationOverride?: LocationLike | null,
  envSiteUrlOverride?: string
): string {
  return formatWatermarkHost(
    resolvePublicSiteUrl(locationOverride, envSiteUrlOverride)
  );
}
