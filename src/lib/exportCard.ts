import {
  DEFAULT_LOCALE,
  getCanvasFontSans,
  type Locale,
} from '@/i18n';
import {
  computeOverlayLayout,
  computePhotoCoverLayout,
  DEFAULT_PHOTO_TRANSFORM,
  resolveCarrierGeometry,
} from '@/lib/carrierGeometry';
import {
  computeAspectFitBox,
  CUSTOM_ACCESSORY_BASE_BOX,
  renderTintedImageCanvas,
} from '@/lib/imageTint';
import { collectTopDesignSwatches } from '@/lib/materialResolver';
import { resolveWatermarkHost } from '@/lib/siteOrigin';
import { buildTwoLayerSvgStrings } from '@/lib/svgRenderer';
import type { ResolvedMaterialItem } from '@/types/affiliate';
import type {
  CardDesignState,
  CustomAccessoryAsset,
  CustomOverlayState,
  PhotoTransform,
} from '@/types/canvas';
import type { ColorPalette } from '@/types/color';

/**
 * 1080×1350（4:5 直式黃金比例）：
 * - IG 貼文（4:5）、X 單圖、Threads 單圖皆完整不裁切；
 * - IG 個人主頁 3:4 網格（x = 34..1046）完整保留畫布與底部 5 色票；
 * - 1:1 方形縮圖（y = 135..1215）完整將整個 B8 卡套（含外圈大蕾絲與大蝴蝶結）鎖定於正中央不切邊。
 */
export const EXPORT_WIDTH = 1080;
export const EXPORT_HEIGHT = 1350;

const FONT_MONO =
  'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace';

export interface ExportBlueprintInput {
  imageUrl: string;
  photoTransform?: PhotoTransform;
  design: CardDesignState;
  activePalette: ColorPalette;
  customAssets?: Record<string, CustomAccessoryAsset>;
  customOverlay?: CustomOverlayState | null;
  /** 保留欄位供既有呼叫端向下相容（材料清單已集中整合至 1:1 A4 描圖底紙） */
  materials?: ResolvedMaterialItem[];
  watermarkSite?: string;
  locale?: Locale;
}

export interface ExportBlueprintResult {
  blob: Blob;
  dataUrl: string;
  fileName: string;
  width: number;
  height: number;
}

/** 跨瀏覽器安全圓角矩形路徑（相容舊版 iOS Safari WebView，不依賴 ctx.roundRect） */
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
        // 部分瀏覽器對 SVG data URL 的 decode 可能略過，onload 已就緒仍可安全繪製
      }
      resolve(img);
    };
    img.onerror = () => reject(new Error('圖片資源載入失敗，請稍後再試'));
    img.src = src;
  });
}

function loadSvgStringAsImage(svgString: string): Promise<HTMLImageElement> {
  const encoded = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgString)}`;
  return loadImageElement(encoded);
}

function canvasToBlobAndDataUrl(
  canvas: HTMLCanvasElement
): Promise<{ blob: Blob; dataUrl: string }> {
  const dataUrl = canvas.toDataURL('image/png');
  return new Promise((resolve) => {
    if (typeof canvas.toBlob === 'function') {
      canvas.toBlob((blob) => {
        if (blob) {
          resolve({ blob, dataUrl });
          return;
        }
        resolve({ blob: dataUrlToBlob(dataUrl), dataUrl });
      }, 'image/png');
    } else {
      resolve({ blob: dataUrlToBlob(dataUrl), dataUrl });
    }
  });
}

function dataUrlToBlob(dataUrl: string): Blob {
  const parts = dataUrl.split(',');
  const mime = parts[0].match(/:(.*?);/)?.[1] ?? 'image/png';
  const binary = atob(parts[1] ?? '');
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mime });
}

function hexWithAlpha(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return `rgba(232, 121, 150, ${alpha})`;
  const r = Number.parseInt(clean.slice(0, 2), 16);
  const g = Number.parseInt(clean.slice(2, 4), 16);
  const b = Number.parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/**
 * 純 Native Canvas 2D 合成 1080×1350 無標題純淨設計圖 PNG：
 * 僅保留置中於社群縮圖安全區內之高解析 B8 畫布設計圖 ＋ 配件中高頻使用的前 5 個色票 ＋ 極細底端浮水印。
 */
export async function renderBlueprintPng(
  input: ExportBlueprintInput
): Promise<ExportBlueprintResult> {
  const {
    imageUrl,
    photoTransform = DEFAULT_PHOTO_TRANSFORM,
    design,
    activePalette,
    customAssets = {},
    customOverlay = null,
    watermarkSite = resolveWatermarkHost(),
    locale = DEFAULT_LOCALE,
  } = input;

  const fontSans = getCanvasFontSans(locale);

  // 1. 平行載入：使用者本機小卡圖 + 分層純淨 SVG（邊框投影→邊框→配件投影→配件）+（選用）自定義配件圖與全版透明片
  const carrier = resolveCarrierGeometry(design.carrierId);
  const {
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
    photoImg,
    borderShadowImg,
    borderDecorImg,
    itemShadowImg,
    itemDecorImg,
    customAssetEntries,
    overlayImg,
  ] = await Promise.all([
    loadImageElement(imageUrl),
    loadSvgStringAsImage(borderShadowSvg),
    loadSvgStringAsImage(borderDecorSvg),
    loadSvgStringAsImage(itemShadowSvg),
    loadSvgStringAsImage(itemDecorSvg),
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
  canvas.width = EXPORT_WIDTH;
  canvas.height = EXPORT_HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('瀏覽器無法初始化 Canvas 2D 匯出環境');
  }

  const topSwatches = collectTopDesignSwatches(design, 5);
  const primaryHex = topSwatches[0]?.hex ?? activePalette.swatches.primary.hex;
  const accentHex =
    topSwatches[2]?.hex ??
    topSwatches[1]?.hex ??
    activePalette.swatches.accent.hex;

  // =========================================================================
  // 2. 溫暖手作紙感背景＋主色柔光點綴（無頂部標題，讓視覺 100% 聚焦作品本身）
  // =========================================================================
  const bgGrad = ctx.createLinearGradient(0, 0, EXPORT_WIDTH, EXPORT_HEIGHT);
  bgGrad.addColorStop(0, '#FFF9F7');
  bgGrad.addColorStop(0.55, '#FCF3F0');
  bgGrad.addColorStop(1, '#F8ECE9');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, EXPORT_WIDTH, EXPORT_HEIGHT);

  const auraTop = ctx.createRadialGradient(900, 140, 20, 900, 140, 440);
  auraTop.addColorStop(0, hexWithAlpha(primaryHex, 0.16));
  auraTop.addColorStop(1, hexWithAlpha(primaryHex, 0));
  ctx.fillStyle = auraTop;
  ctx.fillRect(0, 0, EXPORT_WIDTH, EXPORT_HEIGHT);

  const auraBottom = ctx.createRadialGradient(180, 1180, 20, 180, 1180, 380);
  auraBottom.addColorStop(0, hexWithAlpha(accentHex, 0.14));
  auraBottom.addColorStop(1, hexWithAlpha(accentHex, 0));
  ctx.fillStyle = auraBottom;
  ctx.fillRect(0, 0, EXPORT_WIDTH, EXPORT_HEIGHT);

  // =========================================================================
  // 3. 置中畫布主角區（嚴格居中於 IG 3:4、1:1 縮圖與 4:5 貼文三重安全區內）
  //    stage: x = 72..1008 (936px, 位於 IG 3:4 裁切線 34..1046 之內)
  //           y = 104..1180 (1076px, 中心 y = 642，整張卡套與外擴蕾絲皆完整落於 1:1 區域 135..1215 內)
  // =========================================================================
  const stageX = 72;
  const stageY = 104;
  const stageW = 936;
  const stageH = 1076;

  ctx.save();
  ctx.shadowColor = 'rgba(42, 27, 46, 0.08)';
  ctx.shadowBlur = 28;
  ctx.shadowOffsetY = 12;
  traceRoundedRect(ctx, stageX, stageY, stageW, stageH, 34);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.restore();

  ctx.save();
  traceRoundedRect(ctx, stageX, stageY, stageW, stageH, 34);
  ctx.clip();

  // 細格紋手作墊底紋
  ctx.fillStyle = '#FBF6F4';
  ctx.fillRect(stageX, stageY, stageW, stageH);
  ctx.strokeStyle = 'rgba(180, 148, 142, 0.13)';
  ctx.lineWidth = 1;
  for (let gx = stageX; gx <= stageX + stageW; gx += 32) {
    ctx.beginPath();
    ctx.moveTo(gx, stageY);
    ctx.lineTo(gx, stageY + stageH);
    ctx.stroke();
  }
  for (let gy = stageY; gy <= stageY + stageH; gy += 32) {
    ctx.beginPath();
    ctx.moveTo(stageX, gy);
    ctx.lineTo(stageX + stageW, gy);
    ctx.stroke();
  }

  // 載體外框精準置中（cardW=584, cardH=776 → 連同外擴 90px 出血邊皆穩穩位於 1:1 安全框內不裁切）
  const maxCardW = 584;
  const maxCardH = 776;
  const aspect = carrier.viewBoxWidth / carrier.viewBoxHeight;
  let cardW = maxCardW;
  let cardH = Math.round(cardW / aspect);
  if (cardH > maxCardH) {
    cardH = maxCardH;
    cardW = Math.round(cardH * aspect);
  }
  const cardX = Math.round(stageX + (stageW - cardW) * 0.5);
  const cardY = Math.round(stageY + (stageH - cardH) * 0.5);
  const scale = cardW / carrier.viewBoxWidth;

  // 主色柔光底暈
  const cardGlow = ctx.createRadialGradient(
    cardX + cardW * 0.5,
    cardY + cardH * 0.5,
    60,
    cardX + cardW * 0.5,
    cardY + cardH * 0.5,
    cardW * 0.78
  );
  cardGlow.addColorStop(0, hexWithAlpha(primaryHex, 0.24));
  cardGlow.addColorStop(1, hexWithAlpha(primaryHex, 0));
  ctx.fillStyle = cardGlow;
  ctx.fillRect(stageX, stageY, stageW, stageH);

  // 硬卡套透明外殼底板＋柔和陰影
  ctx.save();
  ctx.shadowColor = 'rgba(38, 24, 42, 0.24)';
  ctx.shadowBlur = 40;
  ctx.shadowOffsetY = 18;
  traceRoundedRect(ctx, cardX, cardY, cardW, cardH, 28);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.86)';
  ctx.fill();
  ctx.restore();

  // 內框小卡槽（套用平移＋縮放來源裁切座標）
  const innerX = cardX + carrier.innerSlot.x * scale;
  const innerY = cardY + carrier.innerSlot.y * scale;
  const innerW = carrier.innerSlot.width * scale;
  const innerH = carrier.innerSlot.height * scale;
  const innerRx = carrier.innerSlot.rx * scale;

  const naturalW = photoImg.naturalWidth || photoImg.width || carrier.innerSlot.width * 2;
  const naturalH = photoImg.naturalHeight || photoImg.height || carrier.innerSlot.height * 2;
  const { crop } = computePhotoCoverLayout(
    naturalW,
    naturalH,
    photoTransform,
    carrier.innerSlot.width,
    carrier.innerSlot.height
  );

  ctx.save();
  traceRoundedRect(ctx, innerX, innerY, innerW, innerH, innerRx);
  ctx.clip();
  ctx.drawImage(
    photoImg,
    crop.sx,
    crop.sy,
    crop.sw,
    crop.sh,
    innerX,
    innerY,
    innerW,
    innerH
  );

  // 卡套內透明片（位於底圖之上、PVC 反光與所有裝飾之下）
  if (customOverlay && overlayImg && customOverlay.opacity > 0) {
    const overlayDrawable: HTMLImageElement | HTMLCanvasElement =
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

    ctx.save();
    ctx.globalAlpha = customOverlay.opacity;
    ctx.drawImage(
      overlayDrawable,
      innerX + overlayLayout.slotRect.left * scale,
      innerY + overlayLayout.slotRect.top * scale,
      overlayLayout.slotRect.width * scale,
      overlayLayout.slotRect.height * scale
    );
    ctx.restore();
  }

  // 透明硬卡套斜向微反光
  const sheen = ctx.createLinearGradient(cardX, cardY, cardX + cardW, cardY + cardH);
  sheen.addColorStop(0, 'rgba(255,255,255,0.28)');
  sheen.addColorStop(0.26, 'rgba(255,255,255,0.04)');
  sheen.addColorStop(0.55, 'rgba(255,255,255,0)');
  sheen.addColorStop(0.82, 'rgba(255,255,255,0.08)');
  sheen.addColorStop(1, 'rgba(255,255,255,0.18)');
  ctx.fillStyle = sheen;
  ctx.fillRect(innerX, innerY, innerW, innerH);
  ctx.restore();

  // 外殼白框邊線
  traceRoundedRect(ctx, cardX, cardY, cardW, cardH, 28);
  ctx.strokeStyle = 'rgba(255,255,255,0.95)';
  ctx.lineWidth = 4;
  ctx.stroke();

  // 【兩層式 SVG 合成】邊框投影→邊框主體→配件投影→配件主體→自訂配件
  const bleedPx = bleed * scale;
  const svgDstX = cardX - bleedPx;
  const svgDstY = cardY - bleedPx;
  const svgDstW = cardW + bleedPx * 2;
  const svgDstH = cardH + bleedPx * 2;

  ctx.save();
  ctx.globalCompositeOperation = 'multiply';
  ctx.drawImage(borderShadowImg, svgDstX, svgDstY, svgDstW, svgDstH);
  ctx.restore();

  ctx.drawImage(borderDecorImg, svgDstX, svgDstY, svgDstW, svgDstH);

  ctx.save();
  ctx.globalCompositeOperation = 'multiply';
  ctx.drawImage(itemShadowImg, svgDstX, svgDstY, svgDstW, svgDstH);
  ctx.restore();

  ctx.drawImage(itemDecorImg, svgDstX, svgDstY, svgDstW, svgDstH);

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
    const drawable: HTMLImageElement | HTMLCanvasElement = item.tintEnabled
      ? renderTintedImageCanvas(srcImg, item.color, item.tintStrength ?? 0.8, 768)
      : srcImg;

    ctx.save();
    ctx.translate(cardX + item.x * scale, cardY + item.y * scale);
    ctx.rotate((item.rotation * Math.PI) / 180);
    ctx.scale(item.scale, item.scale);
    ctx.drawImage(
      drawable,
      (-box.width * scale) / 2,
      (-box.height * scale) / 2,
      box.width * scale,
      box.height * scale
    );
    ctx.restore();
  }

  ctx.restore(); // 結束 stage box clip

  // Stage 外框細邊
  traceRoundedRect(ctx, stageX, stageY, stageW, stageH, 34);
  ctx.strokeStyle = '#EFE1DC';
  ctx.lineWidth = 2;
  ctx.stroke();

  // =========================================================================
  // 4. 配件高頻使用色票列（最多 5 色，置中膠囊排列於畫布正下方，y = 1208..1268）
  // =========================================================================
  const swatchesToRender =
    topSwatches.length > 0
      ? topSwatches
      : [
          { hex: activePalette.swatches.primary.hex, count: 1 },
          { hex: activePalette.swatches.secondary.hex, count: 1 },
          { hex: activePalette.swatches.accent.hex, count: 1 },
        ];

  const chipW = 172;
  const chipH = 58;
  const chipGap = 16;
  const totalRowW =
    swatchesToRender.length * chipW +
    Math.max(0, swatchesToRender.length - 1) * chipGap;
  const rowStartX = Math.round((EXPORT_WIDTH - totalRowW) * 0.5);
  const chipY = 1208;

  swatchesToRender.forEach((sw, idx) => {
    const cx = rowStartX + idx * (chipW + chipGap);
    ctx.save();
    ctx.shadowColor = 'rgba(42, 27, 46, 0.05)';
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = 4;
    traceRoundedRect(ctx, cx, chipY, chipW, chipH, chipH * 0.5);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.restore();

    traceRoundedRect(ctx, cx, chipY, chipW, chipH, chipH * 0.5);
    ctx.strokeStyle = '#ECDAD5';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // 色票圓點
    const dotCx = cx + 28;
    const dotCy = chipY + chipH * 0.5;
    ctx.beginPath();
    ctx.arc(dotCx, dotCy, 15, 0, Math.PI * 2);
    ctx.fillStyle = sw.hex;
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.16)';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // 精簡 Hex 色碼
    ctx.fillStyle = '#27272A';
    ctx.font = `700 18px ${FONT_MONO}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(sw.hex, cx + 54, dotCy + 1);
  });

  // 極低調單行底端浮水印
  ctx.fillStyle = '#A1A1AA';
  ctx.font = `500 14px ${fontSans}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`MiruDeck · ${watermarkSite}`, EXPORT_WIDTH * 0.5, 1308);

  // 5. 輸出 Blob 與 DataURL
  const { blob, dataUrl } = await canvasToBlobAndDataUrl(canvas);
  const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const fileName = `b8-deco-design-${design.templateId}-${stamp}.png`;

  return {
    blob,
    dataUrl,
    fileName,
    width: EXPORT_WIDTH,
    height: EXPORT_HEIGHT,
  };
}
