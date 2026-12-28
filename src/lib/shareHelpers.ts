import {
  DEFAULT_LOCALE,
  formatMessage,
  getLocalizedCarrierName,
  getLocalizedPaletteInfo,
  getLocalizedTemplate,
  getMessages,
  type Locale,
} from '@/i18n';
import { DEFAULT_CARRIER_ID } from '@/lib/carrierGeometry';
import { classifyMaterialColor } from '@/lib/colorEngine';
import { DEFAULT_PUBLIC_SITE_URL, resolvePublicSiteUrl } from '@/lib/siteOrigin';
import type { SocialPlatform } from '@/types/affiliate';
import type { CarrierId, TemplateStyleId } from '@/types/canvas';
import type { ColorPalette } from '@/types/color';

export { DEFAULT_PUBLIC_SITE_URL };

export interface ShareTextOptions {
  templateId: TemplateStyleId;
  palette: ColorPalette;
  decorCount: number;
  carrierId?: CarrierId;
  locale?: Locale;
  siteUrl?: string;
  /** Milestone 7：若啟用「分享內文帶入配方網址」，於貼文中附帶可一鍵還原同款排版的專屬網址 */
  recipeUrl?: string;
  includeRecipeUrl?: boolean;
  /** Milestone 11/12 預留：於分享內文中自動附帶對應採購網址 */
  affiliateLinksText?: string;
}

export interface SocialPlatformMeta {
  id: SocialPlatform;
  label: string;
  shortNote: string;
  brandBg: string;
  brandText: string;
}

export const SOCIAL_PLATFORMS: SocialPlatformMeta[] = [
  {
    id: 'threads',
    label: 'Threads',
    shortNote: '開啟發文頁帶入短文',
    brandBg: '#18181B',
    brandText: '#FFFFFF',
  },
  {
    id: 'x',
    label: 'X (Twitter)',
    shortNote: '開啟推文頁帶入短文',
    brandBg: '#09090B',
    brandText: '#FFFFFF',
  },
  {
    id: 'instagram',
    label: 'Instagram',
    shortNote: '系統帶圖分享／存圖貼文',
    brandBg: '#E1306C',
    brandText: '#FFFFFF',
  },
  {
    id: 'line',
    label: 'LINE',
    shortNote: '開啟 LINE 分享傳給同擔',
    brandBg: '#06C755',
    brandText: '#FFFFFF',
  },
];

/** 自動產生對應語系（繁中／日／韓／英）之在地推活分享短文與 Hashtags */
export function buildSocialShareText(options: ShareTextOptions): string {
  const {
    templateId,
    palette,
    decorCount,
    carrierId = DEFAULT_CARRIER_ID,
    locale = DEFAULT_LOCALE,
    siteUrl = resolvePublicSiteUrl(),
    recipeUrl,
    includeRecipeUrl = false,
    affiliateLinksText,
  } = options;

  const tpl = getLocalizedTemplate(templateId, locale);
  const palInfo = getLocalizedPaletteInfo(palette, locale);
  const carrierName = getLocalizedCarrierName(carrierId, locale);
  const s = getMessages(locale).share;
  const { primary, secondary, accent } = palette.swatches;

  const pName =
    locale === 'zh-TW'
      ? primary.materialColorName
      : classifyMaterialColor(primary.hex, locale).name;
  const sName =
    locale === 'zh-TW'
      ? secondary.materialColorName
      : classifyMaterialColor(secondary.hex, locale).name;
  const aName =
    locale === 'zh-TW'
      ? accent.materialColorName
      : classifyMaterialColor(accent.hex, locale).name;

  const lines = [
    formatMessage(s.lineIntro, {
      template: tpl.name,
      palette: palInfo.name,
      carrier: carrierName,
      count: decorCount,
    }),
    formatMessage(s.linePalette, {
      pName,
      pHex: primary.hex,
      sName,
      sHex: secondary.hex,
      aName,
      aHex: accent.hex,
    }),
  ];

  if (affiliateLinksText?.trim()) {
    lines.push(affiliateLinksText.trim());
  }

  if (includeRecipeUrl && recipeUrl?.trim()) {
    lines.push(formatMessage(s.lineRecipeCta, { url: recipeUrl.trim() }));
  } else {
    lines.push(formatMessage(s.lineSiteCta, { url: siteUrl }));
  }
  lines.push(s.hashtags);

  return lines.join('\n');
}

/** 依平台產生官方分享頁跳轉網址（帶入自動產生的簡短推活內文） */
export function buildPlatformShareUrl(
  platform: SocialPlatform,
  shareText: string
): string {
  const encodedText = encodeURIComponent(shareText);

  switch (platform) {
    case 'x':
      return `https://twitter.com/intent/tweet?text=${encodedText}`;
    case 'threads':
      return `https://www.threads.net/intent/post?text=${encodedText}`;
    case 'line':
      return `https://line.me/R/share?text=${encodedText}`;
    case 'instagram':
      return 'https://www.instagram.com/';
  }
}

/** 偵測瀏覽器是否支援 Web Share API 帶圖檔分享（iOS Safari / Android Chrome） */
export function canSharePngFile(blob: Blob, fileName: string): boolean {
  if (
    typeof navigator === 'undefined' ||
    typeof navigator.share !== 'function' ||
    typeof navigator.canShare !== 'function' ||
    typeof File === 'undefined'
  ) {
    return false;
  }
  try {
    const file = new File([blob], fileName, { type: 'image/png' });
    return navigator.canShare({ files: [file] });
  } catch {
    return false;
  }
}

/** 嘗試將 PNG 施工圖複製進剪貼簿（桌機版跳轉 X / Threads / LINE 發文頁後可直接 Ctrl+V 貼圖！） */
export async function tryCopyPngToClipboard(blob: Blob): Promise<boolean> {
  if (
    typeof navigator === 'undefined' ||
    !navigator.clipboard ||
    typeof navigator.clipboard.write !== 'function' ||
    typeof ClipboardItem === 'undefined'
  ) {
    return false;
  }
  try {
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
    return true;
  } catch {
    return false;
  }
}

/** 安全觸發瀏覽器下載 PNG 檔案 */
export function triggerPngDownload(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.rel = 'noopener';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}
