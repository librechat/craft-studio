import { describe, expect, it } from 'vitest';
import {
  borderSegmentSupportsPattern,
  buildRibbonPatternPreviewSvg,
  DEFAULT_RIBBON_BORDER_CONFIG,
  hoistSvgDefs,
  normalizeRibbonBorderConfig,
  normalizeRibbonPattern,
  RIBBON_PATTERN_LIST,
  resolveRibbonSurface,
  VISIBLE_RIBBON_PATTERNS,
} from './ribbonPatterns';

describe('ribbonPatterns (Milestone 8.7 緞帶花色與三層邊框設定引擎)', () => {
  it('收錄完整 8 款緞帶花色（介面精簡 6 款）且產生唯一無碰撞的 pattern ID', () => {
    expect(RIBBON_PATTERN_LIST.map((p) => p.id)).toEqual([
      'solid',
      'gold_edge',
      'plaid',
      'gingham',
      'stripe',
      'polka_dot',
      'sheer_organdy',
      'custom_texture',
    ]);
    expect(VISIBLE_RIBBON_PATTERNS.map((p) => p.id)).toEqual([
      'solid',
      'plaid',
      'gingham',
      'polka_dot',
      'sheer_organdy',
      'custom_texture',
    ]);

    const sampleCustomTex = {
      href: 'data:image/png;base64,iVBORw0KGgo=',
      naturalWidth: 128,
      naturalHeight: 128,
      tileScale: 1.2,
    };

    const ids = new Set<string>();
    for (const def of RIBBON_PATTERN_LIST) {
      const surface = resolveRibbonSurface('bow-1-p', '#E87996', def.id, {
        customTexture: sampleCustomTex,
      });
      if (def.id === 'solid' || def.id === 'gold_edge') {
        expect(surface.defs).toBe('');
        expect(surface.fill).toBe('#E87996');
        expect(surface.hasCustomTexture).toBe(false);
      } else {
        expect(surface.defs).toContain('<defs>');
        expect(surface.defs).toContain('patternUnits="userSpaceOnUse"');
        expect(surface.fill).toMatch(/^url\(#rp-bow-1-p-/);
        expect(surface.hasCustomTexture).toBe(def.id === 'custom_texture');
        ids.add(surface.fill);
      }
      // 不可含 filter / foreignObject / text / NaN / undefined
      expect(surface.defs).not.toContain('<filter');
      expect(surface.defs).not.toContain('foreignObject');
      expect(surface.defs).not.toContain('NaN');
      expect(surface.defs).not.toContain('undefined');
    }
    expect(ids.size).toBe(6);

    // 尚未上傳自訂圖片時，custom_texture 應安全退回純色填色且 hasCustomTexture 為 false
    const customNoImg = resolveRibbonSurface('bow-1-p', '#E87996', 'custom_texture');
    expect(customNoImg.defs).toBe('');
    expect(customNoImg.fill).toBe('#E87996');
    expect(customNoImg.hasCustomTexture).toBe(false);

    // 水玉圓點在純白未上色狀態下應保留清晰描邊圓點，無灰底
    const whiteDots = resolveRibbonSurface('ribbon_outer', '#FFFFFF', 'polka_dot');
    expect(whiteDots.defs).toContain('<circle');
    expect(whiteDots.defs).not.toContain('NaN');

    // 不同元件即使選同色同花紋，pattern ID 亦不可碰撞
    const a = resolveRibbonSurface('bow-1-p', '#E87996', 'plaid');
    const b = resolveRibbonSurface('bow-2-p', '#E87996', 'plaid');
    expect(a.fill).not.toBe(b.fill);
  });

  it('正確標記滾金線與微透雪紡之專屬質感屬性', () => {
    const gold = resolveRibbonSurface('ribbon_outer', '#1E3A8A', 'gold_edge');
    expect(gold.hasGoldEdge).toBe(true);
    expect(gold.isSheer).toBe(false);
    expect(gold.goldStroke).toMatch(/^#[0-9A-F]{6}$/);

    const sheer = resolveRibbonSurface('ribbon_mid', '#F9A8D4', 'sheer_organdy');
    expect(sheer.isSheer).toBe(true);
    expect(sheer.hasGoldEdge).toBe(false);
    expect(sheer.shadowFactor).toBeLessThan(0.6);
  });

  it('正確區分支援緞帶花色與純蕾絲之邊框分區並安全歸一化三層設定', () => {
    expect(normalizeRibbonPattern('invalid')).toBe('solid');
    expect(normalizeRibbonBorderConfig(null)).toEqual(DEFAULT_RIBBON_BORDER_CONFIG);

    expect(borderSegmentSupportsPattern('ribbon_outer')).toBe(true);
    expect(borderSegmentSupportsPattern('ribbon_mid')).toBe(true);
    expect(borderSegmentSupportsPattern('ribbon_lace_skirt')).toBe(false);
    expect(
      borderSegmentSupportsPattern('ribbon_inner', {
        outerLace: true,
        ribbonLayers: 2,
        innerTrim: 'satin',
      })
    ).toBe(true);
    expect(
      borderSegmentSupportsPattern('ribbon_inner', {
        outerLace: true,
        ribbonLayers: 2,
        innerTrim: 'lace',
      })
    ).toBe(false);
  });

  it('hoistSvgDefs 將分散於各群組的 <defs> 乾淨提升為單一根層 <defs>', () => {
    const raw = `<g id="a"><defs><pattern id="p1"/></defs><rect fill="url(#p1)"/></g><g id="b"><defs><pattern id="p2"/></defs><path fill="url(#p2)"/></g>`;
    const { defsBlock, body } = hoistSvgDefs(raw);
    expect(defsBlock).toContain('<pattern id="p1"/>');
    expect(defsBlock).toContain('<pattern id="p2"/>');
    expect(body).not.toContain('<defs>');
    expect(body).toContain('fill="url(#p1)"');
    expect(body).toContain('fill="url(#p2)"');
  });

  it('產生 8 款即時套色預覽 SVG 縮圖（含自訂紋理有無圖片兩狀態）皆無 NaN 或非法標籤', () => {
    const sampleCustomTex = {
      href: 'data:image/png;base64,iVBORw0KGgo=',
      naturalWidth: 128,
      naturalHeight: 128,
      tileScale: 1,
    };
    for (const def of RIBBON_PATTERN_LIST) {
      const svg = buildRibbonPatternPreviewSvg(def.id, '#FFFFFF', 'test');
      expect(svg).toContain('<svg');
      expect(svg).not.toContain('NaN');
      expect(svg).not.toContain('undefined');
      expect(svg).not.toContain('<text');
    }
    const customWithImg = buildRibbonPatternPreviewSvg(
      'custom_texture',
      '#E87996',
      'test',
      sampleCustomTex
    );
    expect(customWithImg).toContain('data:image/png;base64,iVBORw0KGgo=');
    expect(customWithImg).not.toContain('NaN');
  });
});
