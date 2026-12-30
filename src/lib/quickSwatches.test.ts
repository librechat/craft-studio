import { describe, expect, it } from 'vitest';
import { generateSupportPaletteList } from './colorEngine';
import {
  buildQuickStripColors,
  pushRecentPaintedColor,
  resolveAutoSelectedBorderSegment,
  resolveSmartAccessoryColors,
} from './quickSwatches';

describe('quickSwatches & smart UX helpers', () => {
  it('聰明預設色依配件材質區隔 60% 主邊框色，避免全部撞色', () => {
    const palette = generateSupportPaletteList('#E87996')[0];
    const primary = palette.swatches.primary.hex;
    const secondary = palette.swatches.secondary.hex;
    const accent = palette.swatches.accent.hex;

    // 珍珠／蕾絲／透明件一律預設純白
    expect(resolveSmartAccessoryColors('pearl_dot', palette, primary)).toEqual({
      color: '#FFFFFF',
    });
    expect(resolveSmartAccessoryColors('ribbon_lace_trim', palette, primary)).toEqual({
      color: '#FFFFFF',
    });
    expect(resolveSmartAccessoryColors('clear_bubble', palette, primary)).toEqual({
      color: '#FFFFFF',
    });

    // 雙色主件提供對比雙色
    expect(resolveSmartAccessoryColors('bow', palette, primary)).toEqual({
      color: secondary,
      accentColor: primary,
    });
    expect(resolveSmartAccessoryColors('bijou_brooch', palette, primary)).toEqual({
      color: primary,
      accentColor: accent,
    });
    expect(resolveSmartAccessoryColors('cream_crown', palette, primary)).toEqual({
      color: accent,
      accentColor: primary,
    });

    // 領結與耳飾走 30% 輔色；金屬鍊／水鑽／甜點走 10% 點綴色
    expect(resolveSmartAccessoryColors('bow_tie', palette, primary)).toEqual({
      color: secondary,
    });
    expect(resolveSmartAccessoryColors('chain_metal_draped', palette, primary)).toEqual({
      color: accent,
    });
    expect(resolveSmartAccessoryColors('fruit_strawberry', palette, primary)).toEqual({
      color: accent,
    });
  });

  it('開啟邊框層時自動選中對應新分區，關閉或無變更則不強制選取', () => {
    const baseCfg = {
      outerLace: false,
      ribbonLayers: 1 as const,
      innerTrim: 'satin' as const,
    };

    expect(
      resolveAutoSelectedBorderSegment(baseCfg, { outerLace: true }, [
        { id: 'ribbon_lace_skirt', label: '大蕾絲', color: '#FFFFFF' },
        { id: 'ribbon_outer', label: '外緞帶', color: '#E87996' },
      ])
    ).toBe('ribbon_lace_skirt');

    expect(
      resolveAutoSelectedBorderSegment(baseCfg, { ribbonLayers: 2 }, [
        { id: 'ribbon_outer', label: '外緞帶', color: '#E87996' },
        { id: 'ribbon_mid', label: '內緞帶', color: '#FFF5F8' },
      ])
    ).toBe('ribbon_mid');

    expect(
      resolveAutoSelectedBorderSegment(
        { ...baseCfg, innerTrim: 'none' },
        { innerTrim: 'lace' },
        [
          { id: 'ribbon_outer', label: '外緞帶', color: '#E87996' },
          { id: 'ribbon_inner', label: '內細蕾絲', color: '#FFFFFF' },
        ]
      )
    ).toBe('ribbon_inner');

    // 關閉邊框層不自動選取
    expect(
      resolveAutoSelectedBorderSegment(
        { ...baseCfg, outerLace: true },
        { outerLace: false },
        [{ id: 'ribbon_outer', label: '外緞帶', color: '#E87996' }]
      )
    ).toBeNull();
  });

  it('情境快選色條嚴格排除目前 3 個應援配方色，並取最近使用的 3 個非配方色', () => {
    let recent: string[] = [];
    recent = pushRecentPaintedColor(recent, '#111111');
    recent = pushRecentPaintedColor(recent, '#E87996'); // 與配方色重疊
    recent = pushRecentPaintedColor(recent, '#222222');
    recent = pushRecentPaintedColor(recent, '#333333');
    recent = pushRecentPaintedColor(recent, '#444444');
    recent = pushRecentPaintedColor(recent, '#222222'); // 移到最前

    const res = buildQuickStripColors(
      ['#E87996', '#FFF5F8', '#D4AF37'],
      recent,
      3
    );
    expect(res.recipeColors).toEqual(['#E87996', '#FFF5F8', '#D4AF37']);
    expect(res.recentNonRecipeColors).toEqual(['#222222', '#444444', '#333333']);
  });
});
