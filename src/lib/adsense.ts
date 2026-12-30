const DEFAULT_PRIMARY_SITE_URL = 'https://mirudeck.pages.dev/';
const GITHUB_PAGES_ORIGIN = 'https://librechat.github.io';

const ADSENSE_CLIENT_REGEX = /^ca-pub-\d{10,20}$/;
const ADSENSE_SLOT_REGEX = /^\d{6,20}$/;

export type AdSensePlacement = 'studioFooter' | 'content';

export interface AdSenseConfig {
  enabled: boolean;
  clientId: string | null;
  slots: Record<AdSensePlacement, string | null>;
}

/** 驗證並正規化 Google AdSense Publisher ID（格式：ca-pub-XXXXXXXXXXXXXXXX） */
export function normalizeAdSenseClientId(raw?: string | null): string | null {
  const trimmed = raw?.trim() ?? '';
  return ADSENSE_CLIENT_REGEX.test(trimmed) ? trimmed : null;
}

/** 驗證並正規化 Google AdSense 廣告單元 Slot ID（純數字 6～20 碼） */
export function normalizeAdSenseSlotId(raw?: string | null): string | null {
  const trimmed = raw?.trim() ?? '';
  return ADSENSE_SLOT_REGEX.test(trimmed) ? trimmed : null;
}

/**
 * 讀取環境變數中的 Google AdSense 設定。
 * 未設定或格式不合法時回傳 `enabled: false`，確保全站零外部廣告腳本、零破版空白框。
 */
export function getAdSenseConfig(
  envOverride?: Partial<Record<string, string | undefined>>
): AdSenseConfig {
  const read = (key: string): string | undefined =>
    envOverride !== undefined ? envOverride[key] : process.env[key];

  const clientId = normalizeAdSenseClientId(read('NEXT_PUBLIC_ADSENSE_CLIENT'));
  const studioFooter = clientId
    ? normalizeAdSenseSlotId(read('NEXT_PUBLIC_ADSENSE_SLOT_STUDIO_FOOTER'))
    : null;
  const content = clientId
    ? normalizeAdSenseSlotId(read('NEXT_PUBLIC_ADSENSE_SLOT_CONTENT'))
    : null;

  return {
    enabled: Boolean(clientId),
    clientId,
    slots: {
      studioFooter,
      content,
    },
  };
}

/** 產生官方 Google AdSense 靜態腳本網址 */
export function getAdSenseScriptUrl(clientId: string): string {
  return `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(
    clientId
  )}`;
}

/**
 * 解析靜態建置用 Canonical 站點基準網址（供 metadataBase、OG 圖、robots.txt、sitemap.xml 使用）：
 * 1. 優先讀取 NEXT_PUBLIC_SITE_URL（例如未來正式獨立網域 https://mirudeck.com/）
 * 2. 若建置帶入 NEXT_PUBLIC_BASE_PATH（例如 GitHub Pages 的 /craft-studio），則組合對應子路徑
 * 3. 預設使用 Cloudflare Pages 主網域 https://mirudeck.pages.dev/
 */
export function getCanonicalSiteOrigin(
  envOverride?: Partial<Record<string, string | undefined>>
): string {
  const read = (key: string): string | undefined =>
    envOverride !== undefined ? envOverride[key] : process.env[key];

  const rawSiteUrl = read('NEXT_PUBLIC_SITE_URL')?.trim();
  if (rawSiteUrl) {
    try {
      const parsed = new URL(rawSiteUrl);
      if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
        const cleanPath = parsed.pathname.endsWith('/')
          ? parsed.pathname
          : `${parsed.pathname}/`;
        return `${parsed.origin}${cleanPath}`;
      }
    } catch {
      // fall through to default
    }
  }

  const rawBasePath = read('NEXT_PUBLIC_BASE_PATH')?.trim();
  if (rawBasePath) {
    const cleanBase = rawBasePath.replace(/^\/+|\/+$/g, '');
    if (cleanBase) {
      return `${GITHUB_PAGES_ORIGIN}/${cleanBase}/`;
    }
  }

  return DEFAULT_PRIMARY_SITE_URL;
}

/**
 * 組合靜態匯出頁面連結（自動相容 NEXT_PUBLIC_BASE_PATH 子目錄部署，並使用原生靜態 HTML 導頁避免 Next.js 16 靜態匯出 RSC 預抓 404）。
 */
export function resolveStaticRoute(
  route: string,
  basePathOverride?: string
): string {
  const rawBase =
    basePathOverride !== undefined
      ? basePathOverride
      : (process.env.NEXT_PUBLIC_BASE_PATH ?? '');
  const cleanBase = rawBase.trim().replace(/\/+$/, '');
  const normalizedRoute = route.startsWith('/') ? route : `/${route}`;
  return `${cleanBase}${normalizedRoute}`;
}
