import { describe, expect, it } from 'vitest';
import {
  applyTintToRgbaPixels,
  buildTintCacheKey,
  clampOverlayOpacity,
  clampTintStrength,
  computeAspectFitBox,
} from './imageTint';

describe('imageTint (M6 custom asset & overlay tint utilities)', () => {
  it('clamps tint strength and overlay opacity strictly within 0..1', () => {
    expect(clampTintStrength(-0.4)).toBe(0);
    expect(clampTintStrength(0.786)).toBe(0.79);
    expect(clampTintStrength(2.5)).toBe(1);

    expect(clampOverlayOpacity(-1)).toBe(0);
    expect(clampOverlayOpacity(0.55)).toBe(0.55);
    expect(clampOverlayOpacity(1.8)).toBe(1);
  });

  it('preserves aspect ratio when fitting wide, tall, or square custom accessories', () => {
    expect(computeAspectFitBox(400, 200, 80)).toEqual({ width: 80, height: 40 });
    expect(computeAspectFitBox(200, 400, 80)).toEqual({ width: 40, height: 80 });
    expect(computeAspectFitBox(300, 300, 80)).toEqual({ width: 80, height: 80 });
  });

  it('normalizes cache keys consistently across hex casing', () => {
    const k1 = buildTintCacheKey('blob:abc', '#e87996', 0.8);
    const k2 = buildTintCacheKey('blob:abc', '#E87996', 0.8);
    expect(k1).toBe(k2);
  });

  it('preserves original pixel alpha channel bit-for-bit when applying color tint', () => {
    // 5 個不同原始透明度的像素：全透明(0)、低透明(32)、半透明(128)、高透明(200)、不透明(255)
    const pixels = new Uint8ClampedArray([
      255, 255, 255, 0,
      240, 240, 240, 32,
      200, 180, 160, 128,
      255, 255, 255, 200,
      255, 255, 255, 255,
    ]);
    const originalAlphas = [0, 32, 128, 200, 255];

    applyTintToRgbaPixels(pixels, '#E87996', 0.85);

    // 確認每個像素的 Alpha 完全等於原圖本身，無任何額外透明度衰減或修正
    originalAlphas.forEach((expectedAlpha, idx) => {
      expect(pixels[idx * 4 + 3]).toBe(expectedAlpha);
    });

    // 全透明像素 RGB 維持不動；不透明白色像素應自然染向粉紅色 #E87996 (R > B > G)
    expect(pixels[0]).toBe(255);
    const opaqueIdx = 4 * 4;
    expect(pixels[opaqueIdx]).toBeGreaterThan(pixels[opaqueIdx + 2]);
    expect(pixels[opaqueIdx + 2]).toBeGreaterThan(pixels[opaqueIdx + 1]);
  });
});
