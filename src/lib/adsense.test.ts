import { describe, expect, it } from 'vitest';
import {
  getAdSenseConfig,
  getAdSenseScriptUrl,
  getCanonicalSiteOrigin,
  normalizeAdSenseClientId,
  normalizeAdSenseSlotId,
  resolveStaticRoute,
} from './adsense';

describe('adsense config & canonical site origin (Milestone 10)', () => {
  it('嚴格驗證 Google AdSense Publisher ID 與 Slot ID 格式', () => {
    expect(normalizeAdSenseClientId('ca-pub-1234567890123456')).toBe(
      'ca-pub-1234567890123456'
    );
    expect(normalizeAdSenseClientId('  ca-pub-1234567890  ')).toBe('ca-pub-1234567890');
    expect(normalizeAdSenseClientId('pub-1234567890123456')).toBeNull();
    expect(normalizeAdSenseClientId('ca-pub-abc')).toBeNull();
    expect(normalizeAdSenseClientId('')).toBeNull();
    expect(normalizeAdSenseClientId(undefined)).toBeNull();

    expect(normalizeAdSenseSlotId('1234567890')).toBe('1234567890');
    expect(normalizeAdSenseSlotId(' 987654 ')).toBe('987654');
    expect(normalizeAdSenseSlotId('12345')).toBeNull();
    expect(normalizeAdSenseSlotId('slot-123456')).toBeNull();
    expect(normalizeAdSenseSlotId('')).toBeNull();
  });

  it('未設定或設定無效時完全停用 AdSense（確保零外部請求與零留白版位）', () => {
    expect(getAdSenseConfig({})).toEqual({
      enabled: false,
      clientId: null,
      slots: {
        studioFooter: null,
        content: null,
      },
    });

    // 若沒有合法 Client ID，即使填了 Slot ID 也不得啟用
    expect(
      getAdSenseConfig({
        NEXT_PUBLIC_ADSENSE_CLIENT: 'invalid-id',
        NEXT_PUBLIC_ADSENSE_SLOT_STUDIO_FOOTER: '1234567890',
        NEXT_PUBLIC_ADSENSE_SLOT_CONTENT: '0987654321',
      })
    ).toEqual({
      enabled: false,
      clientId: null,
      slots: {
        studioFooter: null,
        content: null,
      },
    });
  });

  it('填入合法環境變數時正確啟用腳本與個別版位', () => {
    const config = getAdSenseConfig({
      NEXT_PUBLIC_ADSENSE_CLIENT: 'ca-pub-1234567890123456',
      NEXT_PUBLIC_ADSENSE_SLOT_STUDIO_FOOTER: '1122334455',
      NEXT_PUBLIC_ADSENSE_SLOT_CONTENT: '',
    });

    expect(config).toEqual({
      enabled: true,
      clientId: 'ca-pub-1234567890123456',
      slots: {
        studioFooter: '1122334455',
        content: null,
      },
    });

    expect(getAdSenseScriptUrl(config.clientId!)).toBe(
      'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-1234567890123456'
    );
  });

  it('Canonical 基準網址遵守 NEXT_PUBLIC_SITE_URL > NEXT_PUBLIC_BASE_PATH > mirudeck.pages.dev', () => {
    expect(getCanonicalSiteOrigin({})).toBe('https://mirudeck.pages.dev/');

    expect(
      getCanonicalSiteOrigin({
        NEXT_PUBLIC_BASE_PATH: '/craft-studio',
      })
    ).toBe('https://librechat.github.io/craft-studio/');

    expect(
      getCanonicalSiteOrigin({
        NEXT_PUBLIC_SITE_URL: 'https://mirudeck.com',
        NEXT_PUBLIC_BASE_PATH: '/craft-studio',
      })
    ).toBe('https://mirudeck.com/');

    expect(
      getCanonicalSiteOrigin({
        NEXT_PUBLIC_SITE_URL: 'https://mirudeck.com/deco',
      })
    ).toBe('https://mirudeck.com/deco/');

    expect(
      getCanonicalSiteOrigin({
        NEXT_PUBLIC_SITE_URL: 'javascript:alert(1)',
      })
    ).toBe('https://mirudeck.pages.dev/');
  });

  it('靜態頁面路徑解析同時相容根網域與子目錄 basePath', () => {
    expect(resolveStaticRoute('/', '')).toBe('/');
    expect(resolveStaticRoute('/about/', '')).toBe('/about/');
    expect(resolveStaticRoute('/privacy/', '')).toBe('/privacy/');
    expect(resolveStaticRoute('/', '/craft-studio')).toBe('/craft-studio/');
    expect(resolveStaticRoute('/about/', '/craft-studio/')).toBe('/craft-studio/about/');
    expect(resolveStaticRoute('privacy/', '/craft-studio')).toBe('/craft-studio/privacy/');
  });
});
