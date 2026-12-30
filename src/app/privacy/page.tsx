import type { Metadata } from 'next';
import { PrivacyPageView } from '@/components/PrivacyPageView';

export const metadata: Metadata = {
  title: '隱私權政策',
  description:
    'MiruDeck 隱私權政策：100% 瀏覽器本機運算不上傳小卡、本機 IndexedDB 暫存清除方式與第三方 Cookie 管理說明。',
  alternates: {
    canonical: './',
  },
};

export default function PrivacyPage() {
  return <PrivacyPageView />;
}
