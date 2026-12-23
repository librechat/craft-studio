import { describe, expect, it } from 'vitest';
import { getCiede2000Distance } from '@/lib/colorEngine';
import {
  extractSwatchesFromRgba,
  extractSwatchesFromRgbaOklab,
  extractSwatchesFromRgbaSaliency,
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

  it('surfaces small contrasting foreground accents instead of 3 near-identical background shades (M8 saliency v3)', () => {
    // 建立 60x84 模擬偶像特寫小卡：
    // - 約 70% 為兩階漸層米白棚拍牆背景（覆蓋上左右邊緣）
    // - 中央偏上為 18% 人像膚色（應適度降權）
    // - 中央前景僅有約 5% 鮮紅蝴蝶結 (#DC2655) 與 5% 皇家藍衣領 (#2563EB)
    const width = 60;
    const height = 84;
    const pixels = new Uint8ClampedArray(width * height * 4);

    const setPixel = (x: number, y: number, r: number, g: number, b: number) => {
      const idx = (y * width + x) * 4;
      pixels[idx] = r;
      pixels[idx + 1] = g;
      pixels[idx + 2] = b;
      pixels[idx + 3] = 255;
    };

    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        // 漸層棚拍米白背景牆（兩階極相近底色）
        if (y < height / 2) {
          setPixel(x, y, 242, 235, 227);
        } else {
          setPixel(x, y, 228, 218, 207);
        }

        // 中央人像膚色區塊
        if (x >= 18 && x < 42 && y >= 18 && y < 52) {
          setPixel(x, y, 232, 192, 166);
        }

        // 前景小面積跳色 1：鮮紅應援蝴蝶結（約 4.8% 面積）
        if (x >= 22 && x < 38 && y >= 50 && y < 65) {
          setPixel(x, y, 220, 38, 85);
        }

        // 前景小面積跳色 2：皇家藍舞台衣領（約 5.2% 面積）
        if (x >= 19 && x < 41 && y >= 65 && y < 77) {
          setPixel(x, y, 37, 99, 235);
        }
      }
    }

    const swatches = extractSwatchesFromRgbaSaliency(pixels, width, height, 3);
    expect(swatches).toHaveLength(3);
    expect(swatches[0].label).toBe('焦點主色');
    expect(swatches[1].label).toBe('前景跳色');
    expect(swatches[2].label).toBe('氛圍底色');

    // 前兩個色票必須成功抓出小面積鮮紅與皇家藍（距離原始色 < ΔE 12），而不是被大背景米白或膚色吞掉
    const topTwoHexes = [swatches[0].hex, swatches[1].hex];
    const hasRedAccent = topTwoHexes.some(
      (hex) => getCiede2000Distance(hex, '#DC2655') < 12
    );
    const hasBlueAccent = topTwoHexes.some(
      (hex) => getCiede2000Distance(hex, '#2563EB') < 12
    );
    expect(hasRedAccent).toBe(true);
    expect(hasBlueAccent).toBe(true);

    // 三個色票彼此皆具備清楚色差，不會三個太相近
    expect(getCiede2000Distance(swatches[0].hex, swatches[1].hex)).toBeGreaterThan(25);
    expect(getCiede2000Distance(swatches[0].hex, swatches[2].hex)).toBeGreaterThan(20);
    expect(getCiede2000Distance(swatches[1].hex, swatches[2].hex)).toBeGreaterThan(20);
  });
});
