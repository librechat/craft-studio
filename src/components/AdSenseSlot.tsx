'use client';

import { useEffect, useRef } from 'react';
import { useI18n } from '@/i18n/I18nProvider';
import { getAdSenseConfig, type AdSensePlacement } from '@/lib/adsense';

declare global {
  interface Window {
    adsbygoogle?: Array<Record<string, unknown>>;
  }
}

interface AdSenseSlotProps {
  placement: AdSensePlacement;
  className?: string;
}

/**
 * Google AdSense 響應式安全廣告版位元件。
 * - 未設定 `NEXT_PUBLIC_ADSENSE_CLIENT` 或對應 Slot ID 時完全收合為 `null`（零留白、零外部請求）。
 * - 絕不放置於彈窗 Modal 或手機端固定畫布工作區內，避免誤觸與違反 AdSense 政策。
 */
export function AdSenseSlot({ placement, className = '' }: AdSenseSlotProps) {
  const { messages } = useI18n();
  const config = getAdSenseConfig();
  const slotId = config.slots[placement];
  const pushedRef = useRef(false);

  useEffect(() => {
    if (!config.enabled || !config.clientId || !slotId || pushedRef.current) {
      return;
    }
    pushedRef.current = true;
    try {
      window.adsbygoogle = window.adsbygoogle || [];
      window.adsbygoogle.push({});
    } catch {
      // 忽略廣告阻擋外掛或重複初始化拋出的例外
    }
  }, [config.clientId, config.enabled, slotId]);

  if (!config.enabled || !config.clientId || !slotId) {
    return null;
  }

  const isHorizontal = placement === 'studioFooter';

  return (
    <aside
      aria-label={messages.footer.adLabel}
      data-adsense-placement={placement}
      className={`rounded-2xl border border-[#efe2de] bg-white/80 px-4 py-3 text-center shadow-2xs ${className}`}
    >
      <p className="mb-1.5 text-[10px] font-medium tracking-wider text-zinc-400 uppercase">
        {messages.footer.adLabel}
      </p>
      <div
        className={`mx-auto w-full overflow-hidden ${
          isHorizontal ? 'min-h-[90px] max-w-[970px]' : 'min-h-[100px]'
        }`}
      >
        <ins
          className="adsbygoogle block"
          style={{ display: 'block' }}
          data-ad-client={config.clientId}
          data-ad-slot={slotId}
          data-ad-format={isHorizontal ? 'horizontal' : 'auto'}
          data-full-width-responsive="true"
        />
      </div>
    </aside>
  );
}
