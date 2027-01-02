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
  buildCraftActionSteps,
  getEssentialToolsPrintLine,
} from '@/lib/craftGuide';
import { sanitizeCustomStickerText } from '@/lib/customTextSticker';
import {
  computeAspectFitBox,
  CUSTOM_ACCESSORY_BASE_BOX,
  rasterizeTextureTileDataUrl,
  renderTintedImageCanvas,
} from '@/lib/imageTint';
import { resolveMaterialSummary } from '@/lib/materialResolver';
import {
  getWorldCurvePoints,
  isPathBrushType,
} from '@/lib/pathBrushRenderer';
import {
  buildSinglePageA4PdfBlob,
  jpegDataUrlToBytes,
} from '@/lib/pdfBuilder';
import { hoistSvgDefs, toCustomTextureContext } from '@/lib/ribbonPatterns';
import { resolveWatermarkHost } from '@/lib/siteOrigin';
import {
  buildOrderedCanvasItemChunks,
  buildTwoLayerSvgStrings,
} from '@/lib/svgRenderer';
import type {
  AccessoryTypeId,
  CardDesignState,
  CarrierGeometry,
  CustomAccessoryAsset,
  CustomFabricTextureState,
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
  customFabricTexture?: CustomFabricTextureState | null;
  colorMode?: StencilColorMode;
  watermarkSite?: string;
  locale?: Locale;
}

export interface StencilPlacementRow {
  index: number;
  instanceId: string;
  typeId: AccessoryTypeId;
  customAssetId?: string;
  label: string;
  accessoryName: string;
  hex: string;
  /** 若為雙色配件（如雙層蝴蝶結／寶石花盤扣），提供第二色票圓點 */
  accentHex?: string;
  colorName: string;
  /** 若為未套用偏色濾鏡之自定義上傳配件，標記為原圖原色 */
  isOriginalImage?: boolean;
  scalePct: number;
  rotationDeg: number;
  /** 相對於 B8 外框（76×101mm）左上角之實體毫米座標 */
  xMm: number;
  yMm: number;
  footprintRadiusMm: number;
  /** 是否為散點印章小配件（同款達 3 件以上於描圖底紙採精簡定位點，不佔 ①②③ 編號名額） */
  isScatterDot?: boolean;
}

export interface StencilLegendEntry {
  /** 編號字串（一般配件為 '1'、'2'…；密集散點群組為 '•'） */
  badgeLabel: string;
  isScatterGroup: boolean;
  typeId: AccessoryTypeId;
  customAssetId?: string;
  accessoryName: string;
  hex: string;
  accentHex?: string;
  isOriginalImage?: boolean;
  count: number;
}

/**
 * 規劃 1:1 描圖底紙的標記編號與底部明細表：
 * - 同款散點印章配件數量 >= 3 時改為精簡定位圓點標示（不佔 ①②③ 編號名額），並於底部明細表合併為單一 `×N` 條目防擁擠；
 * - 其餘大型主件與少量點綴保留連續 ①②③ 精準編號。
 */
export function buildStencilDisplayPlan(rows: StencilPlacementRow[]): {
  markerRows: Array<
    StencilPlacementRow & { dotOnly: boolean; displayIndex: number | null }
  >;
  legendEntries: StencilLegendEntry[];
} {
  const scatterCounts = new Map<AccessoryTypeId, number>();
  for (const row of rows) {
    if (row.isScatterDot) {
      scatterCounts.set(row.typeId, (scatterCounts.get(row.typeId) ?? 0) + 1);
    }
  }

  let seq = 0;
  const markerRows: Array<
    StencilPlacementRow & { dotOnly: boolean; displayIndex: number | null }
  > = [];
  const legendEntries: StencilLegendEntry[] = [];
  const groupedScatter = new Map<AccessoryTypeId, StencilLegendEntry>();

  for (const row of rows) {
    const isDenseScatter =
      Boolean(row.isScatterDot) && (scatterCounts.get(row.typeId) ?? 0) >= 3;
    if (isDenseScatter) {
      markerRows.push({ ...row, dotOnly: true, displayIndex: null });
      const existing = groupedScatter.get(row.typeId);
      if (existing) {
        existing.count += 1;
        existing.accessoryName = `${row.accessoryName} ×${existing.count}`;
      } else {
        const entry: StencilLegendEntry = {
          badgeLabel: '•',
          isScatterGroup: true,
          typeId: row.typeId,
          accessoryName: `${row.accessoryName} ×1`,
          hex: row.hex,
          accentHex: row.accentHex,
          isOriginalImage: row.isOriginalImage,
          count: 1,
        };
        groupedScatter.set(row.typeId, entry);
      }
    } else {
      seq += 1;
      markerRows.push({ ...row, dotOnly: false, displayIndex: seq });
      legendEntries.push({
        badgeLabel: String(seq),
        isScatterGroup: false,
        typeId: row.typeId,
        customAssetId: row.customAssetId,
        accessoryName: row.accessoryName,
        hex: row.hex,
        accentHex: row.accentHex,
        isOriginalImage: row.isOriginalImage,
        count: 1,
      });
    }
  }

  for (const groupEntry of groupedScatter.values()) {
    legendEntries.push(groupEntry);
  }

  return { markerRows, legendEntries };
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

  return design.decorItems
    .filter((item) => Boolean(ACCESSORY_REGISTRY[item.typeId]))
    .map((item, idx) => {
      const def = ACCESSORY_REGISTRY[item.typeId];
    const isCustom = item.typeId === 'custom_image';
    const customAsset =
      isCustom && item.customAssetId ? customAssets?.[item.customAssetId] : undefined;
    const isOriginalImage = isCustom && !item.tintEnabled;
    const classified = classifyMaterialColor(item.color, locale);
    const localizedAcc = getLocalizedAccessory(item.typeId, locale);

    const accessoryName = isCustom
      ? customAsset?.name || item.label.replace(/\s+#\d+$/, '') || localizedAcc.name
      : item.typeId === 'sticker_custom_text'
        ? `${localizedAcc.shortName}「${sanitizeCustomStickerText(item.customText)}」`
        : localizedAcc.name;

    // 路徑筆刷的 1:1 描圖定位點改標示於實際弧線中點 B(0.5)，讓手作對位更準確
    const markerPt = isPathBrushType(item.typeId)
      ? getWorldCurvePoints(item).midpoint
      : { x: item.x, y: item.y };

    return {
      index: idx + 1,
      instanceId: item.instanceId,
      typeId: item.typeId,
      customAssetId: item.customAssetId,
      label: item.label,
      accessoryName,
      hex: isOriginalImage ? '#D4D4D8' : item.color.toUpperCase(),
      accentHex:
        !isCustom && def.dualColor && item.accentColor
          ? item.accentColor.toUpperCase()
          : undefined,
      colorName: isOriginalImage
        ? sm.canvasOriginalColor
        : isCustom
          ? formatMessage(sm.canvasTintedPrefix, { name: classified.name })
          : classified.name,
      isOriginalImage,
      scalePct: Math.round(item.scale * 100),
      rotationDeg: Math.round(item.rotation),
      xMm: Number((markerPt.x * mmPerViewBoxX).toFixed(1)),
      yMm: Number((markerPt.y * mmPerViewBoxY).toFixed(1)),
      footprintRadiusMm: Number(
        (def.hitRadius * item.scale * mmPerViewBoxX).toFixed(1)
      ),
      isScatterDot: Boolean(def.isScatterStamp),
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

/** 支援中日韓英四語自動換行（拉丁與韓文依詞斷行、中日字元依字寬斷行），超過 maxLines 自動省略號 */
function drawWrappedLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  maxLines: number
) {
  const tokens =
    text.match(/[A-Za-z0-9\uac00-\ud7af%°#.,:;!?()&/×–~+-]+\s*|\s+|./g) ?? [];
  const lines: string[] = [];
  let current = '';

  const pushToken = (token: string) => {
    const candidate = current + token;
    if (ctx.measureText(candidate.trimEnd()).width <= maxWidth) {
      current = candidate;
      return;
    }
    if (current.trim().length > 0) {
      lines.push(current.trimEnd());
      current = token.trimStart();
      return;
    }
    // 單一過長詞元退回逐字切分
    let slice = '';
    for (const ch of token) {
      if (ctx.measureText(slice + ch).width <= maxWidth) {
        slice += ch;
      } else {
        if (slice) lines.push(slice);
        slice = ch;
      }
    }
    current = slice;
  };

  for (const token of tokens) {
    pushToken(token);
  }
  if (current.trim().length > 0) {
    lines.push(current.trimEnd());
  }

  const totalToDraw = Math.min(lines.length, maxLines);
  for (let i = 0; i < totalToDraw; i++) {
    const ly = y + i * lineHeight;
    if (i === maxLines - 1 && lines.length > maxLines) {
      const merged = lines.slice(i).join(' ');
      drawTruncatedText(ctx, merged, x, ly, maxWidth);
    } else {
      drawTruncatedText(ctx, lines[i], x, ly, maxWidth);
    }
  }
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

/** 產出配件定位對照表用之精簡黑白漫畫線稿圖示 SVG（清晰辨識形狀，彩／黑白列印皆銳利） */
function buildAccessoryLegendIconSvg(typeId: AccessoryTypeId): string | null {
  if (typeId === 'custom_image') return null;
  const def = ACCESSORY_REGISTRY[typeId];
  if (!def) return null;
  const raw = def.renderDecor({
    instanceId: `legend-icon-${typeId}`,
    typeId,
    label: def.name,
    color: '#FFFFFF',
    accentColor: def.dualColor ? '#FFFFFF' : undefined,
    x: 0,
    y: 0,
    scale: 1,
    rotation: 0,
  });
  const hoisted = hoistSvgDefs(raw);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="${def.previewViewBox}" preserveAspectRatio="xMidYMid meet">${hoisted.defsBlock}${hoisted.body}</svg>`;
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
    customFabricTexture = null,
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

  // 平行載入：分層純淨 SVG（含內嵌 DataURL 自訂材質，零 blob: URL）+ 統一 Z-Index 交錯區塊（含出血邊）、（選用）本機小卡圖、自定義配件圖與全版透明片
  let resolvedTexture = customFabricTexture;
  if (resolvedTexture && !resolvedTexture.dataUrl) {
    const texImg = await loadImageElement(resolvedTexture.objectUrl).catch(() => null);
    if (texImg) {
      resolvedTexture = {
        ...resolvedTexture,
        dataUrl: rasterizeTextureTileDataUrl(texImg, 256),
      };
    }
  }
  const customTextureCtx = toCustomTextureContext(resolvedTexture, {
    requireDataUrl: true,
  });
  const { borderDecorSvg, borderShadowSvg, itemShadowSvg, bleed } =
    buildTwoLayerSvgStrings(design, carrier.exportBleed, carrier, {
      customTexture: customTextureCtx,
    });
  const orderedChunks = buildOrderedCanvasItemChunks(
    design,
    carrier.exportBleed,
    carrier,
    { customTexture: customTextureCtx }
  );

  const usedCustomAssetIds = Array.from(
    new Set(
      design.decorItems
        .filter((i) => i.typeId === 'custom_image' && i.customAssetId)
        .map((i) => i.customAssetId as string)
        .filter((id) => Boolean(customAssets[id]))
    )
  );

  const usedBuiltinIconTypes = Array.from(
    new Set(
      design.decorItems
        .filter((i) => i.typeId !== 'custom_image')
        .map((i) => i.typeId)
    )
  );

  const [
    borderShadowImg,
    borderDecorImg,
    itemShadowImg,
    chunkSvgImages,
    photoImg,
    customAssetEntries,
    overlayImg,
    builtinIconEntries,
  ] = await Promise.all([
    loadSvgStringAsImage(borderShadowSvg),
    loadSvgStringAsImage(borderDecorSvg),
    loadSvgStringAsImage(itemShadowSvg),
    Promise.all(
      orderedChunks.map((chunk) =>
        chunk.kind === 'svg' ? loadSvgStringAsImage(chunk.svg) : Promise.resolve(null)
      )
    ),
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
    Promise.all(
      usedBuiltinIconTypes.map(async (typeId) => {
        const svg = buildAccessoryLegendIconSvg(typeId);
        if (!svg) return [typeId, null] as const;
        const img = await loadSvgStringAsImage(svg).catch(() => null);
        return [typeId, img] as const;
      })
    ),
  ]);

  const loadedCustomImages = new Map<string, HTMLImageElement>();
  for (const [assetId, img] of customAssetEntries) {
    if (img) loadedCustomImages.set(assetId, img);
  }
  const loadedLegendIcons = new Map<AccessoryTypeId, HTMLImageElement>();
  for (const [typeId, img] of builtinIconEntries) {
    if (img) loadedLegendIcons.set(typeId, img);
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

  // 左側：依 design.decorItems 統一 Z-Index 交錯繪製向量與自定義上傳配件（CP2+CP3）
  orderedChunks.forEach((chunk, chunkIdx) => {
    if (chunk.kind === 'svg') {
      const img = chunkSvgImages[chunkIdx];
      if (!img) return;
      if (isGray) {
        const grayChunk = rasterizeGrayscaleCanvas(img, svgW, svgH, {
          softenForTrace: false,
        });
        ctx.drawImage(grayChunk, leftSvgX, leftSvgY, svgW, svgH);
      } else {
        ctx.drawImage(img, leftSvgX, leftSvgY, svgW, svgH);
      }
      return;
    }

    const item = chunk.item;
    if (!item.customAssetId) return;
    const asset = customAssets[item.customAssetId];
    const srcImg = loadedCustomImages.get(item.customAssetId);
    if (!asset || !srcImg) return;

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
    const sx = item.flipX ? -item.scale : item.scale;

    ctx.save();
    ctx.translate(leftOuterX + item.x * scaleX, cardsY + item.y * scaleY);
    ctx.rotate((item.rotation * Math.PI) / 180);
    ctx.scale(sx, item.scale);
    ctx.drawImage(finalDrawable, -drawW / 2, -drawH / 2, drawW, drawH);
    ctx.restore();
  });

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

  // 淡化描圖裝飾層（純白底上透出清晰輪廓，利於隔著硬卡套描繪／貼合；與左側一致之統一 Z-Index）
  const rightSvgX = rightOuterX - bleedPxX;
  const rightSvgY = cardsY - bleedPxY;

  ctx.save();
  ctx.globalAlpha = isGray ? 0.34 : 0.38;
  if (isGray) {
    const grayBorderTrace = rasterizeGrayscaleCanvas(borderDecorImg, svgW, svgH, {
      softenForTrace: true,
    });
    ctx.drawImage(grayBorderTrace, rightSvgX, rightSvgY, svgW, svgH);
  } else {
    ctx.drawImage(borderDecorImg, rightSvgX, rightSvgY, svgW, svgH);
  }

  orderedChunks.forEach((chunk, chunkIdx) => {
    if (chunk.kind === 'svg') {
      const img = chunkSvgImages[chunkIdx];
      if (!img) return;
      if (isGray) {
        const grayChunk = rasterizeGrayscaleCanvas(img, svgW, svgH, {
          softenForTrace: true,
        });
        ctx.drawImage(grayChunk, rightSvgX, rightSvgY, svgW, svgH);
      } else {
        ctx.drawImage(img, rightSvgX, rightSvgY, svgW, svgH);
      }
      return;
    }

    const item = chunk.item;
    if (!item.customAssetId) return;
    const asset = customAssets[item.customAssetId];
    const srcImg = loadedCustomImages.get(item.customAssetId);
    if (!asset || !srcImg) return;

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
    const sx = item.flipX ? -item.scale : item.scale;

    ctx.save();
    ctx.translate(rightOuterX + item.x * scaleX, cardsY + item.y * scaleY);
    ctx.rotate((item.rotation * Math.PI) / 180);
    ctx.scale(sx, item.scale);
    ctx.drawImage(traceDrawable, -drawW / 2, -drawH / 2, drawW, drawH);
    ctx.restore();
  });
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

  // 在右側描圖底紙的精準 1:1 實體位置繪製配件標記（大型／主件繪製 ①②③ 編號，密集散點採俐落純定位點避免擁擠）
  const { markerRows, legendEntries } = buildStencilDisplayPlan(placements);
  for (const row of markerRows) {
    const px = rightOuterX + mmToPxX(row.xMm);
    const py = cardsY + mmToPxY(row.yMm);

    if (row.dotOnly) {
      const dotPinR = mmToPxX(1.35);
      ctx.beginPath();
      ctx.arc(px, py, dotPinR, 0, Math.PI * 2);
      ctx.fillStyle = isGray ? '#FFFFFF' : row.hex;
      ctx.fill();
      ctx.strokeStyle = isGray ? '#18181B' : '#BE123C';
      ctx.lineWidth = 1.8;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(px, py, mmToPxX(0.38), 0, Math.PI * 2);
      ctx.fillStyle = '#18181B';
      ctx.fill();
      continue;
    }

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
    ctx.fillText(String(row.displayIndex ?? row.index), px, py + 1);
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
  // 4. 下半部：配色色票＋配件定位明細＋採買材料清單與開工步驟（y = 178..285 mm）
  // =========================================================================
  // 4A. 應援色票與底層邊框施工條（y = 178..197 mm）
  traceRoundedRect(ctx, marginX, mmToPxY(178), contentW, mmToPxY(19), mmToPxX(2.2));
  ctx.fillStyle = '#FAFAFA';
  ctx.fill();
  ctx.strokeStyle = '#E4E4E7';
  ctx.lineWidth = 2;
  ctx.stroke();

  // 第一行：60:30:10 應援配色色票
  ctx.fillStyle = '#18181B';
  ctx.font = `700 ${Math.round(mmToPxY(2.55))}px ${fontSans}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  drawTruncatedText(
    ctx,
    sm.canvasPaletteSection,
    marginX + mmToPxX(3.5),
    mmToPxY(183.4),
    mmToPxX(27)
  );

  const roles = [
    activePalette.swatches.primary,
    activePalette.swatches.secondary,
    activePalette.swatches.accent,
  ];
  const roleStartX = marginX + mmToPxX(31.5);
  const roleColW = (contentW - mmToPxX(35)) / 3;
  roles.forEach((sw, idx) => {
    const sx = roleStartX + idx * roleColW;
    const sy = mmToPxY(183.4);
    const localizedColor =
      locale === 'zh-TW'
        ? sw.materialColorName
        : classifyMaterialColor(sw.hex, locale).name;

    ctx.beginPath();
    ctx.arc(sx + mmToPxX(1.8), sy, mmToPxX(1.85), 0, Math.PI * 2);
    ctx.fillStyle = sw.hex;
    ctx.fill();
    ctx.strokeStyle = '#52525B';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    ctx.fillStyle = '#27272A';
    ctx.font = `600 ${Math.round(mmToPxY(2.45))}px ${fontSans}`;
    drawTruncatedText(
      ctx,
      `${sw.ratio}% ${localizedColor} ${sw.hex}`,
      sx + mmToPxX(4.8),
      sy,
      roleColW - mmToPxX(6)
    );
  });

  // 分隔線
  ctx.strokeStyle = '#E4E4E7';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(marginX + mmToPxX(3.5), mmToPxY(187.8));
  ctx.lineTo(canvas.width - marginX - mmToPxX(3.5), mmToPxY(187.8));
  ctx.stroke();

  // 第二行：底層固定邊框施工色碼
  ctx.fillStyle = '#18181B';
  ctx.font = `700 ${Math.round(mmToPxY(2.55))}px ${fontSans}`;
  drawTruncatedText(
    ctx,
    sm.canvasBordersSection,
    marginX + mmToPxX(3.5),
    mmToPxY(192.4),
    mmToPxX(27)
  );

  const borderStartX = marginX + mmToPxX(31.5);
  const segCount = Math.max(1, design.borderSegments.length);
  const borderColW = (contentW - mmToPxX(35)) / segCount;
  const isDenseBorderRow = segCount >= 4;
  design.borderSegments.forEach((seg, idx) => {
    const bx = borderStartX + idx * borderColW;
    const by = mmToPxY(192.4);
    const mat = classifyMaterialColor(seg.color, locale);
    const segLabel = getLocalizedBorderSegmentLabel(
      seg.id,
      locale,
      design.ribbonBorderConfig
    );

    ctx.beginPath();
    ctx.arc(bx + mmToPxX(1.6), by, mmToPxX(isDenseBorderRow ? 1.55 : 1.85), 0, Math.PI * 2);
    ctx.fillStyle = seg.color;
    ctx.fill();
    ctx.strokeStyle = '#52525B';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    ctx.fillStyle = '#27272A';
    ctx.font = `600 ${Math.round(mmToPxY(isDenseBorderRow ? 2.0 : 2.35))}px ${fontSans}`;
    const borderText = isDenseBorderRow
      ? `${segLabel} ${seg.color.toUpperCase()}`
      : `${segLabel}: ${mat.name} (${seg.color.toUpperCase()})`;
    drawTruncatedText(
      ctx,
      borderText,
      bx + mmToPxX(isDenseBorderRow ? 4.0 : 4.8),
      by,
      borderColW - mmToPxX(isDenseBorderRow ? 4.8 : 6)
    );
  });

  // 4B. 精簡四欄式編號定位配件明細表（僅呈現：編號／散點標＋配件圖示＋色票圓點＋名稱，密集散點合併不佔滿 24 格）
  const colsPerRow = 4;
  const maxPlacementRows = 6;
  const maxItemsListed = colsPerRow * maxPlacementRows; // 24 格
  const hasOverflowPlacements = legendEntries.length > maxItemsListed;
  const shownPlacements = legendEntries.slice(0, maxItemsListed);
  const gridRowCount =
    shownPlacements.length === 0
      ? 1
      : Math.ceil(shownPlacements.length / colsPerRow);
  const placementRowStepMm = 4.85;
  const placementBoxTopMm = 199.5;
  const placementBoxHeightMm = Math.min(
    41,
    Math.max(
      17.5,
      9.2 +
        gridRowCount * placementRowStepMm +
        (hasOverflowPlacements ? 3.8 : 1.4)
    )
  );
  const bottomBoxTopMm = placementBoxTopMm + placementBoxHeightMm + 2.5;
  const bottomBoxHeightMm = 285 - bottomBoxTopMm;

  traceRoundedRect(
    ctx,
    marginX,
    mmToPxY(placementBoxTopMm),
    contentW,
    mmToPxY(placementBoxHeightMm),
    mmToPxX(2.2)
  );
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.strokeStyle = '#E4E4E7';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#18181B';
  ctx.font = `700 ${Math.round(mmToPxY(2.65))}px ${fontSans}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  const overlayHeadingSuffix = customOverlay
    ? ` · ${msg.overlay.sectionTitle} ${Math.round(customOverlay.opacity * 100)}%`
    : '';
  drawTruncatedText(
    ctx,
    formatMessage(sm.canvasPlacementHeading, { count: placements.length }) +
      overlayHeadingSuffix,
    marginX + mmToPxX(3.5),
    mmToPxY(placementBoxTopMm + 5.1),
    contentW - mmToPxX(7)
  );

  if (shownPlacements.length === 0) {
    ctx.fillStyle = '#71717A';
    ctx.font = `500 ${Math.round(mmToPxY(2.4))}px ${fontSans}`;
    ctx.fillText(
      sm.canvasPlacementEmpty,
      marginX + mmToPxX(3.5),
      mmToPxY(placementBoxTopMm + 12.2)
    );
  } else {
    const colGap = mmToPxX(2.6);
    const colW = (contentW - mmToPxX(7) - colGap * (colsPerRow - 1)) / colsPerRow;
    const rowStepY = mmToPxY(placementRowStepMm);

    shownPlacements.forEach((row, idx) => {
      const col = idx % colsPerRow;
      const r = Math.floor(idx / colsPerRow);
      const rx = marginX + mmToPxX(3.5) + col * (colW + colGap);
      const ry = mmToPxY(placementBoxTopMm + 9.8) + r * rowStepY;

      // 1) 編號圓標（一般件 ①②③；密集散點群組以玫瑰圓點標示對應純定位點）
      const badgeR = mmToPxX(1.65);
      ctx.beginPath();
      ctx.arc(rx + badgeR, ry, badgeR, 0, Math.PI * 2);
      ctx.fillStyle = row.isScatterGroup ? '#F43F5E' : '#18181B';
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `700 ${Math.round(mmToPxY(1.85))}px ${FONT_MONO}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(row.badgeLabel, rx + badgeR, ry + 0.5);

      // 2) 配件精簡向量圖示（或自訂上傳配件縮圖）
      const iconBox = mmToPxX(3.9);
      const iconX = rx + mmToPxX(4.1);
      const iconY = ry - iconBox * 0.5;
      const iconImg =
        row.typeId === 'custom_image' && row.customAssetId
          ? loadedCustomImages.get(row.customAssetId) ?? null
          : loadedLegendIcons.get(row.typeId) ?? null;

      if (iconImg) {
        const iw = iconImg.naturalWidth || iconImg.width || 64;
        const ih = iconImg.naturalHeight || iconImg.height || 64;
        const fit = Math.min(iconBox / iw, iconBox / ih);
        const dw = iw * fit;
        const dh = ih * fit;
        ctx.drawImage(
          iconImg,
          iconX + (iconBox - dw) * 0.5,
          iconY + (iconBox - dh) * 0.5,
          dw,
          dh
        );
      }

      // 3) 色票圓點（雙色配件並列雙圓點，單色呈現單圓點，原圖配件以虛線灰點標示）
      const dotR = mmToPxX(1.25);
      const dot1X = iconX + iconBox + mmToPxX(1.9);
      if (row.isOriginalImage) {
        ctx.save();
        ctx.setLineDash([mmToPxX(0.6), mmToPxX(0.5)]);
        ctx.beginPath();
        ctx.arc(dot1X, ry, dotR, 0, Math.PI * 2);
        ctx.fillStyle = '#F4F4F5';
        ctx.fill();
        ctx.strokeStyle = '#71717A';
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.restore();
      } else {
        ctx.beginPath();
        ctx.arc(dot1X, ry, dotR, 0, Math.PI * 2);
        ctx.fillStyle = row.hex;
        ctx.fill();
        ctx.strokeStyle = '#52525B';
        ctx.lineWidth = 1.1;
        ctx.stroke();

        if (row.accentHex) {
          const dot2X = dot1X + mmToPxX(1.75);
          ctx.beginPath();
          ctx.arc(dot2X, ry, dotR * 0.92, 0, Math.PI * 2);
          ctx.fillStyle = row.accentHex;
          ctx.fill();
          ctx.strokeStyle = '#52525B';
          ctx.lineWidth = 1.1;
          ctx.stroke();
        }
      }

      // 4) 精簡配件名稱（移除用不到的色碼與旋轉角度）
      const textStartX =
        dot1X + mmToPxX(row.accentHex ? 3.85 : 2.25);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#18181B';
      ctx.font = `600 ${Math.round(mmToPxY(2.2))}px ${fontSans}`;
      drawTruncatedText(
        ctx,
        row.accessoryName,
        textStartX,
        ry,
        rx + colW - textStartX - mmToPxX(0.5)
      );
    });

    if (hasOverflowPlacements) {
      ctx.fillStyle = '#71717A';
      ctx.font = `500 ${Math.round(mmToPxY(2.05))}px ${fontSans}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
      ctx.fillText(
        formatMessage(sm.canvasPlacementOverflow, {
          extra: legendEntries.length - maxItemsListed,
        }),
        marginX + mmToPxX(3.5),
        mmToPxY(placementBoxTopMm + placementBoxHeightMm - 1.3)
      );
    }
  }

  // 4C. 底部雙欄：左側「採買材料清單＆必備道具」＋ 右側「動手做開工步驟」
  const bottomBoxY = mmToPxY(bottomBoxTopMm);
  const bottomBoxH = mmToPxY(bottomBoxHeightMm);
  const bottomGap = mmToPxX(3.5);
  const matBoxW = Math.round((contentW - bottomGap) * 0.56);
  const stepsBoxX = marginX + matBoxW + bottomGap;
  const stepsBoxW = contentW - matBoxW - bottomGap;

  // 左欄卡片：採買材料清單（附勾選框）＆必備道具
  traceRoundedRect(ctx, marginX, bottomBoxY, matBoxW, bottomBoxH, mmToPxX(2.2));
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.strokeStyle = '#E4E4E7';
  ctx.lineWidth = 2;
  ctx.stroke();

  const materials = resolveMaterialSummary(design, customOverlay, locale);
  ctx.fillStyle = '#18181B';
  ctx.font = `700 ${Math.round(mmToPxY(2.65))}px ${fontSans}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  drawTruncatedText(
    ctx,
    formatMessage(sm.canvasMaterialsHeading, { count: materials.length }),
    marginX + mmToPxX(3.5),
    mmToPxY(bottomBoxTopMm + 5.3),
    matBoxW - mmToPxX(7)
  );

  // 動態計算可顯示材料列數（依 bottomBoxHeightMm 自動擴展 5～9 列，確保與底部必備道具不重疊）
  const toolsDividerMm = 274.4;
  const matStartMm = bottomBoxTopMm + 10.2;
  const availMatHeightMm = Math.max(18, toolsDividerMm - 2.0 - matStartMm);
  const matRowStepMm = availMatHeightMm >= 34 ? 4.65 : 4.35;
  const maxMatRows = Math.min(9, Math.max(5, Math.floor(availMatHeightMm / matRowStepMm) + 1));
  const visibleMaterials = materials.slice(0, maxMatRows);
  visibleMaterials.forEach((mat, idx) => {
    const my = mmToPxY(matStartMm + idx * matRowStepMm);
    const cbSize = mmToPxX(2.45);
    const cbX = marginX + mmToPxX(3.5);

    // 可打勾方框 □（方便印出來帶去手作／緞帶店採買勾選）
    traceRoundedRect(ctx, cbX, my - cbSize * 0.5, cbSize, cbSize, mmToPxX(0.4));
    ctx.strokeStyle = '#71717A';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // 建議材料色點
    const dotX = cbX + mmToPxX(5.0);
    ctx.beginPath();
    ctx.arc(dotX, my, mmToPxX(1.3), 0, Math.PI * 2);
    ctx.fillStyle = mat.suggestedHex ?? '#E4E4E7';
    ctx.fill();
    ctx.strokeStyle = '#71717A';
    ctx.lineWidth = 1.1;
    ctx.stroke();

    const suffixExtra =
      idx === maxMatRows - 1 && materials.length > maxMatRows
        ? ` (+${materials.length - maxMatRows})`
        : '';
    const lineText = `${mat.itemName} · ${mat.quantityHint}${suffixExtra}`;
    ctx.fillStyle = '#27272A';
    ctx.font = `600 ${Math.round(mmToPxY(2.2))}px ${fontSans}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    drawTruncatedText(
      ctx,
      lineText,
      cbX + mmToPxX(7.7),
      my,
      matBoxW - mmToPxX(13.4)
    );
  });

  // 左欄底部必備道具提醒條
  ctx.strokeStyle = '#EFEFEF';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(marginX + mmToPxX(3.5), mmToPxY(toolsDividerMm));
  ctx.lineTo(marginX + matBoxW - mmToPxX(3.5), mmToPxY(toolsDividerMm));
  ctx.stroke();

  ctx.fillStyle = '#52525B';
  ctx.font = `600 ${Math.round(mmToPxY(2.1))}px ${fontSans}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  drawWrappedLines(
    ctx,
    `${sm.canvasToolsPrefix}${getEssentialToolsPrintLine(locale)}`,
    marginX + mmToPxX(3.5),
    mmToPxY(toolsDividerMm + 4.1),
    matBoxW - mmToPxX(7),
    mmToPxY(3.35),
    2
  );

  // 右欄卡片：動手做開工步驟 1–4（依當前卡套結構動態生成）
  traceRoundedRect(ctx, stepsBoxX, bottomBoxY, stepsBoxW, bottomBoxH, mmToPxX(2.2));
  ctx.fillStyle = isGray ? '#FAFAFA' : '#FFF8F9';
  ctx.fill();
  ctx.strokeStyle = isGray ? '#D4D4D8' : '#F6D6DE';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = isGray ? '#18181B' : '#BE123C';
  ctx.font = `700 ${Math.round(mmToPxY(2.65))}px ${fontSans}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  drawTruncatedText(
    ctx,
    sm.canvasCraftStepsHeading,
    stepsBoxX + mmToPxX(3.5),
    mmToPxY(bottomBoxTopMm + 5.3),
    stepsBoxW - mmToPxX(7)
  );

  const craftSteps = buildCraftActionSteps(design, customOverlay, locale);
  const availStepsHeightMm = Math.max(30, bottomBoxHeightMm - 11.5);
  const stepSpacingMm = Math.min(12.2, availStepsHeightMm / 4);
  const isSpaciousSteps = stepSpacingMm >= 10.2;
  craftSteps.forEach((stepText, idx) => {
    const sy = mmToPxY(bottomBoxTopMm + 10.6 + idx * stepSpacingMm);
    const numR = mmToPxX(1.8);
    const numCx = stepsBoxX + mmToPxX(3.5) + numR;

    ctx.beginPath();
    ctx.arc(numCx, sy, numR, 0, Math.PI * 2);
    ctx.fillStyle = isGray ? '#27272A' : '#E11D48';
    ctx.fill();

    ctx.fillStyle = '#FFFFFF';
    ctx.font = `700 ${Math.round(mmToPxY(2.0))}px ${FONT_MONO}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(idx + 1), numCx, sy + 0.5);

    ctx.fillStyle = '#27272A';
    ctx.font = `500 ${Math.round(mmToPxY(isSpaciousSteps ? 2.25 : 2.1))}px ${fontSans}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    drawWrappedLines(
      ctx,
      stepText,
      stepsBoxX + mmToPxX(8.3),
      sy + mmToPxY(0.75),
      stepsBoxW - mmToPxX(11.3),
      mmToPxY(isSpaciousSteps ? 3.7 : 3.35),
      2
    );
  });

  // =========================================================================
  // 5. 頁尾校準與網站浮水印（y = 287..292 mm）
  // =========================================================================
  ctx.fillStyle = '#71717A';
  ctx.font = `500 ${Math.round(mmToPxY(2.35))}px ${fontSans}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  drawTruncatedText(
    ctx,
    sm.canvasFooterNote,
    marginX,
    mmToPxY(289.8),
    contentW * 0.65
  );

  ctx.textAlign = 'right';
  ctx.font = `600 ${Math.round(mmToPxY(2.35))}px ${fontSans}`;
  ctx.fillText(
    `MiruDeck ${msg.meta.brandTitleFull} · ${watermarkSite}`,
    canvas.width - marginX,
    mmToPxY(289.8)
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
