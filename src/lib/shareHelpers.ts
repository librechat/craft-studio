import { TEMPLATE_DEFINITIONS } from '@/data/templates';
import type { SocialPlatform } from '@/types/affiliate';
import type { TemplateStyleId } from '@/types/canvas';
import type { ColorPalette } from '@/types/color';

export const DEFAULT_PUBLIC_SITE_URL = 'https://librechat.github.io/craft-studio/';

export interface ShareTextOptions {
  templateId: TemplateStyleId;
  palette: ColorPalette;
  decorCount: number;
  siteUrl?: string;
  /** Milestone 7：若啟用「分享內文帶入配方網址」，於貼文中附帶可一鍵還原同款排版的專屬網址 */
  recipeUrl?: string;
  includeRecipeUrl?: boolean;
  /** Milestone 11 預留：於分享內文中自動附帶對應採購網址 */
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

/** 自動產生一句自然道地的台灣推活分享短文（支援切換帶入專屬配方網址，並預留 M11 採購網址插槽） */
export function buildSocialShareText(options: ShareTextOptions): string {
  const {
    templateId,
    palette,
    decorCount,
    siteUrl = DEFAULT_PUBLIC_SITE_URL,
    recipeUrl,
    includeRecipeUrl = false,
    affiliateLinksText,
  } = options;

  const tpl = TEMPLATE_DEFINITIONS[templateId];
  const { primary, secondary, accent } = palette.swatches;

  const lines = [
    `剛幫本命配好一套【${tpl.name} × ${palette.name}】B8 硬卡套施工圖（共 ${decorCount} 件配件）✨`,
    `60:30:10 配色：${primary.materialColorName} ${primary.hex} / ${secondary.materialColorName} ${secondary.hex} / ${accent.materialColorName} ${accent.hex}`,
  ];

  if (affiliateLinksText?.trim()) {
    lines.push(affiliateLinksText.trim());
  }

  if (includeRecipeUrl && recipeUrl?.trim()) {
    lines.push(`點連結直接套用我的同款配方試妝 👉 ${recipeUrl.trim()}`);
  } else {
    lines.push(`免費本機試妝做自己的咕卡配方 👉 ${siteUrl}`);
  }
  lines.push('#推活 #咕卡 #B8硬卡套 #痛卡套');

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
