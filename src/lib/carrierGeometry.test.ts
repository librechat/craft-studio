import { describe, expect, it } from 'vitest';
import { clampDecorPosition, createTemplateDesign } from '@/data/templates';
import {
  CARRIER_REGISTRY,
  computeCarrierA4DualLayout,
  DEFAULT_CARRIER_GEOMETRY,
  getCarrierInnerAspect,
  getCarrierInnerSlotPercents,
  getCarrierSafeZoneRatio,
  getCarrierViewBox,
  resolveCarrierGeometry,
} from '@/lib/carrierGeometry';
import { buildStencilPlacementRows } from '@/lib/stencilExport';
import { buildTwoLayerSvgStrings } from '@/lib/svgRenderer';
import type { CarrierGeometry } from '@/types/canvas';

/** 模擬日後 M13 擴充之橫式證件套載體（102×76mm → 510×380），驗證整條管線不需改碼即可適配 */
const MOCK_HORIZONTAL_BADGE_CARRIER: CarrierGeometry = {
  id: 'b8_toploader',
  code: 'ID-H',
  name: '橫式證件套（測試用）',
  shape: 'rounded_rect',
  viewBoxWidth: 510,
  viewBoxHeight: 380,
  physicalOuterMm: { width: 102, height: 76 },
  physicalInnerMm: { width: 92, height: 64 },
  outerRx: 16,
  outerRatio: { width: 102, height: 76 },
  innerRatio: { width: 92, height: 64 },
  innerSlot: { x: 25, y: 30, width: 460, height: 320, rx: 10 },
  safeFaceZone: { x: 65, y: 55, width: 380, height: 270, rx: 14 },
  exportBleed: 80,
};

/** 模擬日後 M13 擴充之寬版 A6 明信片套（115×158mm），驗證 A4 自動切換單張置中 */
const MOCK_A6_POSTCARD_CARRIER: CarrierGeometry = {
  id: 'b8_toploader',
  code: 'A6',
  name: 'A6 明信片套（測試用）',
  shape: 'rounded_rect',
  viewBoxWidth: 575,
  viewBoxHeight: 790,
  physicalOuterMm: { width: 115, height: 158 },
  physicalInnerMm: { width: 106, height: 150 },
  outerRx: 18,
  outerRatio: { width: 115, height: 158 },
  innerRatio: { width: 106, height: 150 },
  innerSlot: { x: 22.5, y: 20, width: 530, height: 750, rx: 12 },
  safeFaceZone: { x: 65, y: 80, width: 445, height: 630, rx: 18 },
  exportBleed: 90,
};

describe('CarrierGeometry 登錄檔與多尺寸載體解耦架構', () => {
  it('resolves default B8 carrier safely and matches exact physical & SVG geometry', () => {
    expect(resolveCarrierGeometry(undefined)).toBe(CARRIER_REGISTRY.b8_toploader);
    expect(resolveCarrierGeometry(null)).toBe(DEFAULT_CARRIER_GEOMETRY);
    expect(getCarrierViewBox()).toBe('0 0 380 505');
    expect(getCarrierInnerAspect()).toBeCloseTo(69 / 98, 5);
    expect(getCarrierSafeZoneRatio()).toBeGreaterThanOrEqual(0.65);

    const pcts = getCarrierInnerSlotPercents();
    expect(pcts.widthPct).toBe(`${(345 / 380) * 100}%`);
    expect(pcts.heightPct).toBe(`${(490 / 505) * 100}%`);
  });

  it('computes side-by-side A4 layout for B8 and auto-falls back to single centered for wide A6', () => {
    const b8Layout = computeCarrierA4DualLayout(DEFAULT_CARRIER_GEOMETRY);
    expect(b8Layout.mode).toBe('side_by_side');
    expect(b8Layout.leftRefXmm).toBe(20);
    expect(b8Layout.rightStencilXmm).toBe(114);
    expect(b8Layout.mmPerViewBoxX).toBeCloseTo(0.2, 5);

    const a6Layout = computeCarrierA4DualLayout(MOCK_A6_POSTCARD_CARRIER);
    expect(a6Layout.mode).toBe('single_centered');
    expect(a6Layout.leftRefXmm).toBe(47.5);
    expect(a6Layout.rightStencilXmm).toBe(47.5);
  });

  it('dynamically adapts two-layer SVG borders, clamping, and 1:1 mm placements to a non-B8 carrier', () => {
    const baseDesign = createTemplateDesign('ribbon_ita', [
      '#E87996',
      '#5B3A82',
      '#F3C969',
    ]);
    const centeredDesign = {
      ...baseDesign,
      ribbonBorderConfig: {
        outerLace: true,
        ribbonLayers: 2 as const,
        innerTrim: 'lace' as const,
      },
      decorItems: [
        {
          ...baseDesign.decorItems[0],
          x: 255,
          y: 190,
        },
      ],
    };

    const exactSvg = buildTwoLayerSvgStrings(
      centeredDesign,
      0,
      MOCK_HORIZONTAL_BADGE_CARRIER
    );
    expect(exactSvg.width).toBe(510);
    expect(exactSvg.height).toBe(380);
    expect(exactSvg.decorSvg).toContain('viewBox="0 0 510 380" width="510" height="380"');
    expect(exactSvg.decorSvg).not.toContain('NaN');
    expect(exactSvg.shadowSvg).not.toContain('NaN');

    const clamped = clampDecorPosition(999, 999, MOCK_HORIZONTAL_BADGE_CARRIER);
    expect(clamped).toEqual({ x: 522, y: 396 });

    const rows = buildStencilPlacementRows(
      centeredDesign,
      undefined,
      MOCK_HORIZONTAL_BADGE_CARRIER
    );
    expect(rows[0].xMm).toBeCloseTo(51.0, 1);
    expect(rows[0].yMm).toBeCloseTo(38.0, 1);
  });
});
