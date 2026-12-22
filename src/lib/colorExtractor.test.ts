import { describe, expect, it } from 'vitest';
import {
  extractSwatchesFromRgba,
  extractSwatchesFromRgbaOklab,
  getContrastingTextHex,
  hexToRgb,
  rgbToHex,
} from './colorExtractor';

function createSolidBlocksRgba(
  blocks: Array<{ r: number; g: number; b: number; a?: number; pixels: number }>
): Uint8ClampedArray {
  const totalPixels = blocks.reduce((sum, b) => sum + b.pixels, 0);
  const buffer = new Uint8ClampedArray(totalPixels * 4);
  let offset = 0;
  for (const block of blocks) {
    const alpha = block.a ?? 255;
    for (let i = 0; i < block.pixels; i++) {
      buffer[offset] = block.r;
      buffer[offset + 1] = block.g;
      buffer[offset + 2] = block.b;
      buffer[offset + 3] = alpha;
      offset += 4;
    }
  }
  return buffer;
}

describe('colorExtractor (M1 decoupled module)', () => {
  it('extracts 3 distinct dominant colors ranked by coverage weight', () => {
    const rgba = createSolidBlocksRgba([
      { r: 230, g: 80, b: 130, pixels: 500 }, // 櫻花粉（最大塊）
      { r: 52, g: 38, b: 110, pixels: 300 }, // 舞台靛紫（次大塊）
      { r: 240, g: 200, b: 90, pixels: 120 }, // 香檳金（點綴塊）
    ]);

    const swatches = extractSwatchesFromRgba(rgba, 3);
    expect(swatches).toHaveLength(3);

    // 確認權重遞減且總和接近 1
    expect(swatches[0].weight).toBeGreaterThan(swatches[1].weight);
    expect(swatches[1].weight).toBeGreaterThan(swatches[2].weight);
    const totalWeight = swatches.reduce((sum, s) => sum + s.weight, 0);
    expect(totalWeight).toBeCloseTo(1, 2);

    // 驗證還原色碼接近原始區塊色
    expect(swatches[0].hex).toBe(rgbToHex(230, 80, 130));
    expect(swatches[1].hex).toBe(rgbToHex(52, 38, 110));
    expect(swatches[2].hex).toBe(rgbToHex(240, 200, 90));
  });

  it('is deterministic across repeated calls on the same pixel buffer', () => {
    const rgba = createSolidBlocksRgba([
      { r: 22, g: 163, b: 74, pixels: 220 },
      { r: 244, g: 63, b: 94, pixels: 180 },
      { r: 59, g: 130, b: 246, pixels: 160 },
      { r: 250, g: 250, b: 250, pixels: 240 },
    ]);

    const runA = extractSwatchesFromRgba(rgba, 3);
    const runB = extractSwatchesFromRgba(rgba, 3);
    expect(runA).toEqual(runB);
  });

  it('gracefully handles single-color and fully transparent inputs', () => {
    const singleColor = createSolidBlocksRgba([{ r: 120, g: 120, b: 120, pixels: 100 }]);
    const singleSwatches = extractSwatchesFromRgba(singleColor, 3);
    expect(singleSwatches).toHaveLength(3);
    expect(singleSwatches[0].hex).toBe('#787878');

    const transparentOnly = createSolidBlocksRgba([
      { r: 0, g: 0, b: 0, a: 0, pixels: 50 },
    ]);
    const fallbackSwatches = extractSwatchesFromRgba(transparentOnly, 3);
    expect(fallbackSwatches).toHaveLength(3);
  });

  it('extracts deterministic perceptual clusters in OKLab space (M3 upgraded extractor)', () => {
    const rgba = createSolidBlocksRgba([
      { r: 230, g: 80, b: 130, pixels: 480 },
      { r: 52, g: 38, b: 110, pixels: 300 },
      { r: 240, g: 200, b: 90, pixels: 140 },
    ]);

    const run1 = extractSwatchesFromRgbaOklab(rgba, 3);
    const run2 = extractSwatchesFromRgbaOklab(rgba, 3);
    expect(run1).toHaveLength(3);
    expect(run1).toEqual(run2);
    expect(run1[0].weight).toBeGreaterThan(run1[1].weight);
    for (const s of run1) {
      expect(s.hex).toMatch(/^#[0-9A-F]{6}$/);
    }
  });

  it('parses hex and computes high-contrast text colors accurately', () => {
    expect(hexToRgb('#FF00AA')).toEqual({ r: 255, g: 0, b: 170 });
    expect(hexToRgb('invalid')).toBeNull();
    expect(getContrastingTextHex('#FFFFFF')).toBe('#18181B');
    expect(getContrastingTextHex('#121212')).toBe('#FAFAFA');
  });
});
