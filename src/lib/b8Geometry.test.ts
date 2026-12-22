import { describe, expect, it } from 'vitest';
import {
  B8_GEOMETRY,
  B8_INNER_ASPECT,
  B8_VIEWBOX,
  computeObjectCoverCrop,
  computePhotoCoverLayout,
} from './b8Geometry';

describe('B8_GEOMETRY', () => {
  it('matches standard B8 outer (76:101) and inner (69:98) aspect ratios', () => {
    const outerAspect = B8_GEOMETRY.viewBoxWidth / B8_GEOMETRY.viewBoxHeight;
    expect(outerAspect).toBeCloseTo(76 / 101, 5);

    const innerAspect = B8_GEOMETRY.innerSlot.width / B8_GEOMETRY.innerSlot.height;
    expect(innerAspect).toBeCloseTo(69 / 98, 5);
  });

  it('centers inner slot inside outer frame and preserves ~65% safe face window', () => {
    const { viewBoxWidth, viewBoxHeight, innerSlot, safeFaceZone } = B8_GEOMETRY;

    expect(innerSlot.x * 2 + innerSlot.width).toBeCloseTo(viewBoxWidth, 5);
    expect(innerSlot.y * 2 + innerSlot.height).toBeCloseTo(viewBoxHeight, 5);

    const safeAreaRatio =
      (safeFaceZone.width * safeFaceZone.height) / (innerSlot.width * innerSlot.height);
    expect(safeAreaRatio).toBeGreaterThanOrEqual(0.64);
    expect(safeAreaRatio).toBeLessThanOrEqual(0.67);
    expect(B8_VIEWBOX).toBe('0 0 380 505');
  });

  it('computes centered object-cover crop rects for landscape and tall portrait images', () => {
    // 橫圖 1600x900：保留完整高度、左右置中裁切出 69:98
    const landscape = computeObjectCoverCrop(1600, 900, B8_INNER_ASPECT);
    expect(landscape.sy).toBe(0);
    expect(landscape.sh).toBe(900);
    expect(landscape.sw / landscape.sh).toBeCloseTo(B8_INNER_ASPECT, 5);
    expect(landscape.sx * 2 + landscape.sw).toBeCloseTo(1600, 5);

    // 長截圖 1000x2000：保留完整寬度、上下置中裁切出 69:98
    const tall = computeObjectCoverCrop(1000, 2000, B8_INNER_ASPECT);
    expect(tall.sx).toBe(0);
    expect(tall.sw).toBe(1000);
    expect(tall.sw / tall.sh).toBeCloseTo(B8_INNER_ASPECT, 5);
    expect(tall.sy * 2 + tall.sh).toBeCloseTo(2000, 5);
  });

  it('computes clamped photo pan and zoom layout without exposing empty gaps', () => {
    // 橫圖 1600x900 放大 2 倍並試圖大幅往右拖移，應自動夾緊至 maxOffsetX
    const zoomed = computePhotoCoverLayout(1600, 900, {
      zoom: 2,
      offsetX: 9999,
      offsetY: -9999,
    });
    expect(zoomed.transform.zoom).toBe(2);
    expect(zoomed.transform.offsetX).toBeCloseTo(zoomed.maxOffsetX, 1);
    expect(zoomed.transform.offsetY).toBeCloseTo(-zoomed.maxOffsetY, 1);
    // 左上不應內縮露白，右下不應不足 100%
    expect(zoomed.css.leftPct).toBeLessThanOrEqual(0.01);
    expect(zoomed.css.topPct).toBeLessThanOrEqual(0.01);
    expect(zoomed.css.leftPct + zoomed.css.widthPct).toBeGreaterThanOrEqual(99.99);
    expect(zoomed.css.topPct + zoomed.css.heightPct).toBeGreaterThanOrEqual(99.99);
    // 來源裁切寬高比仍嚴格為 69:98
    expect(zoomed.crop.sw / zoomed.crop.sh).toBeCloseTo(B8_INNER_ASPECT, 4);
  });
});
