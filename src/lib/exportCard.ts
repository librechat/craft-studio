import {
  DEFAULT_LOCALE,
  formatMessage,
  getCanvasFontSans,
  getLocalizedCarrierName,
  getLocalizedPaletteInfo,
  getLocalizedTemplate,
  getMessages,
  type Locale,
} from '@/i18n';
import {
  computeOverlayLayout,
  computePhotoCoverLayout,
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
  collectExtraBoardHexes,
  resolveMaterialSummary,
} from '@/lib/materialResolver';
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
 * 純 Native Canvas 2D 合成 1080×1350 PNG 施工圖（不使用 html-to-image / foreignObject），
 * 確保在 iOS Safari 與 LINE / IG 內建瀏覽器 100% 銳利呈現且不空白、不破圖。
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
  const msg = getMessages(locale);
  const em = msg.exportModal;
  const materials =
    input.materials ?? resolveMaterialSummary(design, customOverlay, locale);
  const templateInfo = getLocalizedTemplate(design.templateId, locale);
  const paletteInfo = getLocalizedPaletteInfo(activePalette, locale);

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

  const primaryHex = activePalette.swatches.primary.hex;
  const secondaryHex = activePalette.swatches.secondary.hex;
  const accentHex = activePalette.swatches.accent.hex;

  // =========================================================================
  // 2. 溫暖手作紙感背景＋主色柔光點綴
  // =========================================================================
  const bgGrad = ctx.createLinearGradient(0, 0, EXPORT_WIDTH, EXPORT_HEIGHT);
  bgGrad.addColorStop(0, '#FFF9F7');
  bgGrad.addColorStop(0.55, '#FCF3F0');
  bgGrad.addColorStop(1, '#F8ECE9');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, EXPORT_WIDTH, EXPORT_HEIGHT);

  // 右上與左下主色柔光暈
  const auraTop = ctx.createRadialGradient(920, 140, 20, 920, 140, 380);
  auraTop.addColorStop(0, hexWithAlpha(primaryHex, 0.16));
  auraTop.addColorStop(1, hexWithAlpha(primaryHex, 0));
  ctx.fillStyle = auraTop;
  ctx.fillRect(0, 0, EXPORT_WIDTH, EXPORT_HEIGHT);

  const auraBottom = ctx.createRadialGradient(160, 1180, 20, 160, 1180, 340);
  auraBottom.addColorStop(0, hexWithAlpha(accentHex, 0.14));
  auraBottom.addColorStop(1, hexWithAlpha(accentHex, 0));
  ctx.fillStyle = auraBottom;
  ctx.fillRect(0, 0, EXPORT_WIDTH, EXPORT_HEIGHT);

  // =========================================================================
  // 3. 頂部標題列（y = 46..138）
  // =========================================================================
  // 膠囊小標
  ctx.save();
  traceRoundedRect(ctx, 56, 48, 340, 38, 19);
  ctx.fillStyle = '#F43F5E';
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `700 17px ${fontSans}`;
  ctx.textBaseline = 'middle';
  drawTruncatedText(ctx, em.canvasEyebrow, 76, 68, 304);
  ctx.restore();

  // 主標題（風格 × 配色）
  ctx.fillStyle = '#18181B';
  ctx.font = `700 36px ${fontSans}`;
  ctx.textBaseline = 'alphabetic';
  drawTruncatedText(
    ctx,
    formatMessage(em.canvasMainTitle, {
      template: templateInfo.name,
      palette: paletteInfo.name,
    }),
    56,
    132,
    720
  );

  // 右上規格小標籤
  ctx.save();
  traceRoundedRect(ctx, 816, 52, 208, 36, 18);
  ctx.fillStyle = 'rgba(255,255,255,0.88)';
  ctx.fill();
  ctx.strokeStyle = '#ECDAD5';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#52525B';
  ctx.font = `600 16px ${FONT_MONO}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(
    `${carrier.code} ${carrier.outerRatio.width}:${carrier.outerRatio.height} · 60:30:10`,
    920,
    71
  );
  ctx.restore();

  // =========================================================================
  // 4. 左側主角區：B8 硬卡套成品預覽（含小卡平移縮放＋兩層 SVG Multiply 立體感）
  // =========================================================================
  const stageX = 56;
  const stageY = 160;
  const stageW = 548;
  const stageH = 668;

  ctx.save();
  ctx.shadowColor = 'rgba(42, 27, 46, 0.08)';
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 10;
  traceRoundedRect(ctx, stageX, stageY, stageW, stageH, 30);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.restore();

  ctx.save();
  traceRoundedRect(ctx, stageX, stageY, stageW, stageH, 30);
  ctx.clip();

  // 細格紋手作墊底紋
  ctx.fillStyle = '#FBF6F4';
  ctx.fillRect(stageX, stageY, stageW, stageH);
  ctx.strokeStyle = 'rgba(180, 148, 142, 0.14)';
  ctx.lineWidth = 1;
  for (let gx = stageX; gx <= stageX + stageW; gx += 28) {
    ctx.beginPath();
    ctx.moveTo(gx, stageY);
    ctx.lineTo(gx, stageY + stageH);
    ctx.stroke();
  }
  for (let gy = stageY; gy <= stageY + stageH; gy += 28) {
    ctx.beginPath();
    ctx.moveTo(stageX, gy);
    ctx.lineTo(stageX + stageW, gy);
    ctx.stroke();
  }

  // 載體外框等比置中於展示區（預留四周出血空間容納超出邊緣的蝴蝶結／貼紙）
  const maxCardW = 392;
  const maxCardH = 524;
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
    40,
    cardX + cardW * 0.5,
    cardY + cardH * 0.5,
    cardW * 0.72
  );
  cardGlow.addColorStop(0, hexWithAlpha(primaryHex, 0.24));
  cardGlow.addColorStop(1, hexWithAlpha(primaryHex, 0));
  ctx.fillStyle = cardGlow;
  ctx.fillRect(stageX, stageY, stageW, stageH);

  // 硬卡套透明外殼底板＋柔和陰影
  ctx.save();
  ctx.shadowColor = 'rgba(38, 24, 42, 0.24)';
  ctx.shadowBlur = 32;
  ctx.shadowOffsetY = 14;
  traceRoundedRect(ctx, cardX, cardY, cardW, cardH, 22);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.fill();
  ctx.restore();

  // 內框小卡槽（依載體內框幾何並套用使用者平移＋縮放後的來源裁切座標）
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

  // 塞於卡套內的自定義全版透明片（圖層僅位於底圖之上，位於 PVC 反光、邊框與所有裝飾之下）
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
  traceRoundedRect(ctx, cardX, cardY, cardW, cardH, 22);
  ctx.strokeStyle = 'rgba(255,255,255,0.95)';
  ctx.lineWidth = 3;
  ctx.stroke();

  // 【兩層式 SVG 合成】依 bleed 精準對齊，讓超出卡框外緣的立體配件完整繪出
  const bleedPx = bleed * scale;
  const svgDstX = cardX - bleedPx;
  const svgDstY = cardY - bleedPx;
  const svgDstW = cardW + bleedPx * 2;
  const svgDstH = cardH + bleedPx * 2;

  // Layer 1A：底層邊框投影（multiply，位於邊框下方、絕不覆蓋邊框顏色）
  ctx.save();
  ctx.globalCompositeOperation = 'multiply';
  ctx.drawImage(borderShadowImg, svgDstX, svgDstY, svgDstW, svgDstH);
  ctx.restore();

  // Layer 1B：底層邊框主體（normal，100% 顯色）
  ctx.drawImage(borderDecorImg, svgDstX, svgDstY, svgDstW, svgDstH);

  // Layer 2A：表層配件投影（multiply，落在邊框與卡面上、位於配件本體下方）
  ctx.save();
  ctx.globalCompositeOperation = 'multiply';
  ctx.drawImage(itemShadowImg, svgDstX, svgDstY, svgDstW, svgDstH);
  ctx.restore();

  // Layer 2B：表層配件主體（normal，100% 顯色）
  ctx.drawImage(itemDecorImg, svgDstX, svgDstY, svgDstW, svgDstH);

  // Layer 2B：自定義上傳配件（置於 Multiply 陰影層之上，100% 維持圖片原始透明度不受底層陰影穿透）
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
  traceRoundedRect(ctx, stageX, stageY, stageW, stageH, 30);
  ctx.strokeStyle = '#EFE1DC';
  ctx.lineWidth = 2;
  ctx.stroke();

  // =========================================================================
  // 5. 右側資訊欄：配色色票卡（60:30:10）＋ 構圖規格卡
  // =========================================================================
  const rightX = 628;
  const rightW = 396;

  // --- 右上卡片：配色色票 ---
  const swatchCardY = 160;
  const swatchCardH = 428;
  ctx.save();
  ctx.shadowColor = 'rgba(42, 27, 46, 0.06)';
  ctx.shadowBlur = 20;
  ctx.shadowOffsetY = 8;
  traceRoundedRect(ctx, rightX, swatchCardY, rightW, swatchCardH, 26);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.restore();
  traceRoundedRect(ctx, rightX, swatchCardY, rightW, swatchCardH, 26);
  ctx.strokeStyle = '#EFE1DC';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = '#18181B';
  ctx.font = `700 22px ${fontSans}`;
  ctx.textBaseline = 'alphabetic';
  drawTruncatedText(ctx, em.canvasPaletteHeading, rightX + 26, swatchCardY + 46, rightW - 52);

  // 60:30:10 比例條
  const barX = rightX + 26;
  const barY = swatchCardY + 64;
  const barW = rightW - 52;
  const barH = 22;
  ctx.save();
  traceRoundedRect(ctx, barX, barY, barW, barH, 11);
  ctx.clip();
  ctx.fillStyle = primaryHex;
  ctx.fillRect(barX, barY, barW * 0.6, barH);
  ctx.fillStyle = secondaryHex;
  ctx.fillRect(barX + barW * 0.6, barY, barW * 0.3, barH);
  ctx.fillStyle = accentHex;
  ctx.fillRect(barX + barW * 0.9, barY, barW * 0.1, barH);
  ctx.restore();
  traceRoundedRect(ctx, barX, barY, barW, barH, 11);
  ctx.strokeStyle = 'rgba(0,0,0,0.08)';
  ctx.lineWidth = 1;
  ctx.stroke();

  // 3 個角色色票列
  const roleSwatches = [
    activePalette.swatches.primary,
    activePalette.swatches.secondary,
    activePalette.swatches.accent,
  ];
  roleSwatches.forEach((sw, idx) => {
    const rowY = swatchCardY + 106 + idx * 84;
    traceRoundedRect(ctx, rightX + 26, rowY, rightW - 52, 70, 16);
    ctx.fillStyle = '#FAFAFA';
    ctx.fill();
    ctx.strokeStyle = '#ECECEC';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // 色塊方圓
    traceRoundedRect(ctx, rightX + 38, rowY + 11, 66, 48, 12);
    ctx.fillStyle = sw.hex;
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.12)';
    ctx.lineWidth = 1;
    ctx.stroke();

    // 比例數字置於色塊中
    ctx.fillStyle = sw.recommendedTextHex;
    ctx.font = `700 16px ${FONT_MONO}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${sw.ratio}%`, rightX + 71, rowY + 35);

    // 右側 Hex 與材料色名
    ctx.textAlign = 'left';
    ctx.fillStyle = '#18181B';
    ctx.font = `700 20px ${FONT_MONO}`;
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(sw.hex, rightX + 118, rowY + 33);

    ctx.fillStyle = '#52525B';
    ctx.font = `500 16px ${fontSans}`;
    const roleLabel =
      sw.role === 'primary'
        ? msg.palette.ratioPrimary.split(' ')[0]
        : sw.role === 'secondary'
          ? msg.palette.ratioSecondary.split(' ')[0]
          : msg.palette.ratioAccent.split(' ')[0];
    const localizedColorName =
      locale === 'zh-TW'
        ? sw.materialColorName
        : classifyMaterialColor(sw.hex, locale).name;
    drawTruncatedText(
      ctx,
      `${roleLabel} · ${localizedColorName}`,
      rightX + 118,
      rowY + 56,
      210
    );
  });

  // 補充：若使用者有手動微調額外畫板色碼，列出精簡小圓點
  const extraHexes = collectExtraBoardHexes(
    design,
    [primaryHex, secondaryHex, accentHex],
    3
  );
  if (extraHexes.length > 0) {
    const extraY = swatchCardY + 382;
    ctx.fillStyle = '#71717A';
    ctx.font = `600 13px ${fontSans}`;
    ctx.textBaseline = 'middle';
    drawTruncatedText(ctx, em.canvasExtraColorsLabel, rightX + 28, extraY, 90);

    extraHexes.forEach((hex, idx) => {
      const chipX = rightX + 124 + idx * 84;
      ctx.beginPath();
      ctx.arc(chipX, extraY, 8, 0, Math.PI * 2);
      ctx.fillStyle = hex;
      ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.18)';
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.fillStyle = '#3F3F46';
      ctx.font = `600 12px ${FONT_MONO}`;
      ctx.fillText(hex, chipX + 13, extraY);
    });
  } else {
    ctx.fillStyle = '#71717A';
    ctx.font = `500 14px ${fontSans}`;
    ctx.textBaseline = 'middle';
    drawTruncatedText(ctx, paletteInfo.tagline, rightX + 28, swatchCardY + 388, 340);
  }

  // --- 右下卡片：構圖與製作規格筆記 ---
  const specCardY = 608;
  const specCardH = 220;
  ctx.save();
  ctx.shadowColor = 'rgba(42, 27, 46, 0.06)';
  ctx.shadowBlur = 20;
  ctx.shadowOffsetY = 8;
  traceRoundedRect(ctx, rightX, specCardY, rightW, specCardH, 26);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.restore();
  traceRoundedRect(ctx, rightX, specCardY, rightW, specCardH, 26);
  ctx.strokeStyle = '#EFE1DC';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  const carrierName = getLocalizedCarrierName(carrier.id, locale);
  const safePct = Math.floor(getCarrierSafeZoneRatio(carrier) * 100);
  ctx.fillStyle = '#18181B';
  ctx.font = `700 20px ${fontSans}`;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(msg.inspector.borderSectionTitle, rightX + 26, specCardY + 44);

  const specLines = [
    `${templateInfo.name} · ${carrierName}`,
    paletteInfo.name,
    `${msg.inspector.activeBoardTitle}: ${design.decorItems.length}`,
    customOverlay
      ? `${msg.overlay.sectionTitle}: ${Math.round(customOverlay.opacity * 100)}%${
          customOverlay.tintColor ? ` · ${customOverlay.tintColor}` : ''
        }`
      : formatMessage(msg.stage.safeZoneCanvasLabel, { pct: safePct }),
  ];
  ctx.fillStyle = '#52525B';
  ctx.font = `500 16px ${fontSans}`;
  specLines.forEach((line, idx) => {
    const ly = specCardY + 84 + idx * 34;
    ctx.beginPath();
    ctx.arc(rightX + 34, ly - 5, 4, 0, Math.PI * 2);
    ctx.fillStyle = '#F43F5E';
    ctx.fill();
    ctx.fillStyle = '#3F3F46';
    drawTruncatedText(ctx, line, rightX + 48, ly, rightW - 72);
  });

  // =========================================================================
  // 6. 底部全寬卡片：精簡材料清單（y = 852..1258）
  // =========================================================================
  const matCardX = 56;
  const matCardY = 854;
  const matCardW = 968;
  const matCardH = 404;

  ctx.save();
  ctx.shadowColor = 'rgba(42, 27, 46, 0.06)';
  ctx.shadowBlur = 22;
  ctx.shadowOffsetY = 8;
  traceRoundedRect(ctx, matCardX, matCardY, matCardW, matCardH, 28);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.restore();
  traceRoundedRect(ctx, matCardX, matCardY, matCardW, matCardH, 28);
  ctx.strokeStyle = '#EFE1DC';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = '#18181B';
  ctx.font = `700 24px ${fontSans}`;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(em.canvasMaterialsHeading, matCardX + 32, matCardY + 48);

  // 右側數量小膠囊
  ctx.save();
  traceRoundedRect(ctx, matCardX + matCardW - 146, matCardY + 22, 114, 32, 16);
  ctx.fillStyle = '#FFF1F2';
  ctx.fill();
  ctx.fillStyle = '#E11D48';
  ctx.font = `700 15px ${fontSans}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(
    formatMessage(em.canvasMaterialsCount, { count: materials.length }),
    matCardX + matCardW - 89,
    matCardY + 39
  );
  ctx.restore();

  // 兩欄式材料項目（最多顯示 8 項，超過時於末格彙整）
  const maxVisible = 8;
  const visibleItems = materials.slice(0, maxVisible);
  const colGap = 24;
  const colW = (matCardW - 64 - colGap) / 2;
  const rowH = 74;

  visibleItems.forEach((item, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const ix = matCardX + 32 + col * (colW + colGap);
    const iy = matCardY + 72 + row * (rowH + 10);

    traceRoundedRect(ctx, ix, iy, colW, rowH, 16);
    ctx.fillStyle = '#FAF8F7';
    ctx.fill();
    ctx.strokeStyle = '#EFE6E3';
    ctx.lineWidth = 1;
    ctx.stroke();

    // 材料建議色點
    ctx.beginPath();
    ctx.arc(ix + 26, iy + rowH * 0.5, 13, 0, Math.PI * 2);
    ctx.fillStyle = item.suggestedHex ?? '#E4E4E7';
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.16)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // 材料名稱
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#18181B';
    ctx.font = `700 18px ${fontSans}`;
    const displayName =
      idx === maxVisible - 1 && materials.length > maxVisible
        ? `${item.itemName} (+${materials.length - maxVisible})`
        : item.itemName;
    drawTruncatedText(ctx, displayName, ix + 52, iy + 32, colW - 68);

    // 份量建議
    ctx.fillStyle = '#71717A';
    ctx.font = `500 15px ${fontSans}`;
    drawTruncatedText(ctx, item.quantityHint, ix + 52, iy + 57, colW - 68);
  });

  // =========================================================================
  // 7. 底部低調網站浮水印列（y = 1280..1332）
  // =========================================================================
  ctx.fillStyle = '#A1A1AA';
  ctx.font = `500 15px ${fontSans}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(em.canvasWatermarkSub, 56, 1304);

  ctx.fillStyle = '#71717A';
  ctx.font = `600 16px ${fontSans}`;
  ctx.textAlign = 'right';
  ctx.fillText(
    `CraftStudio ${msg.meta.brandTitleFull} · ${watermarkSite}`,
    EXPORT_WIDTH - 56,
    1304
  );

  // 8. 輸出 Blob 與 DataURL
  const { blob, dataUrl } = await canvasToBlobAndDataUrl(canvas);
  const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const fileName = `b8-guka-recipe-${design.templateId}-${stamp}.png`;

  return {
    blob,
    dataUrl,
    fileName,
    width: EXPORT_WIDTH,
    height: EXPORT_HEIGHT,
  };
}
