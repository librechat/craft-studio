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
  rasterizeTextureTileDataUrl,
  renderTintedImageCanvas,
} from '@/lib/imageTint';
import { collectTopDesignSwatches } from '@/lib/materialResolver';
import { toCustomTextureContext } from '@/lib/ribbonPatterns';
import { resolveWatermarkHost } from '@/lib/siteOrigin';
import {
  buildOrderedCanvasItemChunks,
  buildTwoLayerSvgStrings,
} from '@/lib/svgRenderer';
import type { ResolvedMaterialItem } from '@/types/affiliate';
import type {
  CanvasBackgroundId,
  CardDesignState,
  CustomAccessoryAsset,
  CustomFabricTextureState,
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
  customFabricTexture?: CustomFabricTextureState | null;
  /** CP7：同步當前畫布背景至設計圖匯出底色（暖米格紋／深藍毛絨／墨綠毛絨／純白棚拍） */
  canvasBg?: CanvasBackgroundId;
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
 * 純 Native Canvas 2D 產生可重複鋪排之絲絨短毛紋理磚（決定性偽隨機，零 ctx.filter，100% 相容 iOS Safari）
 */
function createVelvetNapPattern(
  ctx: CanvasRenderingContext2D,
  variant: 'navy' | 'forest'
): CanvasPattern | null {
  const tile = document.createElement('canvas');
  tile.width = 96;
  tile.height = 96;
  const tctx = tile.getContext('2d');
  if (!tctx) return null;

  // 細斜向毛絨纖維紋理
  tctx.lineWidth = 1;
  tctx.strokeStyle =
    variant === 'navy'
      ? 'rgba(176, 206, 255, 0.04)'
      : 'rgba(168, 240, 212, 0.042)';
  for (let i = -96; i < 192; i += 6) {
    tctx.beginPath();
    tctx.moveTo(i, 0);
    tctx.lineTo(i + 56, 96);
    tctx.stroke();
  }
  tctx.strokeStyle = 'rgba(0, 0, 0, 0.085)';
  for (let i = -96; i < 192; i += 8) {
    tctx.beginPath();
    tctx.moveTo(i + 48, 0);
    tctx.lineTo(i, 96);
    tctx.stroke();
  }

  // 決定性微絨毛筆觸顆粒（模擬實拍絲絨布面之細膩倒毛光澤）
  let seed = variant === 'navy' ? 19381 : 47293;
  const nextRand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 0xffffffff;
  };

  for (let i = 0; i < 340; i++) {
    const x = nextRand() * 96;
    const y = nextRand() * 96;
    const len = 2.2 + nextRand() * 3.8;
    const angle = -0.58 + (nextRand() - 0.5) * 0.45;
    const isLight = nextRand() > 0.46;
    tctx.strokeStyle = isLight
      ? variant === 'navy'
        ? `rgba(186, 216, 255, ${(0.03 + nextRand() * 0.045).toFixed(3)})`
        : `rgba(178, 244, 218, ${(0.03 + nextRand() * 0.048).toFixed(3)})`
      : `rgba(3, 10, 14, ${(0.05 + nextRand() * 0.065).toFixed(3)})`;
    tctx.lineWidth = 0.9 + nextRand() * 0.7;
    tctx.beginPath();
    tctx.moveTo(x, y);
    tctx.lineTo(x + Math.cos(angle) * len, y + Math.sin(angle) * len);
    tctx.stroke();
  }

  return ctx.createPattern(tile, 'repeat');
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
    customFabricTexture = null,
    canvasBg = 'craft_mat',
    watermarkSite = resolveWatermarkHost(),
    locale = DEFAULT_LOCALE,
  } = input;

  const fontSans = getCanvasFontSans(locale);
  const isNavyVelvet = canvasBg === 'navy_velvet';
  const isForestVelvet = canvasBg === 'forest_velvet';
  const isVelvetBg = isNavyVelvet || isForestVelvet;
  const isPureWhiteBg = canvasBg === 'pure_white';

  // 1. 平行載入：使用者本機小卡圖 + 分層純淨 SVG（含內嵌 DataURL 自訂材質，零 blob: URL）+ 統一 Z-Index 交錯區塊 + 全版透明片
  const carrier = resolveCarrierGeometry(design.carrierId);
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

  const [
    photoImg,
    borderShadowImg,
    borderDecorImg,
    itemShadowImg,
    chunkSvgImages,
    customAssetEntries,
    overlayImg,
  ] = await Promise.all([
    loadImageElement(imageUrl),
    loadSvgStringAsImage(borderShadowSvg),
    loadSvgStringAsImage(borderDecorSvg),
    loadSvgStringAsImage(itemShadowSvg),
    Promise.all(
      orderedChunks.map((chunk) =>
        chunk.kind === 'svg' ? loadSvgStringAsImage(chunk.svg) : Promise.resolve(null)
      )
    ),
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
  // 2. 依當前畫布背景渲染整體底色（craft_mat / navy_velvet / forest_velvet / pure_white）
  // =========================================================================
  const velvetPattern = isVelvetBg
    ? createVelvetNapPattern(ctx, isForestVelvet ? 'forest' : 'navy')
    : null;

  if (isVelvetBg) {
    const bgGrad = ctx.createLinearGradient(0, 0, EXPORT_WIDTH, EXPORT_HEIGHT);
    if (isForestVelvet) {
      bgGrad.addColorStop(0, '#1D493C');
      bgGrad.addColorStop(0.52, '#133229');
      bgGrad.addColorStop(1, '#0B1F19');
    } else {
      bgGrad.addColorStop(0, '#1F3A64');
      bgGrad.addColorStop(0.52, '#142645');
      bgGrad.addColorStop(1, '#0C182D');
    }
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, EXPORT_WIDTH, EXPORT_HEIGHT);

    // 絲絨反光柔光面（左上微絲光＋右下沉穩絨暗面）
    const plushSheen = ctx.createRadialGradient(260, 220, 40, 260, 220, 680);
    plushSheen.addColorStop(
      0,
      isForestVelvet ? 'rgba(64, 148, 118, 0.28)' : 'rgba(72, 126, 204, 0.28)'
    );
    plushSheen.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = plushSheen;
    ctx.fillRect(0, 0, EXPORT_WIDTH, EXPORT_HEIGHT);

    if (velvetPattern) {
      ctx.fillStyle = velvetPattern;
      ctx.fillRect(0, 0, EXPORT_WIDTH, EXPORT_HEIGHT);
    }

    const auraTop = ctx.createRadialGradient(880, 180, 20, 880, 180, 460);
    auraTop.addColorStop(0, hexWithAlpha(primaryHex, 0.16));
    auraTop.addColorStop(1, hexWithAlpha(primaryHex, 0));
    ctx.fillStyle = auraTop;
    ctx.fillRect(0, 0, EXPORT_WIDTH, EXPORT_HEIGHT);
  } else if (isPureWhiteBg) {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, EXPORT_WIDTH, EXPORT_HEIGHT);
  } else {
    // 暖米黃手作格紋墊（與純白背景拉開清晰溫潤鑑別度）
    const bgGrad = ctx.createLinearGradient(0, 0, EXPORT_WIDTH, EXPORT_HEIGHT);
    bgGrad.addColorStop(0, '#FCF5E5');
    bgGrad.addColorStop(0.55, '#F6EBD2');
    bgGrad.addColorStop(1, '#EFE0BF');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, EXPORT_WIDTH, EXPORT_HEIGHT);

    const auraTop = ctx.createRadialGradient(900, 140, 20, 900, 140, 440);
    auraTop.addColorStop(0, hexWithAlpha(primaryHex, 0.14));
    auraTop.addColorStop(1, hexWithAlpha(primaryHex, 0));
    ctx.fillStyle = auraTop;
    ctx.fillRect(0, 0, EXPORT_WIDTH, EXPORT_HEIGHT);

    const auraBottom = ctx.createRadialGradient(180, 1180, 20, 180, 1180, 380);
    auraBottom.addColorStop(0, hexWithAlpha(accentHex, 0.12));
    auraBottom.addColorStop(1, hexWithAlpha(accentHex, 0));
    ctx.fillStyle = auraBottom;
    ctx.fillRect(0, 0, EXPORT_WIDTH, EXPORT_HEIGHT);
  }

  // =========================================================================
  // 3. 置中畫布主角區（嚴格居中於 IG 3:4、1:1 縮圖與 4:5 貼文三重安全區內）
  //    stage: x = 72..1008 (936px) · y = 100..1160 (1060px)
  // =========================================================================
  const stageX = 72;
  const stageY = 100;
  const stageW = 936;
  const stageH = 1060;

  if (!isPureWhiteBg) {
    ctx.save();
    ctx.shadowColor = isVelvetBg
      ? 'rgba(0, 0, 0, 0.42)'
      : 'rgba(110, 82, 40, 0.12)';
    ctx.shadowBlur = 28;
    ctx.shadowOffsetY = 12;
    traceRoundedRect(ctx, stageX, stageY, stageW, stageH, 34);
    ctx.fillStyle = isForestVelvet
      ? '#163B30'
      : isNavyVelvet
        ? '#182E52'
        : '#F7EDD8';
    ctx.fill();
    ctx.restore();
  }

  ctx.save();
  if (!isPureWhiteBg) {
    traceRoundedRect(ctx, stageX, stageY, stageW, stageH, 34);
    ctx.clip();

    if (isVelvetBg) {
      const velvetGrad = ctx.createRadialGradient(
        stageX + stageW * 0.44,
        stageY + stageH * 0.34,
        40,
        stageX + stageW * 0.5,
        stageY + stageH * 0.5,
        stageW * 0.78
      );
      if (isForestVelvet) {
        velvetGrad.addColorStop(0, '#28604F');
        velvetGrad.addColorStop(0.55, '#194236');
        velvetGrad.addColorStop(1, '#102B23');
      } else {
        velvetGrad.addColorStop(0, '#2B4E84');
        velvetGrad.addColorStop(0.55, '#1A325A');
        velvetGrad.addColorStop(1, '#10203C');
      }
      ctx.fillStyle = velvetGrad;
      ctx.fillRect(stageX, stageY, stageW, stageH);

      if (velvetPattern) {
        ctx.fillStyle = velvetPattern;
        ctx.fillRect(stageX, stageY, stageW, stageH);
      }
    } else {
      // 暖米黃細格紋手作墊底紋
      ctx.fillStyle = '#F7EDD8';
      ctx.fillRect(stageX, stageY, stageW, stageH);
      ctx.strokeStyle = 'rgba(170, 134, 80, 0.16)';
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
    }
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
  cardGlow.addColorStop(
    0,
    hexWithAlpha(primaryHex, isPureWhiteBg ? 0.12 : isVelvetBg ? 0.22 : 0.2)
  );
  cardGlow.addColorStop(1, hexWithAlpha(primaryHex, 0));
  ctx.fillStyle = cardGlow;
  ctx.fillRect(stageX, stageY, stageW, stageH);

  // 硬卡套透明外殼底板＋柔和陰影
  ctx.save();
  ctx.shadowColor = isVelvetBg
    ? 'rgba(0, 0, 0, 0.54)'
    : 'rgba(38, 24, 42, 0.24)';
  ctx.shadowBlur = 40;
  ctx.shadowOffsetY = 18;
  traceRoundedRect(ctx, cardX, cardY, cardW, cardH, 28);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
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

  // CP6：精緻 PVC 硬殼斜向微反光＋俐落高光帶（無過曝、不遮蔽小卡）
  const sheen = ctx.createLinearGradient(cardX, cardY, cardX + cardW, cardY + cardH);
  sheen.addColorStop(0, 'rgba(255,255,255,0.32)');
  sheen.addColorStop(0.2, 'rgba(255,255,255,0.05)');
  sheen.addColorStop(0.36, 'rgba(255,255,255,0)');
  sheen.addColorStop(0.47, 'rgba(255,255,255,0.15)');
  sheen.addColorStop(0.54, 'rgba(255,255,255,0.02)');
  sheen.addColorStop(0.8, 'rgba(255,255,255,0.06)');
  sheen.addColorStop(1, 'rgba(255,255,255,0.22)');
  ctx.fillStyle = sheen;
  ctx.fillRect(innerX, innerY, innerW, innerH);

  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.beginPath();
  ctx.moveTo(cardX, cardY + 78 * scale);
  ctx.lineTo(cardX + 132 * scale, cardY);
  ctx.lineTo(cardX + 164 * scale, cardY);
  ctx.lineTo(cardX, cardY + 118 * scale);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // 外殼白框邊線＋細邊高光
  traceRoundedRect(ctx, cardX, cardY, cardW, cardH, 28);
  ctx.strokeStyle = 'rgba(255,255,255,0.95)';
  ctx.lineWidth = 4;
  ctx.stroke();

  // 【統一 Z-Index 合成】邊框投影→邊框主體→配件投影→依陣列順序交錯繪製向量與自訂貼紙（CP2+CP3）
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

  orderedChunks.forEach((chunk, chunkIdx) => {
    if (chunk.kind === 'svg') {
      const img = chunkSvgImages[chunkIdx];
      if (img) {
        ctx.drawImage(img, svgDstX, svgDstY, svgDstW, svgDstH);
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
    const drawable: HTMLImageElement | HTMLCanvasElement = item.tintEnabled
      ? renderTintedImageCanvas(srcImg, item.color, item.tintStrength ?? 0.8, 768)
      : srcImg;

    const drawW = box.width * scale;
    const drawH = box.height * scale;
    const sx = item.flipX ? -item.scale : item.scale;

    ctx.save();
    ctx.translate(cardX + item.x * scale, cardY + item.y * scale);
    ctx.rotate((item.rotation * Math.PI) / 180);
    ctx.scale(sx, item.scale);
    ctx.drawImage(drawable, -drawW / 2, -drawH / 2, drawW, drawH);
    ctx.restore();
  });

  ctx.restore(); // 結束 stage box clip

  // Stage 外框細邊（純白不畫多餘卡片外框，維持雜誌留白感）
  if (!isPureWhiteBg) {
    traceRoundedRect(ctx, stageX, stageY, stageW, stageH, 34);
    ctx.strokeStyle = isForestVelvet
      ? 'rgba(130, 210, 182, 0.2)'
      : isNavyVelvet
        ? 'rgba(136, 178, 236, 0.2)'
        : '#E4D1AE';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  // =========================================================================
  // 4. CP7 雜誌風輕盈無框 5 色票列（純淨圓點＋下方精簡等寬 Hex 色碼，自動適配明／暗底）
  // =========================================================================
  const swatchesToRender =
    topSwatches.length > 0
      ? topSwatches
      : [
          { hex: activePalette.swatches.primary.hex, count: 1 },
          { hex: activePalette.swatches.secondary.hex, count: 1 },
          { hex: activePalette.swatches.accent.hex, count: 1 },
        ];

  const dotRadius = 22;
  const dotStep = 136;
  const spanW = Math.max(0, swatchesToRender.length - 1) * dotStep;
  const firstDotX = Math.round((EXPORT_WIDTH - spanW) * 0.5);
  const dotCy = 1212;
  const hexLabelY = 1256;

  swatchesToRender.forEach((sw, idx) => {
    const cx = firstDotX + idx * dotStep;

    ctx.save();
    ctx.shadowColor = isVelvetBg
      ? 'rgba(0, 0, 0, 0.45)'
      : 'rgba(42, 27, 46, 0.14)';
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = 4;
    ctx.beginPath();
    ctx.arc(cx, dotCy, dotRadius, 0, Math.PI * 2);
    ctx.fillStyle = sw.hex;
    ctx.fill();
    ctx.restore();

    ctx.beginPath();
    ctx.arc(cx, dotCy, dotRadius, 0, Math.PI * 2);
    ctx.strokeStyle = isVelvetBg
      ? 'rgba(255, 255, 255, 0.36)'
      : 'rgba(24, 24, 27, 0.14)';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    ctx.font = `700 15px ${FONT_MONO}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = isVelvetBg ? '#E6EDF7' : '#3F3F46';
    ctx.fillText(sw.hex, cx, hexLabelY);
  });

  // 極低調單行底端浮水印
  ctx.font = `500 13.5px ${fontSans}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const watermarkText = `MiruDeck · ${watermarkSite}`;
  ctx.fillStyle = isVelvetBg ? 'rgba(230, 237, 247, 0.52)' : '#9C8E7A';
  ctx.fillText(watermarkText, EXPORT_WIDTH * 0.5, 1308);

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
