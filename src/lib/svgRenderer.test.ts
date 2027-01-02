import { describe, expect, it } from 'vitest';
import { ACCESSORY_LIST, ACCESSORY_REGISTRY } from '@/data/accessories';
import { BUILTIN_OVERLAY_LIST } from '@/data/overlayPresets';
import {
  addAccessoryInstance,
  addCustomAccessoryInstance,
  bringDecorItemToFront,
  clampDecorPosition,
  clampDecorScale,
  createTemplateDesign,
  getNextCyclingInstanceId,
  pushRecentCustomColor,
  recolorDesignPreservingLayout,
  recolorDesignWithPalette,
  removeAccessoryByType,
  TEMPLATE_LIST,
  toggleDecorFlipX,
  updateDecorCustomText,
  updateRibbonBorderConfig,
  VISIBLE_TEMPLATE_LIST,
} from '@/data/templates';
import { B8_GEOMETRY } from '@/lib/b8Geometry';
import { generateSupportPalettes } from '@/lib/colorEngine';
import { buildMangaTokens, MANGA_INK, MANGA_SHADOW_FILL } from '@/lib/mangaVectorStyle';
import type { CustomAccessoryAsset } from '@/types/canvas';
import {
  buildDecorTransform,
  buildOrderedCanvasItemChunks,
  buildTwoLayerSvgStrings,
  DEFAULT_EXPORT_BLEED,
} from './svgRenderer';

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
    const innerCoreY2 = safeFaceZone.y + safeFaceZone.height - 60;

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
    let design = createTemplateDesign('ribbon_ita');
    // ribbon_ita 預設有 1 個 brush_lace_trim，再新增 2 個驗證 3 件循環輪替
    design = addAccessoryInstance(design, 'brush_lace_trim', '#FFFFFF').design;
    design = addAccessoryInstance(design, 'brush_lace_trim', '#FFFFFF').design;
    const first = getNextCyclingInstanceId(design.decorItems, 'brush_lace_trim', null);
    expect(first).toBe('brush_lace_trim-1');

    const second = getNextCyclingInstanceId(design.decorItems, 'brush_lace_trim', first);
    expect(second).toBe('brush_lace_trim-2');

    const third = getNextCyclingInstanceId(design.decorItems, 'brush_lace_trim', second);
    expect(third).toBe('brush_lace_trim-3');

    const wrapped = getNextCyclingInstanceId(design.decorItems, 'brush_lace_trim', third);
    expect(wrapped).toBe('brush_lace_trim-1');

    // 不存在的類型回傳 null
    expect(getNextCyclingInstanceId(design.decorItems, 'cream_crown', null)).toBeNull();
  });

  it('M6.5 manga vector standard: renders crisp black-outline white-fill when uncolored, supports dual-color bow, replaces corner chain, and ships 3 built-in overlays', () => {
    // 1. 所有 3 套邊框在純白未上色狀態下皆須為黑邊（MANGA_INK）+ 白底（#FFFFFF），且零 <text> / <filter>
    for (const tpl of TEMPLATE_LIST) {
      const whiteDesign = createTemplateDesign(tpl.id, ['#FFFFFF', '#FFFFFF', '#FFFFFF']);
      whiteDesign.borderSegments = whiteDesign.borderSegments.map((s) => ({
        ...s,
        color: '#FFFFFF',
      }));
      whiteDesign.decorItems = whiteDesign.decorItems.map((i) => ({
        ...i,
        color: '#FFFFFF',
        accentColor: '#FFFFFF',
      }));

      const { decorSvg, borderDecorSvg, shadowSvg } = buildTwoLayerSvgStrings(whiteDesign);
      expect(decorSvg).toContain(MANGA_INK);
      expect(decorSvg).toContain('#FFFFFF');
      expect(borderDecorSvg).not.toContain('<text');
      expect(decorSvg).not.toContain('<filter');
      expect(shadowSvg).not.toContain('<filter');
    }

    // 2. 雙層蝴蝶結支援外層主色與內層輔色獨立渲染
    expect(ACCESSORY_REGISTRY.bow.dualColor).toBeDefined();
    const bowMarkup = ACCESSORY_REGISTRY.bow.renderDecor({
      instanceId: 'bow-dual-test',
      typeId: 'bow',
      label: '雙層蝴蝶結 #1',
      x: 190,
      y: 34,
      scale: 1,
      rotation: 0,
      color: '#E87996',
      accentColor: '#D4AF37',
    });
    expect(bowMarkup).toContain('#E87996');
    expect(bowMarkup).toContain('#D4AF37');
    expect(bowMarkup).toContain(MANGA_INK);

    // 3. 配件庫包含 6 款拉弧路徑筆刷、蝴蝶結與緞帶配件，且已完全移除 7 款舊式固定鍊條／直條蕾絲與舊版四角珠鍊
    const visibleIds = ACCESSORY_LIST.map((d) => d.typeId);
    expect(visibleIds).toContain('brush_pearl_chain');
    expect(visibleIds).toContain('brush_metal_chain');
    expect(visibleIds).toContain('brush_lace_trim');
    expect(visibleIds).toContain('brush_lace_double');
    expect(visibleIds).toContain('brush_ribbon_pleat');
    expect(visibleIds).toContain('brush_ribbon_flat');
    expect(visibleIds).toContain('bow');
    expect(visibleIds).toContain('bow_tie');
    expect(visibleIds).toContain('ribbon_lace_up');
    expect(visibleIds).toContain('ribbon_lace_corner');
    expect(visibleIds).toContain('ribbon_rose');
    expect(visibleIds).toContain('bijou_brooch');
    expect(visibleIds).not.toContain('pearl_corner');
    expect(visibleIds).not.toContain('ribbon_lace_trim');
    expect(visibleIds).not.toContain('chain_draped');
    expect(visibleIds).not.toContain('chain_vertical_u');
    expect(visibleIds).not.toContain('chain_horizontal');
    expect(visibleIds).not.toContain('chain_metal_draped');
    expect(visibleIds).not.toContain('chain_metal_u');
    expect(visibleIds).not.toContain('chain_metal_swag');

    // 無尾領結為單色配件（無 dualColor）；有尾蝴蝶結與寶石花盤扣支援雙色換色
    expect(ACCESSORY_REGISTRY.bow_tie.dualColor).toBeUndefined();
    expect(ACCESSORY_REGISTRY.bijou_brooch.dualColor).toBeDefined();

    // 所有配件點選新增至畫板時一律預設保持水平（rotation: 0），與配件庫圖示方向一致；
    // 且全數配件在未上色（#FFFFFF）狀態下皆須為黑邊（MANGA_INK）＋純白填充，零 <text> / <filter> / NaN
    expect(ACCESSORY_LIST.length).toBeGreaterThanOrEqual(52);
    for (const def of ACCESSORY_LIST) {
      const emptyDesign = {
        ...createTemplateDesign('ribbon_ita'),
        decorItems: [],
      };
      const added = addAccessoryInstance(emptyDesign, def.typeId, '#FFFFFF');
      expect(added.addedItem?.rotation, `${def.typeId} should spawn at 0 deg`).toBe(0);

      const whiteMarkup = def.renderDecor(added.addedItem!);
      const coloredMarkup = def.renderDecor({
        ...added.addedItem!,
        color: '#E87996',
        accentColor: '#D4AF37',
      });
      const shadowMarkup = def.renderShadow(added.addedItem!);

      expect(whiteMarkup, `${def.typeId} uncolored ink`).toContain(MANGA_INK);
      expect(whiteMarkup, `${def.typeId} uncolored white fill`).toContain('#FFFFFF');
      expect(coloredMarkup, `${def.typeId} colored fill`).toContain('#E87996');
      if (def.typeId !== 'sticker_custom_text') {
        expect(whiteMarkup).not.toContain('<text');
      }
      expect(whiteMarkup).not.toContain('<filter');
      expect(whiteMarkup).not.toContain('foreignObject');
      expect(whiteMarkup).not.toContain('NaN');
      expect(whiteMarkup).not.toContain('undefined');
      expect(shadowMarkup).not.toContain('<filter');
      expect(shadowMarkup).not.toContain('NaN');
    }

    expect(
      ACCESSORY_REGISTRY.pearl_corner.renderDecor({
        instanceId: 'legacy-1',
        typeId: 'pearl_corner',
        label: '舊版',
        x: 40,
        y: 44,
        scale: 1,
        rotation: 0,
        color: '#FFFFFF',
      })
    ).toContain(MANGA_INK);

    // 4. 4 款內建透明片（拍立得白邊／蕾絲窗框／星幻閃膜／雷射全息膜）皆符合 690x980 與零 WebKit 禁用標籤規範
    expect(BUILTIN_OVERLAY_LIST.map((p) => p.id)).toEqual([
      'polaroid_frame',
      'lace_window',
      'holo_sparkle',
      'holo_prism',
    ]);
    for (const preset of BUILTIN_OVERLAY_LIST) {
      expect(preset.naturalWidth).toBe(690);
      expect(preset.naturalHeight).toBe(980);
      expect(preset.dataUrl.startsWith('data:image/svg+xml;charset=utf-8,')).toBe(true);
      expect(preset.svgString).not.toContain('<text');
      expect(preset.svgString).not.toContain('<filter');
      expect(preset.svgString).not.toContain('foreignObject');
    }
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

    // 開啟第二個小貓貼紙的偏色濾鏡後套用新 OKLCH 配方：未偏色者維持原圖、已偏色者隨配方更新色票
    design = {
      ...design,
      decorItems: design.decorItems.map((i) =>
        i.instanceId === secondA.addedItem?.instanceId
          ? { ...i, tintEnabled: true, tintStrength: 0.85, color: '#111111' }
          : i
      ),
    };
    const morandi = generateSupportPalettes('#3B82F6').morandi_soft;
    const recolored = recolorDesignWithPalette(design, morandi);
    const plainItem = recolored.decorItems.find(
      (i) => i.instanceId === firstA.addedItem?.instanceId
    )!;
    const tintedItem = recolored.decorItems.find(
      (i) => i.instanceId === secondA.addedItem?.instanceId
    )!;
    expect(plainItem.tintEnabled).toBe(false);
    expect(plainItem.color).toBe('#E87996');
    expect(tintedItem.tintEnabled).toBe(true);
    expect(tintedItem.color).toBe(morandi.swatches.primary.hex);
  });

  it('M12.5 supports flipX (disabled on custom text), bringDecorItemToFront, and unified ordered canvas chunks', () => {
    const asset: CustomAccessoryAsset = {
      assetId: 'custom-asset-z',
      name: '自訂貼紙',
      objectUrl: 'blob:http://localhost/z',
      naturalWidth: 160,
      naturalHeight: 160,
      aspectRatio: 1,
    };

    let design = createTemplateDesign('ribbon_ita');
    const customRes = addCustomAccessoryInstance(design, asset, '#FFFFFF');
    design = customRes.design;
    const textRes = addAccessoryInstance(design, 'sticker_custom_text', '#E87996');
    design = textRes.design;
    design = updateDecorCustomText(design, textRes.addedItem!.instanceId, '推し最高', 'block');

    // 一般配件可水平鏡像翻轉，文字貼紙強制忽略 flipX
    const bowId = design.decorItems[0].instanceId;
    design = toggleDecorFlipX(design, bowId);
    design = toggleDecorFlipX(design, textRes.addedItem!.instanceId);
    const flippedBow = design.decorItems.find((i) => i.instanceId === bowId)!;
    const textItem = design.decorItems.find(
      (i) => i.instanceId === textRes.addedItem!.instanceId
    )!;
    expect(flippedBow.flipX).toBe(true);
    expect(buildDecorTransform(flippedBow)).toContain('scale(-');
    expect(textItem.flipX).toBeUndefined();
    expect(buildDecorTransform(textItem)).not.toContain('scale(-');

    // 置頂（Bring to Front）可將第一個內建配件移到 custom_image 與文字貼紙上方
    design = bringDecorItemToFront(design, bowId);
    expect(design.decorItems[design.decorItems.length - 1].instanceId).toBe(bowId);

    // buildOrderedCanvasItemChunks 須依實際陣列順序切分：[svg, custom_image, svg]
    const chunks = buildOrderedCanvasItemChunks(design);
    expect(chunks.map((c) => c.kind)).toEqual(['svg', 'custom_image', 'svg']);
    const topSvg = chunks[2].kind === 'svg' ? chunks[2].svg : '';
    expect(topSvg).toContain(bowId);
    expect(topSvg).toContain('推し最高');
  });

  it('M8.7 hides cream_glue from visible selector while supporting 3-layer ribbon borders and 6 ribbon patterns with root-hoisted defs', () => {
    // 1. 前端風格選單暫時隱藏奶油膠，僅保留絲帶與韓系貼紙；底層 TEMPLATE_LIST 仍保留相容
    expect(VISIBLE_TEMPLATE_LIST.map((t) => t.id)).toEqual([
      'ribbon_ita',
      'korean_guka',
    ]);
    expect(TEMPLATE_LIST.map((t) => t.id)).toContain('cream_glue');

    // 2. 測試三層絲帶組合邊框：底層大蕾絲＋雙層緞帶＋內圈細蕾絲／細緞帶／無
    let design = createTemplateDesign('ribbon_ita', ['#E87996', '#2E4374', '#E6BE5A']);
    design = updateRibbonBorderConfig(design, {
      outerLace: true,
      ribbonLayers: 2,
      innerTrim: 'satin',
    });
    expect(design.borderSegments.map((s) => s.id)).toEqual([
      'ribbon_lace_skirt',
      'ribbon_outer',
      'ribbon_mid',
      'ribbon_inner',
    ]);

    // 為各緞帶分區與緞帶類配件套用不同花色
    design = {
      ...design,
      borderSegments: design.borderSegments.map((seg) => {
        if (seg.id === 'ribbon_outer') return { ...seg, pattern: 'plaid' };
        if (seg.id === 'ribbon_mid') return { ...seg, pattern: 'sheer_organdy' };
        if (seg.id === 'ribbon_inner') return { ...seg, pattern: 'gold_edge' };
        return seg;
      }),
      decorItems: design.decorItems.map((item) => {
        if (item.typeId === 'bow') {
          return { ...item, pattern: 'gingham', accentPattern: 'sheer_organdy' };
        }
        if (item.typeId === 'bow_tie') {
          return { ...item, pattern: 'stripe' };
        }
        if (item.typeId === 'ribbon_lace_up') {
          return { ...item, pattern: 'gold_edge' };
        }
        return item;
      }),
    };

    const { decorSvg, shadowSvg } = buildTwoLayerSvgStrings(design);
    // 所有 <pattern> 必須集中提升至單一根層 <defs> 且無重複 <defs> 巢狀
    const defsMatches = decorSvg.match(/<defs>/g) ?? [];
    expect(defsMatches).toHaveLength(1);
    expect(decorSvg).toContain('rp-border-ribbon_outer-plaid-');
    expect(decorSvg).toContain('rp-border-ribbon_mid-sheer_organdy-');
    expect(decorSvg).toContain('rp-bow-1-p-gingham-');
    expect(decorSvg).toContain('rp-bow-1-a-sheer_organdy-');
    expect(decorSvg).toContain('rp-bow_tie-1-stripe-');
    expect(decorSvg).not.toContain('NaN');
    expect(decorSvg).not.toContain('undefined');
    expect(decorSvg).not.toContain('<filter');
    expect(shadowSvg).not.toContain('<filter');

    // 切換為內圈「無」與內圈「細蕾絲」均能乾淨產出 SVG
    const noInner = updateRibbonBorderConfig(design, { innerTrim: 'none' });
    expect(noInner.borderSegments.map((s) => s.id)).toEqual([
      'ribbon_lace_skirt',
      'ribbon_outer',
      'ribbon_mid',
    ]);
    expect(buildTwoLayerSvgStrings(noInner).decorSvg).not.toContain('ribbon_inner');

    const laceInner = updateRibbonBorderConfig(design, { innerTrim: 'lace' });
    expect(laceInner.borderSegments.find((s) => s.id === 'ribbon_inner')?.label).toBe(
      '內側細蕾絲滾邊'
    );
    expect(buildTwoLayerSvgStrings(laceInner).decorSvg).toContain('ribbon_inner');
  });

  it('uncolored SVG calibration: #FFFFFF borders, accessories, and lace overlay stay 100% opaque pure white with zero gray cast and separated cast-shadow layers', () => {
    const whiteTokens = buildMangaTokens('#FFFFFF');
    expect(whiteTokens.isUncoloredWhite).toBe(true);
    expect(whiteTokens.fill).toBe('#FFFFFF');
    expect(whiteTokens.shade).toBe('#FFFFFF');
    expect(whiteTokens.shadeOpacity).toBe(0);

    // 淡粉／米白等非純白色不應被誤判為未上色純白
    expect(buildMangaTokens('#FFF5F8').isUncoloredWhite).toBe(false);
    expect(buildMangaTokens('#F8F3E9').isUncoloredWhite).toBe(false);

    // 1. 檢查全部 3 套邊框（包含絲帶三層開啟＋細緞帶／細蕾絲）於無上色 #FFFFFF 狀態下：零灰底、零半透白底
    const whiteBorderConfigs: Array<{
      templateId: 'ribbon_ita' | 'cream_glue' | 'korean_guka';
      patch?: {
        outerLace?: boolean;
        ribbonLayers?: 1 | 2 | 'fabric';
        innerTrim?: 'none' | 'satin' | 'lace';
      };
    }> = [
      { templateId: 'ribbon_ita', patch: { outerLace: true, ribbonLayers: 2, innerTrim: 'satin' } },
      { templateId: 'ribbon_ita', patch: { outerLace: true, ribbonLayers: 2, innerTrim: 'lace' } },
      { templateId: 'ribbon_ita', patch: { outerLace: true, ribbonLayers: 'fabric', innerTrim: 'lace' } },
      { templateId: 'cream_glue' },
      { templateId: 'korean_guka' },
    ];

    for (const cfg of whiteBorderConfigs) {
      let design = createTemplateDesign(cfg.templateId, ['#FFFFFF', '#FFFFFF', '#FFFFFF']);
      if (cfg.patch) {
        design = updateRibbonBorderConfig(design, cfg.patch);
      }
      design = {
        ...design,
        borderSegments: design.borderSegments.map((s) => ({
          ...s,
          color: '#FFFFFF',
          pattern: 'solid',
        })),
        decorItems: design.decorItems.map((i) => ({
          ...i,
          color: '#FFFFFF',
          accentColor: '#FFFFFF',
          pattern: 'solid',
          accentPattern: 'solid',
        })),
      };

      const svgs = buildTwoLayerSvgStrings(design);
      expect(svgs.borderDecorSvg).toContain('#FFFFFF');
      expect(svgs.borderDecorSvg).not.toContain(MANGA_SHADOW_FILL);
      expect(svgs.borderDecorSvg).not.toContain('#ECE9F1');
      expect(svgs.borderDecorSvg).not.toMatch(/fill="#FFFFFF"\s+fill-opacity="0\.[1-9]/);
      expect(svgs.itemDecorSvg).not.toContain(MANGA_SHADOW_FILL);
      expect(svgs.itemDecorSvg).not.toContain('#F4F2F7');
      expect(svgs.itemDecorSvg).not.toMatch(/fill="#FFFFFF"\s+fill-opacity="0\.[1-9]/);
      // 邊框與配件投影層分別獨立產出（確保繪製於各自主體之下、不蓋灰主體顏色）
      expect(svgs.borderShadowSvg).toContain('data-border-shadow=');
      expect(svgs.itemShadowSvg).toContain('data-decor-shadow=');
    }

    // 2. 檢查全部內建配件於無上色 #FFFFFF 狀態下：
    //    - 透明類配件（泡泡／冰塊／水滴）應保留晶透半透明度且無暗灰投影塊；
    //    - 其餘全部實心配件須為 100% 不透明純白，零灰底殘留
    const TRANSLUCENT_CLEAR_IDS = new Set([
      'clear_bubble',
      'clear_bubble_single',
      'clear_ice_cube',
      'clear_water_drop',
    ]);
    expect(ACCESSORY_LIST.some((d) => d.typeId === 'clear_bubble_single')).toBe(true);
    expect(ACCESSORY_LIST.some((d) => d.typeId === 'sticker_music_single')).toBe(true);
    expect(ACCESSORY_LIST).toHaveLength(54);
    for (const def of ACCESSORY_LIST) {
      const sampleItem = {
        instanceId: `white-cal-${def.typeId}`,
        typeId: def.typeId,
        label: def.name,
        x: 0,
        y: 0,
        scale: 1,
        rotation: 0,
        color: '#FFFFFF',
        accentColor: '#FFFFFF',
      };
      const markup = def.renderDecor(sampleItem);
      expect(markup, `${def.typeId} should not contain shadow fill`).not.toContain(
        MANGA_SHADOW_FILL
      );
      expect(markup, `${def.typeId} should not contain gray #ECE9F1`).not.toContain('#ECE9F1');
      expect(markup, `${def.typeId} should not contain gray #F4F2F7`).not.toContain('#F4F2F7');

      if (TRANSLUCENT_CLEAR_IDS.has(def.typeId)) {
        expect(
          markup,
          `${def.typeId} should preserve translucent fill-opacity`
        ).toMatch(/fill="#FFFFFF"\s+fill-opacity="0\.[34]/);
        expect(
          def.renderShadow(sampleItem),
          `${def.typeId} should have no dark shadow behind translucent body`
        ).toBe('');
      } else {
        expect(
          markup,
          `${def.typeId} uncolored white fill must be 100% opaque`
        ).not.toMatch(/fill="#FFFFFF"\s+fill-opacity="0\.[1-9]/);
      }
    }

    // 3. 驗證微透雪紡（sheer_organdy）於蝴蝶結與領結上維持外框黑邊（不再以寬色邊覆蓋 MANGA_INK 外輪廓）
    for (const sheerType of ['bow', 'bow_tie'] as const) {
      const sheerMarkup = ACCESSORY_REGISTRY[sheerType].renderDecor({
        instanceId: `sheer-edge-${sheerType}`,
        typeId: sheerType,
        label: sheerType,
        x: 0,
        y: 0,
        scale: 1,
        rotation: 0,
        color: '#E87996',
        accentColor: '#FFFFFF',
        pattern: 'sheer_organdy',
        accentPattern: 'sheer_organdy',
      });
      expect(sheerMarkup).toContain(`stroke="${MANGA_INK}"`);
      expect(sheerMarkup).not.toContain('stroke="#E87996" stroke-opacity="0.82" stroke-width="2.');
      expect(sheerMarkup).not.toContain('stroke="#FFFFFF" stroke-opacity="0.82" stroke-width="2');
    }

    // 4. 檢查內建拍立得與蕾絲窗框透明片預設 100% 不透明純白（中央鏤空區域依舊全透）
    const laceOverlay = BUILTIN_OVERLAY_LIST.find((p) => p.id === 'lace_window')!;
    expect(laceOverlay.defaultOpacity).toBe(1);
    expect(laceOverlay.svgString).not.toMatch(/fill="#FFFFFF"\s+fill-opacity="0\.[1-9]/);
  });

  it('supports polka_dot & custom_texture uniformly across flat fabric, pleated ribbons, and bows, plus continuous openwork inner/outer lace', () => {
    const sampleTex = {
      href: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=',
      naturalWidth: 128,
      naturalHeight: 128,
      tileScale: 1.25,
    };

    // 1. 平布套＋重繪內外連續鏤空蕾絲＋自訂材質紋理
    let fabricDesign = createTemplateDesign('ribbon_ita', ['#E87996', '#5B3A82', '#F3C969']);
    fabricDesign = updateRibbonBorderConfig(fabricDesign, {
      outerLace: true,
      ribbonLayers: 'fabric',
      innerTrim: 'lace',
    });
    fabricDesign = {
      ...fabricDesign,
      borderSegments: fabricDesign.borderSegments.map((s) =>
        s.id === 'ribbon_outer' ? { ...s, pattern: 'custom_texture' } : s
      ),
      decorItems: fabricDesign.decorItems.map((item) =>
        item.instanceId === 'bow-1'
          ? { ...item, pattern: 'polka_dot', accentPattern: 'custom_texture' }
          : item
      ),
    };

    expect(fabricDesign.borderSegments.map((s) => s.id)).toEqual([
      'ribbon_lace_skirt',
      'ribbon_outer',
      'ribbon_inner',
    ]);
    expect(
      fabricDesign.borderSegments.find((s) => s.id === 'ribbon_outer')?.label
    ).toBe('平布套邊框');

    const fabricSvgs = buildTwoLayerSvgStrings(fabricDesign, undefined, undefined, {
      customTexture: sampleTex,
    });
    expect(fabricSvgs.borderDecorSvg).toContain('data-border-segment="ribbon_lace_skirt"');
    expect(fabricSvgs.borderDecorSvg).toContain('data-border-segment="ribbon_outer"');
    expect(fabricSvgs.borderDecorSvg).toContain('data-border-segment="ribbon_inner"');
    // 新版內圈細蕾絲與底層大蕾絲皆採 fill-rule="evenodd" 連續鏤空花邊
    expect(fabricSvgs.borderDecorSvg).toContain('fill-rule="evenodd"');
    expect(fabricSvgs.borderDecorSvg).toContain('rp-border-ribbon_outer-custom-');
    expect(fabricSvgs.borderDecorSvg).toContain(sampleTex.href);
    expect(fabricSvgs.borderDecorSvg).not.toContain('blob:');
    expect(fabricSvgs.borderDecorSvg).not.toContain('NaN');
    expect(fabricSvgs.borderDecorSvg).not.toContain('undefined');

    // 雙層蝴蝶結同時支援主層水玉圓點與輔層自訂材質，且零 blob: URL
    expect(fabricSvgs.itemDecorSvg).toContain('rp-bow-1-p-polka_dot-');
    expect(fabricSvgs.itemDecorSvg).toContain('rp-bow-1-a-custom-');
    expect(fabricSvgs.itemDecorSvg).toContain(sampleTex.href);
    expect(fabricSvgs.itemDecorSvg).not.toContain('blob:');
    expect(fabricSvgs.itemDecorSvg).not.toContain('NaN');

    // 2. 傳統褶皺緞帶（單層／雙層）同樣原生支援自訂材質紋理與水玉
    let pleatedDesign = createTemplateDesign('ribbon_ita', ['#E87996', '#5B3A82', '#F3C969']);
    pleatedDesign = updateRibbonBorderConfig(pleatedDesign, {
      outerLace: false,
      ribbonLayers: 2,
      innerTrim: 'satin',
    });
    pleatedDesign = {
      ...pleatedDesign,
      borderSegments: pleatedDesign.borderSegments.map((s) =>
        s.id === 'ribbon_outer'
          ? { ...s, pattern: 'custom_texture' }
          : s.id === 'ribbon_mid'
            ? { ...s, pattern: 'polka_dot' }
            : s
      ),
    };
    const pleatedSvgs = buildTwoLayerSvgStrings(pleatedDesign, undefined, undefined, {
      customTexture: sampleTex,
    });
    expect(pleatedSvgs.borderDecorSvg).toContain('rp-border-ribbon_outer-custom-');
    expect(pleatedSvgs.borderDecorSvg).toContain('rp-border-ribbon_mid-polka_dot-');
    expect(pleatedSvgs.borderDecorSvg).not.toContain('blob:');
    expect(pleatedSvgs.borderDecorSvg).not.toContain('NaN');
  });
});
