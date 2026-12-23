import { describe, expect, it } from 'vitest';
import { ACCESSORY_REGISTRY } from '@/data/accessories';
import {
  addAccessoryInstance,
  addCustomAccessoryInstance,
  clampDecorPosition,
  clampDecorScale,
  createTemplateDesign,
  getNextCyclingInstanceId,
  pushRecentCustomColor,
  recolorDesignPreservingLayout,
  recolorDesignWithPalette,
  removeAccessoryByType,
  TEMPLATE_LIST,
} from '@/data/templates';
import { B8_GEOMETRY } from '@/lib/b8Geometry';
import { generateSupportPalettes } from '@/lib/colorEngine';
import type { CustomAccessoryAsset } from '@/types/canvas';
import { buildTwoLayerSvgStrings, DEFAULT_EXPORT_BLEED } from './svgRenderer';

describe('M2 two-layer SVG templates and modular accessories', () => {
  it('builds valid pure decorSvg and shadowSvg strings with bleed margin for all 3 templates', () => {
    for (const tpl of TEMPLATE_LIST) {
      const design = createTemplateDesign(tpl.id, ['#E87996', '#5B3A82', '#F3C969']);
      const { decorSvg, shadowSvg, bleed, width, height } =
        buildTwoLayerSvgStrings(design);

      expect(bleed).toBe(DEFAULT_EXPORT_BLEED);
      expect(width).toBe(380 + DEFAULT_EXPORT_BLEED * 2);
      expect(height).toBe(505 + DEFAULT_EXPORT_BLEED * 2);
      expect(decorSvg).toContain('xmlns="http://www.w3.org/2000/svg"');
      expect(decorSvg).toContain(
        `viewBox="${-bleed} ${-bleed} ${width} ${height}"`
      );
      expect(shadowSvg).toContain(
        `viewBox="${-bleed} ${-bleed} ${width} ${height}"`
      );

      // 亦可指定 bleed=0 取得精準 380x505 viewBox
      const exact = buildTwoLayerSvgStrings(design, 0);
      expect(exact.decorSvg).toContain('viewBox="0 0 380 505" width="380" height="505"');

      // 不可含 foreignObject 或 NaN / undefined 錯誤插值
      expect(decorSvg).not.toContain('foreignObject');
      expect(shadowSvg).not.toContain('foreignObject');
      expect(decorSvg).not.toContain('NaN');
      expect(shadowSvg).not.toContain('NaN');
      expect(decorSvg).not.toContain('undefined');
      expect(shadowSvg).not.toContain('undefined');

      // 確認每個底層邊框至少有 2 個可獨立換色分區
      expect(design.borderSegments.length).toBeGreaterThanOrEqual(2);
    }
  });

  it('keeps default template accessories outside the central 65% safe face core', () => {
    const { safeFaceZone } = B8_GEOMETRY;
    const innerCoreX1 = safeFaceZone.x + 28;
    const innerCoreX2 = safeFaceZone.x + safeFaceZone.width - 28;
    const innerCoreY1 = safeFaceZone.y + 32;
    const innerCoreY2 = safeFaceZone.y + safeFaceZone.height - 32;

    for (const tpl of TEMPLATE_LIST) {
      const design = createTemplateDesign(tpl.id);
      for (const item of design.decorItems) {
        const insideFaceCore =
          item.x > innerCoreX1 &&
          item.x < innerCoreX2 &&
          item.y > innerCoreY1 &&
          item.y < innerCoreY2;
        expect(insideFaceCore, `${tpl.id}:${item.instanceId} should not block face`).toBe(
          false
        );
      }
    }
  });

  it('supports independent recoloring of each border segment (e.g. dual-color cream glue)', () => {
    const design = createTemplateDesign('cream_glue', ['#FF88AA', '#88AAFF', '#FFE066']);
    design.borderSegments = design.borderSegments.map((seg) =>
      seg.id === 'cream_odd'
        ? { ...seg, color: '#112233' }
        : { ...seg, color: '#AABBCC' }
    );

    const { decorSvg } = buildTwoLayerSvgStrings(design);
    expect(decorSvg).toContain('#112233');
    expect(decorSvg).toContain('#AABBCC');
  });

  it('supports modular accessory quantity add/remove with maxCount cap and position clamping', () => {
    let design = createTemplateDesign('cream_glue');
    const maxHearts = ACCESSORY_REGISTRY.cream_heart.maxCount;
    const initialHearts = design.decorItems.filter((i) => i.typeId === 'cream_heart').length;
    expect(initialHearts).toBe(1);

    // 連續新增到上限
    for (let i = initialHearts; i < maxHearts; i++) {
      const res = addAccessoryInstance(design, 'cream_heart', '#FF5588');
      expect(res.addedItem).not.toBeNull();
      design = res.design;
    }

    // 超過上限時不再新增
    const overflow = addAccessoryInstance(design, 'cream_heart', '#FF5588');
    expect(overflow.addedItem).toBeNull();
    expect(design.decorItems.filter((i) => i.typeId === 'cream_heart')).toHaveLength(
      maxHearts
    );

    // 減少一個
    const removed = removeAccessoryByType(design, 'cream_heart');
    expect(removed.removedId).not.toBeNull();
    expect(
      removed.design.decorItems.filter((i) => i.typeId === 'cream_heart')
    ).toHaveLength(maxHearts - 1);

    // 位置（允許表層配件超出卡框外緣）與縮放邊界夾緊（支援放大至 300%）
    expect(clampDecorPosition(-50, 999)).toEqual({ x: -12, y: 521 });
    expect(clampDecorScale(2.8)).toBe(2.8);
    expect(clampDecorScale(3.5)).toBe(3);
    expect(clampDecorScale(0.2)).toBe(0.5);
  });

  it('cycles through multiple instances of the same accessory type in order', () => {
    const design = createTemplateDesign('ribbon_ita');
    // ribbon_ita 預設有 4 個 pearl_corner
    const first = getNextCyclingInstanceId(design.decorItems, 'pearl_corner', null);
    expect(first).toBe('pearl_corner-1');

    const second = getNextCyclingInstanceId(design.decorItems, 'pearl_corner', first);
    expect(second).toBe('pearl_corner-2');

    const third = getNextCyclingInstanceId(design.decorItems, 'pearl_corner', second);
    expect(third).toBe('pearl_corner-3');

    const fourth = getNextCyclingInstanceId(design.decorItems, 'pearl_corner', third);
    expect(fourth).toBe('pearl_corner-4');

    const wrapped = getNextCyclingInstanceId(design.decorItems, 'pearl_corner', fourth);
    expect(wrapped).toBe('pearl_corner-1');

    // 不存在的類型回傳 null
    expect(getNextCyclingInstanceId(design.decorItems, 'cream_crown', null)).toBeNull();
  });

  it('tracks up to 5 deduplicated recently used custom colors (MRU order)', () => {
    let recent: string[] = [];
    for (const hex of ['#111111', '#222222', '#333333', '#444444', '#555555', '#666666']) {
      recent = pushRecentCustomColor(recent, hex);
    }
    expect(recent).toEqual(['#666666', '#555555', '#444444', '#333333', '#222222']);

    // 重複使用既有顏色時應移到最前面而不重複
    recent = pushRecentCustomColor(recent, '#333333');
    expect(recent).toEqual(['#333333', '#666666', '#555555', '#444444', '#222222']);
  });

  it('recolors borders and accessories while preserving custom positions, scale, rotation, and item count', () => {
    let design = createTemplateDesign('ribbon_ita', ['#E87996', '#5B3A82', '#F3C969']);
    // 模擬使用者移動、放大、旋轉並新增一個愛心配件
    design.decorItems = design.decorItems.map((item) =>
      item.instanceId === 'bow-1'
        ? { ...item, x: 120, y: 14, scale: 2.2, rotation: 25 }
        : item
    );
    const added = addAccessoryInstance(design, 'cream_heart', '#123456');
    design = added.design;
    const beforeCount = design.decorItems.length;

    const recolored = recolorDesignPreservingLayout(design, [
      '#1188CC',
      '#224466',
      '#FFCC33',
    ]);

    expect(recolored.decorItems).toHaveLength(beforeCount);
    const movedBow = recolored.decorItems.find((i) => i.instanceId === 'bow-1')!;
    expect(movedBow.x).toBe(120);
    expect(movedBow.y).toBe(14);
    expect(movedBow.scale).toBe(2.2);
    expect(movedBow.rotation).toBe(25);
    expect(movedBow.color).toBe('#1188CC');

    const outerBorder = recolored.borderSegments.find((b) => b.id === 'ribbon_outer')!;
    expect(outerBorder.color).toBe('#1188CC');
  });

  it('applies OKLCH 60:30:10 palette across templates while preserving layout', () => {
    const darkPalette = generateSupportPalettes('#E87996').dark_academy;
    let design = createTemplateDesign('ribbon_ita');
    design.decorItems = design.decorItems.map((i) =>
      i.instanceId === 'bow-1' ? { ...i, x: 95, y: 20, scale: 1.8 } : i
    );

    const styled = recolorDesignWithPalette(design, darkPalette);
    const outer = styled.borderSegments.find((b) => b.id === 'ribbon_outer')!;
    const inner = styled.borderSegments.find((b) => b.id === 'ribbon_inner')!;
    const bow1 = styled.decorItems.find((i) => i.instanceId === 'bow-1')!;

    expect(outer.color).toBe(darkPalette.swatches.primary.hex);
    expect(inner.color).toBe(darkPalette.swatches.secondary.hex);
    // 暗黑學院風主蝴蝶結使用 30% 高對比應援色，並完整保留移動與縮放狀態
    expect(bow1.color).toBe(darkPalette.swatches.secondary.hex);
    expect(bow1.x).toBe(95);
    expect(bow1.y).toBe(20);
    expect(bow1.scale).toBe(1.8);
  });

  it('supports custom uploaded accessories with per-asset cycling, pure SVG output, and tint-aware OKLCH recoloring', () => {
    const assetA: CustomAccessoryAsset = {
      assetId: 'custom-asset-1',
      name: '小貓貼紙',
      objectUrl: 'blob:http://localhost/cat-sticker',
      naturalWidth: 200,
      naturalHeight: 160,
      aspectRatio: 1.25,
    };
    const assetB: CustomAccessoryAsset = {
      assetId: 'custom-asset-2',
      name: '蝴蝶蕾絲',
      objectUrl: 'blob:http://localhost/lace',
      naturalWidth: 120,
      naturalHeight: 240,
      aspectRatio: 0.5,
    };

    let design = createTemplateDesign('korean_guka');
    const firstA = addCustomAccessoryInstance(design, assetA, '#E87996');
    expect(firstA.addedItem).not.toBeNull();
    expect(firstA.addedItem?.tintEnabled).toBe(false);
    design = firstA.design;

    const secondA = addCustomAccessoryInstance(design, assetA, '#E87996');
    expect(secondA.addedItem).not.toBeNull();
    design = secondA.design;

    const firstB = addCustomAccessoryInstance(design, assetB, '#E87996');
    expect(firstB.addedItem).not.toBeNull();
    design = firstB.design;

    // 指定 customAssetId 輪替時，只會在該資產實例間循環
    const cycle1 = getNextCyclingInstanceId(
      design.decorItems,
      'custom_image',
      null,
      assetA.assetId
    );
    const cycle2 = getNextCyclingInstanceId(
      design.decorItems,
      'custom_image',
      cycle1,
      assetA.assetId
    );
    const cycleWrap = getNextCyclingInstanceId(
      design.decorItems,
      'custom_image',
      cycle2,
      assetA.assetId
    );
    expect(cycle1).toBe(firstA.addedItem?.instanceId);
    expect(cycle2).toBe(secondA.addedItem?.instanceId);
    expect(cycleWrap).toBe(firstA.addedItem?.instanceId);

    // buildTwoLayerSvgStrings 必須維持純向量（不可嵌入 blob: URL，確保 iOS Safari 匯出安全）
    const { decorSvg, shadowSvg } = buildTwoLayerSvgStrings(design);
    expect(decorSvg).not.toContain('blob:');
    expect(shadowSvg).not.toContain('blob:');

    // 開啟第二個小貓貼紙的偏色濾鏡後套用新 OKLCH 配方：未偏色者維持原色、已偏色者隨配方聯動
    design = {
      ...design,
      decorItems: design.decorItems.map((item) =>
        item.instanceId === secondA.addedItem?.instanceId
          ? { ...item, tintEnabled: true, color: '#111111' }
          : item
      ),
    };
    const morandi = generateSupportPalettes('#3B82F6').morandi_soft;
    const recolored = recolorDesignWithPalette(design, morandi);
    const untintedItem = recolored.decorItems.find(
      (i) => i.instanceId === firstA.addedItem?.instanceId
    )!;
    const tintedItem = recolored.decorItems.find(
      (i) => i.instanceId === secondA.addedItem?.instanceId
    )!;
    expect(untintedItem.tintEnabled).toBe(false);
    expect(untintedItem.color).toBe('#E87996');
    expect(tintedItem.tintEnabled).toBe(true);
    expect(tintedItem.color).toBe(morandi.swatches.primary.hex);
  });
});
