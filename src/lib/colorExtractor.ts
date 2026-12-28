import { clampChroma, clampRgb, converter, formatHex } from 'culori';
import {
  computePhotoCoverLayout,
  DEFAULT_CARRIER_GEOMETRY,
  DEFAULT_PHOTO_TRANSFORM,
  getCarrierInnerAspect,
} from '@/lib/carrierGeometry';
import type { CarrierGeometry, PhotoTransform } from '@/types/canvas';
import type { ColorExtractor, ExtractedSwatch } from '@/types/color';

const toOklab = converter('oklab');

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
 * 僅針對載體內框當前可視範圍（含使用者平移與縮放後的裁切區域）縮放繪製到離屏 Canvas 並取出 RGBA 像素與寬高。
 * 確保被裁切掉的邊緣區域不會干擾應援主色提取，且保留空間座標供前景顯著性演算法使用。
 */
function sampleImageToRgbaGrid(
  image: HTMLImageElement | ImageBitmap,
  maxDimension: number = SAMPLE_MAX_DIMENSION,
  photoTransform: PhotoTransform = DEFAULT_PHOTO_TRANSFORM,
  carrier: CarrierGeometry = DEFAULT_CARRIER_GEOMETRY
): { data: Uint8ClampedArray; width: number; height: number } {
  const naturalWidth =
    'naturalWidth' in image ? image.naturalWidth || image.width : image.width;
  const naturalHeight =
    'naturalHeight' in image ? image.naturalHeight || image.height : image.height;

  const { crop } = computePhotoCoverLayout(
    naturalWidth,
    naturalHeight,
    photoTransform,
    carrier.innerSlot.width,
    carrier.innerSlot.height
  );

  const innerAspect = getCarrierInnerAspect(carrier);
  const width =
    innerAspect >= 1
      ? maxDimension
      : Math.max(1, Math.round(maxDimension * innerAspect));
  const height =
    innerAspect >= 1
      ? Math.max(1, Math.round(maxDimension / innerAspect))
      : maxDimension;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) {
    throw new Error('無法取得瀏覽器 Canvas 2D 繪圖環境');
  }

  ctx.drawImage(image, crop.sx, crop.sy, crop.sw, crop.sh, 0, 0, width, height);
  return {
    data: ctx.getImageData(0, 0, width, height).data,
    width,
    height,
  };
}

function sampleImageToRgba(
  image: HTMLImageElement | ImageBitmap,
  maxDimension: number = SAMPLE_MAX_DIMENSION,
  photoTransform: PhotoTransform = DEFAULT_PHOTO_TRANSFORM,
  carrier: CarrierGeometry = DEFAULT_CARRIER_GEOMETRY
): Uint8ClampedArray {
  return sampleImageToRgbaGrid(image, maxDimension, photoTransform, carrier).data;
}

/** Milestone 1 基礎 RGB 取色器（保留匯出以便對照與抽換） */
export class CanvasKMeansColorExtractor implements ColorExtractor {
  readonly name = 'canvas-kmeans-v1';

  async extract(
    image: HTMLImageElement | ImageBitmap,
    count: number = DEFAULT_SWATCH_COUNT,
    photoTransform: PhotoTransform = DEFAULT_PHOTO_TRANSFORM,
    carrier: CarrierGeometry = DEFAULT_CARRIER_GEOMETRY
  ): Promise<ExtractedSwatch[]> {
    const rgba = sampleImageToRgba(image, SAMPLE_MAX_DIMENSION, photoTransform, carrier);
    return extractSwatchesFromRgba(rgba, count);
  }
}

/**
 * Milestone 3 升級版純函式：在感知均勻的 OKLab 色彩空間執行決定性 K-Means++ 聚類，
 * 避免 RGB 空間平均互補色產生灰濁色偏，並讓高辨識度應援色更準確浮現。
 */
export function extractSwatchesFromRgbaOklab(
  pixels: Uint8ClampedArray,
  count: number = DEFAULT_SWATCH_COUNT
): ExtractedSwatch[] {
  const targetCount = Math.max(1, Math.min(6, Math.floor(count)));

  // 1. 5-bit RGB 量化分桶（將近萬顆像素壓成約 100~300 個代表色桶再轉 OKLab，速度 < 2ms）
  const buckets = new Map<
    number,
    { rSum: number; gSum: number; bSum: number; pixelCount: number }
  >();

  for (let i = 0; i < pixels.length; i += 4) {
    if (pixels[i + 3] < 128) continue;
    const r = pixels[i];
    const g = pixels[i + 1];
    const b = pixels[i + 2];
    const key = ((r >> 3) << 10) | ((g >> 3) << 5) | (b >> 3);
    const existing = buckets.get(key);
    if (existing) {
      existing.rSum += r;
      existing.gSum += g;
      existing.bSum += b;
      existing.pixelCount += 1;
    } else {
      buckets.set(key, { rSum: r, gSum: g, bSum: b, pixelCount: 1 });
    }
  }

  if (buckets.size === 0) {
    return extractSwatchesFromRgba(pixels, targetCount);
  }

  const samples = Array.from(buckets.values()).map((bucket) => {
    const r = bucket.rSum / bucket.pixelCount / 255;
    const g = bucket.gSum / bucket.pixelCount / 255;
    const b = bucket.bSum / bucket.pixelCount / 255;
    const lab = toOklab({ mode: 'rgb', r, g, b });
    const l = lab?.l ?? 0.5;
    const a = lab?.a ?? 0;
    const bCh = lab?.b ?? 0;
    const chroma = Math.hypot(a, bCh);
    // 壓低純白／純黑棚拍背景牆干擾，同時以 OKLCH 彩度適度加權應援主色
    const isExtremeNeutral = chroma < 0.025 && (l > 0.93 || l < 0.08);
    const factor = isExtremeNeutral ? 0.35 : 1 + Math.min(chroma * 4.5, 1.15);
    return {
      l,
      a,
      b: bCh,
      weight: bucket.pixelCount * factor,
    };
  });

  samples.sort((x, y) => y.weight - x.weight);
  const k = Math.min(targetCount, samples.length);
  const centroids = [{ l: samples[0].l, a: samples[0].a, b: samples[0].b }];

  const labDistSq = (
    p: { l: number; a: number; b: number },
    q: { l: number; a: number; b: number }
  ) => {
    const dl = p.l - q.l;
    const da = p.a - q.a;
    const db = p.b - q.b;
    return dl * dl + da * da + db * db;
  };

  while (centroids.length < k) {
    let bestSample: (typeof samples)[number] | null = null;
    let bestScore = -1;
    for (const s of samples) {
      let minDist = Number.POSITIVE_INFINITY;
      for (const c of centroids) {
        const d = labDistSq(s, c);
        if (d < minDist) minDist = d;
      }
      const score = minDist * Math.sqrt(s.weight);
      if (score > bestScore) {
        bestScore = score;
        bestSample = s;
      }
    }
    if (!bestSample || bestScore <= 0) break;
    centroids.push({ l: bestSample.l, a: bestSample.a, b: bestSample.b });
  }

  const assignments = new Int32Array(samples.length);
  for (let iter = 0; iter < MAX_KMEANS_ITERATIONS; iter++) {
    let changed = false;
    for (let i = 0; i < samples.length; i++) {
      let nearestIdx = 0;
      let nearestDist = Number.POSITIVE_INFINITY;
      for (let cIdx = 0; cIdx < centroids.length; cIdx++) {
        const d = labDistSq(samples[i], centroids[cIdx]);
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

    const lSums = new Float64Array(centroids.length);
    const aSums = new Float64Array(centroids.length);
    const bSums = new Float64Array(centroids.length);
    const wSums = new Float64Array(centroids.length);

    for (let i = 0; i < samples.length; i++) {
      const cIdx = assignments[i];
      const s = samples[i];
      lSums[cIdx] += s.l * s.weight;
      aSums[cIdx] += s.a * s.weight;
      bSums[cIdx] += s.b * s.weight;
      wSums[cIdx] += s.weight;
    }

    for (let cIdx = 0; cIdx < centroids.length; cIdx++) {
      if (wSums[cIdx] > 0) {
        centroids[cIdx] = {
          l: lSums[cIdx] / wSums[cIdx],
          a: aSums[cIdx] / wSums[cIdx],
          b: bSums[cIdx] / wSums[cIdx],
        };
      }
    }
    if (!changed) break;
  }

  const clusterWeights = new Float64Array(centroids.length);
  let grandWeight = 0;
  for (let i = 0; i < samples.length; i++) {
    clusterWeights[assignments[i]] += samples[i].weight;
    grandWeight += samples[i].weight;
  }

  const ranked = centroids
    .map((c, idx) => {
      const safe = clampChroma(
        { mode: 'oklab', l: c.l, a: c.a, b: c.b },
        'oklch',
        'rgb'
      );
      const hex = (formatHex(clampRgb(safe)) ?? '#808080').toUpperCase();
      return {
        hex,
        weight: grandWeight > 0 ? clusterWeights[idx] / grandWeight : 0,
      };
    })
    .filter((item) => item.weight > 0)
    .sort((x, y) => y.weight - x.weight);

  const unique: Array<{ hex: string; weight: number }> = [];
  for (const item of ranked) {
    const existing = unique.find((u) => u.hex === item.hex);
    if (existing) {
      existing.weight += item.weight;
    } else {
      unique.push({ ...item });
    }
  }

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

  const weightSum = unique.reduce((acc, item) => acc + item.weight, 0) || 1;
  return unique.slice(0, targetCount).map((item, idx) => ({
    id: `swatch-${idx + 1}`,
    hex: item.hex,
    weight: Number((item.weight / weightSum).toFixed(4)),
    label: `主色 ${idx + 1}`,
  }));
}

/** Milestone 3 保留版取色器：OKLab 空間 K-Means++（保留匯出以便單元測試與對照） */
export class OklchKMeansColorExtractor implements ColorExtractor {
  readonly name = 'oklch-kmeans-v2';

  async extract(
    image: HTMLImageElement | ImageBitmap,
    count: number = DEFAULT_SWATCH_COUNT,
    photoTransform: PhotoTransform = DEFAULT_PHOTO_TRANSFORM,
    carrier: CarrierGeometry = DEFAULT_CARRIER_GEOMETRY
  ): Promise<ExtractedSwatch[]> {
    const rgba = sampleImageToRgba(image, SAMPLE_MAX_DIMENSION, photoTransform, carrier);
    return extractSwatchesFromRgbaOklab(rgba, count);
  }
}

interface SaliencyCluster {
  l: number;
  a: number;
  b: number;
  c: number;
  h: number | undefined;
  pixelCount: number;
  centerWeightSum: number;
  borderCount: number;
  fgScore: number;
  atmoScore: number;
  hex: string;
}

function oklabDistance(
  p: { l: number; a: number; b: number },
  q: { l: number; a: number; b: number }
): number {
  const dl = p.l - q.l;
  const da = p.a - q.a;
  const db = p.b - q.b;
  return Math.hypot(dl, da, db);
}

function circularHueDiffDeg(h1: number | undefined, h2: number | undefined): number {
  if (h1 === undefined || h2 === undefined) return 180;
  const diff = Math.abs(h1 - h2) % 360;
  return diff > 180 ? 360 - diff : diff;
}

function oklabToHueDeg(a: number, b: number, chroma: number): number | undefined {
  if (chroma < 0.015) return undefined;
  const deg = (Math.atan2(b, a) * 180) / Math.PI;
  return deg < 0 ? deg + 360 : deg;
}

/** 評估常見人像膚色區間降權係數（非完全封殺，讓服裝／飾品／應援色優先浮現） */
function computeSkinToneFactor(
  l: number,
  c: number,
  h: number | undefined
): number {
  if (h === undefined) return 1;
  // 核心暖膚色區間（偏粉嫩／自然亞洲人像特寫）
  if (h >= 34 && h <= 65 && l >= 0.58 && l <= 0.88 && c >= 0.028 && c <= 0.105) {
    return 0.28;
  }
  // 邊緣光影膚色區間（偏冷粉／偏暖暗影）
  if (h >= 24 && h <= 74 && l >= 0.48 && l <= 0.92 && c >= 0.02 && c <= 0.125) {
    return 0.56;
  }
  return 1;
}

function isDistinctFromChosen(
  cand: SaliencyCluster,
  chosen: SaliencyCluster[],
  minLabDist: number,
  minHueDeg: number
): boolean {
  for (const prev of chosen) {
    if (oklabDistance(cand, prev) < minLabDist) {
      return false;
    }
    // 兩者皆為有彩色時，避免挑出同色相只差一點明度的相近色（除非明度拉開極大如深藍＋天空藍）
    if (cand.c >= 0.035 && prev.c >= 0.035) {
      const hDiff = circularHueDiffDeg(cand.h, prev.h);
      const lDiff = Math.abs(cand.l - prev.l);
      if (hDiff < minHueDeg && lDiff < 0.28) {
        return false;
      }
    }
  }
  return true;
}

/**
 * Milestone 8 升級版純函式：前景顯著性＋邊緣背景跳脫評分取色（saliency-fg-oklab-v3）。
 * 結合：
 * 1) 過量化緊緻 OKLab 分群（避免大背景吞併小面積鮮明應援色）
 * 2) 上／左／右三邊背景指紋扣除（與背景色反差愈大、愈位於畫面中央的前景亮色愈高分）
 * 3) 人像膚色與極端純白／純黑適度降權
 * 4) 3 格角色分工（焦點主色／前景跳色／氛圍底色）＋ 漸進色差與色相角去重（防 3 色過近）
 */
export function extractSwatchesFromRgbaSaliency(
  pixels: Uint8ClampedArray,
  width: number,
  height: number,
  count: number = DEFAULT_SWATCH_COUNT
): ExtractedSwatch[] {
  const targetCount = Math.max(1, Math.min(6, Math.floor(count)));
  const safeW = Math.max(1, Math.floor(width));
  const safeH = Math.max(1, Math.floor(height));

  if (pixels.length < safeW * safeH * 4) {
    return extractSwatchesFromRgbaOklab(pixels, targetCount);
  }

  // Step 1：掃描像素，同時建立「上／左／右三邊背景指紋」與「中心高斯顯著性加權之 5-bit 細色桶」
  const borderMarginX = Math.max(1, Math.round(safeW * 0.12));
  const borderMarginTop = Math.max(1, Math.round(safeH * 0.12));
  const borderMaxY = Math.round(safeH * 0.85); // 避開常見偶像肩膀／服裝延伸之底部邊緣

  const borderBuckets = new Map<
    number,
    { rSum: number; gSum: number; bSum: number; count: number }
  >();
  const fineBuckets = new Map<
    number,
    {
      rSum: number;
      gSum: number;
      bSum: number;
      pixelCount: number;
      centerWeightSum: number;
      borderCount: number;
    }
  >();

  let totalOpaque = 0;
  let totalBorderPixels = 0;

  for (let y = 0; y < safeH; y++) {
    const ny = (y + 0.5) / safeH;
    const dy = (ny - 0.48) / 0.39;

    for (let x = 0; x < safeW; x++) {
      const idx = (y * safeW + x) * 4;
      if (pixels[idx + 3] < 128) continue;

      const r = pixels[idx];
      const g = pixels[idx + 1];
      const b = pixels[idx + 2];
      totalOpaque += 1;

      const nx = (x + 0.5) / safeW;
      const dx = (nx - 0.5) / 0.37;
      // 畫面中央主角區（約 65% 安全區）獲得較高顯著性權重，四周邊緣較低
      const centerWeight = 0.4 + 0.9 * Math.exp(-0.5 * (dx * dx + dy * dy));

      const isBgBorder =
        y < borderMarginTop ||
        (y < borderMaxY && (x < borderMarginX || x >= safeW - borderMarginX));

      if (isBgBorder) {
        totalBorderPixels += 1;
        const bKey = ((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4);
        const be = borderBuckets.get(bKey);
        if (be) {
          be.rSum += r;
          be.gSum += g;
          be.bSum += b;
          be.count += 1;
        } else {
          borderBuckets.set(bKey, { rSum: r, gSum: g, bSum: b, count: 1 });
        }
      }

      const key = ((r >> 3) << 10) | ((g >> 3) << 5) | (b >> 3);
      const fe = fineBuckets.get(key);
      if (fe) {
        fe.rSum += r;
        fe.gSum += g;
        fe.bSum += b;
        fe.pixelCount += 1;
        fe.centerWeightSum += centerWeight;
        if (isBgBorder) fe.borderCount += 1;
      } else {
        fineBuckets.set(key, {
          rSum: r,
          gSum: g,
          bSum: b,
          pixelCount: 1,
          centerWeightSum: centerWeight,
          borderCount: isBgBorder ? 1 : 0,
        });
      }
    }
  }

  if (totalOpaque === 0 || fineBuckets.size === 0) {
    return extractSwatchesFromRgba(pixels, targetCount);
  }

  // Step 2：整理最多 2 個主導背景指紋色（各自需佔邊緣像素至少 14%）
  const bgAnchors: Array<{ l: number; a: number; b: number }> = [];
  if (totalBorderPixels > 0) {
    const sortedBorders = Array.from(borderBuckets.values()).sort(
      (u, v) => v.count - u.count
    );
    for (const bb of sortedBorders) {
      if (bgAnchors.length >= 2) break;
      if (bb.count / totalBorderPixels < 0.14 && bgAnchors.length > 0) break;
      const lab = toOklab({
        mode: 'rgb',
        r: bb.rSum / bb.count / 255,
        g: bb.gSum / bb.count / 255,
        b: bb.bSum / bb.count / 255,
      });
      const candidate = { l: lab?.l ?? 0.5, a: lab?.a ?? 0, b: lab?.b ?? 0 };
      if (bgAnchors.every((a) => oklabDistance(a, candidate) >= 0.08)) {
        bgAnchors.push(candidate);
      }
    }
  }

  // Step 3：過量化緊緻合併（保留小面積跳色為獨立色群，同時平滑合併漸層背景牆）
  const minNoisePixels =
    fineBuckets.size > 12 ? Math.max(2, Math.floor(totalOpaque * 0.0012)) : 1;

  const rawBuckets = Array.from(fineBuckets.values())
    .filter((b) => b.pixelCount >= minNoisePixels)
    .map((b) => {
      const r = b.rSum / b.pixelCount / 255;
      const g = b.gSum / b.pixelCount / 255;
      const bl = b.bSum / b.pixelCount / 255;
      const lab = toOklab({ mode: 'rgb', r, g, b: bl });
      const l = lab?.l ?? 0.5;
      const a = lab?.a ?? 0;
      const bCh = lab?.b ?? 0;
      const c = Math.hypot(a, bCh);
      return {
        l,
        a,
        b: bCh,
        c,
        pixelCount: b.pixelCount,
        centerWeightSum: b.centerWeightSum,
        borderCount: b.borderCount,
      };
    });

  // 優先讓高彩且具足夠像素的細色作為群核心，防止鄰近低彩背景把它吸走
  rawBuckets.sort(
    (u, v) => v.pixelCount * (1 + v.c * 6) - u.pixelCount * (1 + u.c * 6)
  );

  const MERGE_RADIUS_OKLAB = 0.052;
  const merged: Array<{
    lSum: number;
    aSum: number;
    bSum: number;
    l: number;
    a: number;
    b: number;
    pixelCount: number;
    centerWeightSum: number;
    borderCount: number;
  }> = [];

  for (const rb of rawBuckets) {
    let targetCluster: (typeof merged)[number] | null = null;
    let bestDist = MERGE_RADIUS_OKLAB;

    for (const cl of merged) {
      const d = oklabDistance(rb, cl);
      if (d < bestDist) {
        bestDist = d;
        targetCluster = cl;
      }
    }

    if (targetCluster) {
      targetCluster.lSum += rb.l * rb.pixelCount;
      targetCluster.aSum += rb.a * rb.pixelCount;
      targetCluster.bSum += rb.b * rb.pixelCount;
      targetCluster.pixelCount += rb.pixelCount;
      targetCluster.centerWeightSum += rb.centerWeightSum;
      targetCluster.borderCount += rb.borderCount;
      targetCluster.l = targetCluster.lSum / targetCluster.pixelCount;
      targetCluster.a = targetCluster.aSum / targetCluster.pixelCount;
      targetCluster.b = targetCluster.bSum / targetCluster.pixelCount;
    } else if (merged.length < 64) {
      merged.push({
        lSum: rb.l * rb.pixelCount,
        aSum: rb.a * rb.pixelCount,
        bSum: rb.b * rb.pixelCount,
        l: rb.l,
        a: rb.a,
        b: rb.b,
        pixelCount: rb.pixelCount,
        centerWeightSum: rb.centerWeightSum,
        borderCount: rb.borderCount,
      });
    }
  }

  // Step 4：計算每群的「前景跳色分數 (fgScore)」與「畫面氛圍底色分數 (atmoScore)」
  const clusters: SaliencyCluster[] = merged.map((cl) => {
    const c = Math.hypot(cl.a, cl.b);
    const h = oklabToHueDeg(cl.a, cl.b, c);
    const areaRatio = cl.pixelCount / totalOpaque;
    const avgCenter = cl.centerWeightSum / Math.max(1, cl.pixelCount);
    const borderFraction = cl.borderCount / Math.max(1, cl.pixelCount);

    let minBgDist = 0.24;
    if (bgAnchors.length > 0) {
      minBgDist = Number.POSITIVE_INFINITY;
      for (const bg of bgAnchors) {
        const d = oklabDistance(cl, bg);
        if (d < minBgDist) minBgDist = d;
      }
    }

    // 與邊緣背景愈跳脫（minBgDist 愈大）分數倍增；與背景幾乎相同則大幅壓低
    const bgJumpFactor = 0.22 + 1.7 * Math.min(1, minBgDist / 0.22);
    const skinFactor = computeSkinToneFactor(cl.l, c, h);
    const isExtremeNeutral = c < 0.024 && (cl.l > 0.9 || cl.l < 0.12);
    const neutralFactor = isExtremeNeutral ? 0.2 : c < 0.03 ? 0.38 : 1;

    // 彩度高次加權 + 面積次線性縮放（使佔比 4%~8% 的鮮明前景應援色能勝過 60% 灰白牆）
    const chromaBoost = 0.16 + Math.pow(Math.min(c / 0.14, 1.45), 1.35) * 2.6;
    const areaFactor = Math.pow(Math.max(areaRatio, 0.002), 0.42);

    const fgScore =
      areaFactor *
      chromaBoost *
      bgJumpFactor *
      avgCenter *
      (1 - 0.52 * borderFraction) *
      skinFactor *
      neutralFactor;

    const atmoScore =
      Math.pow(Math.max(areaRatio, 0.002), 0.72) *
      (0.62 + Math.min(c * 3.0, 0.9)) *
      (isExtremeNeutral ? 0.52 : 1) *
      (skinFactor < 0.5 ? 0.58 : 1);

    const safe = clampChroma(
      { mode: 'oklab', l: cl.l, a: cl.a, b: cl.b },
      'oklch',
      'rgb'
    );
    const hex = (formatHex(clampRgb(safe)) ?? '#808080').toUpperCase();

    return {
      l: cl.l,
      a: cl.a,
      b: cl.b,
      c,
      h,
      pixelCount: cl.pixelCount,
      centerWeightSum: cl.centerWeightSum,
      borderCount: cl.borderCount,
      fgScore,
      atmoScore,
      hex,
    };
  });

  // Step 5：角色分工選色 ＋ Material You 式漸進色差／色相角去重
  const byFg = [...clusters].sort((u, v) => v.fgScore - u.fgScore);
  const byAtmo = [...clusters].sort((u, v) => v.atmoScore - u.atmoScore);

  const chosen: SaliencyCluster[] = [];
  const chosenRoles: string[] = [];

  const distinctLadder: ReadonlyArray<readonly [number, number]> = [
    [0.18, 52],
    [0.145, 38],
    [0.115, 26],
    [0.08, 16],
    [0.045, 8],
  ];

  const pickNextDistinct = (
    pool: SaliencyCluster[],
    roleLabel: string
  ): boolean => {
    for (const [minLab, minHue] of distinctLadder) {
      const found = pool.find(
        (cand) =>
          !chosen.some((prev) => prev.hex === cand.hex) &&
          isDistinctFromChosen(cand, chosen, minLab, minHue)
      );
      if (found) {
        chosen.push(found);
        chosenRoles.push(roleLabel);
        return true;
      }
    }
    return false;
  };

  // 第 1 格：前景焦點應援主色（最跳脫、最具辨識度）
  if (byFg.length > 0) {
    chosen.push(byFg[0]);
    chosenRoles.push('焦點主色');
  }

  // 第 2 格：互異前景次跳色（強制與第 1 格拉開色相／ΔE 距離）
  if (targetCount >= 2) {
    pickNextDistinct(byFg, '前景跳色');
  }

  // 第 3 格：畫面氛圍底色／深淺平衡色（保留大面積氛圍調性供融合系配色使用）
  if (targetCount >= 3) {
    if (!pickNextDistinct(byAtmo, '氛圍底色')) {
      pickNextDistinct(byFg, '點綴副色');
    }
  }

  // 若需求超過 3 格，繼續從前景池補齊互異色
  while (chosen.length < targetCount) {
    if (!pickNextDistinct(byFg, `延伸色 ${chosen.length + 1}`)) break;
  }

  // 組裝結果（若原圖為純單色不足 targetCount，平滑補足微妙明暗變奏）
  const entries = chosen.map((cl, idx) => ({
    hex: cl.hex,
    weight: Math.max(0.02, cl.pixelCount / totalOpaque),
    label: chosenRoles[idx] ?? `主色 ${idx + 1}`,
  }));

  while (entries.length < targetCount && entries.length > 0) {
    const baseRgb = hexToRgb(entries[0].hex)!;
    const step = entries.length === 1 ? 42 : -42;
    const derivedHex = rgbToHex(baseRgb.r + step, baseRgb.g + step, baseRgb.b + step);
    const altHex = rgbToHex(
      baseRgb.r - step * 1.4,
      baseRgb.g - step * 1.4,
      baseRgb.b - step * 1.4
    );
    const nextHex = entries.some((e) => e.hex === derivedHex) ? altHex : derivedHex;
    entries.push({
      hex: nextHex,
      weight: 0.05,
      label: entries.length === 1 ? '淺階延伸' : '深階延伸',
    });
  }

  const weightSum = entries.reduce((sum, e) => sum + e.weight, 0) || 1;
  return entries.slice(0, targetCount).map((entry, idx) => ({
    id: `swatch-${idx + 1}`,
    hex: entry.hex,
    weight: Number((entry.weight / weightSum).toFixed(4)),
    label: entry.label,
  }));
}

/** Milestone 8 預設取色器：前景顯著性＋三邊背景扣除＋色相差去重（解決大背景吞併前景應援色問題） */
export class SaliencyForegroundColorExtractor implements ColorExtractor {
  readonly name = 'saliency-fg-oklab-v3';

  async extract(
    image: HTMLImageElement | ImageBitmap,
    count: number = DEFAULT_SWATCH_COUNT,
    photoTransform: PhotoTransform = DEFAULT_PHOTO_TRANSFORM,
    carrier: CarrierGeometry = DEFAULT_CARRIER_GEOMETRY
  ): Promise<ExtractedSwatch[]> {
    const { data, width, height } = sampleImageToRgbaGrid(
      image,
      SAMPLE_MAX_DIMENSION,
      photoTransform,
      carrier
    );
    return extractSwatchesFromRgbaSaliency(data, width, height, count);
  }
}

export const defaultColorExtractor: ColorExtractor =
  new SaliencyForegroundColorExtractor();

/** 從本機 ObjectURL 或靜態路徑載入圖片並透過指定取色模組提取色票 */
export async function extractSwatchesFromUrl(
  imageUrl: string,
  extractor: ColorExtractor = defaultColorExtractor,
  count: number = DEFAULT_SWATCH_COUNT,
  photoTransform: PhotoTransform = DEFAULT_PHOTO_TRANSFORM,
  carrier: CarrierGeometry = DEFAULT_CARRIER_GEOMETRY
): Promise<ExtractedSwatch[]> {
  const img = await loadLocalImage(imageUrl);
  return extractor.extract(img, count, photoTransform, carrier);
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
