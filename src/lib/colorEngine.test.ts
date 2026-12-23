import { inGamut } from 'culori';
import { describe, expect, it } from 'vitest';
import {
  BEST_MATCH_DELTA_E_THRESHOLD,
  CURATED_DISPLAY_LIMIT,
  CURATED_HUE_GROUPS,
  CURATED_MOOD_LABELS,
  CURATED_PALETTE_SEEDS,
  getBestMatchMoodSet,
  getCuratedPaletteById,
  getRankedCuratedPalettes,
  MAX_BEST_MATCH_PER_MOOD,
  pickDefaultCuratedMood,
} from '@/data/curatedPalettes';
import {
  classifyMaterialColor,
  generateSupportPaletteList,
  generateSupportPalettes,
  getCiede2000Distance,
  guardMuddyYellowHue,
  shiftHueForLightness,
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

  it('generates 5 valid sRGB-clamped 60:30:10 palettes without NaN for all edge cases', () => {
    for (const tc of TEST_CASES) {
      const list = generateSupportPaletteList(tc.hex);
      expect(list).toHaveLength(5);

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

  it('generates vibrant split-complementary Y2K and pastel duo Macaron palettes with hue shifting & muddy-yellow guard (M8)', () => {
    const pinkPalettes = generateSupportPalettes('#EC4899');
    // Y2K 甜酷撞色：高彩度且主副色具強烈對比
    expect(pinkPalettes.y2k_sweet_cool.swatches.primary.oklch.c).toBeGreaterThan(0.13);
    expect(
      getCiede2000Distance(
        pinkPalettes.y2k_sweet_cool.swatches.primary.hex,
        pinkPalettes.y2k_sweet_cool.swatches.secondary.hex
      )
    ).toBeGreaterThan(20);

    // 馬卡龍雙色：主副色皆為高明度清甜粉彩，點綴色壓低明度穩重心
    expect(pinkPalettes.macaron_duo.swatches.primary.oklch.l).toBeGreaterThan(0.78);
    expect(pinkPalettes.macaron_duo.swatches.secondary.oklch.l).toBeGreaterThan(0.78);
    expect(pinkPalettes.macaron_duo.swatches.accent.oklch.l).toBeLessThan(0.65);

    // Hue Shifting：調亮向暖光偏轉、調暗向冷影偏轉
    expect(shiftHueForLightness(200, 0.25)).toBeLessThan(200);
    expect(shiftHueForLightness(200, -0.25)).toBeGreaterThan(200);

    // 暗黃泥巴防呆：90° 檸檬黃壓暗到 L=0.50 時應往暖焦糖（< 76°）偏移
    expect(guardMuddyYellowHue(90, 0.5)).toBeLessThan(78);
  });

  it('maintains a balanced 120-palette library across 5 moods × 12 hue groups and returns diverse Top-6 matches', () => {
    // 1. 總數 120 組、ID 不重複、所有 Hex 皆合法且 60% 主色與 30% 配色對比清晰
    expect(CURATED_PALETTE_SEEDS).toHaveLength(120);
    const idSet = new Set(CURATED_PALETTE_SEEDS.map((s) => s.id));
    expect(idSet.size).toBe(120);

    for (const seed of CURATED_PALETTE_SEEDS) {
      for (const hex of seed.hexes) {
        expect(hex, `${seed.id}`).toMatch(/^#[0-9A-F]{6}$/);
        expect(isInSrgb(hex)).toBe(true);
      }
      expect(
        getCiede2000Distance(seed.hexes[0], seed.hexes[1]),
        `${seed.id} primary vs secondary contrast`
      ).toBeGreaterThan(10);
    }

    // 2. 每個分類皆有剛好 24 組，且 12 個常見色系在每個分類各佔剛好 2 組（全色輪均衡覆蓋）
    expect(CURATED_MOOD_LABELS).toHaveLength(5);
    expect(CURATED_HUE_GROUPS).toHaveLength(12);
    for (const { id: moodId } of CURATED_MOOD_LABELS) {
      const inMood = CURATED_PALETTE_SEEDS.filter((s) => s.mood === moodId);
      expect(inMood).toHaveLength(24);
      for (const hueGroup of CURATED_HUE_GROUPS) {
        const count = inMood.filter((s) => s.hueGroup === hueGroup).length;
        expect(count, `${moodId}:${hueGroup}`).toBe(2);
      }

      // 呈現時每分類永遠只回傳色差排名前 6 組（3×2 排版）
      const topSix = getRankedCuratedPalettes('#E87996', moodId);
      expect(topSix).toHaveLength(CURATED_DISPLAY_LIMIT);
      expect(topSix[0].matchDeltaE).toBeLessThanOrEqual(topSix[1].matchDeltaE);
    }

    // 3. 驗證全色輪 12 種常見偶像應援主色，每個色系都能命中嚴格「最搭」（ΔE <= 6.0）且每分類最多僅標記 2 張
    const sample12Hues = [
      '#E63956', // 紅
      '#F4A5BA', // 粉
      '#FF8C42', // 橘
      '#FDE073', // 黃
      '#7ED957', // 綠
      '#8EE3C8', // 薄荷
      '#69B4F2', // 天藍
      '#2563EB', // 寶藍
      '#C3A6E8', // 紫
      '#EC4899', // 洋紅
      '#8C624A', // 棕
      '#1D1E24', // 黑
    ];
    for (const hex of sample12Hues) {
      const mood = pickDefaultCuratedMood(hex);
      const topSix = getRankedCuratedPalettes(hex, mood);
      expect(topSix[0].matchDeltaE, `best match for ${hex} in ${mood}`).toBeLessThanOrEqual(
        BEST_MATCH_DELTA_E_THRESHOLD
      );
      expect(topSix[0].isBestMatch).toBe(true);
      const bestCount = topSix.filter((item) => item.isBestMatch).length;
      expect(bestCount, `strict best-match cap for ${hex}`).toBeLessThanOrEqual(
        MAX_BEST_MATCH_PER_MOOD
      );
    }

    // 4. 若多個分類皆有嚴格最搭，應打開最左側分類（例如 #8EE3C8 同時命中 sweet 與 fresh → 開最左 sweet）；
    //    若僅特定分類命中嚴格最搭，精準打開該分類
    expect(pickDefaultCuratedMood('#F7A8B8')).toBe('sweet');
    expect(pickDefaultCuratedMood('#8EE3C8')).toBe('sweet');
    expect(pickDefaultCuratedMood('#38B6B2')).toBe('fresh');
    expect(pickDefaultCuratedMood('#9E5B9B')).toBe('dreamy');
    expect(pickDefaultCuratedMood('#1D1E24')).toBe('cool');
    expect(pickDefaultCuratedMood('#2F5D50')).toBe('vintage');

    const freshOnly = getRankedCuratedPalettes('#8EE3C8', 'fresh');
    expect(freshOnly.every((item) => item.seed.mood === 'fresh')).toBe(true);
    expect(freshOnly[0].seed.id).toBe('fr-mint-1');

    const byId = getCuratedPaletteById('sw-pink-1');
    expect(byId?.curatedId).toBe('sw-pink-1');
    expect(byId?.swatches.primary.hex).toBe('#F7A8B8');

    // 5. 當極端螢光色在全部 5 分類 30 組中皆無色差 <= 6.0 時，僅幫全體第 1 名標示「最搭」並自動開啟該分類
    const extremeNeon = '#00FF00';
    const all30 = CURATED_MOOD_LABELS.flatMap(({ id }) =>
      getRankedCuratedPalettes(extremeNeon, id)
    );
    expect(all30).toHaveLength(30);
    expect(all30.every((item) => item.matchDeltaE > BEST_MATCH_DELTA_E_THRESHOLD)).toBe(
      true
    );
    const fallbackBestItems = all30.filter((item) => item.isBestMatch);
    expect(fallbackBestItems).toHaveLength(1);
    const minDeltaAcrossAll30 = Math.min(...all30.map((i) => i.matchDeltaE));
    expect(fallbackBestItems[0].matchDeltaE).toBe(minDeltaAcrossAll30);

    const bestMoods = getBestMatchMoodSet(extremeNeon);
    expect(bestMoods.size).toBe(1);
    expect(pickDefaultCuratedMood(extremeNeon)).toBe(fallbackBestItems[0].seed.mood);
  });
});
