import { inGamut } from 'culori';
import { describe, expect, it } from 'vitest';
import {
  classifyMaterialColor,
  generateSupportPaletteList,
  generateSupportPalettes,
  getCiede2000Distance,
} from './colorEngine';

const isInSrgb = inGamut('rgb');

describe('colorEngine (OKLCH 60:30:10 support palette engine)', () => {
  const TEST_CASES = [
    { label: 'pure black', hex: '#000000', achromatic: true },
    { label: 'pure white', hex: '#FFFFFF', achromatic: true },
    { label: 'neutral gray', hex: '#808080', achromatic: true },
    { label: 'neon green', hex: '#00FF00', achromatic: false },
    { label: 'neon magenta', hex: '#FF00FF', achromatic: false },
    { label: 'idol pink', hex: '#E87996', achromatic: false },
    { label: 'idol yellow', hex: '#FFEE00', achromatic: false },
    { label: 'royal blue', hex: '#1D4ED8', achromatic: false },
    { label: 'deep crimson', hex: '#5A0B1E', achromatic: false },
  ] as const;

  it('generates 3 valid sRGB-clamped 60:30:10 palettes without NaN for all edge cases', () => {
    for (const tc of TEST_CASES) {
      const list = generateSupportPaletteList(tc.hex);
      expect(list).toHaveLength(3);

      for (const palette of list) {
        expect(palette.isAchromaticInput).toBe(tc.achromatic);
        const { primary, secondary, accent } = palette.swatches;

        expect(primary.ratio).toBe(60);
        expect(secondary.ratio).toBe(30);
        expect(accent.ratio).toBe(10);

        for (const swatch of [primary, secondary, accent]) {
          expect(swatch.hex, `${tc.label}:${palette.styleId}:${swatch.role}`).toMatch(
            /^#[0-9A-F]{6}$/
          );
          expect(isInSrgb(swatch.hex)).toBe(true);
          expect(Number.isFinite(swatch.oklch.l)).toBe(true);
          expect(Number.isFinite(swatch.oklch.c)).toBe(true);
          if (swatch.oklch.h !== undefined) {
            expect(Number.isFinite(swatch.oklch.h)).toBe(true);
          }
          expect(swatch.materialColorName.length).toBeGreaterThan(0);
          expect(['#18181B', '#FAFAFA']).toContain(swatch.recommendedTextHex);
        }

        // 三個角色彼此具備足夠視覺對比（不會三色糊成一團）
        expect(
          getCiede2000Distance(primary.hex, secondary.hex),
          `${tc.label}:${palette.styleId} primary vs secondary`
        ).toBeGreaterThan(10);
      }
    }
  });

  it('tames neon colors in idol_stage, softens saturation & lifts lightness in morandi_soft, and uses dark charcoal base in dark_academy', () => {
    const palettes = generateSupportPalettes('#00FF00');

    // 王道舞台風：抑制極端螢光彩度
    expect(palettes.idol_stage.swatches.primary.oklch.c).toBeLessThanOrEqual(0.205);

    // 莫蘭迪風：比王道風更低彩度、更高明度，配色為奶油米白
    expect(palettes.morandi_soft.swatches.primary.oklch.c).toBeLessThan(
      palettes.idol_stage.swatches.primary.oklch.c
    );
    expect(palettes.morandi_soft.swatches.primary.oklch.l).toBeGreaterThan(0.75);
    expect(palettes.morandi_soft.swatches.secondary.materialFamily).toBe('white_cream');

    // 暗黑學院風：60% 基底為炭黑（低明度），30% 保留鮮明應援色高對比
    expect(palettes.dark_academy.swatches.primary.oklch.l).toBeLessThan(0.3);
    expect(palettes.dark_academy.swatches.secondary.oklch.c).toBeGreaterThan(0.1);
  });

  it('anchors bright yellow idol colors with deep navy in idol_stage and avoids gold-on-gold accent collision', () => {
    const yellowStage = generateSupportPalettes('#FFEE00').idol_stage;
    expect(yellowStage.swatches.secondary.materialFamily).toBe('navy_royal');
    expect(
      getCiede2000Distance(
        yellowStage.swatches.primary.hex,
        yellowStage.swatches.accent.hex
      )
    ).toBeGreaterThan(15);
  });

  it('classifies craft material color families accurately via CIEDE2000', () => {
    expect(classifyMaterialColor('#F4A5BA').family).toBe('pink');
    expect(classifyMaterialColor('#FAF0E2').family).toBe('white_cream');
    expect(classifyMaterialColor('#1E2C4D').family).toBe('navy_royal');
    expect(classifyMaterialColor('#201E24').family).toBe('black_charcoal');
    expect(classifyMaterialColor('#DFBE74').family).toBe('yellow_gold');
  });

  it('gracefully falls back on malformed hex input', () => {
    const palettes = generateSupportPalettes('not-a-color');
    expect(palettes.idol_stage.inputHex).toBe('#E87996');
    expect(palettes.idol_stage.isAchromaticInput).toBe(false);
  });
});
