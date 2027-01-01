import { describe, expect, it } from 'vitest';
import {
  computeScaleRotateGesture,
  normalizeAngleDeg,
  snapOrthogonalAngle,
} from './transformGesture';

describe('transformGesture (Milestone 12.5 CP1 單把手縮放＋旋轉與正交磁吸)', () => {
  it('正確將任意度數正規化至 (-180, 180]', () => {
    expect(normalizeAngleDeg(0)).toBe(0);
    expect(normalizeAngleDeg(360)).toBe(0);
    expect(normalizeAngleDeg(-180)).toBe(180);
    expect(normalizeAngleDeg(270)).toBe(-90);
    expect(normalizeAngleDeg(-270)).toBe(90);
  });

  it('旋轉角進入 0° / ±90° / ±180° ±5° 範圍內自動磁吸回正，超出範圍保持自由角度', () => {
    expect(snapOrthogonalAngle(4)).toEqual({ rotation: 0, snapped: true, snapTarget: 0 });
    expect(snapOrthogonalAngle(-5)).toEqual({ rotation: 0, snapped: true, snapTarget: 0 });
    expect(snapOrthogonalAngle(6)).toEqual({ rotation: 6, snapped: false, snapTarget: null });

    expect(snapOrthogonalAngle(86)).toEqual({ rotation: 90, snapped: true, snapTarget: 90 });
    expect(snapOrthogonalAngle(-94)).toEqual({ rotation: -90, snapped: true, snapTarget: -90 });
    expect(snapOrthogonalAngle(-177)).toEqual({ rotation: 180, snapped: true, snapTarget: 180 });
    expect(snapOrthogonalAngle(176)).toEqual({ rotation: 180, snapped: true, snapTarget: 180 });
    expect(snapOrthogonalAngle(45)).toEqual({ rotation: 45, snapped: false, snapTarget: null });
  });

  it('沿對角線純拉大距離時輕微手抖不致歪斜，明確旋轉 30° 則同步更新縮放與角度', () => {
    const center = { centerX: 100, centerY: 100 };
    const startAngle = Math.atan2(40, 40); // 45°
    const startDist = Math.hypot(40, 40);

    // 距離變為 1.5 倍、角度只偏 2° → 縮放 1.50、角度磁吸回 0°
    const jitterAngle = startAngle + (2 * Math.PI) / 180;
    const pureScale = computeScaleRotateGesture({
      ...center,
      startDist,
      startScale: 1,
      startPointerAngle: startAngle,
      startRotation: 0,
      pointerX: 100 + Math.cos(jitterAngle) * startDist * 1.5,
      pointerY: 100 + Math.sin(jitterAngle) * startDist * 1.5,
    });
    expect(pureScale.scale).toBeCloseTo(1.5, 2);
    expect(pureScale.rotation).toBe(0);
    expect(pureScale.snapped).toBe(true);

    // 旋轉 +32° 且放大超過上限 → scale 夾緊至 3.00、角度為 32°
    const rotAngle = startAngle + (32 * Math.PI) / 180;
    const rotAndScale = computeScaleRotateGesture({
      ...center,
      startDist,
      startScale: 2,
      startPointerAngle: startAngle,
      startRotation: 0,
      pointerX: 100 + Math.cos(rotAngle) * startDist * 2.4,
      pointerY: 100 + Math.sin(rotAngle) * startDist * 2.4,
    });
    expect(rotAndScale.scale).toBe(3);
    expect(rotAndScale.rotation).toBe(32);
    expect(rotAndScale.snapped).toBe(false);
  });
});
