import {
  B8_INNER_ASPECT,
  computePhotoCoverLayout,
  DEFAULT_PHOTO_TRANSFORM,
} from '@/lib/b8Geometry';
import type { PhotoTransform } from '@/types/canvas';
import type { ColorExtractor, ExtractedSwatch } from '@/types/color';

interface WeightedRgb {
  r: number;
  g: number;
  b: number;
  weight: number;
}

interface Centroid {
  r: number;
  g: number;
  b: number;
}

const DEFAULT_SWATCH_COUNT = 3;
const SAMPLE_MAX_DIMENSION = 96;
const MAX_KMEANS_ITERATIONS = 14;

/** 轉換 RGB (0..255) 為標準大寫 #RRGGBB */
export function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  const toHex = (n: number) => clamp(n).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
}

/** 解析 #RRGGBB 為 RGB 數值，若格式不合法則回傳 null */
export function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const normalized = hex.trim().replace(/^#/, '');
  if (!/^[0-9a-fA-F]{6}$/.test(normalized)) {
    return null;
  }
  return {
    r: Number.parseInt(normalized.slice(0, 2), 16),
    g: Number.parseInt(normalized.slice(2, 4), 16),
    b: Number.parseInt(normalized.slice(4, 6), 16),
  };
}

/** 依相對亮度計算色票上文字建議色（深灰或近白），確保高可讀性 */
export function getContrastingTextHex(hex: string): '#18181B' | '#FAFAFA' {
  const rgb = hexToRgb(hex);
  if (!rgb) return '#18181B';
  const toLinear = (v: number) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  const luminance =
    0.2126 * toLinear(rgb.r) + 0.7152 * toLinear(rgb.g) + 0.0722 * toLinear(rgb.b);
  return luminance > 0.36 ? '#18181B' : '#FAFAFA';
}

/** 感知加權 RGB 距離平方（Redmean 近似，不依賴外部套件） */
function perceptualDistSq(a: Centroid, b: Centroid): number {
  const rMean = (a.r + b.r) * 0.5;
  const dr = a.r - b.r;
  const dg = a.g - b.g;
  const db = a.b - b.b;
  const rWeight = 2 + rMean / 256;
  const gWeight = 4;
  const bWeight = 2 + (255 - rMean) / 256;
  return rWeight * dr * dr + gWeight * dg * dg + bWeight * db * db;
}

/** 簡易 RGB 飽和度（0..1）與亮度（0..1），用於稍微提高應援主色辨識度 */
function getChromaScore(r: number, g: number, b: number): { sat: number; lum: number } {
  const max = Math.max(r, g, b) / 255;
  const min = Math.min(r, g, b) / 255;
  const delta = max - min;
  const lum = (max + min) * 0.5;
  const sat = max === 0 ? 0 : delta / max;
  return { sat, lum };
}

/**
 * 將原始 RGBA 像素陣列量化並以決定性 K-Means++ 提取主要色票。
 * 純函式設計（無 DOM 依賴），方便單元測試與日後演算法替換。
 */
export function extractSwatchesFromRgba(
  pixels: Uint8ClampedArray,
  count: number = DEFAULT_SWATCH_COUNT
): ExtractedSwatch[] {
  const targetCount = Math.max(1, Math.min(6, Math.floor(count)));

  // 1. 將相近顏色放入 5-bit 量化桶（大幅加速聚類且維持色彩精準度）
  const buckets = new Map<
    number,
    { rSum: number; gSum: number; bSum: number; pixelCount: number; scoreWeight: number }
  >();
  let totalOpaquePixels = 0;

  for (let i = 0; i < pixels.length; i += 4) {
    const alpha = pixels[i + 3];
    if (alpha < 128) continue;

    const r = pixels[i];
    const g = pixels[i + 1];
    const b = pixels[i + 2];
    totalOpaquePixels += 1;

    const { sat, lum } = getChromaScore(r, g, b);
    // 適度給中高彩度像素加權，同時保留底色份量（避免純白背景完全蓋掉應援色）
    const isExtremeNeutral = sat < 0.08 && (lum > 0.94 || lum < 0.06);
    const pixelWeight = isExtremeNeutral ? 0.35 : 1 + sat * 0.85;

    const key = ((r >> 3) << 10) | ((g >> 3) << 5) | (b >> 3);
    const existing = buckets.get(key);
    if (existing) {
      existing.rSum += r;
      existing.gSum += g;
      existing.bSum += b;
      existing.pixelCount += 1;
      existing.scoreWeight += pixelWeight;
    } else {
      buckets.set(key, {
        rSum: r,
        gSum: g,
        bSum: b,
        pixelCount: 1,
        scoreWeight: pixelWeight,
      });
    }
  }

  if (totalOpaquePixels === 0 || buckets.size === 0) {
    return [
      { id: 'swatch-1', hex: '#E87996', weight: 0.5, label: '主色 1' },
      { id: 'swatch-2', hex: '#5B3A82', weight: 0.3, label: '主色 2' },
      { id: 'swatch-3', hex: '#F3C969', weight: 0.2, label: '主色 3' },
    ].slice(0, targetCount);
  }

  const samples: WeightedRgb[] = Array.from(buckets.values()).map((bucket) => ({
    r: bucket.rSum / bucket.pixelCount,
    g: bucket.gSum / bucket.pixelCount,
    b: bucket.bSum / bucket.pixelCount,
    weight: bucket.scoreWeight,
  }));

  // 2. 決定性 K-Means++ 初始中心點：先選總權重最大桶，後續挑加權最遠點
  samples.sort((a, b) => b.weight - a.weight);
  const k = Math.min(targetCount, samples.length);
  const centroids: Centroid[] = [{ r: samples[0].r, g: samples[0].g, b: samples[0].b }];

  while (centroids.length < k) {
    let bestSample: WeightedRgb | null = null;
    let bestScore = -1;

    for (const sample of samples) {
      let minDist = Number.POSITIVE_INFINITY;
      for (const c of centroids) {
        const d = perceptualDistSq(sample, c);
        if (d < minDist) minDist = d;
      }
      // 兼顧距離與出現佔比，避免挑到僅 1 顆雜訊像素
      const candidateScore = minDist * Math.sqrt(sample.weight);
      if (candidateScore > bestScore) {
        bestScore = candidateScore;
        bestSample = sample;
      }
    }

    if (!bestSample || bestScore <= 0) break;
    centroids.push({ r: bestSample.r, g: bestSample.g, b: bestSample.b });
  }

  // 3. 執行 K-Means 迭代收斂
  const assignments = new Int32Array(samples.length);
  for (let iter = 0; iter < MAX_KMEANS_ITERATIONS; iter++) {
    let changed = false;

    for (let i = 0; i < samples.length; i++) {
      const sample = samples[i];
      let nearestIdx = 0;
      let nearestDist = Number.POSITIVE_INFINITY;
      for (let cIdx = 0; cIdx < centroids.length; cIdx++) {
        const d = perceptualDistSq(sample, centroids[cIdx]);
        if (d < nearestDist) {
          nearestDist = d;
          nearestIdx = cIdx;
        }
      }
      if (assignments[i] !== nearestIdx) {
        assignments[i] = nearestIdx;
        changed = true;
      }
    }

    const rSums = new Float64Array(centroids.length);
    const gSums = new Float64Array(centroids.length);
    const bSums = new Float64Array(centroids.length);
    const wSums = new Float64Array(centroids.length);

    for (let i = 0; i < samples.length; i++) {
      const cluster = assignments[i];
      const s = samples[i];
      rSums[cluster] += s.r * s.weight;
      gSums[cluster] += s.g * s.weight;
      bSums[cluster] += s.b * s.weight;
      wSums[cluster] += s.weight;
    }

    for (let cIdx = 0; cIdx < centroids.length; cIdx++) {
      if (wSums[cIdx] > 0) {
        centroids[cIdx] = {
          r: rSums[cIdx] / wSums[cIdx],
          g: gSums[cIdx] / wSums[cIdx],
          b: bSums[cIdx] / wSums[cIdx],
        };
      }
    }

    if (!changed) break;
  }

  // 4. 彙總各群權重並依佔比排序
  const clusterWeights = new Float64Array(centroids.length);
  let grandWeight = 0;
  for (let i = 0; i < samples.length; i++) {
    const cluster = assignments[i];
    clusterWeights[cluster] += samples[i].weight;
    grandWeight += samples[i].weight;
  }

  const ranked = centroids
    .map((c, idx) => ({
      hex: rgbToHex(c.r, c.g, c.b),
      weight: grandWeight > 0 ? clusterWeights[idx] / grandWeight : 0,
    }))
    .filter((item) => item.weight > 0)
    .sort((a, b) => b.weight - a.weight);

  // 去重（萬一不同群收斂到同一 Hex）
  const unique: Array<{ hex: string; weight: number }> = [];
  for (const item of ranked) {
    const existing = unique.find((u) => u.hex === item.hex);
    if (existing) {
      existing.weight += item.weight;
    } else {
      unique.push({ ...item });
    }
  }

  // 若原圖為純單色（不足 targetCount），產生微妙明暗延伸色補足 3 色票，維持 UI 完整可用
  while (unique.length < targetCount && unique.length > 0) {
    const baseRgb = hexToRgb(unique[0].hex)!;
    const step = unique.length === 1 ? 42 : -42;
    const derivedHex = rgbToHex(baseRgb.r + step, baseRgb.g + step, baseRgb.b + step);
    if (unique.some((u) => u.hex === derivedHex)) {
      const altStep = unique.length === 1 ? -64 : 64;
      unique.push({
        hex: rgbToHex(baseRgb.r + altStep, baseRgb.g + altStep, baseRgb.b + altStep),
        weight: 0.05,
      });
    } else {
      unique.push({ hex: derivedHex, weight: 0.05 });
    }
  }

  // 正規化佔比使總和為 1
  const weightSum = unique.reduce((acc, item) => acc + item.weight, 0) || 1;
  return unique.slice(0, targetCount).map((item, idx) => ({
    id: `swatch-${idx + 1}`,
    hex: item.hex,
    weight: Number((item.weight / weightSum).toFixed(4)),
    label: `主色 ${idx + 1}`,
  }));
}

/**
 * 僅針對 B8 內框當前可視範圍（含使用者平移與縮放後的 69:98 裁切區域）縮放繪製到離屏 Canvas 並取出 RGBA 像素。
 * 確保被裁切掉的邊緣區域不會干擾應援主色提取。
 */
function sampleImageToRgba(
  image: HTMLImageElement | ImageBitmap,
  maxDimension: number = SAMPLE_MAX_DIMENSION,
  photoTransform: PhotoTransform = DEFAULT_PHOTO_TRANSFORM
): Uint8ClampedArray {
  const naturalWidth =
    'naturalWidth' in image ? image.naturalWidth || image.width : image.width;
  const naturalHeight =
    'naturalHeight' in image ? image.naturalHeight || image.height : image.height;

  const { crop } = computePhotoCoverLayout(naturalWidth, naturalHeight, photoTransform);

  const width =
    B8_INNER_ASPECT >= 1
      ? maxDimension
      : Math.max(1, Math.round(maxDimension * B8_INNER_ASPECT));
  const height =
    B8_INNER_ASPECT >= 1
      ? Math.max(1, Math.round(maxDimension / B8_INNER_ASPECT))
      : maxDimension;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) {
    throw new Error('無法取得瀏覽器 Canvas 2D 繪圖環境');
  }

  ctx.drawImage(image, crop.sx, crop.sy, crop.sw, crop.sh, 0, 0, width, height);
  return ctx.getImageData(0, 0, width, height).data;
}

/** Milestone 1 預設本機取色器（實作 ColorExtractor 介面，未來可抽換） */
export class CanvasKMeansColorExtractor implements ColorExtractor {
  readonly name = 'canvas-kmeans-v1';

  async extract(
    image: HTMLImageElement | ImageBitmap,
    count: number = DEFAULT_SWATCH_COUNT,
    photoTransform: PhotoTransform = DEFAULT_PHOTO_TRANSFORM
  ): Promise<ExtractedSwatch[]> {
    const rgba = sampleImageToRgba(image, SAMPLE_MAX_DIMENSION, photoTransform);
    return extractSwatchesFromRgba(rgba, count);
  }
}

export const defaultColorExtractor: ColorExtractor = new CanvasKMeansColorExtractor();

/** 從本機 ObjectURL 或靜態路徑載入圖片並透過指定取色模組提取色票 */
export async function extractSwatchesFromUrl(
  imageUrl: string,
  extractor: ColorExtractor = defaultColorExtractor,
  count: number = DEFAULT_SWATCH_COUNT,
  photoTransform: PhotoTransform = DEFAULT_PHOTO_TRANSFORM
): Promise<ExtractedSwatch[]> {
  const img = await loadLocalImage(imageUrl);
  return extractor.extract(img, count, photoTransform);
}

function loadLocalImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('圖片載入失敗，請確認檔案格式為常見圖片檔'));
    img.src = src;
  });
}
