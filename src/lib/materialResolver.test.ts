import { describe, expect, it } from 'vitest';
import { createBuiltinOverlayState } from '@/data/overlayPresets';
import {
  addAccessoryInstance,
  addCustomAccessoryInstance,
  createTemplateDesign,
  updateRibbonBorderConfig,
} from '@/data/templates';
import { DEFAULT_OVERLAY_TRANSFORM } from '@/lib/b8Geometry';
import type {
  CardDesignState,
  CustomAccessoryAsset,
  CustomOverlayState,
} from '@/types/canvas';
import {
  collectExtraBoardHexes,
  collectTopDesignSwatches,
  resolveMaterialSummary,
} from './materialResolver';

describe('materialResolver', () => {
  it('always includes B8 toploader, border materials, and grouped decor counts', () => {
    const design = createTemplateDesign('ribbon_ita', ['#E87996', '#5B3A82', '#F3C969']);
    const list = resolveMaterialSummary(design);

    expect(list[0].category).toBe('b8_toploader');
    expect(list.some((item) => item.id === 'mat-border-ribbon-outer')).toBe(true);
    expect(list.some((item) => item.id === 'mat-border-ribbon-inner')).toBe(true);

    const bowItem = list.find((item) => item.id === 'mat-decor-bow');
    expect(bowItem?.quantityHint).toBe('共 1 件');

    const bowTieItem = list.find((item) => item.id === 'mat-decor-bow_tie');
    expect(bowTieItem?.quantityHint).toBe('共 1 件');

    const laceUpItem = list.find((item) => item.id === 'mat-decor-ribbon_lace_up');
    expect(laceUpItem?.quantityHint).toBe('共 2 件');

    const broochItem = list.find((item) => item.id === 'mat-decor-bijou_brooch');
    expect(broochItem?.quantityHint).toBe('共 1 件');

    const laceTrimItem = list.find((item) => item.id === 'mat-decor-brush_lace_trim');
    expect(laceTrimItem?.quantityHint).toMatch(/1 條（約 \d+cm）/);

    const gemItem = list.find((item) => item.id === 'mat-decor-rhinestone_gem');
    expect(gemItem?.quantityHint).toBe('共 2 件');

    const roseItem = list.find((item) => item.id === 'mat-decor-ribbon_rose');
    expect(roseItem?.quantityHint).toBe('共 4 件');

    const textItem = list.find((item) => item.id === 'mat-decor-sticker_custom_text');
    expect(textItem?.quantityHint).toBe('共 1 件');

    // 內建透明片應於材料摘要顯示具體款式名稱
    const builtinOverlay = createBuiltinOverlayState('polaroid_frame');
    const withOverlayList = resolveMaterialSummary(design, builtinOverlay);
    const builtinMat = withOverlayList.find((m) => m.id === 'mat-custom-overlay');
    expect(builtinMat?.itemName).toContain('拍立得白邊');
  });

  it('adapts cream glue material entry between single-color and dual-color piping', () => {
    const dual = createTemplateDesign('cream_glue', ['#E87996', '#5B3A82', '#F3C969']);
    const dualList = resolveMaterialSummary(dual);
    expect(dualList.some((i) => i.id === 'mat-border-cream-dual-a')).toBe(true);
    expect(dualList.some((i) => i.id === 'mat-border-cream-dual-b')).toBe(true);

    const single = {
      ...dual,
      borderSegments: dual.borderSegments.map((s) => ({ ...s, color: '#E87996' })),
    };
    const singleList = resolveMaterialSummary(single);
    expect(singleList.some((i) => i.id === 'mat-border-cream-single')).toBe(true);
    expect(singleList.some((i) => i.id === 'mat-border-cream-dual-a')).toBe(false);
  });

  it('includes cross-style mixed accessories and detects extra custom board hexes', () => {
    const base = createTemplateDesign('korean_guka', ['#2D8CE0', '#FAF0E2', '#DFBE74']);
    const { design } = addAccessoryInstance(base, 'cream_heart', '#12AB34');
    const list = resolveMaterialSummary(design);

    expect(list.some((i) => i.id === 'mat-decor-cream_heart')).toBe(true);

    const extras = collectExtraBoardHexes(design, ['#2D8CE0', '#FAF0E2', '#DFBE74']);
    expect(extras).toContain('#12AB34');
  });

  it('summarizes custom uploaded accessories and full-board overlay cleanly while skipping untinted custom hexes', () => {
    const asset: CustomAccessoryAsset = {
      assetId: 'custom-asset-1',
      name: '應援小兔',
      objectUrl: 'blob:http://localhost/bunny',
      naturalWidth: 180,
      naturalHeight: 180,
      aspectRatio: 1,
    };
    const base = createTemplateDesign('ribbon_ita', ['#E87996', '#5B3A82', '#F3C969']);
    const { design: withCustom, addedItem } = addCustomAccessoryInstance(
      base,
      asset,
      '#00FF00'
    );

    // 未開偏色的自定義配件不應把預設 hex 洩漏為額外自訂色
    expect(
      collectExtraBoardHexes(withCustom, ['#E87996', '#5B3A82', '#F3C969'])
    ).not.toContain('#00FF00');

    // 開啟偏色濾鏡（tintEnabled: true）並加上全版透明片
    const tintedDesign = {
      ...withCustom,
      decorItems: withCustom.decorItems.map((i) =>
        i.instanceId === addedItem?.instanceId
          ? { ...i, tintEnabled: true, tintStrength: 0.85, color: '#2288EE' }
          : i
      ),
    };
    const overlay: CustomOverlayState = {
      objectUrl: 'blob:http://localhost/sparkle-frame',
      fileName: 'frame.png',
      naturalWidth: 760,
      naturalHeight: 1010,
      opacity: 0.75,
      tintColor: '#E87996',
      tintStrength: 0.8,
      transform: DEFAULT_OVERLAY_TRANSFORM,
    };

    const list = resolveMaterialSummary(tintedDesign, overlay);
    const customMat = list.find((m) => m.id === 'mat-decor-custom_image');
    expect(customMat?.itemName).toContain('應援小兔');
    expect(customMat?.suggestedHex).toBe('#2288EE');
    expect(customMat?.quantityHint).toBe('共 1 件');

    const overlayMat = list.find((m) => m.id === 'mat-custom-overlay');
    expect(overlayMat?.itemName).toContain('自定義全版透明片');
    expect(overlayMat?.quantityHint).toContain('75%');
    expect(
      collectExtraBoardHexes(tintedDesign, ['#E87996', '#5B3A82', '#F3C969'])
    ).toContain('#2288EE');
  });

  it('resolves 3-layer ribbon border segments and pattern labels accurately', () => {
    let design = createTemplateDesign('ribbon_ita', ['#E87996', '#2E4374', '#E6BE5A']);
    design = updateRibbonBorderConfig(design, {
      outerLace: true,
      ribbonLayers: 2,
      innerTrim: 'lace',
    });
    design = {
      ...design,
      borderSegments: design.borderSegments.map((seg) =>
        seg.id === 'ribbon_outer' ? { ...seg, pattern: 'plaid' } : seg
      ),
    };

    const list = resolveMaterialSummary(design);
    expect(list.some((m) => m.id === 'mat-border-ribbon-lace-skirt')).toBe(true);
    expect(list.some((m) => m.id === 'mat-border-ribbon-mid')).toBe(true);
    expect(
      list.find((m) => m.id === 'mat-border-ribbon-outer')?.itemName
    ).toContain('學院格紋');
    expect(
      list.find((m) => m.id === 'mat-border-ribbon-inner')?.itemName
    ).toContain('細蕾絲');
  });

  it('collects top 5 highest-frequency accessory colors first and falls back to border colors when fewer than 5', () => {
    let design: CardDesignState = {
      ...createTemplateDesign('ribbon_ita', ['#E87996', '#5B3A82', '#F3C969']),
      decorItems: [],
    };
    design = addAccessoryInstance(design, 'cream_heart', '#112233').design;
    design = addAccessoryInstance(design, 'cream_heart', '#112233').design;
    design = addAccessoryInstance(design, 'cream_heart', '#112233').design;
    design = addAccessoryInstance(design, 'bow_tie', '#445566').design;
    design = addAccessoryInstance(design, 'bow_tie', '#445566').design;
    design = addAccessoryInstance(design, 'cream_star', '#778899').design;

    const top5 = collectTopDesignSwatches(design, 5);
    expect(top5).toHaveLength(5);
    // 配件最高頻的顏色優先排前面，且不足 5 色時由底層邊框色補足
    const hexes = top5.map((s) => s.hex);
    expect(new Set(hexes).size).toBe(5);
    expect(hexes[0]).toBe('#112233');
    expect(hexes[1]).toBe('#445566');
    expect(hexes[2]).toBe('#778899');
  });

  it('resolves flat fabric cover material name and swatch size when ribbonLayers is "fabric"', () => {
    let design = createTemplateDesign('ribbon_ita', ['#E87996', '#2E4374', '#E6BE5A']);
    design = updateRibbonBorderConfig(design, {
      outerLace: true,
      ribbonLayers: 'fabric',
      innerTrim: 'satin',
    });

    const list = resolveMaterialSummary(design);
    const fabricMat = list.find((m) => m.id === 'mat-border-ribbon-outer');
    expect(fabricMat?.itemName).toContain('平布套包邊布料');
    expect(fabricMat?.quantityHint).toContain('15×20cm');
    expect(list.some((m) => m.id === 'mat-border-ribbon-mid')).toBe(false);
  });
});
