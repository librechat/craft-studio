import type { Metadata } from 'next';
import { AboutPageView } from '@/components/AboutPageView';

export const metadata: Metadata = {
  title: '關於與使用指南',
  description:
    '認識 MiruDeck B8 硬卡套線上試妝與配色工作室：100% 瀏覽器本機運算、OKLCH 60:30:10 應援配色、三層緞帶邊框、B8 實體尺寸規格與 A4 1:1 描圖底紙列印教學。',
  alternates: {
    canonical: './',
  },
};

export default function AboutPage() {
  return <AboutPageView />;
}
