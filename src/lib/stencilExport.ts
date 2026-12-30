import { ACCESSORY_REGISTRY } from '@/data/accessories';
import {
  DEFAULT_LOCALE,
  formatMessage,
  getCanvasFontSans,
  getLocalizedAccessory,
  getLocalizedBorderSegmentLabel,
  getLocalizedCarrierName,
  getLocalizedPaletteInfo,
  getLocalizedTemplate,
  getMessages,
  type Locale,
} from '@/i18n';
import {
  computeCarrierA4DualLayout,
  computeOverlayLayout,
  computePhotoCoverLayout,
  DEFAULT_CARRIER_GEOMETRY,
  DEFAULT_PHOTO_TRANSFORM,
  getCarrierSafeZoneRatio,
  resolveCarrierGeometry,
} from '@/lib/carrierGeometry';
import { classifyMaterialColor } from '@/lib/colorEngine';
import {
  computeAspectFitBox,
  CUSTOM_ACCESSORY_BASE_BOX,
  renderTintedImageCanvas,
} from '@/lib/imageTint';
import {
  buildSinglePageA4PdfBlob,
  jpegDataUrlToBytes,
} from '@/lib/pdfBuilder';
import { resolveWatermarkHost } from '@/lib/siteOrigin';
import { buildTwoLayerSvgStrings } from '@/lib/svgRenderer';
import type {
  CardDesignState,
  CarrierGeometry,
  CustomAccessoryAsset,
  CustomOverlayState,
  PhotoTransform,
} from '@/types/canvas';
import type { ColorPalette } from '@/types/color';

/** 7-ELEVEN ibon 雲端列印官方上傳網址 */
export const IBON_CLOUD_PRINT_URL = 'https://print.ibon.com.tw';

const DEFAULT_A4_LAYOUT = computeCarrierA4DualLayout(DEFAULT_CARRIER_GEOMETRY);

/**
 * A4 實體規格（210 × 297 mm）與 300 DPI 精準像素畫布。
 * 預設 B8（76×101mm）左右並排：20 + 76 + 18 + 76 + 20 = 210 mm，零浪費且各留 18~20mm 配件出血空間。
 */
export const STENCIL_A4_SPEC = {
  widthMm: DEFAULT_A4_LAYOUT.a4WidthMm,
  heightMm: DEFAULT_A4_LAYOUT.a4HeightMm,
  dpi: 300,
  widthPx: 2480,
  heightPx: 3508,
  b8OuterWidthMm: DEFAULT_A4_LAYOUT.outerWidthMm,
  b8OuterHeightMm: DEFAULT_A4_LAYOUT.outerHeightMm,
  b8InnerWidthMm: DEFAULT_A4_LAYOUT.innerWidthMm,
  b8InnerHeightMm: DEFAULT_A4_LAYOUT.innerHeightMm,
  calibrationRulerMm: 50,
  /** 左側 1:1 完整施工對照圖外框左上角 X（mm） */
  leftRefXmm: DEFAULT_A4_LAYOUT.leftRefXmm,
  /** 右側 1:1 剪裁描圖底紙外框左上角 X（mm） */
  rightStencilXmm: DEFAULT_A4_LAYOUT.rightStencilXmm,
  /** 兩張 1:1 卡片外框頂端 Y（mm） */
  cardsTopYmm: DEFAULT_A4_LAYOUT.cardsTopYmm,
} as const;

export type StencilColorMode = 'grayscale' | 'color_faint';

export interface StencilExportInput {
  imageUrl?: string;
  photoTransform?: PhotoTransform;
  /** 左側成品對照圖是否印出小卡照片（預設 true；若至超商列印想保護照片隱私可切換關閉） */
  includePhotoInReference?: boolean;
  design: CardDesignState;
  activePalette: ColorPalette;
  customAssets?: Record<string, CustomAccessoryAsset>;
  customOverlay?: CustomOverlayState | null;
  colorMode?: StencilColorMode;
  watermarkSite?: string;
  locale?: Locale;
}

export interface StencilPlacementRow {
  index: number;
  instanceId: string;
  label: string;
  accessoryName: string;
  hex: string;
  colorName: string;
  /** 若為未套用偏色濾鏡之自定義上傳配件，標記為原圖原色 */
  isOriginalImage?: boolean;
  scalePct: number;
  rotationDeg: number;
  /** 相對於 B8 外框（76×101mm）左上角之實體毫米座標 */
  xMm: number;
  yMm: number;
  footprintRadiusMm: number;
}

export interface StencilExportResult {
  pdfBlob: Blob;
  pngBlob: Blob;
  previewDataUrl: string;
  pdfFileName: string;
  pngFileName: string;
  widthPx: number;
  heightPx: number;
  placements: StencilPlacementRow[];
}

const FONT_MONO =
  'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace';

/** 精準毫米轉 A4 300 DPI 像素座標（對齊 PDF 實體 210×297 mm MediaBox） */
export function mmToPxX(mm: number): number {
  return (mm / STENCIL_A4_SPEC.widthMm) * STENCIL_A4_SPEC.widthPx;
}

export function mmToPxY(mm: number): number {
  return (mm / STENCIL_A4_SPEC.heightMm) * STENCIL_A4_SPEC.heightPx;
}

/** 將畫板上每個裝飾配件的載體 viewBox 座標換算為 1:1 實體毫米標記資訊（純函式，便於測試） */
export function buildStencilPlacementRows(
  design: CardDesignState,
  customAssets?: Record<string, CustomAccessoryAsset>,
  carrierOverride?: CarrierGeometry,
  locale: Locale = DEFAULT_LOCALE
): StencilPlacementRow[] {
  const carrier = carrierOverride ?? resolveCarrierGeometry(design.carrierId);
  const sm = getMessages(locale).stencilModal;
  const mmPerViewBoxX = carrier.physicalOuterMm.width / carrier.viewBoxWidth;
  const mmPerViewBoxY = carrier.physicalOuterMm.height / carrier.viewBoxHeight;

  return design.decorItems.map((item, idx) => {
    const def = ACCESSORY_REGISTRY[item.typeId];
    const isCustom = item.typeId === 'custom_image';
    const customAsset =
      isCustom && item.customAssetId ? customAssets?.[item.customAssetId] : undefined;
    const isOriginalImage = isCustom && !item.tintEnabled;
    const classified = classifyMaterialColor(item.color, locale);
    const localizedAcc = getLocalizedAccessory(item.typeId, locale);

    const accessoryName = isCustom
      ? customAsset?.name || item.label.replace(/\s+#\d+$/, '') || localizedAcc.name
      : localizedAcc.name;

    return {
      index: idx + 1,
      instanceId: item.instanceId,
      label: item.label,
      accessoryName,
      hex: isOriginalImage ? '#D4D4D8' : item.color.toUpperCase(),
      colorName: isOriginalImage
        ? sm.canvasOriginalColor
        : isCustom
          ? formatMessage(sm.canvasTintedPrefix, { name: classified.name })
          : classified.name,
      isOriginalImage,
      scalePct: Math.round(item.scale * 100),
      rotationDeg: Math.round(item.rotation),
      xMm: Number((item.x * mmPerViewBoxX).toFixed(1)),
      yMm: Number((item.y * mmPerViewBoxY).toFixed(1)),
      footprintRadiusMm: Number(
        (def.hitRadius * item.scale * mmPerViewBoxX).toFixed(1)
      ),
    };
  });
}

function traceRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.max(0, Math.min(r, w * 0.5, h * 0.5));
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawTruncatedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number
) {
  if (ctx.measureText(text).width <= maxWidth) {
    ctx.fillText(text, x, y);
    return;
  }
  const ellipsis = '…';
  let trimmed = text;
  while (trimmed.length > 1 && ctx.measureText(trimmed + ellipsis).width > maxWidth) {
    trimmed = trimmed.slice(0, -1);
  }
  ctx.fillText(trimmed + ellipsis, x, y);
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = async () => {
      try {
        if (typeof img.decode === 'function') {
          await img.decode();
        }
      } catch {
        // onload 已完成
      }
      resolve(img);
    };
    img.onerror = () => reject(new Error('描圖底紙圖片資源載入失敗，請重試'));
    img.src = src;
  });
}

function loadSvgStringAsImage(svgString: string): Promise<HTMLImageElement> {
  return loadImageElement(
    `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgString)}`
  );
}

/** 離屏灰階轉換（不依賴 ctx.filter，100% 相容所有 iOS Safari / LINE WebView） */
function rasterizeGrayscaleCanvas(
  sourceImg: HTMLImageElement | HTMLCanvasElement,
  targetW: number,
  targetH: number,
  options: { softenForTrace?: boolean; srcCrop?: { sx: number; sy: number; sw: number; sh: number } } = {}
): HTMLCanvasElement {
  const off = document.createElement('canvas');
  off.width = Math.max(1, Math.round(targetW));
  off.height = Math.max(1, Math.round(targetH));
  const octx = off.getContext('2d', { willReadFrequently: true });
  if (!octx) return off;

  if (options.srcCrop) {
    const { sx, sy, sw, sh } = options.srcCrop;
    octx.drawImage(sourceImg, sx, sy, sw, sh, 0, 0, off.width, off.height);
  } else {
    octx.drawImage(sourceImg, 0, 0, off.width, off.height);
  }

  const imgData = octx.getImageData(0, 0, off.width, off.height);
  const data = imgData.data;
  for (let i = 0; i < data.length; i += 4) {
    const alpha = data[i + 3];
    if (alpha === 0) continue;
    const lum = Math.round(0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]);
    const mapped = options.softenForTrace
      ? Math.min(205, Math.max(85, Math.round(lum * 0.72 + 52)))
      : lum;
    data[i] = mapped;
    data[i + 1] = mapped;
    data[i + 2] = mapped;
  }
  octx.putImageData(imgData, 0, 0);
  return off;
}

function canvasToPngBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve) => {
    if (typeof canvas.toBlob === 'function') {
      canvas.toBlob((blob) => {
        if (blob) {
          resolve(blob);
          return;
        }
        resolve(dataUrlToBlob(canvas.toDataURL('image/png'), 'image/png'));
      }, 'image/png');
    } else {
      resolve(dataUrlToBlob(canvas.toDataURL('image/png'), 'image/png'));
    }
  });
}

function dataUrlToBlob(dataUrl: string, mime: string): Blob {
  const bytes = jpegDataUrlToBytes(dataUrl);
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return new Blob([copy.buffer], { type: mime });
}

/**
 * 純 Native Canvas 2D 產生 A4 300 DPI「一紙雙用」施工組：
 * 左側＝1:1 完整成品施工對照圖（76×101mm），右側＝1:1 可剪下塞入硬卡套的描圖輔助底紙（內框 69×98mm），
 * 下方附 60:30:10 色票、底層邊框施工色碼與配件編號定位明細表。
 */
export async function renderB8StencilSheet(
  input: StencilExportInput
): Promise<StencilExportResult> {
  const {
    imageUrl,
    photoTransform = DEFAULT_PHOTO_TRANSFORM,
    includePhotoInReference = true,
    design,
    activePalette,
    customAssets = {},
    customOverlay = null,
    colorMode = 'color_faint',
    watermarkSite = resolveWatermarkHost(),
    locale = DEFAULT_LOCALE,
  } = input;

  const isGray = colorMode === 'grayscale';
  const fontSans = getCanvasFontSans(locale);
  const msg = getMessages(locale);
  const sm = msg.stencilModal;
  const carrier = resolveCarrierGeometry(design.carrierId);
  const carrierName = getLocalizedCarrierName(carrier.id, locale);
  const a4Layout = computeCarrierA4DualLayout(carrier);
  const templateInfo = getLocalizedTemplate(design.templateId, locale);
  const paletteInfo = getLocalizedPaletteInfo(activePalette, locale);
  const placements = buildStencilPlacementRows(design, customAssets, carrier, locale);

  // 平行載入：分層純淨 SVG（含出血邊）、（選用）本機小卡圖、自定義配件圖與全版透明片
  const {
    decorSvg,
    borderDecorSvg,
    borderShadowSvg,
    itemDecorSvg,
    itemShadowSvg,
    bleed,
  } = buildTwoLayerSvgStrings(design, carrier.exportBleed, carrier);

  const usedCustomAssetIds = Array.from(
    new Set(
      design.decorItems
        .filter((i) => i.typeId === 'custom_image' && i.customAssetId)
        .map((i) => i.customAssetId as string)
        .filter((id) => Boolean(customAssets[id]))
    )
  );

  const [
    decorImg,
    borderShadowImg,
    borderDecorImg,
    itemShadowImg,
    itemDecorImg,
    photoImg,
    customAssetEntries,
    overlayImg,
  ] = await Promise.all([
    loadSvgStringAsImage(decorSvg),
    loadSvgStringAsImage(borderShadowSvg),
    loadSvgStringAsImage(borderDecorSvg),
    loadSvgStringAsImage(itemShadowSvg),
    loadSvgStringAsImage(itemDecorSvg),
    includePhotoInReference && imageUrl
      ? loadImageElement(imageUrl).catch(() => null)
      : Promise.resolve(null),
    Promise.all(
      usedCustomAssetIds.map(async (assetId) => {
        const asset = customAssets[assetId];
        const img = await loadImageElement(asset.objectUrl).catch(() => null);
        return [assetId, img] as const;
      })
    ),
    customOverlay
      ? loadImageElement(customOverlay.objectUrl).catch(() => null)
      : Promise.resolve(null),
  ]);

  const loadedCustomImages = new Map<string, HTMLImageElement>();
  for (const [assetId, img] of customAssetEntries) {
    if (img) loadedCustomImages.set(assetId, img);
  }

  const canvas = document.createElement('canvas');
  canvas.width = STENCIL_A4_SPEC.widthPx;
  canvas.height = STENCIL_A4_SPEC.heightPx;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('瀏覽器無法初始化 Canvas 2D 繪圖環境');
  }

  // 純白底紙
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const marginX = mmToPxX(14);
  const contentW = canvas.width - marginX * 2;

  // =========================================================================
  // 1. 頁首標題與列印規格（y = 11..29 mm）
  // =========================================================================
  ctx.fillStyle = '#18181B';
  ctx.font = `700 ${Math.round(mmToPxY(5.6))}px ${fontSans}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  drawTruncatedText(
    ctx,
    `${carrierName} ${sm.canvasTitle}`,
    marginX,
    mmToPxY(19),
    contentW - mmToPxX(38)
  );

  ctx.fillStyle = '#52525B';
  ctx.font = `500 ${Math.round(mmToPxY(3.0))}px ${fontSans}`;
  drawTruncatedText(
    ctx,
    formatMessage(sm.canvasSubtitle, {
      template: templateInfo.name,
      palette: paletteInfo.name,
    }),
    marginX,
    mmToPxY(25.2),
    contentW
  );

  // 右上模式標章
  const badgeW = mmToPxX(36);
  const badgeH = mmToPxY(7);
  traceRoundedRect(
    ctx,
    canvas.width - marginX - badgeW,
    mmToPxY(13.5),
    badgeW,
    badgeH,
    mmToPxX(3.5)
  );
  ctx.fillStyle = isGray ? '#F4F4F5' : '#FFF1F2';
  ctx.fill();
  ctx.strokeStyle = isGray ? '#D4D4D8' : '#FECDD3';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = isGray ? '#27272A' : '#BE123C';
  ctx.font = `700 ${Math.round(mmToPxY(2.75))}px ${fontSans}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(
    isGray ? sm.modeGrayTitle : sm.modeColorTitle,
    canvas.width - marginX - badgeW * 0.5,
    mmToPxY(13.5) + badgeH * 0.5
  );

  ctx.strokeStyle = '#E4E4E7';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(marginX, mmToPxY(29));
  ctx.lineTo(canvas.width - marginX, mmToPxY(29));
  ctx.stroke();

  // =========================================================================
  // 2. 5 cm 實體校準尺規 ＋ 雙用指引（y = 32..48 mm）
  // =========================================================================
  const rulerStartX = marginX;
  const rulerTopY = mmToPxY(34.5);
  const rulerWidthPx = mmToPxX(STENCIL_A4_SPEC.calibrationRulerMm);

  ctx.strokeStyle = '#18181B';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(rulerStartX, rulerTopY);
  ctx.lineTo(rulerStartX + rulerWidthPx, rulerTopY);
  ctx.stroke();

  for (let mm = 0; mm <= STENCIL_A4_SPEC.calibrationRulerMm; mm++) {
    const tx = rulerStartX + mmToPxX(mm);
    const isCm = mm % 10 === 0;
    const isHalfCm = mm % 5 === 0;
    const tickLen = isCm ? mmToPxY(4.2) : isHalfCm ? mmToPxY(2.9) : mmToPxY(1.8);

    ctx.lineWidth = isCm ? 2.5 : 1.5;
    ctx.beginPath();
    ctx.moveTo(tx, rulerTopY);
    ctx.lineTo(tx, rulerTopY + tickLen);
    ctx.stroke();

    if (isCm) {
      ctx.fillStyle = '#18181B';
      ctx.font = `700 ${Math.round(mmToPxY(2.7))}px ${FONT_MONO}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(mm === 50 ? '5cm' : String(mm / 10), tx, rulerTopY + mmToPxY(4.7));
    }
  }

  ctx.fillStyle = '#3F3F46';
  ctx.font = `600 ${Math.round(mmToPxY(2.55))}px ${fontSans}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(sm.canvasRulerLabel, rulerStartX, mmToPxY(43.8));

  // 右側使用說明卡
  const guideX = mmToPxX(76);
  const guideW = canvas.width - marginX - guideX;
  traceRoundedRect(ctx, guideX, mmToPxY(32.5), guideW, mmToPxY(15), mmToPxX(2.4));
  ctx.fillStyle = '#FAFAFA';
  ctx.fill();
  ctx.strokeStyle = '#E4E4E7';
  ctx.lineWidth = 2;
  ctx.stroke();

  const innerMmCompact = `${a4Layout.innerWidthMm}×${a4Layout.innerHeightMm}mm`;
  const innerMmSpaced = `${a4Layout.innerWidthMm} × ${a4Layout.innerHeightMm} mm`;
  const outerMmSpaced = `${a4Layout.outerWidthMm} × ${a4Layout.outerHeightMm} mm`;

  ctx.fillStyle = '#27272A';
  ctx.font = `700 ${Math.round(mmToPxY(2.8))}px ${fontSans}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(sm.canvasStepsHeading, guideX + mmToPxX(3.5), mmToPxY(37.4));

  ctx.fillStyle = '#52525B';
  ctx.font = `500 ${Math.round(mmToPxY(2.45))}px ${fontSans}`;
  drawTruncatedText(
    ctx,
    formatMessage(sm.canvasStep1, { innerMmCompact }),
    guideX + mmToPxX(3.5),
    mmToPxY(41.8),
    guideW - mmToPxX(7)
  );
  drawTruncatedText(
    ctx,
    formatMessage(sm.canvasStep2, { carrier: carrierName }),
    guideX + mmToPxX(3.5),
    mmToPxY(45.6),
    guideW - mmToPxX(7)
  );

  // =========================================================================
  // 3. 中段左右並排雙欄（y = 51..178 mm）：左＝1:1 完整施工圖、右＝1:1 剪裁描圖底紙
  // =========================================================================
  const dualAreaTopY = mmToPxY(51);
  const dualAreaH = mmToPxY(127);
  const outerWmm = a4Layout.outerWidthMm;
  const outerHmm = a4Layout.outerHeightMm;
  const innerWmm = a4Layout.innerWidthMm;
  const innerHmm = a4Layout.innerHeightMm;

  const outerW = mmToPxX(outerWmm);
  const outerH = mmToPxY(outerHmm);
  const innerW = mmToPxX(innerWmm);
  const innerH = mmToPxY(innerHmm);
  const innerInsetX = (outerW - innerW) * 0.5;
  const innerInsetY = (outerH - innerH) * 0.5;

  const scaleX = outerW / carrier.viewBoxWidth;
  const scaleY = outerH / carrier.viewBoxHeight;
  const bleedPxX = bleed * scaleX;
  const bleedPxY = bleed * scaleY;

  const leftOuterX = mmToPxX(a4Layout.leftRefXmm);
  const rightOuterX = mmToPxX(a4Layout.rightStencilXmm);
  const cardsY = mmToPxY(a4Layout.cardsTopYmm);

  // 淡外框包覆左右雙區，中間畫一條垂直分區虛線（x = 105 mm）
  traceRoundedRect(ctx, marginX, dualAreaTopY, contentW, dualAreaH, mmToPxX(3));
  ctx.fillStyle = '#FCFCFD';
  ctx.fill();
  ctx.strokeStyle = '#E4E4E7';
  ctx.lineWidth = 2;
  ctx.stroke();

  const midX = mmToPxX(STENCIL_A4_SPEC.widthMm * 0.5); // 105 mm
  ctx.save();
  ctx.setLineDash([mmToPxY(2), mmToPxY(2)]);
  ctx.strokeStyle = '#D4D4D8';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(midX, dualAreaTopY + mmToPxY(4));
  ctx.lineTo(midX, dualAreaTopY + dualAreaH - mmToPxY(4));
  ctx.stroke();
  ctx.restore();

  // 左右欄頂部小標題
  ctx.fillStyle = '#18181B';
  ctx.font = `700 ${Math.round(mmToPxY(2.9))}px ${fontSans}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(sm.canvasLeftHeading, leftOuterX + outerW * 0.5, mmToPxY(57.2));
  ctx.fillText(sm.canvasRightHeading, rightOuterX + outerW * 0.5, mmToPxY(57.2));

  // -------------------------------------------------------------------------
  // 3A. 左半部：1:1 完整成品對照圖（76 × 101 mm，完整不透明裝飾＋Multiply 立體陰影）
  // -------------------------------------------------------------------------
  ctx.save();
  // 裁切保護於左半欄範圍內，不越過中線影響右側底紙
  ctx.beginPath();
  ctx.rect(marginX + 2, dualAreaTopY + 2, midX - marginX - 4, dualAreaH - 4);
  ctx.clip();

  // 硬卡套外殼底板
  ctx.save();
  ctx.shadowColor = 'rgba(24, 24, 27, 0.14)';
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 8;
  traceRoundedRect(ctx, leftOuterX, cardsY, outerW, outerH, mmToPxX(3.5));
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.restore();

  const leftInnerX = leftOuterX + innerInsetX;
  const leftInnerY = cardsY + innerInsetY;

  ctx.save();
  traceRoundedRect(ctx, leftInnerX, leftInnerY, innerW, innerH, mmToPxX(2));
  ctx.clip();

  if (photoImg) {
    const naturalW = photoImg.naturalWidth || photoImg.width || carrier.innerSlot.width * 2;
    const naturalH = photoImg.naturalHeight || photoImg.height || carrier.innerSlot.height * 2;
    const { crop } = computePhotoCoverLayout(
      naturalW,
      naturalH,
      photoTransform,
      carrier.innerSlot.width,
      carrier.innerSlot.height
    );

    if (isGray) {
      const grayPhoto = rasterizeGrayscaleCanvas(photoImg, innerW, innerH, {
        srcCrop: crop,
      });
      ctx.drawImage(grayPhoto, leftInnerX, leftInnerY, innerW, innerH);
    } else {
      ctx.drawImage(
        photoImg,
        crop.sx,
        crop.sy,
        crop.sw,
        crop.sh,
        leftInnerX,
        leftInnerY,
        innerW,
        innerH
      );
    }
  } else {
    // 隱藏小卡照片模式（超商列印隱私保護）：乾淨淺灰格底＋安全區示意
    ctx.fillStyle = '#F4F4F5';
    ctx.fillRect(leftInnerX, leftInnerY, innerW, innerH);
    ctx.fillStyle = '#A1A1AA';
    ctx.font = `600 ${Math.round(mmToPxY(2.65))}px ${fontSans}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(
      sm.canvasPhotoHiddenLabel,
      leftInnerX + innerW * 0.5,
      leftInnerY + innerH * 0.5
    );
  }

  // 左側：塞於卡套內的自定義全版透明片（僅在底圖之上，位於外框邊框與所有裝飾之下）
  if (customOverlay && overlayImg && customOverlay.opacity > 0) {
    const tintedOverlay: HTMLImageElement | HTMLCanvasElement =
      customOverlay.tintColor
        ? renderTintedImageCanvas(
            overlayImg,
            customOverlay.tintColor,
            customOverlay.tintStrength,
            1280
          )
        : overlayImg;
    const overlayLayout = computeOverlayLayout(
      customOverlay.naturalWidth || overlayImg.naturalWidth || carrier.innerSlot.width,
      customOverlay.naturalHeight || overlayImg.naturalHeight || carrier.innerSlot.height,
      customOverlay.transform,
      carrier.innerSlot.width,
      carrier.innerSlot.height
    );
    const dstX =
      leftInnerX +
      (overlayLayout.slotRect.left / carrier.innerSlot.width) * innerW;
    const dstY =
      leftInnerY +
      (overlayLayout.slotRect.top / carrier.innerSlot.height) * innerH;
    const dstW =
      (overlayLayout.slotRect.width / carrier.innerSlot.width) * innerW;
    const dstH =
      (overlayLayout.slotRect.height / carrier.innerSlot.height) * innerH;

    ctx.save();
    ctx.globalAlpha = customOverlay.opacity;
    if (isGray) {
      const grayOverlay = rasterizeGrayscaleCanvas(
        tintedOverlay,
        Math.min(1280, Math.max(16, Math.round(dstW))),
        Math.min(1280, Math.max(16, Math.round(dstH))),
        { softenForTrace: false }
      );
      ctx.drawImage(grayOverlay, dstX, dstY, dstW, dstH);
    } else {
      ctx.drawImage(tintedOverlay, dstX, dstY, dstW, dstH);
    }
    ctx.restore();
  }
  ctx.restore();

  // 左側外殼細框
  traceRoundedRect(ctx, leftOuterX, cardsY, outerW, outerH, mmToPxX(3.5));
  ctx.strokeStyle = '#D4D4D8';
  ctx.lineWidth = 2;
  ctx.stroke();

  // 分層 SVG 成品渲染（邊框投影→邊框主體→配件投影→配件主體，確保顯色 100% 精準零灰霧）
  const leftSvgX = leftOuterX - bleedPxX;
  const leftSvgY = cardsY - bleedPxY;
  const svgW = outerW + bleedPxX * 2;
  const svgH = outerH + bleedPxY * 2;

  ctx.save();
  ctx.globalCompositeOperation = 'multiply';
  ctx.drawImage(borderShadowImg, leftSvgX, leftSvgY, svgW, svgH);
  ctx.restore();

  if (isGray) {
    const grayBorderDecor = rasterizeGrayscaleCanvas(borderDecorImg, svgW, svgH, {
      softenForTrace: false,
    });
    ctx.drawImage(grayBorderDecor, leftSvgX, leftSvgY, svgW, svgH);
  } else {
    ctx.drawImage(borderDecorImg, leftSvgX, leftSvgY, svgW, svgH);
  }

  ctx.save();
  ctx.globalCompositeOperation = 'multiply';
  ctx.drawImage(itemShadowImg, leftSvgX, leftSvgY, svgW, svgH);
  ctx.restore();

  if (isGray) {
    const grayItemDecor = rasterizeGrayscaleCanvas(itemDecorImg, svgW, svgH, {
      softenForTrace: false,
    });
    ctx.drawImage(grayItemDecor, leftSvgX, leftSvgY, svgW, svgH);
  } else {
    ctx.drawImage(itemDecorImg, leftSvgX, leftSvgY, svgW, svgH);
  }

  // 左側：繪製自定義上傳配件（置於 Multiply 陰影層之上，維持原始圖片透明度與銳利度）
  for (const item of design.decorItems) {
    if (item.typeId !== 'custom_image' || !item.customAssetId) continue;
    const asset = customAssets[item.customAssetId];
    const srcImg = loadedCustomImages.get(item.customAssetId);
    if (!asset || !srcImg) continue;

    const box = computeAspectFitBox(
      asset.naturalWidth,
      asset.naturalHeight,
      CUSTOM_ACCESSORY_BASE_BOX
    );
    const baseDrawable: HTMLImageElement | HTMLCanvasElement = item.tintEnabled
      ? renderTintedImageCanvas(srcImg, item.color, item.tintStrength ?? 0.8, 1024)
      : srcImg;
    const drawW = box.width * scaleX;
    const drawH = box.height * scaleY;
    const finalDrawable = isGray
      ? rasterizeGrayscaleCanvas(
          baseDrawable,
          Math.max(16, Math.round(drawW * item.scale)),
          Math.max(16, Math.round(drawH * item.scale)),
          { softenForTrace: false }
        )
      : baseDrawable;

    ctx.save();
    ctx.translate(leftOuterX + item.x * scaleX, cardsY + item.y * scaleY);
    ctx.rotate((item.rotation * Math.PI) / 180);
    ctx.scale(item.scale, item.scale);
    ctx.drawImage(finalDrawable, -drawW / 2, -drawH / 2, drawW, drawH);
    ctx.restore();
  }

  ctx.restore(); // 結束左半欄 clip

  ctx.fillStyle = '#52525B';
  ctx.font = `500 ${Math.round(mmToPxY(2.5))}px ${FONT_MONO}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText(
    photoImg
      ? formatMessage(sm.canvasLeftCaptionWithPhoto, { outerMm: outerMmSpaced })
      : formatMessage(sm.canvasLeftCaptionNoPhoto, { outerMm: outerMmSpaced }),
    leftOuterX + outerW * 0.5,
    mmToPxY(170.2)
  );

  // -------------------------------------------------------------------------
  // 3B. 右半部：1:1 剪裁用描圖輔助底紙（外框 76×101mm，內框精準裁剪 69×98mm）
  // -------------------------------------------------------------------------
  const rightInnerX = rightOuterX + innerInsetX;
  const rightInnerY = cardsY + innerInsetY;

  ctx.save();
  ctx.beginPath();
  ctx.rect(midX + 2, dualAreaTopY + 2, canvas.width - marginX - midX - 4, dualAreaH - 4);
  ctx.clip();

  // 右側淡化描圖層：若有塞於卡套內的全版透明片，先於內框 69×98mm 輕淡繪出構圖參考（位於邊框與標記之下）
  if (customOverlay && overlayImg && customOverlay.opacity > 0) {
    const tintedOverlay: HTMLImageElement | HTMLCanvasElement =
      customOverlay.tintColor
        ? renderTintedImageCanvas(
            overlayImg,
            customOverlay.tintColor,
            customOverlay.tintStrength,
            1024
          )
        : overlayImg;
    const overlayLayout = computeOverlayLayout(
      customOverlay.naturalWidth || overlayImg.naturalWidth || carrier.innerSlot.width,
      customOverlay.naturalHeight || overlayImg.naturalHeight || carrier.innerSlot.height,
      customOverlay.transform,
      carrier.innerSlot.width,
      carrier.innerSlot.height
    );
    const dstX =
      rightInnerX +
      (overlayLayout.slotRect.left / carrier.innerSlot.width) * innerW;
    const dstY =
      rightInnerY +
      (overlayLayout.slotRect.top / carrier.innerSlot.height) * innerH;
    const dstW =
      (overlayLayout.slotRect.width / carrier.innerSlot.width) * innerW;
    const dstH =
      (overlayLayout.slotRect.height / carrier.innerSlot.height) * innerH;

    ctx.save();
    traceRoundedRect(ctx, rightInnerX, rightInnerY, innerW, innerH, mmToPxX(2));
    ctx.clip();
    ctx.globalAlpha = Math.min(0.28, customOverlay.opacity * 0.32);
    if (isGray) {
      const grayOverlay = rasterizeGrayscaleCanvas(
        tintedOverlay,
        Math.min(1024, Math.max(16, Math.round(dstW))),
        Math.min(1024, Math.max(16, Math.round(dstH))),
        { softenForTrace: true }
      );
      ctx.drawImage(grayOverlay, dstX, dstY, dstW, dstH);
    } else {
      ctx.drawImage(tintedOverlay, dstX, dstY, dstW, dstH);
    }
    ctx.restore();
  }

  // 淡化描圖裝飾層（純白底上透出清晰輪廓，利於隔著硬卡套描繪／貼合）
  const rightSvgX = rightOuterX - bleedPxX;
  const rightSvgY = cardsY - bleedPxY;

  ctx.save();
  ctx.globalAlpha = isGray ? 0.34 : 0.38;
  if (isGray) {
    const grayTrace = rasterizeGrayscaleCanvas(decorImg, svgW, svgH, {
      softenForTrace: true,
    });
    ctx.drawImage(grayTrace, rightSvgX, rightSvgY, svgW, svgH);
  } else {
    ctx.drawImage(decorImg, rightSvgX, rightSvgY, svgW, svgH);
  }

  // 右側淡化描圖層：同步繪出自定義上傳配件輪廓（利於隔著硬卡套精準對位黏貼）
  for (const item of design.decorItems) {
    if (item.typeId !== 'custom_image' || !item.customAssetId) continue;
    const asset = customAssets[item.customAssetId];
    const srcImg = loadedCustomImages.get(item.customAssetId);
    if (!asset || !srcImg) continue;

    const box = computeAspectFitBox(
      asset.naturalWidth,
      asset.naturalHeight,
      CUSTOM_ACCESSORY_BASE_BOX
    );
    const baseDrawable: HTMLImageElement | HTMLCanvasElement = item.tintEnabled
      ? renderTintedImageCanvas(srcImg, item.color, item.tintStrength ?? 0.8, 1024)
      : srcImg;
    const drawW = box.width * scaleX;
    const drawH = box.height * scaleY;
    const traceDrawable = isGray
      ? rasterizeGrayscaleCanvas(
          baseDrawable,
          Math.max(16, Math.round(drawW * item.scale)),
          Math.max(16, Math.round(drawH * item.scale)),
          { softenForTrace: true }
        )
      : baseDrawable;

    ctx.save();
    ctx.translate(rightOuterX + item.x * scaleX, cardsY + item.y * scaleY);
    ctx.rotate((item.rotation * Math.PI) / 180);
    ctx.scale(item.scale, item.scale);
    ctx.drawImage(traceDrawable, -drawW / 2, -drawH / 2, drawW, drawH);
    ctx.restore();
  }
  ctx.restore();

  // 外框 76×101mm 硬卡套外緣參考點線
  ctx.save();
  ctx.setLineDash([mmToPxX(1.2), mmToPxX(1.5)]);
  traceRoundedRect(ctx, rightOuterX, cardsY, outerW, outerH, mmToPxX(3.5));
  ctx.strokeStyle = '#71717A';
  ctx.lineWidth = 2.2;
  ctx.stroke();
  ctx.restore();

  // 內框 69×98mm 粗虛線裁剪框（剪下精準塞入空 B8 硬卡套內）
  ctx.save();
  ctx.setLineDash([mmToPxX(2.6), mmToPxX(1.6)]);
  traceRoundedRect(ctx, rightInnerX, rightInnerY, innerW, innerH, mmToPxX(2));
  ctx.strokeStyle = '#18181B';
  ctx.lineWidth = 3.2;
  ctx.stroke();
  ctx.restore();

  // 內框四角 L 型對刀裁剪標記（Crop Marks）
  const cropLen = mmToPxX(4.2);
  const cropGap = mmToPxX(1.6);
  ctx.strokeStyle = '#18181B';
  ctx.lineWidth = 2;
  const corners = [
    { x: rightInnerX, y: rightInnerY, dx: -1, dy: -1 },
    { x: rightInnerX + innerW, y: rightInnerY, dx: 1, dy: -1 },
    { x: rightInnerX, y: rightInnerY + innerH, dx: -1, dy: 1 },
    { x: rightInnerX + innerW, y: rightInnerY + innerH, dx: 1, dy: 1 },
  ];
  for (const c of corners) {
    ctx.beginPath();
    ctx.moveTo(c.x + c.dx * cropGap, c.y);
    ctx.lineTo(c.x + c.dx * (cropGap + cropLen), c.y);
    ctx.moveTo(c.x, c.y + c.dy * cropGap);
    ctx.lineTo(c.x, c.y + c.dy * (cropGap + cropLen));
    ctx.stroke();
  }

  // 中央臉部安全區柔和參考框
  const safeX = rightOuterX + carrier.safeFaceZone.x * scaleX;
  const safeY = cardsY + carrier.safeFaceZone.y * scaleY;
  const safeW = carrier.safeFaceZone.width * scaleX;
  const safeH = carrier.safeFaceZone.height * scaleY;
  const safePct = Math.floor(getCarrierSafeZoneRatio(carrier) * 100);
  ctx.save();
  ctx.setLineDash([mmToPxX(1.8), mmToPxX(2)]);
  traceRoundedRect(ctx, safeX, safeY, safeW, safeH, mmToPxX(3));
  ctx.strokeStyle = '#A1A1AA';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();

  // 中心對位十字與安全區標示
  const rightCenterX = rightOuterX + outerW * 0.5;
  const rightCenterY = cardsY + outerH * 0.5;
  ctx.strokeStyle = '#D4D4D8';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(rightCenterX - mmToPxX(3.8), rightCenterY);
  ctx.lineTo(rightCenterX + mmToPxX(3.8), rightCenterY);
  ctx.moveTo(rightCenterX, rightCenterY - mmToPxY(3.8));
  ctx.lineTo(rightCenterX, rightCenterY + mmToPxY(3.8));
  ctx.stroke();

  ctx.fillStyle = '#71717A';
  ctx.font = `600 ${Math.round(mmToPxY(2.55))}px ${fontSans}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(
    formatMessage(sm.canvasRightSafeLabel, { pct: safePct }),
    rightCenterX,
    rightCenterY - mmToPxY(7.5)
  );
  ctx.font = `500 ${Math.round(mmToPxY(2.25))}px ${FONT_MONO}`;
  ctx.fillText(
    formatMessage(sm.canvasRightCutLabel, {
      innerMm: innerMmSpaced,
      code: carrier.code,
    }),
    rightCenterX,
    rightCenterY + mmToPxY(7.5)
  );

  // 在右側描圖底紙的精準 1:1 實體位置繪製配件十字準心、範圍虛線與編號 ①②③
  for (const row of placements) {
    const px = rightOuterX + mmToPxX(row.xMm);
    const py = cardsY + mmToPxY(row.yMm);
    const rFootprint = mmToPxX(
      Math.min(24, Math.max(4.5, row.footprintRadiusMm * 0.72))
    );

    ctx.save();
    ctx.setLineDash([mmToPxX(1.1), mmToPxX(1.3)]);
    ctx.beginPath();
    ctx.arc(px, py, rFootprint, 0, Math.PI * 2);
    ctx.strokeStyle = isGray ? 'rgba(24,24,27,0.38)' : 'rgba(225,29,72,0.45)';
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.restore();

    const cross = mmToPxX(2.4);
    ctx.strokeStyle = '#18181B';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(px - cross, py);
    ctx.lineTo(px + cross, py);
    ctx.moveTo(px, py - cross);
    ctx.lineTo(px, py + cross);
    ctx.stroke();

    const pinR = mmToPxX(2.55);
    ctx.beginPath();
    ctx.arc(px, py, pinR, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.strokeStyle = isGray ? '#18181B' : '#E11D48';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.fillStyle = isGray ? '#18181B' : '#BE123C';
    ctx.font = `700 ${Math.round(mmToPxY(2.45))}px ${FONT_MONO}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(row.index), px, py + 1);
  }

  ctx.restore(); // 結束右半欄 clip

  ctx.fillStyle = '#18181B';
  ctx.font = `600 ${Math.round(mmToPxY(2.45))}px ${fontSans}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText(
    formatMessage(sm.canvasRightCaption, { innerMm: innerMmSpaced }),
    rightOuterX + outerW * 0.5,
    mmToPxY(170.2)
  );

  // =========================================================================
  // 4. 下半部：60:30:10 應援配色色票＋底層邊框色碼 ＋ 編號定位配件明細表（y = 182..282 mm）
  // =========================================================================
  // 4A. 應援色票與底層邊框施工條（y = 182..206 mm）
  traceRoundedRect(ctx, marginX, mmToPxY(182), contentW, mmToPxY(24), mmToPxX(2.5));
  ctx.fillStyle = '#FAFAFA';
  ctx.fill();
  ctx.strokeStyle = '#E4E4E7';
  ctx.lineWidth = 2;
  ctx.stroke();

  // 第一行：60:30:10 應援配色色票
  ctx.fillStyle = '#18181B';
  ctx.font = `700 ${Math.round(mmToPxY(2.8))}px ${fontSans}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  drawTruncatedText(
    ctx,
    sm.canvasPaletteSection,
    marginX + mmToPxX(4),
    mmToPxY(189.2),
    mmToPxX(27)
  );

  const roles = [
    activePalette.swatches.primary,
    activePalette.swatches.secondary,
    activePalette.swatches.accent,
  ];
  const roleStartX = marginX + mmToPxX(32);
  const roleColW = (contentW - mmToPxX(36)) / 3;
  roles.forEach((sw, idx) => {
    const sx = roleStartX + idx * roleColW;
    const sy = mmToPxY(189.2);
    const localizedColor =
      locale === 'zh-TW'
        ? sw.materialColorName
        : classifyMaterialColor(sw.hex, locale).name;

    ctx.beginPath();
    ctx.arc(sx + mmToPxX(2), sy, mmToPxX(2.1), 0, Math.PI * 2);
    ctx.fillStyle = sw.hex;
    ctx.fill();
    ctx.strokeStyle = '#52525B';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = '#27272A';
    ctx.font = `600 ${Math.round(mmToPxY(2.6))}px ${fontSans}`;
    drawTruncatedText(
      ctx,
      `${sw.ratio}% ${localizedColor} ${sw.hex}`,
      sx + mmToPxX(5.5),
      sy,
      roleColW - mmToPxX(7)
    );
  });

  // 分隔線
  ctx.strokeStyle = '#E4E4E7';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(marginX + mmToPxX(4), mmToPxY(194.6));
  ctx.lineTo(canvas.width - marginX - mmToPxX(4), mmToPxY(194.6));
  ctx.stroke();

  // 第二行：底層固定邊框施工色碼
  ctx.fillStyle = '#18181B';
  ctx.font = `700 ${Math.round(mmToPxY(2.8))}px ${fontSans}`;
  drawTruncatedText(
    ctx,
    sm.canvasBordersSection,
    marginX + mmToPxX(4),
    mmToPxY(200.5),
    mmToPxX(27)
  );

  const borderStartX = marginX + mmToPxX(32);
  const borderColW =
    (contentW - mmToPxX(36)) / Math.max(1, design.borderSegments.length);
  design.borderSegments.forEach((seg, idx) => {
    const bx = borderStartX + idx * borderColW;
    const by = mmToPxY(200.5);
    const mat = classifyMaterialColor(seg.color, locale);
    const segLabel = getLocalizedBorderSegmentLabel(
      seg.id,
      locale,
      design.ribbonBorderConfig
    );

    ctx.beginPath();
    ctx.arc(bx + mmToPxX(2), by, mmToPxX(2.1), 0, Math.PI * 2);
    ctx.fillStyle = seg.color;
    ctx.fill();
    ctx.strokeStyle = '#52525B';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = '#27272A';
    ctx.font = `600 ${Math.round(mmToPxY(2.55))}px ${fontSans}`;
    drawTruncatedText(
      ctx,
      `${segLabel}: ${mat.name} (${seg.color.toUpperCase()})`,
      bx + mmToPxX(5.5),
      by,
      borderColW - mmToPxX(7)
    );
  });

  // 4B. 編號定位配件明細表（y = 210..282 mm，兩欄最多列出 14 件）
  traceRoundedRect(ctx, marginX, mmToPxY(210), contentW, mmToPxY(72), mmToPxX(2.5));
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.strokeStyle = '#E4E4E7';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#18181B';
  ctx.font = `700 ${Math.round(mmToPxY(3.0))}px ${fontSans}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  const overlayHeadingSuffix = customOverlay
    ? ` · ${msg.overlay.sectionTitle} ${Math.round(customOverlay.opacity * 100)}%${
        customOverlay.tintColor ? ` (${customOverlay.tintColor})` : ''
      }`
    : '';
  drawTruncatedText(
    ctx,
    formatMessage(sm.canvasPlacementHeading, { count: placements.length }) +
      overlayHeadingSuffix,
    marginX + mmToPxX(4),
    mmToPxY(216.8),
    contentW - mmToPxX(8)
  );

  if (placements.length === 0) {
    ctx.fillStyle = '#71717A';
    ctx.font = `500 ${Math.round(mmToPxY(2.7))}px ${fontSans}`;
    ctx.fillText(sm.canvasPlacementEmpty, marginX + mmToPxX(4), mmToPxY(226));
  } else {
    const maxRows = 14;
    const shown = placements.slice(0, maxRows);
    const colGap = mmToPxX(5);
    const colW = (contentW - mmToPxX(8) - colGap) * 0.5;
    const rowStepY = mmToPxY(8.4);

    shown.forEach((row, idx) => {
      const col = idx % 2;
      const r = Math.floor(idx / 2);
      const rx = marginX + mmToPxX(4) + col * (colW + colGap);
      const ry = mmToPxY(223.2) + r * rowStepY;

      const badgeR = mmToPxX(2.35);
      ctx.beginPath();
      ctx.arc(rx + badgeR, ry, badgeR, 0, Math.PI * 2);
      ctx.fillStyle = '#18181B';
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `700 ${Math.round(mmToPxY(2.35))}px ${FONT_MONO}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(row.index), rx + badgeR, ry + 1);

      const dotX = rx + mmToPxX(7.2);
      ctx.beginPath();
      ctx.arc(dotX, ry, mmToPxX(1.65), 0, Math.PI * 2);
      ctx.fillStyle = row.hex;
      ctx.fill();
      ctx.strokeStyle = '#71717A';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#18181B';
      ctx.font = `600 ${Math.round(mmToPxY(2.55))}px ${fontSans}`;
      const colorLabel = row.isOriginalImage
        ? sm.canvasOriginalColor
        : `${row.colorName} ${row.hex}`;
      const detailText = `${row.accessoryName} | ${colorLabel} | ${row.scalePct}% · ${row.rotationDeg}°`;
      drawTruncatedText(ctx, detailText, rx + mmToPxX(10.6), ry, colW - mmToPxX(11.6));
    });

    if (placements.length > maxRows) {
      ctx.fillStyle = '#71717A';
      ctx.font = `500 ${Math.round(mmToPxY(2.35))}px ${fontSans}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
      ctx.fillText(
        formatMessage(sm.canvasPlacementOverflow, {
          extra: placements.length - maxRows,
        }),
        marginX + mmToPxX(4),
        mmToPxY(279.8)
      );
    }
  }

  // =========================================================================
  // 5. 頁尾校準與網站浮水印（y = 287..292 mm）
  // =========================================================================
  ctx.fillStyle = '#71717A';
  ctx.font = `500 ${Math.round(mmToPxY(2.4))}px ${fontSans}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  drawTruncatedText(
    ctx,
    sm.canvasFooterNote,
    marginX,
    mmToPxY(288.5),
    contentW * 0.65
  );

  ctx.textAlign = 'right';
  ctx.font = `600 ${Math.round(mmToPxY(2.4))}px ${fontSans}`;
  ctx.fillText(
    `CraftStudio ${msg.meta.brandTitleFull} · ${watermarkSite}`,
    canvas.width - marginX,
    mmToPxY(288.5)
  );

  // =========================================================================
  // 6. 產出 A4 PDF（推薦給 ibon／印表機 1:1 列印）與 PNG＋預覽圖
  // =========================================================================
  const jpegDataUrl = canvas.toDataURL('image/jpeg', 0.94);
  const jpegBytes = jpegDataUrlToBytes(jpegDataUrl);
  const pdfBlob = buildSinglePageA4PdfBlob(jpegBytes, canvas.width, canvas.height);
  const pngBlob = await canvasToPngBlob(canvas);

  const previewCanvas = document.createElement('canvas');
  previewCanvas.width = 860;
  previewCanvas.height = Math.round((860 * canvas.height) / canvas.width);
  const pctx = previewCanvas.getContext('2d');
  let previewDataUrl = jpegDataUrl;
  if (pctx) {
    pctx.drawImage(canvas, 0, 0, previewCanvas.width, previewCanvas.height);
    previewDataUrl = previewCanvas.toDataURL('image/png');
  }

  const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const modeSuffix = isGray ? 'bw' : 'color';
  const baseName = `b8-stencil-a4-1to1-${design.templateId}-${modeSuffix}-${stamp}`;

  return {
    pdfBlob,
    pngBlob,
    previewDataUrl,
    pdfFileName: `${baseName}.pdf`,
    pngFileName: `${baseName}.png`,
    widthPx: canvas.width,
    heightPx: canvas.height,
    placements,
  };
}

/** 觸發下載任意 Blob（PDF 或 PNG） */
export function triggerFileDownload(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.rel = 'noopener';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 5000);
}
