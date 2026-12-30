import type { Metadata, Viewport } from 'next';
import { Noto_Sans_TC } from 'next/font/google';
import Script from 'next/script';
import { I18nProvider } from '@/i18n/I18nProvider';
import {
  getAdSenseConfig,
  getAdSenseScriptUrl,
  getCanonicalSiteOrigin,
} from '@/lib/adsense';
import './globals.css';

const notoSansTC = Noto_Sans_TC({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-noto-sans-tc',
  display: 'swap',
});

const siteOrigin = getCanonicalSiteOrigin();
const adsenseConfig = getAdSenseConfig();
const ogImageUrl = new URL('og-cover.png', siteOrigin).toString();

export const metadata: Metadata = {
  metadataBase: new URL(siteOrigin),
  applicationName: 'MiruDeck',
  title: {
    default: 'MiruDeck｜推活 B8 硬卡套裝飾配方產生器',
    template: '%s｜MiruDeck',
  },
  description:
    '上傳偶像小卡即自動提取應援主色，線上即時試妝 B8 硬卡套（絲帶痛卡套／韓系咕卡），全程瀏覽器本機運算不上傳照片，一鍵匯出 PNG 施工圖與 A4 1:1 實體描圖底紙。',
  keywords: [
    'MiruDeck',
    'B8 硬卡套',
    '推活',
    '咕卡',
    '絲帶痛卡套',
    '硬質ケースデコ',
    '탑꾸',
    'toploader deco',
    'photocard deco',
  ],
  alternates: {
    canonical: './',
  },
  openGraph: {
    type: 'website',
    siteName: 'MiruDeck',
    title: 'MiruDeck｜推活 B8 硬卡套裝飾配方產生器',
    description:
      '本機自動取色 × OKLCH 60:30:10 應援配色 × 3 層緞帶蕾絲邊框 × A4 1:1 實體描圖底紙。全程瀏覽器運算，不上傳你的偶像小卡。',
    url: siteOrigin,
    images: [
      {
        url: ogImageUrl,
        width: 1200,
        height: 630,
        alt: 'MiruDeck — B8 Toploader Deco Palette & Placement Studio',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'MiruDeck｜B8 硬卡套裝飾試妝與配色工作室',
    description:
      'Auto bias-color OKLCH palettes, 3-layer ribbon & lace frames, and 1:1 printable A4 placement guides. 100% local in your browser.',
    images: [ogImageUrl],
  },
  ...(adsenseConfig.enabled && adsenseConfig.clientId
    ? {
        other: {
          'google-adsense-account': adsenseConfig.clientId,
        },
      }
    : {}),
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#fdf8f6',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-Hant" className={notoSansTC.variable}>
      <body className="min-h-dvh bg-[#fdf8f6] font-sans text-zinc-900 antialiased selection:bg-rose-200/70">
        {adsenseConfig.enabled && adsenseConfig.clientId && (
          <Script
            id="google-adsense"
            async
            strategy="afterInteractive"
            src={getAdSenseScriptUrl(adsenseConfig.clientId)}
            crossOrigin="anonymous"
          />
        )}
        <I18nProvider>{children}</I18nProvider>
      </body>
    </html>
  );
}
