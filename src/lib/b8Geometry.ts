import type { B8Geometry, PhotoTransform } from '@/types/canvas';

/**
 * B8 硬卡套標準座標系（外框 76:101 × 5 = 380×505，內框小卡 69:98 × 5 = 345×490）
 * 中央安全區面積佔內框約 65.6%（288×385 / 345×490），確保裝飾物不遮擋偶像臉部。
 */
export const B8_GEOMETRY: B8Geometry = {
  viewBoxWidth: 380,
  viewBoxHeight: 505,
  outerRatio: { width: 76, height: 101 },
  innerRatio: { width: 69, height: 98 },
  innerSlot: {
    x: 17.5,
    y: 7.5,
    width: 345,
    height: 490,
    rx: 12,
  },
  safeFaceZone: {
    x: 46,
    y: 60,
    width: 288,
    height: 385,
    rx: 18,
  },
};

export const B8_VIEWBOX = `0 0 ${B8_GEOMETRY.viewBoxWidth} ${B8_GEOMETRY.viewBoxHeight}`;

export const B8_INNER_ASPECT =
  B8_GEOMETRY.innerRatio.width / B8_GEOMETRY.innerRatio.height;

export interface CropRect {
  sx: number;
  sy: number;
  sw: number;
  sh: number;
}

export const DEFAULT_PHOTO_TRANSFORM: PhotoTransform = {
  zoom: 1,
  offsetX: 0,
  offsetY: 0,
};

export const DEFAULT_OVERLAY_TRANSFORM: PhotoTransform = {
  zoom: 1,
  offsetX: 0,
  offsetY: 0,
};

export interface OverlaySlotLayout {
  /** 夾緊後的安全變換（允許自由平移對位，但避免整片移出視野外） */
  transform: PhotoTransform;
  maxOffsetX: number;
  maxOffsetY: number;
  /** 供前端 CSS 絕對定位百分比使用（相對於 B8 內框槽 69:98 的 100% × 100%） */
  css: {
    widthPct: number;
    heightPct: number;
    leftPct: number;
    topPct: number;
  };
  /** 對應於內框座標系（預設 345×490）之實際繪製矩形（供 Canvas 2D 匯出精準對齊） */
  slotRect: {
    left: number;
    top: number;
    width: number;
    height: number;
  };
}

export interface PhotoCoverLayout {
  /** 夾緊後的安全變換（保證絕不出現空白露邊） */
  transform: PhotoTransform;
  /** 可平移行距上限（B8 內框 345×490 單位） */
  maxOffsetX: number;
  maxOffsetY: number;
  /** 供前端 CSS 絕對定位百分比使用（相對於內框槽 100% × 100%） */
  css: {
    widthPct: number;
    heightPct: number;
    leftPct: number;
    topPct: number;
  };
  /** 對應原圖實際可視區域之來源裁切座標（供取色與 M4 Canvas 匯出使用） */
  crop: CropRect;
}

/** 限制小卡照片縮放倍率（100%..300%） */
export function clampPhotoZoom(zoom: number): number {
  return Number(Math.max(1, Math.min(3, zoom)).toFixed(2));
}

/** 限制卡套內透明片縮放倍率（50%..300%，方便縮小或放大對準主角位置） */
export function clampOverlayZoom(zoom: number): number {
  return Number(Math.max(0.5, Math.min(3, zoom)).toFixed(2));
}

/**
 * 統一計算塞於 B8 內框（345×490，比例 69:98）之自定義透明片的顯示尺寸與自由對位偏移。
 * 因透明片本身帶有透明區域，支援 50%～300% 縮放與自由平移對位，且確保預覽、M4 PNG 與 M5 1:1 底紙完全一致。
 */
export function computeOverlayLayout(
  srcWidth: number,
  srcHeight: number,
  transform: PhotoTransform = DEFAULT_OVERLAY_TRANSFORM,
  slotWidth: number = B8_GEOMETRY.innerSlot.width,
  slotHeight: number = B8_GEOMETRY.innerSlot.height
): OverlaySlotLayout {
  const safeW = Math.max(1, srcWidth);
  const safeH = Math.max(1, srcHeight);
  const zoom = clampOverlayZoom(transform.zoom);

  const coverScale = Math.max(slotWidth / safeW, slotHeight / safeH);
  const drawW = safeW * coverScale * zoom;
  const drawH = safeH * coverScale * zoom;

  // 允許在 100% 或縮小狀態下也能自由平移對位，同時保留至少 ~10% 重疊避免整片遺失於畫布外
  const maxOffsetX = Math.max(40, (drawW + slotWidth) * 0.42);
  const maxOffsetY = Math.max(40, (drawH + slotHeight) * 0.42);

  const clampedX = Math.max(-maxOffsetX, Math.min(maxOffsetX, transform.offsetX));
  const clampedY = Math.max(-maxOffsetY, Math.min(maxOffsetY, transform.offsetY));

  const left = (slotWidth - drawW) * 0.5 + clampedX;
  const top = (slotHeight - drawH) * 0.5 + clampedY;

  return {
    transform: {
      zoom,
      offsetX: Number(clampedX.toFixed(2)),
      offsetY: Number(clampedY.toFixed(2)),
    },
    maxOffsetX,
    maxOffsetY,
    css: {
      widthPct: (drawW / slotWidth) * 100,
      heightPct: (drawH / slotHeight) * 100,
      leftPct: (left / slotWidth) * 100,
      topPct: (top / slotHeight) * 100,
    },
    slotRect: {
      left,
      top,
      width: drawW,
      height: drawH,
    },
  };
}

/**
 * 統一計算小卡照片於 B8 內框（345×490，比例 69:98）內的覆蓋尺寸、夾緊位移與原圖裁切區。
 * 確保預覽畫面、本機取色範圍（M1/M3）與 PNG 匯出（M4）三者 100% 像素一致且絕不露白邊。
 */
export function computePhotoCoverLayout(
  srcWidth: number,
  srcHeight: number,
  transform: PhotoTransform = DEFAULT_PHOTO_TRANSFORM,
  slotWidth: number = B8_GEOMETRY.innerSlot.width,
  slotHeight: number = B8_GEOMETRY.innerSlot.height
): PhotoCoverLayout {
  const safeW = Math.max(1, srcWidth);
  const safeH = Math.max(1, srcHeight);
  const zoom = clampPhotoZoom(transform.zoom);

  const coverScale = Math.max(slotWidth / safeW, slotHeight / safeH);
  const effectiveScale = coverScale * zoom;
  const drawW = safeW * effectiveScale;
  const drawH = safeH * effectiveScale;

  const maxOffsetX = Math.max(0, (drawW - slotWidth) * 0.5);
  const maxOffsetY = Math.max(0, (drawH - slotHeight) * 0.5);

  const clampedX = Math.max(-maxOffsetX, Math.min(maxOffsetX, transform.offsetX));
  const clampedY = Math.max(-maxOffsetY, Math.min(maxOffsetY, transform.offsetY));

  const left = (slotWidth - drawW) * 0.5 + clampedX;
  const top = (slotHeight - drawH) * 0.5 + clampedY;

  return {
    transform: {
      zoom,
      offsetX: Number(clampedX.toFixed(2)),
      offsetY: Number(clampedY.toFixed(2)),
    },
    maxOffsetX,
    maxOffsetY,
    css: {
      widthPct: (drawW / slotWidth) * 100,
      heightPct: (drawH / slotHeight) * 100,
      leftPct: (left / slotWidth) * 100,
      topPct: (top / slotHeight) * 100,
    },
    crop: {
      sx: Math.max(0, -left / effectiveScale),
      sy: Math.max(0, -top / effectiveScale),
      sw: Math.min(safeW, slotWidth / effectiveScale),
      sh: Math.min(safeH, slotHeight / effectiveScale),
    },
  };
}

/**
 * 計算與 CSS `object-cover object-center` 完全一致的來源圖置中裁切座標，
 * 供本機取色採樣（M1）與 Native Canvas PNG 匯出（M4）共用。
 */
export function computeObjectCoverCrop(
  srcWidth: number,
  srcHeight: number,
  targetAspect: number = B8_INNER_ASPECT
): CropRect {
  const safeW = Math.max(1, srcWidth);
  const safeH = Math.max(1, srcHeight);
  const srcAspect = safeW / safeH;

  if (srcAspect > targetAspect) {
    // 原圖較寬：保留完整高度，左右置中裁切
    const sw = safeH * targetAspect;
    return {
      sx: (safeW - sw) * 0.5,
      sy: 0,
      sw,
      sh: safeH,
    };
  }

  if (srcAspect < targetAspect) {
    // 原圖較長（如手機長截圖）：保留完整寬度，上下置中裁切
    const sh = safeW / targetAspect;
    return {
      sx: 0,
      sy: (safeH - sh) * 0.5,
      sw: safeW,
      sh,
    };
  }

  return { sx: 0, sy: 0, sw: safeW, sh: safeH };
}
