import { describe, expect, it } from 'vitest';
import {
  addAccessoryAtPoint,
  addCustomAccessoryInstance,
  createTemplateDesign,
} from '@/data/templates';
import type { CustomAccessoryAsset } from '@/types/canvas';
import {
  buildStencilDisplayPlan,
  buildStencilPlacementRows,
  mmToPxX,
  mmToPxY,
  STENCIL_A4_SPEC,
} from './stencilExport';

describe('stencilExport (M5 1:1 physical B8 A4 stencil geometry)', () => {
  it('maps A4 physical millimeters accurately onto 300 DPI canvas coordinates', () => {
    expect(mmToPxX(STENCIL_A4_SPEC.widthMm)).toBeCloseTo(STENCIL_A4_SPEC.widthPx, 2);
    expect(mmToPxY(STENCIL_A4_SPEC.heightMm)).toBeCloseTo(STENCIL_A4_SPEC.heightPx, 2);

    // 精準 69×98mm B8 內框與 50mm 校準尺規於 300 DPI 下之像素尺寸檢核
    const innerWPx = mmToPxX(STENCIL_A4_SPEC.b8InnerWidthMm);
    const innerHPx = mmToPxY(STENCIL_A4_SPEC.b8InnerHeightMm);
    expect(innerWPx).toBeGreaterThan(813);
    expect(innerWPx).toBeLessThan(817);
    expect(innerHPx).toBeGreaterThan(1156);
    expect(innerHPx).toBeLessThan(1160);

    const ruler5cmPx = mmToPxX(STENCIL_A4_SPEC.calibrationRulerMm);
    expect(ruler5cmPx).toBeCloseTo(590.48, 1);

    // 驗證左右並排雙 1:1 B8 卡片對稱置中且總寬度完美符合 A4 210mm（20 + 76 + 18 + 76 + 20 = 210）
    const leftEnd = STENCIL_A4_SPEC.leftRefXmm + STENCIL_A4_SPEC.b8OuterWidthMm;
    const centerGap = STENCIL_A4_SPEC.rightStencilXmm - leftEnd;
    const rightMargin =
      STENCIL_A4_SPEC.widthMm -
      (STENCIL_A4_SPEC.rightStencilXmm + STENCIL_A4_SPEC.b8OuterWidthMm);
    expect(STENCIL_A4_SPEC.leftRefXmm).toBe(20);
    expect(centerGap).toBe(18);
    expect(rightMargin).toBe(20);
  });

  it('converts B8 viewBox accessory positions (380x505) to exact 1:1 physical millimeters (76x101mm)', () => {
    const design = createTemplateDesign('ribbon_ita', ['#E87996', '#5B3A82', '#F3C969']);
    const rows = buildStencilPlacementRows(design);

    expect(rows).toHaveLength(design.decorItems.length);
    // 右側 X形細帶在 viewBox (356, 252) → 實體 (71.2mm, 50.4mm)
    expect(rows[0].index).toBe(1);
    expect(rows[0].xMm).toBeCloseTo(71.2, 1);
    expect(rows[0].yMm).toBeCloseTo(50.4, 1);
    expect(rows[0].colorName.length).toBeGreaterThan(0);
    expect(rows[0].scalePct).toBe(208);

    const bowRow = rows.find((r) => r.instanceId === 'bow-1');
    expect(bowRow?.xMm).toBeCloseTo(23.4, 1); // 117 * 0.2 = 23.4 mm
    expect(bowRow?.yMm).toBeCloseTo(1.0, 1); // 5 * 0.2 = 1.0 mm
    expect(bowRow?.scalePct).toBe(180);
  });

  it('formats custom uploaded accessory placement rows with asset name and original/tinted color status', () => {
    const asset: CustomAccessoryAsset = {
      assetId: 'custom-asset-9',
      name: '手作愛心羽翼',
      objectUrl: 'blob:http://localhost/wings',
      naturalWidth: 240,
      naturalHeight: 160,
      aspectRatio: 1.5,
    };
    const base = createTemplateDesign('cream_glue');
    const step1 = addCustomAccessoryInstance(base, asset, '#E87996');
    const step2 = addCustomAccessoryInstance(step1.design, asset, '#E87996');
    const design = {
      ...step2.design,
      decorItems: step2.design.decorItems.map((i) =>
        i.instanceId === step2.addedItem?.instanceId
          ? { ...i, tintEnabled: true, tintStrength: 0.8, color: '#2563EB' }
          : i
      ),
    };

    const rows = buildStencilPlacementRows(design, { [asset.assetId]: asset });
    const plainRow = rows.find((r) => r.instanceId === step1.addedItem?.instanceId)!;
    const tintedRow = rows.find((r) => r.instanceId === step2.addedItem?.instanceId)!;

    expect(plainRow.accessoryName).toBe('手作愛心羽翼');
    expect(plainRow.isOriginalImage).toBe(true);
    expect(plainRow.colorName).toBe('原圖原色');

    expect(tintedRow.accessoryName).toBe('手作愛心羽翼');
    expect(tintedRow.isOriginalImage).toBe(false);
    expect(tintedRow.hex).toBe('#2563EB');
    expect(tintedRow.colorName).toContain('偏色');
  });

  it('consolidates dense scatter-stamp items (>= 3) into dot-only markers and grouped legend rows without crowding major pieces', () => {
    let design = createTemplateDesign('ribbon_ita', ['#E87996', '#5B3A82', '#F3C969']);
    // 連續點放 4 顆珍珠與 3 顆圓泡泡（預設版型原本即含 2 顆 rhinestone_gem < 3，應保留獨立編號）
    for (let i = 0; i < 4; i += 1) {
      design = addAccessoryAtPoint(design, 'pearl_dot', '#FFFFFF', 40 + i * 25, 60).design;
    }
    for (let i = 0; i < 3; i += 1) {
      design = addAccessoryAtPoint(
        design,
        'clear_bubble_single',
        '#FFFFFF',
        60 + i * 30,
        420
      ).design;
    }

    const rows = buildStencilPlacementRows(design);
    const plan = buildStencilDisplayPlan(rows);

    const pearlMarkers = plan.markerRows.filter((r) => r.typeId === 'pearl_dot');
    const bubbleMarkers = plan.markerRows.filter(
      (r) => r.typeId === 'clear_bubble_single'
    );
    const gemMarkers = plan.markerRows.filter((r) => r.typeId === 'rhinestone_gem');
    const bowMarker = plan.markerRows.find((r) => r.typeId === 'bow');

    expect(pearlMarkers).toHaveLength(4);
    expect(pearlMarkers.every((r) => r.dotOnly && r.displayIndex === null)).toBe(true);
    expect(bubbleMarkers).toHaveLength(3);
    expect(bubbleMarkers.every((r) => r.dotOnly && r.displayIndex === null)).toBe(true);

    // 未達 3 顆的水鑽與主件蝴蝶結皆保有連續 1, 2, 3… 實體編號
    expect(gemMarkers).toHaveLength(2);
    expect(gemMarkers.every((r) => !r.dotOnly && typeof r.displayIndex === 'number')).toBe(
      true
    );
    expect(bowMarker?.dotOnly).toBe(false);
    expect(typeof bowMarker?.displayIndex).toBe('number');

    // 明細表中珍珠與圓泡泡各折疊為 1 筆 `• 名稱 ×N` 條目，大幅節省紙面空間
    const scatterLegends = plan.legendEntries.filter((e) => e.isScatterGroup);
    expect(scatterLegends).toHaveLength(2);
    expect(scatterLegends[0]).toMatchObject({
      badgeLabel: '•',
      typeId: 'pearl_dot',
      count: 4,
    });
    expect(scatterLegends[0].accessoryName).toContain('×4');
    expect(scatterLegends[1]).toMatchObject({
      badgeLabel: '•',
      typeId: 'clear_bubble_single',
      count: 3,
    });
    expect(scatterLegends[1].accessoryName).toContain('×3');

    // 確認非散點條目的顯示編號嚴格連續 1..N
    const numbered = plan.legendEntries.filter((e) => !e.isScatterGroup);
    expect(numbered.map((e) => e.badgeLabel)).toEqual(
      numbered.map((_, idx) => String(idx + 1))
    );
  });
});
