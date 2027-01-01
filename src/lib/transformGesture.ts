/**
 * 配件單把手「縮放＋旋轉」二合一計算與正交角度磁吸回正引擎（Milestone 12.5 CP1）。
 * 純函式零 DOM 相依，便於跨瀏覽器精準測試與原子 Undo 歷史合併。
 */

export const ORTHOGONAL_SNAP_THRESHOLD_DEG = 5;
export const ORTHOGONAL_TARGETS = [0, 90, -90, 180, -180] as const;

/** 將任意角度標準化至 [-180, 180] 整數度數（-180 統一歸入 180） */
export function normalizeAngleDeg(deg: number): number {
  if (!Number.isFinite(deg)) return 0;
  let next = Math.round(deg) % 360;
  if (next > 180) next -= 360;
  if (next <= -180) next += 360;
  return Object.is(next, -0) ? 0 : next;
}

/** 計算兩個角度之間的最短差值（度，範圍 [-180, 180]） */
export function angularDistanceDeg(a: number, b: number): number {
  let diff = ((a - b) % 360 + 540) % 360 - 180;
  if (diff < -180) diff += 360;
  return Math.abs(diff);
}

/**
 * 正交角度磁吸回正：進入 0° / ±90° / ±180° 之 ±threshold 範圍內自動吸附為精準正交角，
 * 避免單一把手純縮放時因手抖造成物件微歪。
 */
export function snapOrthogonalAngle(
  rawDeg: number,
  thresholdDeg: number = ORTHOGONAL_SNAP_THRESHOLD_DEG
): { rotation: number; snapped: boolean; snapTarget: number | null } {
  const normalized = normalizeAngleDeg(rawDeg);
  const safeThreshold = Math.max(0, thresholdDeg);

  for (const target of [0, 90, -90, 180] as const) {
    if (angularDistanceDeg(normalized, target) <= safeThreshold) {
      return { rotation: target, snapped: true, snapTarget: target };
    }
  }
  return { rotation: normalized, snapped: false, snapTarget: null };
}

export interface ScaleRotateGestureInput {
  centerX: number;
  centerY: number;
  startDist: number;
  startScale: number;
  startPointerAngle: number;
  startRotation: number;
  pointerX: number;
  pointerY: number;
  minScale?: number;
  maxScale?: number;
  snapThresholdDeg?: number;
}

export interface ScaleRotateGestureOutput {
  scale: number;
  rotation: number;
  snapped: boolean;
}

/** 單一右下角把手同步計算縮放倍率（0.5～3.0）與旋轉角度（含正交磁吸回正） */
export function computeScaleRotateGesture(
  input: ScaleRotateGestureInput
): ScaleRotateGestureOutput {
  const {
    centerX,
    centerY,
    startDist,
    startScale,
    startPointerAngle,
    startRotation,
    pointerX,
    pointerY,
    minScale = 0.5,
    maxScale = 3,
    snapThresholdDeg = ORTHOGONAL_SNAP_THRESHOLD_DEG,
  } = input;

  const currDist = Math.hypot(pointerX - centerX, pointerY - centerY);
  const safeStartDist = Math.max(8, startDist);
  const rawScale = startScale * (currDist / safeStartDist);
  const clampedScale = Number(
    Math.max(minScale, Math.min(maxScale, rawScale)).toFixed(2)
  );

  const currAngle = Math.atan2(pointerY - centerY, pointerX - centerX);
  const deltaDeg = ((currAngle - startPointerAngle) * 180) / Math.PI;
  const { rotation, snapped } = snapOrthogonalAngle(
    startRotation + deltaDeg,
    snapThresholdDeg
  );

  return {
    scale: clampedScale,
    rotation,
    snapped,
  };
}
