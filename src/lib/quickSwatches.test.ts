import { describe, expect, it } from 'vitest';
import { generateSupportPaletteList } from './colorEngine';
import {
  buildQuickStripColors,
  DEFAULT_METALLIC_QUICK_HEXES,
  EMPTY_PAINTED_COLOR_HISTORY,
  recordPaintedColor,
  resolveAutoSelectedBorderSegment,
  resolveSmartAccessoryColors,
} from './quickSwatches';

describe('quickSwatches & smart UX helpers', () => {
  it('聰明預設色依配件材質區隔 60% 主邊框色，避免全部撞色', () => {
    const palette = generateSupportPaletteList('#E87996')[0];
    const primary = palette.swatches.primary.hex;
    const secondary = palette.swatches.secondary.hex;
    const accent = palette.swatches.accent.hex;

    expect(resolveSmartAccessoryColors('pearl_dot', palette, primary)).toEqual({
      color: '#FFFFFF',
    });
    expect(resolveSmartAccessoryColors('brush_lace_trim', palette, primary)).toEqual({
      color: '#FFFFFF',
    });
    expect(resolveSmartAccessoryColors('brush_lace_double', palette, primary)).toEqual({
      color: '#FFFFFF',
    });
    expect(resolveSmartAccessoryColors('clear_bubble', palette, primary)).toEqual({
      color: '#FFFFFF',
    });
    expect(resolveSmartAccessoryColors('clear_bubble_single', palette, primary)).toEqual({
      color: '#FFFFFF',
    });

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

    expect(resolveSmartAccessoryColors('bow_tie', palette, primary)).toEqual({
      color: secondary,
    });
    expect(resolveSmartAccessoryColors('brush_metal_chain', palette, primary)).toEqual({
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

    expect(
      resolveAutoSelectedBorderSegment(
        { ...baseCfg, outerLace: true },
        { outerLace: false },
        [{ id: 'ribbon_outer', label: '外緞帶', color: '#E87996' }]
      )
    ).toBeNull();
  });

  it('快捷色條預設顯示金／銀／玫金，總數 <= 5 時全保留，超過 5 色後優先汰換低頻金屬色', () => {
    const recipe = ['#E87996', '#FFF5F8', '#3B82F6'];

    // 初始 0 使用色：預設顯示金、銀、玫瑰金
    const initial = buildQuickStripColors(recipe, EMPTY_PAINTED_COLOR_HISTORY, 5);
    expect(initial.recipeColors).toEqual(recipe);
    expect(initial.extraColors).toEqual([...DEFAULT_METALLIC_QUICK_HEXES]);

    // 使用 2 個非配方色後總共 5 色（2 自訂 + 3 金屬），三款金屬色皆完整保留
    let history = EMPTY_PAINTED_COLOR_HISTORY;
    history = recordPaintedColor(history, '#111111');
    history = recordPaintedColor(history, '#222222');
    const atFive = buildQuickStripColors(recipe, history, 5);
    expect(atFive.extraColors).toEqual([
      '#222222',
      '#111111',
      '#D4AF37',
      '#C8D0D8',
      '#E0A29A',
    ]);

    // 先多次點選「玫瑰金 (#E0A29A)」提高頻率（2 次），再新增第 3 個自訂色 #333333（總數 6 > 5）
    // 應優先汰換未使用（頻率 0）且序位較後的「銀 (#C8D0D8)」，保留高頻的玫瑰金！
    history = recordPaintedColor(history, '#E0A29A');
    history = recordPaintedColor(history, '#E0A29A');
    history = recordPaintedColor(history, '#333333');
    const evictedSilver = buildQuickStripColors(recipe, history, 5);
    expect(evictedSilver.extraColors).toHaveLength(5);
    expect(evictedSilver.extraColors).toContain('#E0A29A');
    expect(evictedSilver.extraColors).toContain('#D4AF37');
    expect(evictedSilver.extraColors).not.toContain('#C8D0D8');

    // 再新增 #444444、#555555、#666666：先汰換未用的金 (#D4AF37)，高頻的玫瑰金 (2 次) 仍會被保留！
    history = recordPaintedColor(history, '#444444');
    history = recordPaintedColor(history, '#555555');
    history = recordPaintedColor(history, '#666666');
    const afterMany = buildQuickStripColors(recipe, history, 5);
    expect(afterMany.extraColors).toHaveLength(5);
    expect(afterMany.extraColors).toContain('#E0A29A');
    expect(afterMany.extraColors).not.toContain('#D4AF37');
    expect(afterMany.extraColors).not.toContain('#111111');
  });

  it('快捷色條自動排除與目前 3 個應援配方色重複的金屬色', () => {
    const recipeWithGold = ['#E87996', '#FFF5F8', '#D4AF37'];
    const res = buildQuickStripColors(recipeWithGold, EMPTY_PAINTED_COLOR_HISTORY, 5);
    expect(res.extraColors).toEqual(['#C8D0D8', '#E0A29A']);
  });
});
