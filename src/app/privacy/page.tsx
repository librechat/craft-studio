import type { Metadata } from 'next';
import { PrivacyPageView } from '@/components/PrivacyPageView';

export const metadata: Metadata = {
  title: '隱私權政策',
  description:
    'MiruDeck 隱私權政策與 Google AdSense Cookie 說明：全程瀏覽器本機運算不上傳小卡、本機 IndexedDB 暫存清除方式與第三方廣告 Cookie 退出說明。',
  alternates: {
    canonical: './',
  },
};

export default function PrivacyPage() {
  return <PrivacyPageView />;
}
