import { describe, expect, it } from 'vitest';
import { ACCESSORY_REGISTRY } from '@/data/accessories';
import {
  addPathBrushInstance,
  createTemplateDesign,
  toggleDecorFlipX,
  updateDecorCurvePath,
  updatePathBrushScale,
} from '@/data/templates';
import { MANGA_INK, MANGA_SHADOW_FILL } from '@/lib/mangaVectorStyle';
import { resolveMaterialSummary } from '@/lib/materialResolver';
import {
  buildDefaultDragCurve,
  computeControlPointForMidpoint,
  computeDecorCurveLength,
  getDefaultPathBrushScale,
  getNearestPathBrushWidthPreset,
  getPathBrushScaleForPreset,
  getWorldCurvePoints,
  isStraightPathBrush,
  PATH_BRUSH_TYPE_IDS,
  PATH_BRUSH_WIDTH_PRESETS,
  renderPathBrushDecor,
  renderPathBrushShadow,
  sampleQuadraticCurve,
} from '@/lib/pathBrushRenderer';
import {
  decodeRecipeFromParam,
  encodeRecipeToParam,
} from '@/lib/recipeShare';
import { buildTwoLayerSvgStrings } from '@/lib/svgRenderer';

describe('pathBrushRenderer (Milestone 12.6 Phase 1 兩點拉弧路徑筆刷)', () => {
  it('二次貝茲等弧長取樣與線上中點反算精確無誤', () => {
    const start = { x: 40, y: 100 };
    const end = { x: 340, y: 100 };
    const desiredMid = { x: 190, y: 160 };
    const ctrl = computeControlPointForMidpoint(start, desiredMid, end);
    expect(ctrl).toEqual({ x: 190, y: 220 });

    const curve = sampleQuadraticCurve({
      sx: -150,
      sy: 0,
      cx: 0,
      cy: 120,
      ex: 150,
      ey: 0,
    });
    expect(curve.totalLength).toBeGreaterThan(320);
    const midPt = curve.pointAtDistance(curve.totalLength * 0.5);
    expect(Math.abs(midPt.x)).toBeLessThan(1.5);
    expect(Math.abs(midPt.y - 60)).toBeLessThan(1.5);
    expect(Math.abs(midPt.angleDeg)).toBeLessThan(2);

    // 鍊條類預設自然微下垂；蕾絲與緞帶類初始筆直
    const chainDrag = buildDefaultDragCurve('brush_pearl_chain', start, end);
    expect(chainDrag.control.y).toBeGreaterThan(120);
    const laceDrag = buildDefaultDragCurve('brush_lace_trim', start, end);
    expect(laceDrag.control.y).toBe(100);
  });

  it('全 7 款路徑筆刷（含兩點直線紙膠帶）符合純白黑邊校準、零禁用標籤、細中粗三段預設與花色／自訂材質', () => {
    expect(PATH_BRUSH_TYPE_IDS).toHaveLength(7);
    expect(isStraightPathBrush('sticker_washi_tape')).toBe(true);
    expect(isStraightPathBrush('brush_pearl_chain')).toBe(false);
    expect(PATH_BRUSH_WIDTH_PRESETS).toEqual([
      { id: 'thin', scale: 1 },
      { id: 'medium', scale: 1.5 },
      { id: 'thick', scale: 2 },
    ]);
    for (const typeId of PATH_BRUSH_TYPE_IDS) {
      expect(getDefaultPathBrushScale(typeId)).toBe(1.5);
      expect(getPathBrushScaleForPreset('thin', typeId)).toBe(1);
      expect(getPathBrushScaleForPreset('medium', typeId)).toBe(1.5);
      expect(getPathBrushScaleForPreset('thick', typeId)).toBe(2);
      expect(getNearestPathBrushWidthPreset(1, typeId)).toBe('thin');
      expect(getNearestPathBrushWidthPreset(1.5, typeId)).toBe('medium');
      expect(getNearestPathBrushWidthPreset(2, typeId)).toBe('thick');
    }
    expect(ACCESSORY_REGISTRY.brush_lace_double.disableFlip).toBe(true);
    expect(ACCESSORY_REGISTRY.brush_lace_trim.disableFlip).not.toBe(true);

    const sampleTex = {
      href: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=',
      naturalWidth: 64,
      naturalHeight: 64,
      tileScale: 1,
    };

    for (const typeId of PATH_BRUSH_TYPE_IDS) {
      let design = createTemplateDesign('ribbon_ita');
      const drag = buildDefaultDragCurve(typeId, { x: 48, y: 80 }, { x: 332, y: 80 });
      const res = addPathBrushInstance(
        design,
        typeId,
        '#FFFFFF',
        drag.start,
        drag.control,
        drag.end
      );
      expect(res.addedItem).not.toBeNull();
      const item = res.addedItem!;

      const whiteDecor = renderPathBrushDecor(item);
      const coloredDecor = renderPathBrushDecor(
        {
          ...item,
          color: '#E87996',
          pattern:
            typeId === 'brush_ribbon_pleat'
              ? 'polka_dot'
              : typeId === 'brush_ribbon_flat'
                ? 'custom_texture'
                : undefined,
        },
        { customTexture: sampleTex }
      );
      const shadow = renderPathBrushShadow(item);

      expect(whiteDecor, `${typeId} ink`).toContain(MANGA_INK);
      expect(whiteDecor, `${typeId} pure white`).toContain('#FFFFFF');
      expect(whiteDecor, `${typeId} no gray shadow`).not.toContain(MANGA_SHADOW_FILL);
      expect(whiteDecor).not.toContain('<filter');
      expect(whiteDecor).not.toContain('foreignObject');
      expect(whiteDecor).not.toContain('NaN');
      expect(whiteDecor).not.toContain('undefined');
      expect(shadow).not.toContain('<filter');
      expect(shadow).not.toContain('NaN');

      if (typeId === 'brush_lace_trim') {
        expect(whiteDecor).toContain('fill-rule="evenodd"');
        const flipped = toggleDecorFlipX(res.design, item.instanceId).decorItems.find(
          (i) => i.instanceId === item.instanceId
        )!;
        expect(flipped.flipX).toBe(true);
        expect(renderPathBrushDecor(flipped)).not.toBe(whiteDecor);
      }
      if (typeId === 'brush_lace_double') {
        expect(whiteDecor).toContain('fill-rule="evenodd"');
        // 雙邊蕾絲採三波花瓣與中央平帶雙車縫線＋長橢圓鏤空花眼
        expect(whiteDecor.match(/<ellipse/g)?.length ?? 0).toBeGreaterThanOrEqual(9);
      }
      if (typeId === 'brush_ribbon_pleat') {
        expect(coloredDecor).toContain('polka_dot');
      }
      if (typeId === 'brush_ribbon_flat') {
        expect(coloredDecor).toContain(sampleTex.href);
        expect(coloredDecor).not.toContain('blob:');
      }
      if (typeId === 'sticker_washi_tape') {
        // 即使傳入彎曲控制點，紙膠帶仍須強制維持兩點直線（中點＝起終點平均）
        const attemptedCurve = updateDecorCurvePath(
          res.design,
          item.instanceId,
          { x: 40, y: 100 },
          { x: 190, y: 240 },
          { x: 340, y: 100 }
        );
        const straightened = attemptedCurve.decorItems.find(
          (i) => i.instanceId === item.instanceId
        )!;
        const pts = getWorldCurvePoints(straightened);
        expect(pts.control.x).toBeCloseTo(190, 1);
        expect(pts.control.y).toBeCloseTo(100, 1);
        expect(pts.midpoint.y).toBeCloseTo(100, 1);
      }

      // 驗證整合進 buildTwoLayerSvgStrings 根層 <defs> 提升與無 NaN
      design = res.design;
      const svgs = buildTwoLayerSvgStrings(design, undefined, undefined, {
        customTexture: sampleTex,
      });
      expect(svgs.itemDecorSvg).toContain(`data-decor-item="${item.instanceId}"`);
      expect(svgs.itemDecorSvg).not.toContain('NaN');
      expect(svgs.itemDecorSvg).not.toContain('blob:');
    }
  });

  it('支援三點更新、粗細倍率限制、URL 緊湊往返編解碼與 A4 採買實際公分估算', () => {
    let design = createTemplateDesign('ribbon_ita', ['#E87996', '#5B3A82', '#D4AF37']);
    const addedPearl = addPathBrushInstance(
      design,
      'brush_pearl_chain',
      '#FFFFFF',
      { x: 42, y: 120 },
      { x: 190, y: 210 },
      { x: 338, y: 120 }
    );
    design = addedPearl.design;
    const pearlId = addedPearl.addedItem!.instanceId;

    const addedLace = addPathBrushInstance(
      design,
      'brush_lace_trim',
      '#FFFFFF',
      { x: 44, y: 420 },
      { x: 190, y: 450 },
      { x: 336, y: 420 }
    );
    design = addedLace.design;
    const laceId = addedLace.addedItem!.instanceId;
    design = toggleDecorFlipX(design, laceId);

    const addedDoubleLace = addPathBrushInstance(
      design,
      'brush_lace_double',
      '#FFFFFF',
      { x: 48, y: 260 },
      { x: 190, y: 280 },
      { x: 332, y: 260 }
    );
    design = addedDoubleLace.design;

    const addedRibbon = addPathBrushInstance(
      design,
      'brush_ribbon_pleat',
      '#E87996',
      { x: 60, y: 60 },
      { x: 190, y: 90 },
      { x: 320, y: 60 }
    );
    design = addedRibbon.design;
    const ribbonId = addedRibbon.addedItem!.instanceId;
    design = {
      ...design,
      decorItems: design.decorItems.map((i) =>
        i.instanceId === ribbonId ? { ...i, pattern: 'polka_dot' } : i
      ),
    };

    // 拉動中段弧度點與修改粗細
    design = updateDecorCurvePath(
      design,
      pearlId,
      { x: 42, y: 120 },
      { x: 190, y: 250 },
      { x: 338, y: 120 }
    );
    design = updatePathBrushScale(design, pearlId, 2);

    const editedPearl = design.decorItems.find((i) => i.instanceId === pearlId)!;
    const worldPts = getWorldCurvePoints(editedPearl);
    expect(worldPts.midpoint.y).toBeCloseTo(185, 0);
    expect(computeDecorCurveLength(editedPearl)).toBeGreaterThan(300);

    // URL 配方往返編解碼保留 3 點曲線、粗細、蕾絲翻轉與緞帶水玉花色
    const encoded = encodeRecipeToParam({
      design,
      supportSeedHex: '#E87996',
      supportSeedSource: 'extracted',
      activePaletteStyleId: 'idol_stage',
    });
    expect(encoded.length).toBeLessThan(800);
    const decoded = decodeRecipeFromParam(encoded);
    expect(decoded.ok).toBe(true);
    if (!decoded.ok) return;

    const restoredPearl = decoded.recipe.design.decorItems.find(
      (i) => i.instanceId === pearlId
    )!;
    expect(restoredPearl.scale).toBe(2);
    expect(restoredPearl.curvePath).toBeDefined();
    expect(getWorldCurvePoints(restoredPearl).midpoint.y).toBeCloseTo(185, 0);

    const restoredLace = decoded.recipe.design.decorItems.find(
      (i) => i.instanceId === laceId
    )!;
    expect(restoredLace.flipX).toBe(true);

    const restoredDoubleLace = decoded.recipe.design.decorItems.find(
      (i) => i.typeId === 'brush_lace_double'
    )!;
    expect(restoredDoubleLace.curvePath).toBeDefined();

    const restoredRibbon = decoded.recipe.design.decorItems.find(
      (i) => i.typeId === 'brush_ribbon_pleat'
    )!;
    expect(restoredRibbon.pattern).toBe('polka_dot');

    // 材料清單依路徑實際弧長換算公分（含四語支援）
    const matsZh = resolveMaterialSummary(design, null, 'zh-TW');
    const pearlMat = matsZh.find((m) => m.id === 'mat-decor-brush_pearl_chain');
    expect(pearlMat?.quantityHint).toMatch(/1 條（約 \d+cm）/);

    const matsEn = resolveMaterialSummary(design, null, 'en');
    const pearlMatEn = matsEn.find((m) => m.id === 'mat-decor-brush_pearl_chain');
    expect(pearlMatEn?.quantityHint).toMatch(/1 pcs \(~\d+cm\)/);
  });
});
