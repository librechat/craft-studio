import { describe, expect, it } from 'vitest';
import { generateSupportPalettes } from '@/lib/colorEngine';
import {
  buildPlatformShareUrl,
  buildSocialShareText,
  DEFAULT_PUBLIC_SITE_URL,
} from './shareHelpers';

describe('shareHelpers (M4 social share)', () => {
  it('generates concise Taiwanese fan-craft share copy including style, palette hexes, and tool URL', () => {
    const palette = generateSupportPalettes('#E87996').idol_stage;
    const text = buildSocialShareText({
      templateId: 'ribbon_ita',
      palette,
      decorCount: 6,
    });

    expect(text).toContain('絲帶痛卡套風');
    expect(text).toContain('王道舞台風');
    expect(text).toContain(palette.swatches.primary.hex);
    expect(text).toContain(palette.swatches.secondary.hex);
    expect(text).toContain(palette.swatches.accent.hex);
    expect(text).toContain(DEFAULT_PUBLIC_SITE_URL);
    expect(text).toContain('#咕卡');
  });

  it('supports appending affiliate links for Milestone 5 without breaking formatting', () => {
    const palette = generateSupportPalettes('#3B82F6').morandi_soft;
    const text = buildSocialShareText({
      templateId: 'cream_glue',
      palette,
      decorCount: 3,
      affiliateLinksText: '材料採買清單：https://example.com/shopee-kit',
    });

    expect(text).toContain('材料採買清單：https://example.com/shopee-kit');
  });

  it('builds valid share intent URLs for X, Threads, LINE, and Instagram', () => {
    const sampleText = '我的推活 B8 硬卡套施工圖 #咕卡';
    expect(buildPlatformShareUrl('x', sampleText)).toContain(
      'https://twitter.com/intent/tweet?text='
    );
    expect(buildPlatformShareUrl('threads', sampleText)).toContain(
      'https://www.threads.net/intent/post?text='
    );
    expect(buildPlatformShareUrl('line', sampleText)).toContain(
      'https://line.me/R/share?text='
    );
    expect(buildPlatformShareUrl('instagram', sampleText)).toBe(
      'https://www.instagram.com/'
    );
  });
});
