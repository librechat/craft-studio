/**
 * 離屏 Canvas 偏色濾鏡引擎（供自定義配件與自定義全版透明片共用）。
 * 全程採純 Canvas 2D 混合模式＋原圖 Alpha 遮罩，不使用易在 iOS Safari / LINE 失效之 CSS/SVG Filter，
 * 確保瀏覽器即時預覽、M4 PNG 施工圖與 M5 1:1 描圖底紙三者呈現 100% 一致。
 */

const MAX_TINT_CACHE_ENTRIES = 60;
const MAX_TINT_RENDER_DIMENSION = 640;

/** 自定義配件在 B8 viewBox (380×505) 中於 100% 縮放下的基準最大邊長（供預覽、PNG 與 1:1 底紙共用） */
export const CUSTOM_ACCESSORY_BASE_BOX = 78;

const tintedUrlCache = new Map<string, string>();

/** 限制偏色濾鏡強度（0..1） */
export function clampTintStrength(strength: number): number {
  return Number(Math.max(0, Math.min(1, strength)).toFixed(2));
}

/** 限制透明度（0..1） */
export function clampOverlayOpacity(opacity: number): number {
  return Number(Math.max(0, Math.min(1, opacity)).toFixed(2));
}

/** 計算自定義圖片在給定基準最大邊長下保留原始寬高比的顯示尺寸 */
export function computeAspectFitBox(
  naturalWidth: number,
  naturalHeight: number,
  maxBoxSize: number
): { width: number; height: number } {
  const safeW = Math.max(1, naturalWidth);
  const safeH = Math.max(1, naturalHeight);
  if (safeW >= safeH) {
    return {
      width: maxBoxSize,
      height: Number(((safeH / safeW) * maxBoxSize).toFixed(2)),
    };
  }
  return {
    width: Number(((safeW / safeH) * maxBoxSize).toFixed(2)),
    height: maxBoxSize,
  };
}

/** 產生偏色濾鏡快取鍵 */
export function buildTintCacheKey(
  sourceUrl: string,
  tintHex: string,
  strength: number
): string {
  return `${sourceUrl}|${tintHex.toUpperCase()}|${clampTintStrength(strength)}`;
}

/** 載入本機圖片（ObjectURL / DataURL）並回傳 HTMLImageElement */
export function loadLocalImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = async () => {
      try {
        if (typeof img.decode === 'function') {
          await img.decode();
        }
      } catch {
        // onload 已就緒
      }
      resolve(img);
    };
    img.onerror = () => reject(new Error('自定義圖片載入失敗，請確認檔案為有效圖片格式'));
    img.src = src;
  });
}

/** 解析 #RRGGBB 為 0..255 RGB 通道 */
function parseHexChannels(hex: string): { r: number; g: number; b: number } | null {
  const clean = hex.trim();
  if (!/^#[0-9A-Fa-f]{6}$/.test(clean)) return null;
  return {
    r: Number.parseInt(clean.slice(1, 3), 16),
    g: Number.parseInt(clean.slice(3, 5), 16),
    b: Number.parseInt(clean.slice(5, 7), 16),
  };
}

/**
 * 逐像素套用自然偏色濾鏡（Multiply 著色＋柔光偏色釉層），
 * 嚴格保持每個像素原本的 Alpha 透明通道（data[i + 3] 完全不變），不做任何額外透明度衰減或修正。
 */
export function applyTintToRgbaPixels(
  data: Uint8ClampedArray,
  tintHex: string,
  strength: number
): void {
  const rgb = parseHexChannels(tintHex);
  const safeStrength = clampTintStrength(strength);
  if (!rgb || safeStrength <= 0) return;

  const multiplyWeight = Math.min(1, safeStrength * 0.85);
  const glazeWeight = Math.min(0.68, safeStrength * 0.42);
  const invMultiply = 1 - multiplyWeight;
  const invGlaze = 1 - glazeWeight;
  const trNorm = rgb.r / 255;
  const tgNorm = rgb.g / 255;
  const tbNorm = rgb.b / 255;

  for (let i = 0; i < data.length; i += 4) {
    // 透明像素直接跳過，且有透明度的像素永遠保留原始 data[i + 3] 絕不改寫
    if (data[i + 3] === 0) continue;

    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];

    const r1 = r * invMultiply + r * trNorm * multiplyWeight;
    const g1 = g * invMultiply + g * tgNorm * multiplyWeight;
    const b1 = b * invMultiply + b * tbNorm * multiplyWeight;

    data[i] = Math.round(r1 * invGlaze + rgb.r * glazeWeight);
    data[i + 1] = Math.round(g1 * invGlaze + rgb.g * glazeWeight);
    data[i + 2] = Math.round(b1 * invGlaze + rgb.b * glazeWeight);
  }
}

/**
 * 將來源圖片於離屏 Canvas 疊加一層自然偏色濾鏡，
 * 逐像素轉換 RGB 並 100% 原封不動保留原圖本身的 Alpha 透明度（不修改任何像素的透明度）。
 */
export function renderTintedImageCanvas(
  sourceImg: HTMLImageElement,
  tintHex: string | null,
  strength: number = 0.8,
  maxDimension: number = MAX_TINT_RENDER_DIMENSION
): HTMLCanvasElement {
  const natW = Math.max(1, sourceImg.naturalWidth || sourceImg.width || 128);
  const natH = Math.max(1, sourceImg.naturalHeight || sourceImg.height || 128);
  const downScale = Math.min(1, maxDimension / Math.max(natW, natH));
  const w = Math.max(1, Math.round(natW * downScale));
  const h = Math.max(1, Math.round(natH * downScale));

  const outCanvas = document.createElement('canvas');
  outCanvas.width = w;
  outCanvas.height = h;
  const ctx = outCanvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return outCanvas;

  ctx.drawImage(sourceImg, 0, 0, w, h);

  const safeStrength = clampTintStrength(strength);
  if (!tintHex || safeStrength <= 0 || !parseHexChannels(tintHex)) {
    return outCanvas;
  }

  const imageData = ctx.getImageData(0, 0, w, h);
  applyTintToRgbaPixels(imageData.data, tintHex, safeStrength);
  ctx.putImageData(imageData, 0, 0);

  return outCanvas;
}

/** 取得（並快取）已套用偏色濾鏡的 PNG DataURL，供瀏覽器即時預覽 60fps 拖拉縮放使用 */
export async function getTintedImageDataUrl(
  sourceUrl: string,
  tintHex: string | null,
  strength: number = 0.8
): Promise<string> {
  const safeStrength = clampTintStrength(strength);
  if (!tintHex || safeStrength <= 0 || !/^#[0-9A-Fa-f]{6}$/.test(tintHex)) {
    return sourceUrl;
  }

  const key = buildTintCacheKey(sourceUrl, tintHex, safeStrength);
  const cached = tintedUrlCache.get(key);
  if (cached) return cached;

  const img = await loadLocalImageElement(sourceUrl);
  const canvas = renderTintedImageCanvas(img, tintHex, safeStrength);
  const dataUrl = canvas.toDataURL('image/png');

  if (tintedUrlCache.size >= MAX_TINT_CACHE_ENTRIES) {
    const oldestKey = tintedUrlCache.keys().next().value;
    if (oldestKey) tintedUrlCache.delete(oldestKey);
  }
  tintedUrlCache.set(key, dataUrl);
  return dataUrl;
}

/** 將本機材質圖縮放繪製為精簡 PNG DataURL（最大邊長 256px），供 SVG <pattern> 與 Canvas 2D 離線匯出零外部依賴 */
export function rasterizeTextureTileDataUrl(
  sourceImg: HTMLImageElement,
  maxDimension: number = 256
): string {
  const natW = Math.max(1, sourceImg.naturalWidth || sourceImg.width || 128);
  const natH = Math.max(1, sourceImg.naturalHeight || sourceImg.height || 128);
  const downScale = Math.min(1, maxDimension / Math.max(natW, natH));
  const w = Math.max(1, Math.round(natW * downScale));
  const h = Math.max(1, Math.round(natH * downScale));

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';
  ctx.drawImage(sourceImg, 0, 0, w, h);
  return canvas.toDataURL('image/png');
}

/** 當本機 ObjectURL 被釋放時同步清理對應偏色快取，避免記憶體殘留 */
export function purgeTintCacheForUrl(sourceUrl: string): void {
  const prefix = `${sourceUrl}|`;
  for (const key of Array.from(tintedUrlCache.keys())) {
    if (key.startsWith(prefix)) {
      tintedUrlCache.delete(key);
    }
  }
}
