import type {
  CarrierGeometry,
  CarrierId,
  PhotoTransform,
} from '@/types/canvas';

/** 預設載體 ID（目前主力支援 B8 硬卡套） */
export const DEFAULT_CARRIER_ID: CarrierId = 'b8_toploader';

/**
 * 推活載體幾何登錄檔（Single Source of Truth）
 * 座標基準統一採 `5 SVG units = 1 mm`，日後新增明信片套、證件套、應援扇或徽章托時，
 * 僅需於此登錄規格即可由預覽畫布、取色、兩層 SVG、PNG 施工圖與 1:1 底紙自動對齊。
 */
export const CARRIER_REGISTRY: Record<CarrierId, CarrierGeometry> = {
  b8_toploader: {
    id: 'b8_toploader',
    code: 'B8',
    name: 'B8 硬卡套',
    shape: 'rounded_rect',
    viewBoxWidth: 380,
    viewBoxHeight: 505,
    physicalOuterMm: { width: 76, height: 101 },
    physicalInnerMm: { width: 69, height: 98 },
    outerRx: 18,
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
    exportBleed: 90,
  },
};

export const CARRIER_LIST: CarrierGeometry[] = Object.values(CARRIER_REGISTRY);

export const DEFAULT_CARRIER_GEOMETRY: CarrierGeometry =
  CARRIER_REGISTRY[DEFAULT_CARRIER_ID];

/** 依載體 ID 安全解析幾何規格（未指定或未知 ID 時降級為預設 B8 硬卡套） */
export function resolveCarrierGeometry(
  carrierId?: CarrierId | null
): CarrierGeometry {
  if (carrierId && carrierId in CARRIER_REGISTRY) {
    return CARRIER_REGISTRY[carrierId];
  }
  return DEFAULT_CARRIER_GEOMETRY;
}

/** 取得載體標準 SVG viewBox 字串 */
export function getCarrierViewBox(
  carrier: CarrierGeometry = DEFAULT_CARRIER_GEOMETRY
): string {
  return `0 0 ${carrier.viewBoxWidth} ${carrier.viewBoxHeight}`;
}

/** 取得載體內框可視區域長寬比（供本機取色與 object-cover 裁切共用） */
export function getCarrierInnerAspect(
  carrier: CarrierGeometry = DEFAULT_CARRIER_GEOMETRY
): number {
  return carrier.innerSlot.width / carrier.innerSlot.height;
}

/** 取得內框槽相對於外框容器的 CSS 百分比座標 */
export function getCarrierInnerSlotPercents(
  carrier: CarrierGeometry = DEFAULT_CARRIER_GEOMETRY
): {
  leftPct: string;
  topPct: string;
  widthPct: string;
  heightPct: string;
} {
  return {
    leftPct: `${(carrier.innerSlot.x / carrier.viewBoxWidth) * 100}%`,
    topPct: `${(carrier.innerSlot.y / carrier.viewBoxHeight) * 100}%`,
    widthPct: `${(carrier.innerSlot.width / carrier.viewBoxWidth) * 100}%`,
    heightPct: `${(carrier.innerSlot.height / carrier.viewBoxHeight) * 100}%`,
  };
}

/** 取得安全可視區面積佔內框的比例（例：B8 約 0.656 → 65%） */
export function getCarrierSafeZoneRatio(
  carrier: CarrierGeometry = DEFAULT_CARRIER_GEOMETRY
): number {
  const innerArea = carrier.innerSlot.width * carrier.innerSlot.height;
  if (innerArea <= 0) return 0;
  return (carrier.safeFaceZone.width * carrier.safeFaceZone.height) / innerArea;
}

/** A4 實體 1:1 雙用排版幾何（自動判斷左右並排或單張置中） */
export interface CarrierA4DualLayout {
  a4WidthMm: number;
  a4HeightMm: number;
  mode: 'side_by_side' | 'single_centered';
  outerWidthMm: number;
  outerHeightMm: number;
  innerWidthMm: number;
  innerHeightMm: number;
  leftRefXmm: number;
  rightStencilXmm: number;
  cardsTopYmm: number;
  mmPerViewBoxX: number;
  mmPerViewBoxY: number;
}

/**
 * 依載體實體毫米尺寸計算 A4（210×297 mm）1:1 輸出座標。
 * B8（76×101 mm）可精準左右並排：20 + 76 + 18 + 76 + 20 = 210 mm；
 * 日後若擴充較寬載體（如 A6 明信片套），自動降級為單張置中配置不超出版面。
 */
export function computeCarrierA4DualLayout(
  carrier: CarrierGeometry = DEFAULT_CARRIER_GEOMETRY,
  a4WidthMm: number = 210,
  a4HeightMm: number = 297
): CarrierA4DualLayout {
  const outerWidthMm = carrier.physicalOuterMm.width;
  const outerHeightMm = carrier.physicalOuterMm.height;
  const innerWidthMm = carrier.physicalInnerMm.width;
  const innerHeightMm = carrier.physicalInnerMm.height;
  const mmPerViewBoxX = outerWidthMm / carrier.viewBoxWidth;
  const mmPerViewBoxY = outerHeightMm / carrier.viewBoxHeight;

  const minSideMarginMm = 14;
  const preferredGapMm = 18;
  const canSideBySide =
    outerWidthMm * 2 + preferredGapMm + minSideMarginMm * 2 <= a4WidthMm + 0.01;

  if (canSideBySide) {
    const sideMarginMm = (a4WidthMm - outerWidthMm * 2 - preferredGapMm) * 0.5;
    return {
      a4WidthMm,
      a4HeightMm,
      mode: 'side_by_side',
      outerWidthMm,
      outerHeightMm,
      innerWidthMm,
      innerHeightMm,
      leftRefXmm: Number(sideMarginMm.toFixed(2)),
      rightStencilXmm: Number((sideMarginMm + outerWidthMm + preferredGapMm).toFixed(2)),
      cardsTopYmm: 63,
      mmPerViewBoxX,
      mmPerViewBoxY,
    };
  }

  const centeredX = (a4WidthMm - outerWidthMm) * 0.5;
  return {
    a4WidthMm,
    a4HeightMm,
    mode: 'single_centered',
    outerWidthMm,
    outerHeightMm,
    innerWidthMm,
    innerHeightMm,
    leftRefXmm: Number(centeredX.toFixed(2)),
    rightStencilXmm: Number(centeredX.toFixed(2)),
    cardsTopYmm: 63,
    mmPerViewBoxX,
    mmPerViewBoxY,
  };
}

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
  /** 供前端 CSS 絕對定位百分比使用（相對於載體內框槽的 100% × 100%） */
  css: {
    widthPct: number;
    heightPct: number;
    leftPct: number;
    topPct: number;
  };
  /** 對應於載體內框座標系之實際繪製矩形（供 Canvas 2D 匯出精準對齊） */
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
  /** 可平移行距上限（載體內框 SVG 單位） */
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
 * 統一計算塞於載體內框之自定義透明片的顯示尺寸與自由對位偏移。
 * 因透明片本身帶有透明區域，支援 50%～300% 縮放與自由平移對位，且確保預覽、M4 PNG 與 M5 1:1 底紙完全一致。
 */
export function computeOverlayLayout(
  srcWidth: number,
  srcHeight: number,
  transform: PhotoTransform = DEFAULT_OVERLAY_TRANSFORM,
  slotWidth: number = DEFAULT_CARRIER_GEOMETRY.innerSlot.width,
  slotHeight: number = DEFAULT_CARRIER_GEOMETRY.innerSlot.height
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
 * 統一計算小卡照片於載體內框內的覆蓋尺寸、夾緊位移與原圖裁切區。
 * 確保預覽畫面、本機取色範圍（M1/M3）與 PNG 匯出（M4）三者 100% 像素一致且絕不露白邊。
 */
export function computePhotoCoverLayout(
  srcWidth: number,
  srcHeight: number,
  transform: PhotoTransform = DEFAULT_PHOTO_TRANSFORM,
  slotWidth: number = DEFAULT_CARRIER_GEOMETRY.innerSlot.width,
  slotHeight: number = DEFAULT_CARRIER_GEOMETRY.innerSlot.height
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
  targetAspect: number = getCarrierInnerAspect(DEFAULT_CARRIER_GEOMETRY)
): CropRect {
  const safeW = Math.max(1, srcWidth);
  const safeH = Math.max(1, srcHeight);
  const srcAspect = safeW / safeH;

  if (srcAspect > targetAspect) {
    const sw = safeH * targetAspect;
    return {
      sx: (safeW - sw) * 0.5,
      sy: 0,
      sw,
      sh: safeH,
    };
  }

  if (srcAspect < targetAspect) {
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
