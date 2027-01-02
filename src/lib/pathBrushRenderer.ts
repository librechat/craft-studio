import {
  buildMangaTokens,
  MANGA_SHADOW_FILL,
  sanitizeHex,
} from '@/lib/mangaVectorStyle';
import { resolveRibbonSurface } from '@/lib/ribbonPatterns';
import type {
  CustomTextureRenderContext,
  DecorCurvePath,
  DecorItemInstance,
  PathBrushTypeId,
} from '@/types/canvas';

export const PATH_BRUSH_TYPE_IDS: readonly PathBrushTypeId[] = [
  'brush_pearl_chain',
  'brush_metal_chain',
  'brush_lace_trim',
  'brush_lace_double',
  'brush_ribbon_pleat',
  'brush_ribbon_flat',
  'sticker_washi_tape',
] as const;

export type PathBrushWidthPreset = 'thin' | 'medium' | 'thick';

/** 全 6 款兩點拉弧筆刷統一三段粗細規格（細 100% / 中 150% / 粗 200%） */
export const PATH_BRUSH_WIDTH_PRESETS: ReadonlyArray<{
  id: PathBrushWidthPreset;
  scale: number;
}> = [
  { id: 'thin', scale: 1 },
  { id: 'medium', scale: 1.5 },
  { id: 'thick', scale: 2 },
] as const;

/** 新繪製路徑筆刷之預設粗細（對應「中」150%） */
export const DEFAULT_PATH_BRUSH_SCALE = 1.5;

export function getPathBrushWidthPresets(
  _typeId?: PathBrushTypeId | string | null
): ReadonlyArray<{ id: PathBrushWidthPreset; scale: number }> {
  void _typeId;
  return PATH_BRUSH_WIDTH_PRESETS;
}

export function getDefaultPathBrushScale(
  _typeId?: PathBrushTypeId | string | null
): number {
  void _typeId;
  return DEFAULT_PATH_BRUSH_SCALE;
}

export function getPathBrushScaleForPreset(
  preset: PathBrushWidthPreset,
  _typeId?: PathBrushTypeId | string | null
): number {
  void _typeId;
  return (
    PATH_BRUSH_WIDTH_PRESETS.find((p) => p.id === preset)?.scale ??
    DEFAULT_PATH_BRUSH_SCALE
  );
}

export function getNearestPathBrushWidthPreset(
  scale: number,
  _typeId?: PathBrushTypeId | string | null
): PathBrushWidthPreset {
  void _typeId;
  if (scale <= 1.25) return 'thin';
  if (scale >= 1.75) return 'thick';
  return 'medium';
}

const PATH_BRUSH_SET = new Set<string>(PATH_BRUSH_TYPE_IDS);

export function isPathBrushType(typeId: string): typeId is PathBrushTypeId {
  return PATH_BRUSH_SET.has(typeId);
}

/** 判斷是否為「兩點直線連線專用」筆刷（不提供弧度拉點，如紙膠帶） */
export function isStraightPathBrush(typeId: string): boolean {
  return typeId === 'sticker_washi_tape';
}

/** 限制路徑筆刷粗細倍率（0.6..2.0，預設 1.5） */
export function clampPathBrushScale(scale: number): number {
  if (!Number.isFinite(scale)) return DEFAULT_PATH_BRUSH_SCALE;
  return Number(Math.max(0.6, Math.min(2, scale)).toFixed(2));
}

/** 供縮圖預覽與缺省相容渲染使用的預設優雅微弧路徑 */
export const DEFAULT_CURVE_PATH_BY_TYPE: Record<PathBrushTypeId, DecorCurvePath> = {
  brush_pearl_chain: { sx: -42, sy: -8, cx: 0, cy: 18, ex: 42, ey: -8 },
  brush_metal_chain: { sx: -42, sy: -8, cx: 0, cy: 18, ex: 42, ey: -8 },
  brush_lace_trim: { sx: -44, sy: -4, cx: 0, cy: 6, ex: 44, ey: -4 },
  brush_lace_double: { sx: -44, sy: 0, cx: 0, cy: -10, ex: 44, ey: 0 },
  brush_ribbon_pleat: { sx: -44, sy: 0, cx: 0, cy: -12, ex: 44, ey: 0 },
  brush_ribbon_flat: { sx: -44, sy: 0, cx: 0, cy: -14, ex: 44, ey: 0 },
  sticker_washi_tape: { sx: -48, sy: 0, cx: 0, cy: 0, ex: 48, ey: 0 },
};

export interface Point2D {
  x: number;
  y: number;
}

export interface WorldCurvePoints {
  start: Point2D;
  control: Point2D;
  end: Point2D;
  /** 實際落在二次貝茲曲線 t=0.5 處的弧線中點（供使用者直接拉動調整彎曲深度） */
  midpoint: Point2D;
}

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

function clampCoordOffset(n: number): number {
  if (!Number.isFinite(n)) return 0;
  return round1(Math.max(-420, Math.min(420, n)));
}

/** 安全驗證與標準化局部路徑偏移（供 URL 還原與本機暫存防呆） */
export function sanitizeDecorCurvePath(
  raw: Partial<DecorCurvePath> | null | undefined,
  typeId: PathBrushTypeId
): DecorCurvePath {
  const fallback = DEFAULT_CURVE_PATH_BY_TYPE[typeId];
  if (
    !raw ||
    typeof raw.sx !== 'number' ||
    typeof raw.sy !== 'number' ||
    typeof raw.cx !== 'number' ||
    typeof raw.cy !== 'number' ||
    typeof raw.ex !== 'number' ||
    typeof raw.ey !== 'number' ||
    !Number.isFinite(raw.sx) ||
    !Number.isFinite(raw.sy) ||
    !Number.isFinite(raw.cx) ||
    !Number.isFinite(raw.cy) ||
    !Number.isFinite(raw.ex) ||
    !Number.isFinite(raw.ey)
  ) {
    return { ...fallback };
  }
  const sx = clampCoordOffset(raw.sx);
  const sy = clampCoordOffset(raw.sy);
  const ex = clampCoordOffset(raw.ex);
  const ey = clampCoordOffset(raw.ey);
  const straight = isStraightPathBrush(typeId);
  const path: DecorCurvePath = {
    sx,
    sy,
    cx: straight ? round1((sx + ex) * 0.5) : clampCoordOffset(raw.cx),
    cy: straight ? round1((sy + ey) * 0.5) : clampCoordOffset(raw.cy),
    ex,
    ey,
  };
  const span = Math.hypot(path.ex - path.sx, path.ey - path.sy);
  if (span < 12) {
    return { ...fallback };
  }
  return path;
}

/** 取得配件當前的局部路徑（若未提供則套用該筆刷預設樣本曲線） */
export function resolveItemCurvePath(item: DecorItemInstance): DecorCurvePath {
  const typeId: PathBrushTypeId = isPathBrushType(item.typeId)
    ? item.typeId
    : 'brush_pearl_chain';
  return sanitizeDecorCurvePath(item.curvePath, typeId);
}

/** 由世界座標起點／控制點／終點計算歸一化的中心 (x, y) 與局部曲線偏移 */
export function buildLocalCurveFromWorldPoints(
  start: Point2D,
  control: Point2D,
  end: Point2D
): { x: number; y: number; curvePath: DecorCurvePath } {
  const x = round1((start.x + end.x) * 0.5);
  const y = round1((start.y + end.y) * 0.5);
  return {
    x,
    y,
    curvePath: {
      sx: clampCoordOffset(start.x - x),
      sy: clampCoordOffset(start.y - y),
      cx: clampCoordOffset(control.x - x),
      cy: clampCoordOffset(control.y - y),
      ex: clampCoordOffset(end.x - x),
      ey: clampCoordOffset(end.y - y),
    },
  };
}

/** 依筆刷類型由拖曳起終點產生自然初始控制點（鍊條類自動微下垂懸鏈感，蕾絲與緞帶初始平直好對齊） */
export function buildDefaultDragCurve(
  typeId: PathBrushTypeId,
  start: Point2D,
  end: Point2D
): { start: Point2D; control: Point2D; end: Point2D } {
  const midX = (start.x + end.x) * 0.5;
  const midY = (start.y + end.y) * 0.5;
  const dist = Math.hypot(end.x - start.x, end.y - start.y);
  const isChain =
    typeId === 'brush_pearl_chain' || typeId === 'brush_metal_chain';
  if (isChain) {
    // 實際曲線中點 B(0.5) 下垂量 sag = dist * 0.22（介於 8..46px），對應二次貝茲控制點需下移 2*sag
    const sag = Math.max(8, Math.min(46, dist * 0.22));
    return {
      start: { x: round1(start.x), y: round1(start.y) },
      control: { x: round1(midX), y: round1(midY + sag * 2) },
      end: { x: round1(end.x), y: round1(end.y) },
    };
  }
  return {
    start: { x: round1(start.x), y: round1(start.y) },
    control: { x: round1(midX), y: round1(midY) },
    end: { x: round1(end.x), y: round1(end.y) },
  };
}

/** 取得曲線物件於載體 viewBox 座標系中的起點、控制點、終點與線上中點 B(0.5) */
export function getWorldCurvePoints(item: DecorItemInstance): WorldCurvePoints {
  const p = resolveItemCurvePath(item);
  const start = { x: item.x + p.sx, y: item.y + p.sy };
  const control = { x: item.x + p.cx, y: item.y + p.cy };
  const end = { x: item.x + p.ex, y: item.y + p.ey };
  const midpoint = {
    x: 0.25 * start.x + 0.5 * control.x + 0.25 * end.x,
    y: 0.25 * start.y + 0.5 * control.y + 0.25 * end.y,
  };
  return { start, control, end, midpoint };
}

/** 反算讓二次貝茲曲線 t=0.5 精準通過使用者拖動點 midpoint 的控制點 */
export function computeControlPointForMidpoint(
  start: Point2D,
  midpoint: Point2D,
  end: Point2D
): Point2D {
  return {
    x: round1(2 * midpoint.x - 0.5 * (start.x + end.x)),
    y: round1(2 * midpoint.y - 0.5 * (start.y + end.y)),
  };
}

export interface CurveSamplePoint {
  x: number;
  y: number;
  tx: number;
  ty: number;
  nx: number;
  ny: number;
  angleDeg: number;
}

export interface SampledQuadraticCurve {
  totalLength: number;
  pointAtDistance: (distance: number) => CurveSamplePoint;
}

/** 建立二次貝茲曲線的等弧長採樣查找表（64 細分段，供珍珠／金屬環／蕾絲／緞帶與未來奶油擠花共用） */
export function sampleQuadraticCurve(
  path: DecorCurvePath,
  steps = 64
): SampledQuadraticCurve {
  const n = Math.max(8, steps);
  const cumLen = new Float64Array(n + 1);
  let prevX = path.sx;
  let prevY = path.sy;

  for (let i = 1; i <= n; i++) {
    const t = i / n;
    const mt = 1 - t;
    const x = mt * mt * path.sx + 2 * mt * t * path.cx + t * t * path.ex;
    const y = mt * mt * path.sy + 2 * mt * t * path.cy + t * t * path.ey;
    cumLen[i] = cumLen[i - 1] + Math.hypot(x - prevX, y - prevY);
    prevX = x;
    prevY = y;
  }

  const totalLength = cumLen[n];
  const chordDx = path.ex - path.sx;
  const chordDy = path.ey - path.sy;
  const chordLen = Math.hypot(chordDx, chordDy);
  const fallbackTx = chordLen > 1e-4 ? chordDx / chordLen : 1;
  const fallbackTy = chordLen > 1e-4 ? chordDy / chordLen : 0;

  const evalAtT = (t: number): CurveSamplePoint => {
    const clampedT = Math.max(0, Math.min(1, t));
    const mt = 1 - clampedT;
    const x =
      mt * mt * path.sx +
      2 * mt * clampedT * path.cx +
      clampedT * clampedT * path.ex;
    const y =
      mt * mt * path.sy +
      2 * mt * clampedT * path.cy +
      clampedT * clampedT * path.ey;
    const dtx = 2 * mt * (path.cx - path.sx) + 2 * clampedT * (path.ex - path.cx);
    const dty = 2 * mt * (path.cy - path.sy) + 2 * clampedT * (path.ey - path.cy);
    const mag = Math.hypot(dtx, dty);
    const tx = mag > 1e-4 ? dtx / mag : fallbackTx;
    const ty = mag > 1e-4 ? dty / mag : fallbackTy;
    const nx = -ty;
    const ny = tx;
    const angleDeg = (Math.atan2(ty, tx) * 180) / Math.PI;
    return { x, y, tx, ty, nx, ny, angleDeg };
  };

  const pointAtDistance = (distance: number): CurveSamplePoint => {
    if (totalLength <= 1e-4) return evalAtT(0);
    const clampedD = Math.max(0, Math.min(totalLength, distance));
    let lo = 0;
    let hi = n;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (cumLen[mid] < clampedD) {
        lo = mid + 1;
      } else {
        hi = mid;
      }
    }
    const idx = Math.max(1, lo);
    const segStart = cumLen[idx - 1];
    const segEnd = cumLen[idx];
    const segSpan = segEnd - segStart;
    const frac = segSpan > 1e-6 ? (clampedD - segStart) / segSpan : 0;
    const t = (idx - 1 + frac) / n;
    return evalAtT(t);
  };

  return { totalLength, pointAtDistance };
}

/** 計算單一路徑筆刷配件於 SVG 座標系中的實際弧長（px，供材料清單換算公分／碼數） */
export function computeDecorCurveLength(item: DecorItemInstance): number {
  if (!isPathBrushType(item.typeId)) return 0;
  return sampleQuadraticCurve(resolveItemCurvePath(item), 48).totalLength;
}

/** 建立旋轉橢圓封閉子路徑（供單邊鏤空蕾絲搭配 fill-rule="evenodd" 實作真實鏤空花孔） */
function buildRotatedEllipseSubpath(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  angleDeg: number
): string {
  const rad = (angleDeg * Math.PI) / 180;
  const c = Math.cos(rad);
  const s = Math.sin(rad);
  const p = (lx: number, ly: number) =>
    `${(cx + lx * c - ly * s).toFixed(1)} ${(cy + lx * s + ly * c).toFixed(1)}`;
  const k = 0.5523;
  return `M ${p(rx, 0)} C ${p(rx, ry * k)} ${p(rx * k, ry)} ${p(0, ry)} C ${p(-rx * k, ry)} ${p(-rx, ry * k)} ${p(-rx, 0)} C ${p(-rx, -ry * k)} ${p(-rx * k, -ry)} ${p(0, -ry)} C ${p(rx * k, -ry)} ${p(rx, -ry * k)} ${p(rx, 0)} Z`;
}

function buildHitPath(path: DecorCurvePath, width: number): string {
  return `<path d="M ${path.sx.toFixed(1)} ${path.sy.toFixed(1)} Q ${path.cx.toFixed(1)} ${path.cy.toFixed(1)} ${path.ex.toFixed(1)} ${path.ey.toFixed(1)}" fill="none" stroke="transparent" stroke-width="${width.toFixed(1)}" stroke-linecap="round"/>`;
}

// ============================================================================
// 6 款純向量兩點拉弧筆刷繪製器（支援無上色純白黑邊、花色與自訂材質、純 SVG 零 filter）
// ============================================================================

function renderPearlChainBrush(item: DecorItemInstance, shadowOnly: boolean): string {
  const path = resolveItemCurvePath(item);
  const s = clampPathBrushScale(item.scale);
  const t = buildMangaTokens(item.color, '#FFFFFF');
  const curve = sampleQuadraticCurve(path, 64);
  const r = 4.6 * s;
  const margin = 4.8 * s;
  const usable = Math.max(0, curve.totalLength - margin * 2);
  const count = Math.max(2, Math.round(usable / (9.8 * s)) + 1);

  const bezierD = `M ${path.sx.toFixed(1)} ${path.sy.toFixed(1)} Q ${path.cx.toFixed(1)} ${path.cy.toFixed(1)} ${path.ex.toFixed(1)} ${path.ey.toFixed(1)}`;

  if (shadowOnly) {
    const dots: string[] = [];
    for (let i = 0; i < count; i++) {
      const dist =
        count === 1
          ? curve.totalLength * 0.5
          : margin + (usable * i) / (count - 1);
      const pt = curve.pointAtDistance(dist);
      dots.push(
        `<circle cx="${pt.x.toFixed(1)}" cy="${pt.y.toFixed(1)}" r="${r.toFixed(1)}" fill="${MANGA_SHADOW_FILL}" fill-opacity="0.16"/>`
      );
    }
    return `<g transform="translate(1.8 2.6)">${dots.join('')}</g>`;
  }

  const pearls: string[] = [];
  for (let i = 0; i < count; i++) {
    const dist =
      count === 1
        ? curve.totalLength * 0.5
        : margin + (usable * i) / (count - 1);
    const pt = curve.pointAtDistance(dist);
    const shadeArc = !t.isUncoloredWhite
      ? `<path d="M ${(pt.x - r * 0.62).toFixed(1)} ${(pt.y + r * 0.3).toFixed(1)} A ${r.toFixed(1)} ${r.toFixed(1)} 0 0 0 ${(pt.x + r * 0.62).toFixed(1)} ${(pt.y + r * 0.3).toFixed(1)} A ${(r * 0.85).toFixed(1)} ${(r * 0.85).toFixed(1)} 0 0 1 ${(pt.x - r * 0.62).toFixed(1)} ${(pt.y + r * 0.3).toFixed(1)} Z" fill="${t.shade}" fill-opacity="${(t.shadeOpacity * 0.55).toFixed(2)}"/>`
      : '';
    pearls.push(`
      <circle cx="${pt.x.toFixed(1)}" cy="${pt.y.toFixed(1)}" r="${r.toFixed(1)}" fill="${t.fill}" stroke="${t.ink}" stroke-width="${Math.max(1.2, 1.35 * Math.sqrt(s)).toFixed(2)}"/>
      ${shadeArc}
      <circle cx="${(pt.x - r * 0.32).toFixed(1)}" cy="${(pt.y - r * 0.32).toFixed(1)}" r="${(r * 0.28).toFixed(1)}" fill="#FFFFFF"/>
    `);
  }

  const endRingR = (3.1 * s).toFixed(1);
  const endRingW = Math.max(1.4, 1.45 * Math.sqrt(s)).toFixed(2);
  return `
    ${buildHitPath(path, Math.max(22, 18 * s))}
    <path d="${bezierD}" fill="none" stroke="${t.ink}" stroke-width="${(2.1 * s).toFixed(2)}" stroke-linecap="round"/>
    <path d="${bezierD}" fill="none" stroke="${t.fill}" stroke-width="${(0.95 * s).toFixed(2)}" stroke-linecap="round"/>
    <circle cx="${path.sx.toFixed(1)}" cy="${path.sy.toFixed(1)}" r="${endRingR}" fill="none" stroke="${t.ink}" stroke-width="${endRingW}"/>
    <circle cx="${path.ex.toFixed(1)}" cy="${path.ey.toFixed(1)}" r="${endRingR}" fill="none" stroke="${t.ink}" stroke-width="${endRingW}"/>
    ${pearls.join('')}
  `;
}

function renderMetalChainBrush(item: DecorItemInstance, shadowOnly: boolean): string {
  const path = resolveItemCurvePath(item);
  const s = clampPathBrushScale(item.scale);
  const t = buildMangaTokens(item.color, '#FFFFFF');
  const curve = sampleQuadraticCurve(path, 64);

  const margin = 4.2 * s;
  const usable = Math.max(0, curve.totalLength - margin * 2);
  const step = 6.8 * s;
  const count = Math.max(3, Math.round(usable / step) + 1);
  const ovalRx = 4.6 * s;
  const ovalRy = 2.6 * s;
  const barW = 5.4 * s;
  const barH = 2.2 * s;

  if (shadowOnly) {
    const parts: string[] = [];
    for (let i = 0; i < count; i++) {
      const dist =
        count === 1
          ? curve.totalLength * 0.5
          : margin + (usable * i) / (count - 1);
      const pt = curve.pointAtDistance(dist);
      parts.push(
        `<ellipse cx="0" cy="0" rx="${ovalRx.toFixed(1)}" ry="${ovalRy.toFixed(1)}" transform="translate(${pt.x.toFixed(1)} ${pt.y.toFixed(1)}) rotate(${pt.angleDeg.toFixed(1)})" fill="none" stroke="${MANGA_SHADOW_FILL}" stroke-opacity="0.16" stroke-width="${(2.6 * s).toFixed(1)}"/>`
      );
    }
    return `<g transform="translate(1.8 2.5)">${parts.join('')}</g>`;
  }

  const ovals: string[] = [];
  const bars: string[] = [];
  const outerW = Math.max(2.9, 3.25 * s);
  const innerW = Math.max(1.4, 1.75 * s);

  for (let i = 0; i < count; i++) {
    const dist =
      count === 1
        ? curve.totalLength * 0.5
        : margin + (usable * i) / (count - 1);
    const pt = curve.pointAtDistance(dist);
    const tf = `translate(${pt.x.toFixed(1)} ${pt.y.toFixed(1)}) rotate(${pt.angleDeg.toFixed(1)})`;

    if (i % 2 === 0) {
      ovals.push(`
        <g transform="${tf}">
          <ellipse cx="0" cy="0" rx="${ovalRx.toFixed(1)}" ry="${ovalRy.toFixed(1)}" fill="none" stroke="${t.ink}" stroke-width="${outerW.toFixed(2)}"/>
          <ellipse cx="0" cy="0" rx="${ovalRx.toFixed(1)}" ry="${ovalRy.toFixed(1)}" fill="none" stroke="${t.fill}" stroke-width="${innerW.toFixed(2)}"/>
          ${
            !t.isUncoloredWhite
              ? `<path d="M ${(-ovalRx * 0.55).toFixed(1)} ${(-ovalRy * 0.85).toFixed(1)} Q 0 ${(-ovalRy * 1.15).toFixed(1)} ${(ovalRx * 0.45).toFixed(1)} ${(-ovalRy * 0.85).toFixed(1)}" fill="none" stroke="#FFFFFF" stroke-opacity="0.58" stroke-width="${(0.75 * s).toFixed(2)}" stroke-linecap="round"/>`
              : ''
          }
        </g>
      `);
    } else {
      bars.push(`
        <g transform="${tf}">
          <rect x="${(-barW * 0.5).toFixed(1)}" y="${(-barH * 0.5).toFixed(1)}" width="${barW.toFixed(1)}" height="${barH.toFixed(1)}" rx="${(barH * 0.5).toFixed(1)}" fill="${t.fill}" stroke="${t.ink}" stroke-width="${Math.max(1.05, 1.2 * Math.sqrt(s)).toFixed(2)}"/>
        </g>
      `);
    }
  }

  const endRingR = (3.0 * s).toFixed(1);
  const ringOuterW = Math.max(2.1, 2.3 * Math.sqrt(s)).toFixed(2);
  const ringInnerW = Math.max(1.05, 1.15 * Math.sqrt(s)).toFixed(2);
  return `
    ${buildHitPath(path, Math.max(22, 16 * s))}
    <circle cx="${path.sx.toFixed(1)}" cy="${path.sy.toFixed(1)}" r="${endRingR}" fill="none" stroke="${t.ink}" stroke-width="${ringOuterW}"/>
    <circle cx="${path.sx.toFixed(1)}" cy="${path.sy.toFixed(1)}" r="${endRingR}" fill="none" stroke="${t.fill}" stroke-width="${ringInnerW}"/>
    <circle cx="${path.ex.toFixed(1)}" cy="${path.ey.toFixed(1)}" r="${endRingR}" fill="none" stroke="${t.ink}" stroke-width="${ringOuterW}"/>
    <circle cx="${path.ex.toFixed(1)}" cy="${path.ey.toFixed(1)}" r="${endRingR}" fill="none" stroke="${t.fill}" stroke-width="${ringInnerW}"/>
    ${ovals.join('')}
    ${bars.join('')}
  `;
}

function renderLaceTrimBrush(item: DecorItemInstance, shadowOnly: boolean): string {
  const path = resolveItemCurvePath(item);
  const s = clampPathBrushScale(item.scale);
  const dir = item.flipX ? -1 : 1;
  const lt = buildMangaTokens(item.color, '#FFFFFF');
  const curve = sampleQuadraticCurve(path, 72);

  const bandW = 5.2 * s;
  const shoulderOff = bandW + 8.2 * s;
  const crestOff = bandW + 12.6 * s;
  const archCount = Math.max(2, Math.round(curve.totalLength / (23 * s)));
  const archLen = curve.totalLength / archCount;

  const offPt = (dist: number, normalOffset: number): [number, number] => {
    const pt = curve.pointAtDistance(dist);
    return [
      pt.x + pt.nx * normalOffset * dir,
      pt.y + pt.ny * normalOffset * dir,
    ];
  };
  const fmt = (pt: [number, number]) => `${pt[0].toFixed(1)} ${pt[1].toFixed(1)}`;

  // 1. 連續背面壓邊線（沿路徑從起點走到終點）
  const backSteps = Math.max(12, archCount * 4);
  const backPts: string[] = [];
  for (let i = 0; i <= backSteps; i++) {
    const d = (curve.totalLength * i) / backSteps;
    backPts.push(`${i === 0 ? 'M' : 'L'} ${fmt(offPt(d, 0))}`);
  }

  // 2. 連續相連波浪花瓣邊（從終點沿法向偏移走回起點，與新版內／外圈蕾絲完全統一畫風）
  const waveSegs: string[] = [`L ${fmt(offPt(curve.totalLength, bandW))}`];
  for (let i = archCount - 1; i >= 0; i--) {
    const dStart = (i + 1) * archLen;
    const dEnd = i * archLen;
    const at = (frac: number, off: number) =>
      fmt(offPt(dStart + (dEnd - dStart) * frac, off));
    waveSegs.push(
      `C ${at(0.09, bandW + 4.4 * s)} ${at(0.19, shoulderOff)} ${at(0.28, shoulderOff + 1.4 * s)}`,
      `C ${at(0.37, crestOff)} ${at(0.45, crestOff + 0.5 * s)} ${at(0.5, crestOff + 0.5 * s)}`,
      `C ${at(0.55, crestOff + 0.5 * s)} ${at(0.63, crestOff)} ${at(0.72, shoulderOff + 1.4 * s)}`,
      `C ${at(0.81, shoulderOff)} ${at(0.91, bandW + 4.4 * s)} ${at(1, bandW)}`
    );
  }
  const contourPath = `${backPts.join(' ')} ${waveSegs.join(' ')} Z`;

  // 3. 每朵花瓣內真實鏤空橢圓與兩側針點孔（fill-rule="evenodd"）
  const eyeletCutouts: string[] = [];
  const detailParts: string[] = [];
  const stitchOp = (lt.detailInkOpacity * 0.46).toFixed(2);
  const eyeletOp = (lt.detailInkOpacity * 0.68).toFixed(2);
  const sideOp = (lt.detailInkOpacity * 0.54).toFixed(2);

  for (let i = 0; i < archCount; i++) {
    const dMid = (i + 0.5) * archLen;
    const midPt = curve.pointAtDistance(dMid);
    const ovalCenter = offPt(dMid, bandW + 5.6 * s);
    const ovalRx = 3.0 * s;
    const ovalRy = 1.95 * s;
    eyeletCutouts.push(
      buildRotatedEllipseSubpath(ovalCenter[0], ovalCenter[1], ovalRx, ovalRy, midPt.angleDeg)
    );

    const sideOffset = archLen * 0.24;
    const side1 = offPt(dMid - sideOffset, bandW + 3.0 * s);
    const side2 = offPt(dMid + sideOffset, bandW + 3.0 * s);
    const sideR = 1.15 * s;
    eyeletCutouts.push(
      buildRotatedEllipseSubpath(side1[0], side1[1], sideR, sideR, 0),
      buildRotatedEllipseSubpath(side2[0], side2[1], sideR, sideR, 0)
    );

    const picot = offPt(dMid, crestOff + 0.6 * s);
    const stitchStart = offPt(dMid - archLen * 0.34, bandW + 1.1 * s);
    const stitchPeak = offPt(dMid, crestOff - 0.5 * s);
    const stitchEnd = offPt(dMid + archLen * 0.34, bandW + 1.1 * s);

    detailParts.push(`
      <path d="M ${fmt(stitchStart)} Q ${fmt(stitchPeak)} ${fmt(stitchEnd)}" fill="none" stroke="${lt.detailInk}" stroke-opacity="${stitchOp}" stroke-width="0.8" stroke-dasharray="2.2 1.8" stroke-linecap="round"/>
      <ellipse cx="${ovalCenter[0].toFixed(1)}" cy="${ovalCenter[1].toFixed(1)}" rx="${ovalRx.toFixed(1)}" ry="${ovalRy.toFixed(1)}" transform="rotate(${midPt.angleDeg.toFixed(1)} ${ovalCenter[0].toFixed(1)} ${ovalCenter[1].toFixed(1)})" fill="none" stroke="${lt.detailInk}" stroke-opacity="${eyeletOp}" stroke-width="0.82"/>
      <circle cx="${side1[0].toFixed(1)}" cy="${side1[1].toFixed(1)}" r="${sideR.toFixed(1)}" fill="none" stroke="${lt.detailInk}" stroke-opacity="${sideOp}" stroke-width="0.72"/>
      <circle cx="${side2[0].toFixed(1)}" cy="${side2[1].toFixed(1)}" r="${sideR.toFixed(1)}" fill="none" stroke="${lt.detailInk}" stroke-opacity="${sideOp}" stroke-width="0.72"/>
      <circle cx="${picot[0].toFixed(1)}" cy="${picot[1].toFixed(1)}" r="${(1.15 * s).toFixed(1)}" fill="${lt.fill}" stroke="${lt.ink}" stroke-width="0.82"/>
    `);
  }

  const fullLacePath = `${contourPath} ${eyeletCutouts.join(' ')}`;

  if (shadowOnly) {
    return `
      <g transform="translate(1.6 2.4)">
        <path d="${fullLacePath}" fill="${MANGA_SHADOW_FILL}" fill-opacity="0.14" fill-rule="evenodd"/>
      </g>
    `;
  }

  // 平帶中央微縫虛線
  const headingPts: string[] = [];
  for (let i = 0; i <= backSteps; i++) {
    const d = (curve.totalLength * i) / backSteps;
    headingPts.push(`${i === 0 ? 'M' : 'L'} ${fmt(offPt(d, bandW * 0.5))}`);
  }

  return `
    ${buildHitPath(path, Math.max(24, 22 * s))}
    <path d="${fullLacePath}" fill="${lt.fill}" fill-rule="evenodd" stroke="none"/>
    <path d="${contourPath}" fill="none" stroke="${lt.ink}" stroke-width="1.35" stroke-linejoin="round"/>
    <path d="${headingPts.join(' ')}" fill="none" stroke="${lt.detailInk}" stroke-opacity="${(lt.detailInkOpacity * 0.48).toFixed(2)}" stroke-width="0.8" stroke-dasharray="3.2 2.4" stroke-linecap="round"/>
    ${detailParts.join('')}
  `;
}

function renderDoubleLaceBrush(item: DecorItemInstance, shadowOnly: boolean): string {
  const path = resolveItemCurvePath(item);
  const s = clampPathBrushScale(item.scale);
  const lt = buildMangaTokens(item.color, '#FFFFFF');
  const curve = sampleQuadraticCurve(path, 72);

  /**
   * 參考實體日系「両山綿レース／トーションレース（雙邊棉質鏤空蕾絲帶）」構造：
   * - 中央為連續編織平帶（附兩道細緻平行車縫邊線與中央長橢圓／菱點鏤空花眼）
   * - 兩側對稱展開三波小花瓣波浪（側小瓣＋中主花瓣＋側小瓣），告別單一大圓球堆疊的生硬感
   * - 輪廓貼合自然、不漂浮多餘圓點，在 細(100%) / 中(135%) / 粗(180%) 下皆維持輕盈蕾絲質感
   */
  const halfBand = 3.5 * s;
  const sideLobeOff = halfBand + 2.4 * s;
  const sideDipOff = halfBand + 1.45 * s;
  const crestOff = halfBand + 4.35 * s;
  const archCount = Math.max(3, Math.round(curve.totalLength / (18.5 * s)));
  const archLen = curve.totalLength / archCount;

  const offPt = (dist: number, signedOffset: number): [number, number] => {
    const pt = curve.pointAtDistance(dist);
    return [pt.x + pt.nx * signedOffset, pt.y + pt.ny * signedOffset];
  };
  const fmt = (pt: [number, number]) => `${pt[0].toFixed(1)} ${pt[1].toFixed(1)}`;

  // 單節三波優雅花瓣曲線（與外框大蕾絲一致的側小瓣＋主花瓣節奏，線條流暢自然）
  const pushTripleScallop = (
    segs: string[],
    dStart: number,
    dEnd: number,
    sign: 1 | -1
  ) => {
    const at = (frac: number, off: number) =>
      fmt(offPt(dStart + (dEnd - dStart) * frac, off * sign));
    // 左側小波瓣（0 -> 0.30）
    segs.push(
      `C ${at(0.05, halfBand + 1.6 * s)} ${at(0.11, sideLobeOff + 0.35 * s)} ${at(0.18, sideLobeOff)}`,
      `C ${at(0.23, sideLobeOff - 0.1 * s)} ${at(0.27, sideDipOff + 0.25 * s)} ${at(0.30, sideDipOff)}`
    );
    // 中央圓潤花瓣主峰（0.30 -> 0.70）
    segs.push(
      `C ${at(0.35, crestOff - 0.45 * s)} ${at(0.42, crestOff + 0.2 * s)} ${at(0.50, crestOff + 0.2 * s)}`,
      `C ${at(0.58, crestOff + 0.2 * s)} ${at(0.65, crestOff - 0.45 * s)} ${at(0.70, sideDipOff)}`
    );
    // 右側小波瓣（0.70 -> 1.0）
    segs.push(
      `C ${at(0.73, sideDipOff + 0.25 * s)} ${at(0.77, sideLobeOff - 0.1 * s)} ${at(0.82, sideLobeOff)}`,
      `C ${at(0.89, sideLobeOff + 0.35 * s)} ${at(0.95, halfBand + 1.6 * s)} ${at(1.0, halfBand)}`
    );
  };

  // 雙側連續對稱三波花瓣外輪廓（+1 側順行，-1 側逆行封閉成單一完整蕾絲織帶）
  const waveSegs: string[] = [`M ${fmt(offPt(0, halfBand))}`];
  for (let i = 0; i < archCount; i++) {
    pushTripleScallop(waveSegs, i * archLen, (i + 1) * archLen, 1);
  }
  waveSegs.push(`L ${fmt(offPt(curve.totalLength, -halfBand))}`);
  for (let i = archCount - 1; i >= 0; i--) {
    pushTripleScallop(waveSegs, (i + 1) * archLen, i * archLen, -1);
  }
  const contourPath = `${waveSegs.join(' ')} Z`;

  const eyeletCutouts: string[] = [];
  const detailParts: string[] = [];
  const seamOp = (lt.detailInkOpacity * 0.42).toFixed(2);
  const eyeletOp = (lt.detailInkOpacity * 0.58).toFixed(2);
  const archLineOp = (lt.detailInkOpacity * 0.32).toFixed(2);

  for (let i = 0; i < archCount; i++) {
    const dMid = (i + 0.5) * archLen;
    const midPt = curve.pointAtDistance(dMid);

    // 1. 中央編織帶長橢圓透空孔（像はしご／トーションレース的工整透空穿孔）
    const centerRx = 2.4 * s;
    const centerRy = 1.2 * s;
    const cPt = offPt(dMid, 0);
    eyeletCutouts.push(
      buildRotatedEllipseSubpath(cPt[0], cPt[1], centerRx, centerRy, midPt.angleDeg)
    );
    detailParts.push(
      `<ellipse cx="${cPt[0].toFixed(1)}" cy="${cPt[1].toFixed(1)}" rx="${centerRx.toFixed(1)}" ry="${centerRy.toFixed(1)}" transform="rotate(${midPt.angleDeg.toFixed(1)} ${cPt[0].toFixed(1)} ${cPt[1].toFixed(1)})" fill="none" stroke="${lt.detailInk}" stroke-opacity="${eyeletOp}" stroke-width="0.68"/>`
    );

    // 兩節交界處中央小針孔（串起細膩連續織紋節奏）
    if (i < archCount - 1) {
      const dJoin = (i + 1) * archLen;
      const joinPt = offPt(dJoin, 0);
      const joinR = 0.78 * s;
      eyeletCutouts.push(buildRotatedEllipseSubpath(joinPt[0], joinPt[1], joinR, joinR, 0));
      detailParts.push(
        `<circle cx="${joinPt[0].toFixed(1)}" cy="${joinPt[1].toFixed(1)}" r="${joinR.toFixed(1)}" fill="none" stroke="${lt.detailInk}" stroke-opacity="${seamOp}" stroke-width="0.6"/>`
      );
    }

    // 2. 兩側花瓣主峰內單顆精緻橢圓透空花眼 ＋ 柔細刺繡弧線
    const lobeRx = 1.5 * s;
    const lobeRy = 0.95 * s;
    for (const dir of [1, -1] as const) {
      const lobePt = offPt(dMid, (halfBand + 1.95 * s) * dir);
      eyeletCutouts.push(
        buildRotatedEllipseSubpath(lobePt[0], lobePt[1], lobeRx, lobeRy, midPt.angleDeg)
      );
      const arcL = offPt(dMid - archLen * 0.22, (halfBand + 0.45 * s) * dir);
      const arcPeak = offPt(dMid, (crestOff - 0.55 * s) * dir);
      const arcR = offPt(dMid + archLen * 0.22, (halfBand + 0.45 * s) * dir);
      detailParts.push(`
        <path d="M ${fmt(arcL)} Q ${fmt(arcPeak)} ${fmt(arcR)}" fill="none" stroke="${lt.detailInk}" stroke-opacity="${archLineOp}" stroke-width="0.62" stroke-linecap="round"/>
        <ellipse cx="${lobePt[0].toFixed(1)}" cy="${lobePt[1].toFixed(1)}" rx="${lobeRx.toFixed(1)}" ry="${lobeRy.toFixed(1)}" transform="rotate(${midPt.angleDeg.toFixed(1)} ${lobePt[0].toFixed(1)} ${lobePt[1].toFixed(1)})" fill="none" stroke="${lt.detailInk}" stroke-opacity="${eyeletOp}" stroke-width="0.65"/>
      `);
    }
  }

  const fullLacePath = `${contourPath} ${eyeletCutouts.join(' ')}`;

  if (shadowOnly) {
    return `
      <g transform="translate(1.5 2.2)">
        <path d="${fullLacePath}" fill="${MANGA_SHADOW_FILL}" fill-opacity="0.14" fill-rule="evenodd"/>
      </g>
    `;
  }

  // 中央編織平帶上下兩道細緻連續車縫邊線（清楚區隔中央帶與雙側花邊）
  const railSteps = Math.max(14, archCount * 4);
  const topRail: string[] = [];
  const botRail: string[] = [];
  const seamOff = halfBand - 0.55 * s;
  for (let i = 0; i <= railSteps; i++) {
    const d = (curve.totalLength * i) / railSteps;
    const cmd = i === 0 ? 'M' : 'L';
    topRail.push(`${cmd} ${fmt(offPt(d, seamOff))}`);
    botRail.push(`${cmd} ${fmt(offPt(d, -seamOff))}`);
  }

  return `
    ${buildHitPath(path, Math.max(24, crestOff * 2.1))}
    <path d="${fullLacePath}" fill="${lt.fill}" fill-rule="evenodd" stroke="none"/>
    <path d="${contourPath}" fill="none" stroke="${lt.ink}" stroke-width="1.18" stroke-linejoin="round"/>
    <path d="${topRail.join(' ')}" fill="none" stroke="${lt.detailInk}" stroke-opacity="${seamOp}" stroke-width="0.72" stroke-linecap="round"/>
    <path d="${botRail.join(' ')}" fill="none" stroke="${lt.detailInk}" stroke-opacity="${seamOp}" stroke-width="0.72" stroke-linecap="round"/>
    ${detailParts.join('')}
  `;
}

function renderPleatedRibbonBrush(
  item: DecorItemInstance,
  shadowOnly: boolean,
  options?: { customTexture?: CustomTextureRenderContext | null }
): string {
  const path = resolveItemCurvePath(item);
  const s = clampPathBrushScale(item.scale);
  const color = sanitizeHex(item.color, '#FFFFFF');
  const ot = buildMangaTokens(color);
  const surface = resolveRibbonSurface(`brush-${item.instanceId}`, color, item.pattern, {
    patternScale: 0.85,
    customTexture: options?.customTexture,
  });
  const curve = sampleQuadraticCurve(path, 64);

  const halfW = 10.8 * s;
  const margin = 6.2 * s;
  const usable = Math.max(0, curve.totalLength - margin * 2);
  const count = Math.max(3, Math.round(usable / (11.2 * s)) + 1);

  interface PleatSpec {
    pt: CurveSamplePoint;
    isRaised: boolean;
  }
  const pleats: PleatSpec[] = [];
  for (let i = 0; i < count; i++) {
    const dist =
      count === 1
        ? curve.totalLength * 0.5
        : margin + (usable * i) / (count - 1);
    pleats.push({
      pt: curve.pointAtDistance(dist),
      isRaised: i % 2 === 0,
    });
  }

  const buildPleatShape = (isRaised: boolean) => {
    const hw = isRaised ? halfW : halfW * 0.91;
    const hAlong = (isRaised ? 6.8 : 5.9) * s;
    const hIn = (isRaised ? 5.9 : 5.2) * s;
    return `M ${(-hAlong).toFixed(1)} ${(-hw).toFixed(1)} Q 0 ${(-hw - 1.2 * s).toFixed(1)} ${hAlong.toFixed(1)} ${(-hw).toFixed(1)} L ${hIn.toFixed(1)} 0 L ${hAlong.toFixed(1)} ${hw.toFixed(1)} Q 0 ${(hw + 1.2 * s).toFixed(1)} ${(-hAlong).toFixed(1)} ${hw.toFixed(1)} L ${(-hIn).toFixed(1)} 0 Z`;
  };

  if (shadowOnly) {
    const shadowParts = pleats.map(({ pt, isRaised }) => {
      const d = buildPleatShape(isRaised);
      return `<g transform="translate(${pt.x.toFixed(1)} ${pt.y.toFixed(1)}) rotate(${pt.angleDeg.toFixed(1)})"><path d="${d}" fill="${MANGA_SHADOW_FILL}" fill-opacity="${((isRaised ? 0.16 : 0.12) * surface.shadowFactor).toFixed(2)}"/></g>`;
    });
    return `<g transform="translate(1.8 2.6)">${shadowParts.join('')}</g>`;
  }

  const renderOrder = [
    ...pleats.filter((p) => !p.isRaised),
    ...pleats.filter((p) => p.isRaised),
  ];

  const flapParts = renderOrder.map(({ pt, isRaised }) => {
    const d = buildPleatShape(isRaised);
    const hw = isRaised ? halfW : halfW * 0.91;
    const fillVal =
      isRaised || ot.isUncoloredWhite ? surface.fill : surface.recessedFill;
    const fillOp =
      isRaised || ot.isUncoloredWhite
        ? surface.fillOpacity
        : surface.recessedOpacity;
    const crease = `<path d="M ${(-2.2 * s).toFixed(1)} ${(-hw + 2.2 * s).toFixed(1)} L ${(-1.8 * s).toFixed(1)} ${(hw - 2.2 * s).toFixed(1)} M ${(2.2 * s).toFixed(1)} ${(-hw + 2.2 * s).toFixed(1)} L ${(1.8 * s).toFixed(1)} ${(hw - 2.2 * s).toFixed(1)}" fill="none" stroke="${ot.detailInk}" stroke-opacity="${(ot.detailInkOpacity * 0.45).toFixed(2)}" stroke-width="0.82" stroke-linecap="round"/>`;
    const goldEdge = surface.hasGoldEdge
      ? `<path d="M ${(-5.2 * s).toFixed(1)} ${(-hw + 1.8 * s).toFixed(1)} L ${(5.2 * s).toFixed(1)} ${(-hw + 1.8 * s).toFixed(1)} M ${(-5.2 * s).toFixed(1)} ${(hw - 1.8 * s).toFixed(1)} L ${(5.2 * s).toFixed(1)} ${(hw - 1.8 * s).toFixed(1)}" fill="none" stroke="${surface.goldStroke}" stroke-width="1.8" stroke-linecap="round"/>`
      : '';
    return `
      <g transform="translate(${pt.x.toFixed(1)} ${pt.y.toFixed(1)}) rotate(${pt.angleDeg.toFixed(1)})">
        <path d="${d}" fill="${fillVal}" fill-opacity="${fillOp}" stroke="${ot.ink}" stroke-width="1.35" stroke-linejoin="round"/>
        ${crease}
        ${goldEdge}
      </g>
    `;
  });

  const bezierD = `M ${path.sx.toFixed(1)} ${path.sy.toFixed(1)} Q ${path.cx.toFixed(1)} ${path.cy.toFixed(1)} ${path.ex.toFixed(1)} ${path.ey.toFixed(1)}`;

  return `
    ${surface.defs}
    ${buildHitPath(path, Math.max(24, halfW * 2.2))}
    ${flapParts.join('')}
    <path d="${bezierD}" fill="none" stroke="${ot.detailInk}" stroke-opacity="${(ot.detailInkOpacity * 0.55).toFixed(2)}" stroke-width="0.9" stroke-dasharray="3.2 2.4" stroke-linecap="round"/>
  `;
}

function renderFlatRibbonBrush(
  item: DecorItemInstance,
  shadowOnly: boolean,
  options?: { customTexture?: CustomTextureRenderContext | null }
): string {
  const path = resolveItemCurvePath(item);
  const s = clampPathBrushScale(item.scale);
  const color = sanitizeHex(item.color, '#FFFFFF');
  const ot = buildMangaTokens(color);
  const surface = resolveRibbonSurface(`brush-${item.instanceId}`, color, item.pattern, {
    patternScale: 0.85,
    customTexture: options?.customTexture,
  });
  const curve = sampleQuadraticCurve(path, 64);

  const halfW = 7.4 * s;
  const steps = 28;
  const leftEdge: string[] = [];
  const rightEdge: string[] = [];
  const leftRail: string[] = [];
  const rightRail: string[] = [];
  const railOff = Math.max(1.5, halfW - 2.1 * s);

  for (let i = 0; i <= steps; i++) {
    const d = (curve.totalLength * i) / steps;
    const pt = curve.pointAtDistance(d);
    leftEdge.push(
      `${(pt.x + pt.nx * halfW).toFixed(1)} ${(pt.y + pt.ny * halfW).toFixed(1)}`
    );
    rightEdge.unshift(
      `${(pt.x - pt.nx * halfW).toFixed(1)} ${(pt.y - pt.ny * halfW).toFixed(1)}`
    );
    leftRail.push(
      `${i === 0 ? 'M' : 'L'} ${(pt.x + pt.nx * railOff).toFixed(1)} ${(pt.y + pt.ny * railOff).toFixed(1)}`
    );
    rightRail.push(
      `${i === 0 ? 'M' : 'L'} ${(pt.x - pt.nx * railOff).toFixed(1)} ${(pt.y - pt.ny * railOff).toFixed(1)}`
    );
  }

  const bandPoly = `M ${leftEdge.join(' L ')} L ${rightEdge.join(' L ')} Z`;

  if (shadowOnly) {
    return `
      <g transform="translate(1.8 2.6)">
        <path d="${bandPoly}" fill="${MANGA_SHADOW_FILL}" fill-opacity="${(0.16 * surface.shadowFactor).toFixed(2)}"/>
      </g>
    `;
  }

  const railMarkup = surface.hasGoldEdge
    ? `
      <path d="${leftRail.join(' ')}" fill="none" stroke="${surface.goldStroke}" stroke-width="2.1" stroke-linecap="round"/>
      <path d="${rightRail.join(' ')}" fill="none" stroke="${surface.goldStroke}" stroke-width="2.1" stroke-linecap="round"/>
    `
    : `
      <path d="${leftRail.join(' ')}" fill="none" stroke="${surface.hasCustomTexture ? '#18181B' : ot.detailInk}" stroke-opacity="${surface.hasCustomTexture ? '0.42' : (ot.detailInkOpacity * 0.5).toFixed(2)}" stroke-width="0.85" stroke-dasharray="3.8 2.6" stroke-linecap="round"/>
      <path d="${rightRail.join(' ')}" fill="none" stroke="${surface.hasCustomTexture ? '#18181B' : ot.detailInk}" stroke-opacity="${surface.hasCustomTexture ? '0.42' : (ot.detailInkOpacity * 0.5).toFixed(2)}" stroke-width="0.85" stroke-dasharray="3.8 2.6" stroke-linecap="round"/>
    `;

  return `
    ${surface.defs}
    ${buildHitPath(path, Math.max(22, halfW * 2.4))}
    <path d="${bandPoly}" fill="${surface.fill}" fill-opacity="${surface.fillOpacity}" stroke="${ot.ink}" stroke-width="1.45" stroke-linejoin="round"/>
    ${railMarkup}
  `;
}

function renderWashiTapeBrush(
  item: DecorItemInstance,
  shadowOnly: boolean,
  options?: { customTexture?: CustomTextureRenderContext | null }
): string {
  const path = resolveItemCurvePath(item);
  const s = clampPathBrushScale(item.scale);
  const color = sanitizeHex(item.color, '#FFFFFF');
  const ot = buildMangaTokens(color, '#FFFFFF');
  const surface = resolveRibbonSurface(`brush-${item.instanceId}`, color, item.pattern, {
    patternScale: 0.85,
    customTexture: options?.customTexture,
  });

  const dx = path.ex - path.sx;
  const dy = path.ey - path.sy;
  const rawLen = Math.hypot(dx, dy);
  const len = Math.max(24, rawLen);
  const halfLen = len * 0.5;
  const mx = (path.sx + path.ex) * 0.5;
  const my = (path.sy + path.ey) * 0.5;
  const angleDeg = (Math.atan2(dy, dx) * 180) / Math.PI;

  const halfW = 7.4 * s;
  const zigDepth = Math.min(3.4 * s, halfLen * 0.16);
  const rOut = halfLen;
  const rIn = halfLen - zigDepth;

  // 手撕鋸齒兩端之筆直和紙膠帶輪廓（左／右各 5 段手撕鋸齒）
  const tapeD = [
    `M ${(-rOut).toFixed(1)} ${(-halfW).toFixed(1)}`,
    `L ${rOut.toFixed(1)} ${(-halfW).toFixed(1)}`,
    `L ${rIn.toFixed(1)} ${(-halfW * 0.6).toFixed(1)}`,
    `L ${(rOut + zigDepth * 0.25).toFixed(1)} ${(-halfW * 0.2).toFixed(1)}`,
    `L ${rIn.toFixed(1)} ${(halfW * 0.22).toFixed(1)}`,
    `L ${(rOut + zigDepth * 0.15).toFixed(1)} ${(halfW * 0.64).toFixed(1)}`,
    `L ${(rOut - zigDepth * 0.45).toFixed(1)} ${halfW.toFixed(1)}`,
    `L ${(-rOut).toFixed(1)} ${halfW.toFixed(1)}`,
    `L ${(-rIn).toFixed(1)} ${(halfW * 0.6).toFixed(1)}`,
    `L ${(-rOut - zigDepth * 0.25).toFixed(1)} ${(halfW * 0.2).toFixed(1)}`,
    `L ${(-rIn).toFixed(1)} ${(-halfW * 0.22).toFixed(1)}`,
    `L ${(-rOut - zigDepth * 0.15).toFixed(1)} ${(-halfW * 0.64).toFixed(1)}`,
    'Z',
  ].join(' ');

  const tf = `translate(${mx.toFixed(1)} ${my.toFixed(1)}) rotate(${angleDeg.toFixed(1)})`;

  if (shadowOnly) {
    return `
      <g transform="translate(1.6 2.4)">
        <g transform="${tf}">
          <path d="${tapeD}" fill="${MANGA_SHADOW_FILL}" fill-opacity="${(0.13 * surface.shadowFactor).toFixed(2)}"/>
        </g>
      </g>
    `;
  }

  const isPlainSolid = !item.pattern || item.pattern === 'solid';
  const trimInset = Math.min(halfLen - 2, 6 * s);
  const trimY = halfW * 0.54;
  let accentLines = '';

  if (isPlainSolid && len > 28) {
    const dotStep = Math.max(13, 14.5 * s);
    const dotSpan = Math.max(0, len - 22 * s);
    const dotCount = Math.max(1, Math.floor(dotSpan / dotStep) + 1);
    const dotR = (1.75 * Math.sqrt(s)).toFixed(2);
    const dots: string[] = [];
    for (let i = 0; i < dotCount; i += 1) {
      const xPos =
        dotCount === 1
          ? 0
          : -dotSpan * 0.5 + (dotSpan * i) / (dotCount - 1);
      dots.push(
        `<circle cx="${xPos.toFixed(1)}" cy="0" r="${dotR}" fill="#FFFFFF" stroke="${ot.detailInk}" stroke-opacity="0.45" stroke-width="0.75"/>`
      );
    }
    accentLines = `
      <line x1="${(-trimInset).toFixed(1)}" y1="${(-trimY).toFixed(1)}" x2="${trimInset.toFixed(1)}" y2="${(-trimY).toFixed(1)}" stroke="${ot.detailInk}" stroke-opacity="${(ot.detailInkOpacity * 0.34).toFixed(2)}" stroke-width="0.85"/>
      <line x1="${(-trimInset).toFixed(1)}" y1="${trimY.toFixed(1)}" x2="${trimInset.toFixed(1)}" y2="${trimY.toFixed(1)}" stroke="${ot.detailInk}" stroke-opacity="${(ot.detailInkOpacity * 0.34).toFixed(2)}" stroke-width="0.85"/>
      ${dots.join('')}
    `;
  } else if (surface.hasGoldEdge) {
    accentLines = `
      <line x1="${(-trimInset).toFixed(1)}" y1="${(-trimY).toFixed(1)}" x2="${trimInset.toFixed(1)}" y2="${(-trimY).toFixed(1)}" stroke="${surface.goldStroke}" stroke-width="1.8" stroke-linecap="round"/>
      <line x1="${(-trimInset).toFixed(1)}" y1="${trimY.toFixed(1)}" x2="${trimInset.toFixed(1)}" y2="${trimY.toFixed(1)}" stroke="${surface.goldStroke}" stroke-width="1.8" stroke-linecap="round"/>
    `;
  }

  return `
    ${surface.defs}
    ${buildHitPath(path, Math.max(22, halfW * 2.4))}
    <g transform="${tf}">
      <path d="${tapeD}" fill="${surface.fill}" fill-opacity="${surface.fillOpacity}" stroke="${ot.ink}" stroke-width="1.45" stroke-linejoin="round"/>
      ${accentLines}
    </g>
  `;
}

export function renderPathBrushDecor(
  item: DecorItemInstance,
  options?: { customTexture?: CustomTextureRenderContext | null }
): string {
  switch (item.typeId) {
    case 'brush_pearl_chain':
      return renderPearlChainBrush(item, false);
    case 'brush_metal_chain':
      return renderMetalChainBrush(item, false);
    case 'brush_lace_trim':
      return renderLaceTrimBrush(item, false);
    case 'brush_lace_double':
      return renderDoubleLaceBrush(item, false);
    case 'brush_ribbon_pleat':
      return renderPleatedRibbonBrush(item, false, options);
    case 'brush_ribbon_flat':
      return renderFlatRibbonBrush(item, false, options);
    case 'sticker_washi_tape':
      return renderWashiTapeBrush(item, false, options);
    default:
      return '';
  }
}

export function renderPathBrushShadow(item: DecorItemInstance): string {
  switch (item.typeId) {
    case 'brush_pearl_chain':
      return renderPearlChainBrush(item, true);
    case 'brush_metal_chain':
      return renderMetalChainBrush(item, true);
    case 'brush_lace_trim':
      return renderLaceTrimBrush(item, true);
    case 'brush_lace_double':
      return renderDoubleLaceBrush(item, true);
    case 'brush_ribbon_pleat':
      return renderPleatedRibbonBrush(item, true);
    case 'brush_ribbon_flat':
      return renderFlatRibbonBrush(item, true);
    case 'sticker_washi_tape':
      return renderWashiTapeBrush(item, true);
    default:
      return '';
  }
}
