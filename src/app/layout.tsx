import type { Metadata, Viewport } from 'next';
import { Noto_Sans_TC } from 'next/font/google';
import { I18nProvider } from '@/i18n/I18nProvider';
import './globals.css';

const notoSansTC = Noto_Sans_TC({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-noto-sans-tc',
  display: 'swap',
});

export const metadata: Metadata = {
  title: '推活 B8 硬卡套裝飾配方產生器｜咕卡試妝工作室',
  description:
    '上傳偶像小卡即自動提取應援主色，線上即時試妝 B8 硬卡套（絲帶痛卡套／奶油膠／韓系咕卡），全程本機運算不上傳照片，一鍵匯出施工圖與採買清單。',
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
        <I18nProvider>{children}</I18nProvider>
      </body>
    </html>
  );
}
