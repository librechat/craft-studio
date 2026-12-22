import type { AnalyticsEvent } from '@/types/analytics';

/**
 * 統一數據埋點封裝（MVP 階段以 console.info 預留，
 * 後續可直接對接 GA4 `window.gtag` 或 Plausible `window.plausible`）
 */
export function trackEvent(event: AnalyticsEvent): void {
  if (typeof window === 'undefined') return;
  // eslint-disable-next-line no-console
  console.info('[CraftStudio Analytics]', event.name, event.params);
}
