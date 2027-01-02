import { DEFAULT_CARRIER_GEOMETRY } from '@/lib/carrierGeometry';
import {
  buildMangaTokens,
  MANGA_SHADOW_FILL,
  sanitizeHex,
} from '@/lib/mangaVectorStyle';
import {
  normalizeRibbonBorderConfig,
  resolveRibbonSurface,
} from '@/lib/ribbonPatterns';
import type {
  BorderSegmentState,
  CarrierGeometry,
  CustomTextureRenderContext,
  RibbonBorderConfig,
  TemplateStyleId,
} from '@/types/canvas';

export interface RenderedBorderSegment {
  id: string;
  label: string;
  color: string;
  decorMarkup: string;
  shadowMarkup: string;
  /** 選取該邊框分區時的高亮輪廓標記（僅於互動 UI 顯示，匯出不含此層） */
  highlightMarkup: string;
}

/** 依載體邊長相對於 B8 基準（380×505）等比調整花瓣／褶皺／水鑽顆數（B8 結果與原常數 100% 相同） */
function scaleEdgeCount(baseCount: number, edgeLen: number, refEdgeLen: number): number {
  return Math.max(4, Math.round((edgeLen / refEdgeLen) * baseCount));
}

interface PerimeterSample {
  x: number;
  y: number;
  /** 切線方向角（度）：0° 朝右（頂邊）、90° 朝下（右邊）、180° 朝左（底邊）、270° 朝上（左邊）；局部座標 +Y 恆指向卡片中央 */
  angle: number;
  edge: 'top' | 'right' | 'bottom' | 'left';
  isCorner: boolean;
  index: number;
}

/** 沿載體外框四周等距採樣點位與邊緣切線方向（供蕾絲花邊、荷葉邊奶油擠花、細鑽爪鑲共用） */
function sampleOrientedPerimeter(
  W: number,
  H: number,
  insetX: number,
  insetY: number,
  topCount: number,
  sideCount: number
): PerimeterSample[] {
  const left = insetX;
  const right = W - insetX;
  const top = insetY;
  const bottom = H - insetY;
  const pts: PerimeterSample[] = [];
  let idx = 0;

  // 頂邊（左 -> 右，切線 0°，轉角點位朝 -45° 自然包覆左上角）
  for (let i = 0; i < topCount; i++) {
    const t = i / topCount;
    pts.push({
      x: left + (right - left) * t,
      y: top,
      angle: i === 0 ? -45 : 0,
      edge: 'top',
      isCorner: i === 0,
      index: idx++,
    });
  }
  // 右邊（上 -> 下，切線 90°，轉角點位朝 45° 自然包覆右上角）
  for (let i = 0; i < sideCount; i++) {
    const t = i / sideCount;
    pts.push({
      x: right,
      y: top + (bottom - top) * t,
      angle: i === 0 ? 45 : 90,
      edge: 'right',
      isCorner: i === 0,
      index: idx++,
    });
  }
  // 底邊（右 -> 左，切線 180°，轉角點位朝 135° 自然包覆右下角）
  for (let i = 0; i < topCount; i++) {
    const t = i / topCount;
    pts.push({
      x: right - (right - left) * t,
      y: bottom,
      angle: i === 0 ? 135 : 180,
      edge: 'bottom',
      isCorner: i === 0,
      index: idx++,
    });
  }
  // 左邊（下 -> 上，切線 270°，轉角點位朝 225° 自然包覆左下角）
  for (let i = 0; i < sideCount; i++) {
    const t = i / sideCount;
    pts.push({
      x: left,
      y: bottom - (bottom - top) * t,
      angle: i === 0 ? 225 : 270,
      edge: 'left',
      isCorner: i === 0,
      index: idx++,
    });
  }

  return pts;
}

export interface FlatFabricBorderMetrics {
  outerX: number;
  outerY: number;
  outerW: number;
  outerH: number;
  outerRx: number;
  innerX: number;
  innerY: number;
  innerW: number;
  innerH: number;
  innerRx: number;
}

/** 限制自訂布套紋理縮放倍率於安全範圍（0.4..2.5） */
export function clampFabricTileScale(raw: number | undefined): number {
  if (typeof raw !== 'number' || !Number.isFinite(raw)) return 1;
  return Number(Math.min(2.5, Math.max(0.4, raw)).toFixed(2));
}

/** 取得平布套邊框的統一幾何規格（寬度占比對齊原本緞帶／蕾絲框，供即時預覽與 Canvas 2D 匯出共用） */
export function getFlatFabricBorderMetrics(
  W: number,
  H: number
): FlatFabricBorderMetrics {
  const outerOutset = 12;
  const innerInset = 36;
  return {
    outerX: -outerOutset,
    outerY: -outerOutset,
    outerW: W + outerOutset * 2,
    outerH: H + outerOutset * 2,
    outerRx: 26,
    innerX: innerInset,
    innerY: innerInset,
    innerW: W - innerInset * 2,
    innerH: H - innerInset * 2,
    innerRx: 10,
  };
}

/** 產生圓角矩形路徑字串（用於平布套外框與中央視窗鏤空） */
function buildRoundedRectPath(
  x: number,
  y: number,
  w: number,
  h: number,
  rx: number
): string {
  const r = Math.max(0, Math.min(rx, w * 0.5, h * 0.5));
  return `M ${(x + r).toFixed(1)} ${y.toFixed(1)} L ${(x + w - r).toFixed(1)} ${y.toFixed(1)} Q ${(x + w).toFixed(1)} ${y.toFixed(1)} ${(x + w).toFixed(1)} ${(y + r).toFixed(1)} L ${(x + w).toFixed(1)} ${(y + h - r).toFixed(1)} Q ${(x + w).toFixed(1)} ${(y + h).toFixed(1)} ${(x + w - r).toFixed(1)} ${(y + h).toFixed(1)} L ${(x + r).toFixed(1)} ${(y + h).toFixed(1)} Q ${x.toFixed(1)} ${(y + h).toFixed(1)} ${x.toFixed(1)} ${(y + h - r).toFixed(1)} L ${x.toFixed(1)} ${(y + r).toFixed(1)} Q ${x.toFixed(1)} ${y.toFixed(1)} ${(x + r).toFixed(1)} ${y.toFixed(1)} Z`;
}

/** 平布套邊框環狀 SVG 路徑（外圓角矩形減去內卡窗，採 evenodd 填色規則） */
export function buildFlatFabricBorderPath(W: number, H: number): string {
  const m = getFlatFabricBorderMetrics(W, H);
  const outer = buildRoundedRectPath(m.outerX, m.outerY, m.outerW, m.outerH, m.outerRx);
  const inner = buildRoundedRectPath(m.innerX, m.innerY, m.innerW, m.innerH, m.innerRx);
  return `${outer} ${inner}`;
}

/**
 * 絲帶邊框子層 A：底層寬版雕花大蕾絲裙邊（優雅疏朗的歐式三波花瓣＋透空刺繡花孔＋細膩網紗，零擁擠齒輪感）
 */
/** 建立可旋轉之標準 SVG 橢圓子路徑（搭配 fill-rule="evenodd" 實作真實鏤空蕾絲花孔） */
function buildRotatedEllipseSubpath(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  deg: number
): string {
  const rad = (deg * Math.PI) / 180;
  const dx = rx * Math.cos(rad);
  const dy = rx * Math.sin(rad);
  const x1 = cx - dx;
  const y1 = cy - dy;
  const x2 = cx + dx;
  const y2 = cy + dy;
  return `M ${x1.toFixed(1)} ${y1.toFixed(1)} A ${rx.toFixed(1)} ${ry.toFixed(1)} ${deg.toFixed(1)} 1 0 ${x2.toFixed(1)} ${y2.toFixed(1)} A ${rx.toFixed(1)} ${ry.toFixed(1)} ${deg.toFixed(1)} 1 0 ${x1.toFixed(1)} ${y1.toFixed(1)} Z`;
}

/**
 * 絲帶邊框子層 A：底層大蕾絲裙邊（選配，超出 B8 卡套外緣）
 * 參考日系痛卡套常見寬幅歐式雕花蕾絲（フリルレース／ラッセルレース／Broderie Anglaise）：
 * - 單一連續流暢三波大花瓣外輪廓（頂底 6 朵 × 左右 8 朵 ＋ 四角同心扇形花瓣），徹底告別密集齒狀感
 * - 透過 fill-rule="evenodd" 實作真實鏤空三瓣雕花花孔（可透出絨布／手作墊底色）＋ 輕盈薄紗網紋與波峰微珠點
 */
function buildOuterLaceSkirtLayer(
  seg: BorderSegmentState,
  W: number,
  H: number
): RenderedBorderSegment {
  const laceColor = sanitizeHex(seg.color, '#FFFFFF');
  const lt = buildMangaTokens(laceColor);
  const pad = 14;
  const valleyOut = 19;
  const sideLobeOut = 29;
  const sideDipOut = 25;
  const crestOut = 40;

  const topCount = scaleEdgeCount(6, W, 380);
  const sideCount = scaleEdgeCount(8, H, 505);
  const topSpan = W - pad * 2;
  const sideSpan = H - pad * 2;
  const topStep = topSpan / topCount;
  const sideStep = sideSpan / sideCount;

  // 將單一寬大三波花瓣（局部座標：沿邊 0..1，法線 outward）轉換為世界座標貝茲曲線段
  const pushTripleScallop = (
    segs: string[],
    pointAt: (frac: number, out: number) => [number, number]
  ) => {
    const p = (frac: number, out: number) => {
      const [wx, wy] = pointAt(frac, out);
      return `${wx.toFixed(1)} ${wy.toFixed(1)}`;
    };
    // 左側小波瓣（0 -> 0.31）
    segs.push(`C ${p(0.06, valleyOut + 7)} ${p(0.14, sideLobeOut + 2)} ${p(0.21, sideLobeOut)}`);
    segs.push(`C ${p(0.25, sideLobeOut - 0.5)} ${p(0.28, sideDipOut + 1)} ${p(0.31, sideDipOut)}`);
    // 中央寬大圓弧花瓣主峰（0.31 -> 0.69）
    segs.push(`C ${p(0.36, crestOut - 2)} ${p(0.43, crestOut + 1)} ${p(0.5, crestOut + 1)}`);
    segs.push(`C ${p(0.57, crestOut + 1)} ${p(0.64, crestOut - 2)} ${p(0.69, sideDipOut)}`);
    // 右側小波瓣（0.69 -> 1.0）
    segs.push(`C ${p(0.72, sideDipOut + 1)} ${p(0.75, sideLobeOut - 0.5)} ${p(0.79, sideLobeOut)}`);
    segs.push(`C ${p(0.86, sideLobeOut + 2)} ${p(0.94, valleyOut + 7)} ${p(1, valleyOut)}`);
  };

  const buildWaveSegments = (
    count: number,
    step: number,
    toWorld: (along: number, out: number) => [number, number]
  ): string => {
    const segs: string[] = [];
    for (let i = 0; i < count; i++) {
      const s0 = i * step;
      pushTripleScallop(segs, (frac, out) => toWorld(s0 + step * frac, out));
    }
    return segs.join(' ');
  };

  // 四角同心扇形三波大花瓣（圓心與布套圓角完全同心，弧長與外展深度與直邊花瓣完全一致）
  const buildCornerWave = (px: number, py: number, startRad: number): string => {
    const segs: string[] = [];
    pushTripleScallop(segs, (frac, out) => {
      const theta = startRad + frac * (Math.PI * 0.5);
      const r = pad + out;
      return [px + Math.cos(theta) * r, py + Math.sin(theta) * r];
    });
    return segs.join(' ');
  };

  // 順時針建立單一連續流暢的蕾絲外輪廓（直邊與四角皆採一致的三波雕花弧度）
  const topWaves = buildWaveSegments(topCount, topStep, (a, out) => [pad + a, -out]);
  const rightWaves = buildWaveSegments(sideCount, sideStep, (a, out) => [W + out, pad + a]);
  const bottomWaves = buildWaveSegments(topCount, topStep, (a, out) => [W - pad - a, H + out]);
  const leftWaves = buildWaveSegments(sideCount, sideStep, (a, out) => [-out, H - pad - a]);

  const cornerTR = buildCornerWave(W - pad, pad, -Math.PI * 0.5);
  const cornerBR = buildCornerWave(W - pad, H - pad, 0);
  const cornerBL = buildCornerWave(pad, H - pad, Math.PI * 0.5);
  const cornerTL = buildCornerWave(pad, pad, Math.PI);

  const outerContour = `M ${pad.toFixed(1)} ${(-valleyOut).toFixed(1)} ${topWaves} ${cornerTR} ${rightWaves} ${cornerBR} ${bottomWaves} ${cornerBL} ${leftWaves} ${cornerTL} Z`;
  const innerCutout = buildRoundedRectPath(34, 34, W - 68, H - 68, 12);
  const eyeletCutouts: string[] = [];
  const detailParts: string[] = [];

  const toWorldPoint = (
    cx: number,
    cy: number,
    angleDeg: number,
    lx: number,
    ly: number
  ): [number, number] => {
    const rad = (angleDeg * Math.PI) / 180;
    const c = Math.cos(rad);
    const s = Math.sin(rad);
    return [cx + lx * c - ly * s, cy + lx * s + ly * c];
  };

  const pushEyeletHole = (
    cx: number,
    cy: number,
    angleDeg: number,
    lx: number,
    ly: number,
    rx: number,
    ry: number,
    localDeg = 0
  ) => {
    const [wx, wy] = toWorldPoint(cx, cy, angleDeg, lx, ly);
    eyeletCutouts.push(buildRotatedEllipseSubpath(wx, wy, rx, ry, angleDeg + localDeg));
  };

  const meshOp = (lt.detailInkOpacity * 0.34).toFixed(2);
  const stitchOp = (lt.detailInkOpacity * 0.48).toFixed(2);
  const eyeletOp = (lt.detailInkOpacity * 0.68).toFixed(2);
  const sideEyeletOp = (lt.detailInkOpacity * 0.58).toFixed(2);

  // 每朵寬大直邊花瓣內部：輕盈網紗紋路 ＋ 真實鏤空三瓣雕花孔 ＋ 精緻內虛線滾邊 ＋ 波峰微珠點
  const pushArchEmbroidery = (cx: number, cy: number, angle: number, stepW: number) => {
    const hw = stepW * 0.5;
    const sideX = hw * 0.58;

    pushEyeletHole(cx, cy, angle, 0, -31.8, 2.5, 3.8, 0);
    pushEyeletHole(cx, cy, angle, -5.8, -26.8, 3.3, 2.1, -28);
    pushEyeletHole(cx, cy, angle, 5.8, -26.8, 3.3, 2.1, 28);
    pushEyeletHole(cx, cy, angle, -sideX, -24.2, 1.9, 1.9, 0);
    pushEyeletHole(cx, cy, angle, sideX, -24.2, 1.9, 1.9, 0);

    detailParts.push(
      `<g transform="translate(${cx.toFixed(1)} ${cy.toFixed(1)}) rotate(${angle})">
        <!-- 輕盈菱格薄紗暗紋 -->
        <path d="M ${(-hw * 0.78).toFixed(1)} -16 L ${(-hw * 0.42).toFixed(1)} -26 M ${(-hw * 0.46).toFixed(1)} -16 L ${(-hw * 0.14).toFixed(1)} -32.5 M ${(-hw * 0.14).toFixed(1)} -16 L ${(hw * 0.18).toFixed(1)} -33.5 M ${(hw * 0.18).toFixed(1)} -16 L ${(hw * 0.5).toFixed(1)} -26 M ${(hw * 0.78).toFixed(1)} -16 L ${(hw * 0.42).toFixed(1)} -26 M ${(hw * 0.46).toFixed(1)} -16 L ${(hw * 0.14).toFixed(1)} -32.5 M ${(hw * 0.14).toFixed(1)} -16 L ${(-hw * 0.18).toFixed(1)} -33.5 M ${(-hw * 0.18).toFixed(1)} -16 L ${(-hw * 0.5).toFixed(1)} -26" fill="none" stroke="${lt.detailInk}" stroke-opacity="${meshOp}" stroke-width="0.7" stroke-linecap="round"/>
        <!-- 沿三波弧線的細緻繡花虛線邊 -->
        <path d="M ${(-hw * 0.82).toFixed(1)} -20.5 Q ${(-sideX).toFixed(1)} -27.5 ${(-hw * 0.36).toFixed(1)} -23.5 Q 0 -38.2 ${(hw * 0.36).toFixed(1)} -23.5 Q ${sideX.toFixed(1)} -27.5 ${(hw * 0.82).toFixed(1)} -20.5" fill="none" stroke="${lt.detailInk}" stroke-opacity="${stitchOp}" stroke-width="0.85" stroke-dasharray="2.4 2" stroke-linecap="round"/>
        <!-- 中央三瓣雕花鏤空孔繡邊（孔洞本體已於底層 evenodd 真實鏤空） -->
        <ellipse cx="0" cy="-31.8" rx="2.5" ry="3.8" fill="none" stroke="${lt.detailInk}" stroke-opacity="${eyeletOp}" stroke-width="0.88"/>
        <ellipse cx="-5.8" cy="-26.8" rx="3.3" ry="2.1" transform="rotate(-28 -5.8 -26.8)" fill="none" stroke="${lt.detailInk}" stroke-opacity="${eyeletOp}" stroke-width="0.88"/>
        <ellipse cx="5.8" cy="-26.8" rx="3.3" ry="2.1" transform="rotate(28 5.8 -26.8)" fill="none" stroke="${lt.detailInk}" stroke-opacity="${eyeletOp}" stroke-width="0.88"/>
        <circle cx="0" cy="-25" r="1.45" fill="${lt.detailInk}" fill-opacity="${(lt.detailInkOpacity * 0.42).toFixed(2)}"/>
        <!-- 兩側小波瓣鏤空圓孔繡邊 -->
        <circle cx="${(-sideX).toFixed(1)}" cy="-24.2" r="1.9" fill="none" stroke="${lt.detailInk}" stroke-opacity="${sideEyeletOp}" stroke-width="0.82"/>
        <circle cx="${sideX.toFixed(1)}" cy="-24.2" r="1.9" fill="none" stroke="${lt.detailInk}" stroke-opacity="${sideEyeletOp}" stroke-width="0.82"/>
        <!-- 纖細珠點花邊（ピコット）點綴於三波波峰 -->
        <circle cx="0" cy="-42.3" r="1.45" fill="${lt.fill}" stroke="${lt.ink}" stroke-width="0.9"/>
        <circle cx="${(-sideX).toFixed(1)}" cy="-30.6" r="1.15" fill="${lt.fill}" stroke="${lt.ink}" stroke-width="0.85"/>
        <circle cx="${sideX.toFixed(1)}" cy="-30.6" r="1.15" fill="${lt.fill}" stroke="${lt.ink}" stroke-width="0.85"/>
      </g>`
    );
  };

  for (let i = 0; i < topCount; i++) {
    const x = pad + (i + 0.5) * topStep;
    pushArchEmbroidery(x, 0, 0, topStep);
    pushArchEmbroidery(x, H, 180, topStep);
  }
  for (let i = 0; i < sideCount; i++) {
    const y = pad + (i + 0.5) * sideStep;
    pushArchEmbroidery(W, y, 90, sideStep);
    pushArchEmbroidery(0, y, -90, sideStep);
  }

  // 四角扇形三波大花瓣雕花刺繡（以各角同心圓心為原點，與直邊花瓣無縫呼應）
  const cornerCenters = [
    { x: W - pad, y: pad, angle: 45 },
    { x: W - pad, y: H - pad, angle: 135 },
    { x: pad, y: H - pad, angle: 225 },
    { x: pad, y: pad, angle: -45 },
  ];
  for (const c of cornerCenters) {
    pushEyeletHole(c.x, c.y, c.angle, 0, -45.6, 2.5, 3.8, 0);
    pushEyeletHole(c.x, c.y, c.angle, -5.9, -40.8, 3.2, 2.1, -28);
    pushEyeletHole(c.x, c.y, c.angle, 5.9, -40.8, 3.2, 2.1, 28);
    pushEyeletHole(c.x, c.y, c.angle, -16.2, -34.2, 1.9, 1.9, 0);
    pushEyeletHole(c.x, c.y, c.angle, 16.2, -34.2, 1.9, 1.9, 0);

    detailParts.push(
      `<g transform="translate(${c.x.toFixed(1)} ${c.y.toFixed(1)}) rotate(${c.angle})">
        <!-- 輕盈扇形薄紗暗紋 -->
        <path d="M -21 -27 L -11 -39 M -12 -29 L -3 -46 M -2 -30 L 6 -46 M 9 -29 L 17 -38 M 21 -27 L 11 -39 M 12 -29 L 3 -46 M 2 -30 L -6 -46 M -9 -29 L -17 -38" fill="none" stroke="${lt.detailInk}" stroke-opacity="${meshOp}" stroke-width="0.7" stroke-linecap="round"/>
        <!-- 沿四角三波花瓣的細緻繡花虛線邊 -->
        <path d="M -22.5 -27.5 Q -17.5 -39 -10.5 -35.8 Q 0 -51.8 10.5 -35.8 Q 17.5 -39 22.5 -27.5" fill="none" stroke="${lt.detailInk}" stroke-opacity="${stitchOp}" stroke-width="0.85" stroke-dasharray="2.4 2" stroke-linecap="round"/>
        <!-- 中央三瓣雕花鏤空孔繡邊 -->
        <ellipse cx="0" cy="-45.6" rx="2.5" ry="3.8" fill="none" stroke="${lt.detailInk}" stroke-opacity="${eyeletOp}" stroke-width="0.88"/>
        <ellipse cx="-5.9" cy="-40.8" rx="3.2" ry="2.1" transform="rotate(-28 -5.9 -40.8)" fill="none" stroke="${lt.detailInk}" stroke-opacity="${eyeletOp}" stroke-width="0.88"/>
        <ellipse cx="5.9" cy="-40.8" rx="3.2" ry="2.1" transform="rotate(28 5.9 -40.8)" fill="none" stroke="${lt.detailInk}" stroke-opacity="${eyeletOp}" stroke-width="0.88"/>
        <circle cx="0" cy="-38.8" r="1.45" fill="${lt.detailInk}" fill-opacity="${(lt.detailInkOpacity * 0.42).toFixed(2)}"/>
        <!-- 兩側小花瓣鏤空圓孔繡邊 -->
        <circle cx="-16.2" cy="-34.2" r="1.9" fill="none" stroke="${lt.detailInk}" stroke-opacity="${sideEyeletOp}" stroke-width="0.82"/>
        <circle cx="16.2" cy="-34.2" r="1.9" fill="none" stroke="${lt.detailInk}" stroke-opacity="${sideEyeletOp}" stroke-width="0.82"/>
        <!-- 四角三波波峰微珠點 -->
        <circle cx="0" cy="-56.4" r="1.45" fill="${lt.fill}" stroke="${lt.ink}" stroke-width="0.9"/>
        <circle cx="-19.6" cy="-40.2" r="1.15" fill="${lt.fill}" stroke="${lt.ink}" stroke-width="0.85"/>
        <circle cx="19.6" cy="-40.2" r="1.15" fill="${lt.fill}" stroke="${lt.ink}" stroke-width="0.85"/>
      </g>`
    );
  }

  const fullLacePath = `${outerContour} ${innerCutout} ${eyeletCutouts.join(' ')}`;

  return {
    id: seg.id,
    label: seg.label,
    color: laceColor,
    decorMarkup: `
      <path d="${fullLacePath}" fill="${lt.fill}" fill-rule="evenodd" stroke="none"/>
      <path d="${outerContour}" fill="none" stroke="${lt.ink}" stroke-width="1.35" stroke-linejoin="round"/>
      ${detailParts.join('')}
    `,
    shadowMarkup: `
      <g transform="translate(2 3.5)">
        <path d="${fullLacePath}" fill="${MANGA_SHADOW_FILL}" fill-opacity="0.13" fill-rule="evenodd"/>
      </g>
    `,
    highlightMarkup: `
      <rect x="-42" y="-42" width="${W + 84}" height="${H + 84}" rx="38" fill="none" stroke="#F43F5E" stroke-width="3" stroke-dasharray="8 5"/>
      <rect x="-15" y="-15" width="${W + 30}" height="${H + 30}" rx="24" fill="none" stroke="#FFFFFF" stroke-width="2" stroke-dasharray="6 5"/>
    `,
  };
}

/**
 * 絲帶邊框子層 B-Alt：無皺褶平布套邊框（寬度占比對齊原先緞帶／蕾絲框，支援素色、水玉、內建花色與自訂材質紋理）
 */
function buildFlatFabricBorderLayer(
  seg: BorderSegmentState,
  W: number,
  H: number,
  customTexture?: CustomTextureRenderContext | null
): RenderedBorderSegment {
  const color = sanitizeHex(seg.color, '#FFFFFF');
  const ft = buildMangaTokens(color);
  const surface = resolveRibbonSurface(`border-${seg.id}`, color, seg.pattern, {
    customTexture,
  });
  const isCustomTex = surface.hasCustomTexture;
  const m = getFlatFabricBorderMetrics(W, H);
  const ringPath = buildFlatFabricBorderPath(W, H);

  const stitchOutInset = 5.5;
  const stitchInOutset = 5.5;
  const outerStitch = buildRoundedRectPath(
    m.outerX + stitchOutInset,
    m.outerY + stitchOutInset,
    m.outerW - stitchOutInset * 2,
    m.outerH - stitchOutInset * 2,
    Math.max(10, m.outerRx - stitchOutInset)
  );
  const innerStitch = buildRoundedRectPath(
    m.innerX - stitchInOutset,
    m.innerY - stitchInOutset,
    m.innerW + stitchInOutset * 2,
    m.innerH + stitchInOutset * 2,
    m.innerRx + stitchInOutset
  );

  // 滾金線花色沿平布套內外縫線滾香檳金線；其餘款式呈現細緻手縫壓線
  const stitchMarkup =
    !isCustomTex && surface.hasGoldEdge
      ? `
        <path d="${outerStitch}" fill="none" stroke="${surface.goldStroke}" stroke-width="2.6"/>
        <path d="${outerStitch}" fill="none" stroke="${surface.goldHighlight}" stroke-width="0.95" stroke-dasharray="4 2.5"/>
        <path d="${innerStitch}" fill="none" stroke="${surface.goldStroke}" stroke-width="2.4"/>
        <path d="${innerStitch}" fill="none" stroke="${surface.goldHighlight}" stroke-width="0.9" stroke-dasharray="3.5 2.5"/>
      `
      : `
        <path d="${outerStitch}" fill="none" stroke="${isCustomTex ? '#18181B' : ft.detailInk}" stroke-opacity="${isCustomTex ? '0.42' : (ft.detailInkOpacity * 0.56).toFixed(2)}" stroke-width="1.05" stroke-dasharray="4.5 3" stroke-linecap="round"/>
        <path d="${innerStitch}" fill="none" stroke="${isCustomTex ? '#18181B' : ft.detailInk}" stroke-opacity="${isCustomTex ? '0.42' : (ft.detailInkOpacity * 0.56).toFixed(2)}" stroke-width="1.05" stroke-dasharray="4.5 3" stroke-linecap="round"/>
      `;

  // 布套立體折邊微高光（讓平布有溫潤包邊厚度）
  const rimHighlight = `
    <path d="${buildRoundedRectPath(
      m.outerX + 2.2,
      m.outerY + 2.2,
      m.outerW - 4.4,
      m.outerH - 4.4,
      Math.max(12, m.outerRx - 2)
    )}" fill="none" stroke="#FFFFFF" stroke-opacity="${isCustomTex ? '0.48' : surface.isSheer ? '0.68' : Math.max(0.28, ft.glintOpacity * 0.58).toFixed(2)}" stroke-width="1.8"/>
  `;

  return {
    id: seg.id,
    label: seg.label,
    color,
    decorMarkup: `
      ${surface.defs}
      <path d="${ringPath}" fill="${surface.fill}" fill-opacity="${surface.fillOpacity}" fill-rule="evenodd" stroke="${ft.ink}" stroke-width="1.55" stroke-linejoin="round"/>
      ${rimHighlight}
      ${stitchMarkup}
    `,
    shadowMarkup: `
      <g transform="translate(2.2 3.4)">
        <path d="${ringPath}" fill="${MANGA_SHADOW_FILL}" fill-opacity="${(0.17 * surface.shadowFactor).toFixed(2)}" fill-rule="evenodd"/>
      </g>
      <rect x="${m.innerX + 1.5}" y="${m.innerY + 1.5}" width="${m.innerW - 3}" height="${m.innerH - 3}" rx="${m.innerRx}" fill="none" stroke="${MANGA_SHADOW_FILL}" stroke-opacity="${(0.15 * surface.shadowFactor).toFixed(2)}" stroke-width="4"/>
    `,
    highlightMarkup: `
      <rect x="${m.outerX - 2}" y="${m.outerY - 2}" width="${m.outerW + 4}" height="${m.outerH + 4}" rx="${m.outerRx + 2}" fill="none" stroke="#F43F5E" stroke-width="3" stroke-dasharray="8 5"/>
      <rect x="${m.innerX}" y="${m.innerY}" width="${m.innerW}" height="${m.innerH}" rx="${m.innerRx}" fill="none" stroke="#FFFFFF" stroke-width="2.2" stroke-dasharray="8 5"/>
    `,
  };
}

/**
 * 絲帶邊框子層 B：中層立體盒褶緞帶裙邊（支援單層外圈／雙層內外疊加與所有花色／自訂材質）
 */
function buildPleatedRibbonSkirtLayer(
  seg: BorderSegmentState,
  W: number,
  H: number,
  opts: {
    baseInset: number;
    topPleatCount: number;
    sidePleatCount: number;
    halfInner: number;
    halfOuterRaised: number;
    halfOuterRecessed: number;
    outReachRaised: number;
    outReachRecessed: number;
    cornerOutReach: number;
    backBandOutset: number;
    highlightOutset: number;
    /** 無內圈滾邊時，改以立體褶皺裙邊收口（內緣向內自然延伸出波浪褶裙，不再是生硬直角方框） */
    innerRuffleReach?: number;
    customTexture?: CustomTextureRenderContext | null;
  }
): RenderedBorderSegment {
  const color = sanitizeHex(seg.color, '#FFFFFF');
  const ot = buildMangaTokens(color);
  const surface = resolveRibbonSurface(`border-${seg.id}`, color, seg.pattern, {
    customTexture: opts.customTexture,
  });

  const skirtBaseX = opts.baseInset;
  const skirtBaseY = opts.baseInset;
  const hasInnerRuffle = Boolean(opts.innerRuffleReach && opts.innerRuffleReach > 0);
  const innerReachBase = opts.innerRuffleReach ?? 0;
  const outerPleatsDecor: string[] = [];
  const outerPleatsShadow: string[] = [];

  const buildBoxPleatFlap = (
    cx: number,
    cy: number,
    angle: number,
    halfInner: number,
    halfOuter: number,
    outReach: number,
    isRaised: boolean
  ) => {
    const fillVal = isRaised || ot.isUncoloredWhite ? surface.fill : surface.recessedFill;
    const fillOp = isRaised || ot.isUncoloredWhite ? surface.fillOpacity : surface.recessedOpacity;
    const inReach = hasInnerRuffle
      ? isRaised
        ? innerReachBase
        : Math.max(3, innerReachBase - 2.4)
      : 2;
    const inHalf = hasInnerRuffle
      ? halfInner * (isRaised ? 1.08 : 0.95)
      : halfInner;
    const d = hasInnerRuffle
      ? `M ${(-inHalf).toFixed(1)} ${inReach.toFixed(1)} L ${(-halfOuter).toFixed(1)} ${(-outReach).toFixed(1)} Q 0 ${(-outReach - 2.4).toFixed(1)} ${halfOuter.toFixed(1)} ${(-outReach).toFixed(1)} L ${inHalf.toFixed(1)} ${inReach.toFixed(1)} Q 0 ${(inReach + 2.6).toFixed(1)} ${(-inHalf).toFixed(1)} ${inReach.toFixed(1)} Z`
      : `M ${(-halfInner).toFixed(1)} 2 L ${(-halfOuter).toFixed(1)} ${(-outReach).toFixed(1)} Q 0 ${(-outReach - 2.4).toFixed(1)} ${halfOuter.toFixed(1)} ${(-outReach).toFixed(1)} L ${halfInner.toFixed(1)} 2 Z`;

    outerPleatsShadow.push(
      `<g transform="translate(${(cx + 2).toFixed(1)} ${(cy + 3).toFixed(1)}) rotate(${angle})">
        <path d="${d}" fill="${MANGA_SHADOW_FILL}" fill-opacity="${((isRaised ? 0.18 : 0.13) * surface.shadowFactor).toFixed(2)}"/>
      </g>`
    );

    const goldEdgeMarkup = surface.hasGoldEdge
      ? `<path d="M ${(-halfOuter + 1.6).toFixed(1)} ${(-outReach + 2.8).toFixed(1)} Q 0 ${(-outReach + 0.3).toFixed(1)} ${(halfOuter - 1.6).toFixed(1)} ${(-outReach + 2.8).toFixed(1)}" fill="none" stroke="${surface.goldStroke}" stroke-width="2.6" stroke-linecap="round"/>
         <path d="M ${(-halfOuter + 2).toFixed(1)} ${(-outReach + 2.8).toFixed(1)} Q 0 ${(-outReach + 0.3).toFixed(1)} ${(halfOuter - 2).toFixed(1)} ${(-outReach + 2.8).toFixed(1)}" fill="none" stroke="${surface.goldHighlight}" stroke-width="0.95" stroke-dasharray="3 2.5" stroke-linecap="round"/>`
      : `<path d="M ${(-halfOuter + 2.2).toFixed(1)} ${(-outReach + 3.4).toFixed(1)} Q 0 ${(-outReach + 1.2).toFixed(1)} ${(halfOuter - 2.2).toFixed(1)} ${(-outReach + 3.4).toFixed(1)}" fill="none" stroke="${surface.isSheer ? ot.fill : ot.detailInk}" stroke-opacity="${surface.isSheer ? '0.78' : (ot.detailInkOpacity * 0.45).toFixed(2)}" stroke-width="${surface.isSheer ? '1.25' : '0.85'}" stroke-linecap="round"/>`;

    const innerRuffleEdgeMarkup = hasInnerRuffle
      ? surface.hasGoldEdge
        ? `<path d="M ${(-inHalf + 1.8).toFixed(1)} ${(inReach - 1.2).toFixed(1)} Q 0 ${(inReach + 1.2).toFixed(1)} ${(inHalf - 1.8).toFixed(1)} ${(inReach - 1.2).toFixed(1)}" fill="none" stroke="${surface.goldStroke}" stroke-width="2.2" stroke-linecap="round"/>
           <path d="M ${(-inHalf + 2.2).toFixed(1)} ${(inReach - 1.2).toFixed(1)} Q 0 ${(inReach + 1.2).toFixed(1)} ${(inHalf - 2.2).toFixed(1)} ${(inReach - 1.2).toFixed(1)}" fill="none" stroke="${surface.goldHighlight}" stroke-width="0.85" stroke-dasharray="2.8 2.2" stroke-linecap="round"/>`
        : `<path d="M ${(-inHalf + 2.2).toFixed(1)} ${(inReach - 2).toFixed(1)} Q 0 ${(inReach + 0.2).toFixed(1)} ${(inHalf - 2.2).toFixed(1)} ${(inReach - 2).toFixed(1)}" fill="none" stroke="${surface.isSheer ? ot.fill : ot.detailInk}" stroke-opacity="${surface.isSheer ? '0.78' : (ot.detailInkOpacity * 0.45).toFixed(2)}" stroke-width="${surface.isSheer ? '1.2' : '0.85'}" stroke-linecap="round"/>`
      : '';

    const sheerEdgeHighlight = surface.isSheer
      ? `<path d="M ${(-halfOuter + 2.8).toFixed(1)} ${(-outReach + 5.2).toFixed(1)} Q 0 ${(-outReach + 3.2).toFixed(1)} ${(halfOuter - 2.8).toFixed(1)} ${(-outReach + 5.2).toFixed(1)}" fill="none" stroke="#FFFFFF" stroke-opacity="0.68" stroke-width="1" stroke-linecap="round"/>`
      : '';

    const creaseStartY = hasInnerRuffle ? inReach - 2.2 : 0.5;

    outerPleatsDecor.push(
      `<g transform="translate(${cx.toFixed(1)} ${cy.toFixed(1)}) rotate(${angle})">
        <path d="${d}" fill="${fillVal}" fill-opacity="${fillOp}" stroke="${ot.ink}" stroke-width="1.45" stroke-linejoin="round"/>
        ${
          !ot.isUncoloredWhite && isRaised && !surface.isSheer && !surface.hasCustomTexture
            ? `<path d="M ${(-halfOuter + 2).toFixed(1)} ${(-outReach + 2).toFixed(1)} L ${(-inHalf + 1.5).toFixed(1)} ${(inReach - 1).toFixed(1)} L ${(-inHalf + 5).toFixed(1)} ${(inReach - 1).toFixed(1)} L ${(-halfOuter + 5.5).toFixed(1)} ${(-outReach + 1.5).toFixed(1)} Z" fill="${ot.shade}" fill-opacity="${(ot.shadeOpacity * 0.5).toFixed(2)}"/>`
            : ''
        }
        <path d="M ${(-inHalf * 0.45).toFixed(1)} ${creaseStartY.toFixed(1)} L ${(-halfOuter * 0.52).toFixed(1)} ${(-outReach + 3.2).toFixed(1)} M ${(inHalf * 0.45).toFixed(1)} ${creaseStartY.toFixed(1)} L ${(halfOuter * 0.52).toFixed(1)} ${(-outReach + 3.2).toFixed(1)}" fill="none" stroke="${ot.detailInk}" stroke-opacity="${(ot.detailInkOpacity * (surface.isSheer ? 0.38 : 0.6)).toFixed(2)}" stroke-width="0.95" stroke-linecap="round"/>
        ${goldEdgeMarkup}
        ${innerRuffleEdgeMarkup}
        ${sheerEdgeHighlight}
      </g>`
    );
  };

  const allPleats: Array<{
    cx: number;
    cy: number;
    angle: number;
    halfInner: number;
    halfOuter: number;
    outReach: number;
    isRaised: boolean;
  }> = [];

  const corners = [
    { x: skirtBaseX, y: skirtBaseY, baseAngle: -45 },
    { x: W - skirtBaseX, y: skirtBaseY, baseAngle: 45 },
    { x: W - skirtBaseX, y: H - skirtBaseY, baseAngle: 135 },
    { x: skirtBaseX, y: H - skirtBaseY, baseAngle: 225 },
  ];
  // 四角以三片交錯扇形盒褶圓潤包覆（兩側凹褶與直邊首末凸褶切齊無縫重疊、中央 45° 凸褶沿圓角收弧，零平底外露與尖耳）
  const cornerRecessedReach = opts.outReachRecessed + 0.5;
  const cornerRaisedReach = opts.outReachRaised + 0.5;
  for (const c of corners) {
    for (const [idx, delta] of [-27, 0, 27].entries()) {
      const isCornerCenter = idx === 1;
      allPleats.push({
        cx: c.x,
        cy: c.y,
        angle: c.baseAngle + delta,
        halfInner: opts.halfInner * (isCornerCenter ? 0.66 : 0.6),
        halfOuter: isCornerCenter
          ? opts.halfOuterRecessed
          : Math.max(12, opts.halfOuterRecessed - 0.5),
        outReach: isCornerCenter ? cornerRaisedReach : cornerRecessedReach,
        isRaised: isCornerCenter,
      });
    }
  }

  // 直邊起訖緊貼轉角切點並採奇數褶數，確保四角皆由對稱凸褶與轉角扇形自然銜接
  const topCount = opts.topPleatCount % 2 === 0 ? opts.topPleatCount + 1 : opts.topPleatCount;
  const sideCount = opts.sidePleatCount % 2 === 0 ? opts.sidePleatCount + 1 : opts.sidePleatCount;
  const topLeft = skirtBaseX + 4;
  const topRight = W - skirtBaseX - 4;
  for (let i = 0; i < topCount; i++) {
    const x = topLeft + ((topRight - topLeft) * (i + 0.5)) / topCount;
    const isRaised = i % 2 === 0;
    allPleats.push(
      {
        cx: x,
        cy: skirtBaseY,
        angle: 0,
        halfInner: opts.halfInner,
        halfOuter: isRaised ? opts.halfOuterRaised : opts.halfOuterRecessed,
        outReach: isRaised ? opts.outReachRaised : opts.outReachRecessed,
        isRaised,
      },
      {
        cx: x,
        cy: H - skirtBaseY,
        angle: 180,
        halfInner: opts.halfInner,
        halfOuter: isRaised ? opts.halfOuterRaised : opts.halfOuterRecessed,
        outReach: isRaised ? opts.outReachRaised : opts.outReachRecessed,
        isRaised,
      }
    );
  }

  const sideTop = skirtBaseY + 4;
  const sideBottom = H - skirtBaseY - 4;
  for (let i = 0; i < sideCount; i++) {
    const y = sideTop + ((sideBottom - sideTop) * (i + 0.5)) / sideCount;
    const isRaised = i % 2 === 0;
    allPleats.push(
      {
        cx: skirtBaseX,
        cy: y,
        angle: -90,
        halfInner: opts.halfInner,
        halfOuter: isRaised ? opts.halfOuterRaised : opts.halfOuterRecessed,
        outReach: isRaised ? opts.outReachRaised : opts.outReachRecessed,
        isRaised,
      },
      {
        cx: W - skirtBaseX,
        cy: y,
        angle: 90,
        halfInner: opts.halfInner,
        halfOuter: isRaised ? opts.halfOuterRaised : opts.halfOuterRecessed,
        outReach: isRaised ? opts.outReachRaised : opts.outReachRecessed,
        isRaised,
      }
    );
  }

  for (const p of allPleats.filter((item) => !item.isRaised)) {
    buildBoxPleatFlap(p.cx, p.cy, p.angle, p.halfInner, p.halfOuter, p.outReach, false);
  }
  for (const p of allPleats.filter((item) => item.isRaised)) {
    buildBoxPleatFlap(p.cx, p.cy, p.angle, p.halfInner, p.halfOuter, p.outReach, true);
  }

  // 外側裙邊防漏縫打底環帶：刻意縮收於緞帶盒褶輪廓內側且採大圓角，絕不在四角露出平直底塊
  const o = opts.backBandOutset + 6;
  const r = Math.max(24, Math.round(opts.outReachRecessed * 0.65));
  const bandIn = hasInnerRuffle ? skirtBaseX - 1.5 : skirtBaseX;
  const skirtBackBand = `M ${o} ${o + r} Q ${o} ${o} ${o + r} ${o} L ${W - o - r} ${o} Q ${W - o} ${o} ${W - o} ${o + r} L ${W - o} ${H - o - r} Q ${W - o} ${H - o} ${W - o - r} ${H - o} L ${o + r} ${H - o} Q ${o} ${H - o} ${o} ${H - o - r} Z M ${bandIn} ${bandIn} L ${bandIn} ${H - bandIn} L ${W - bandIn} ${H - bandIn} L ${W - bandIn} ${bandIn} Z`;

  const ho = opts.highlightOutset;
  const hiIn = hasInnerRuffle ? skirtBaseX + innerReachBase : skirtBaseX;

  return {
    id: seg.id,
    label: seg.label,
    color,
    decorMarkup: `
      ${surface.defs}
      <path d="${skirtBackBand}" fill="${surface.isSheer ? surface.fill : ot.isUncoloredWhite ? '#FFFFFF' : surface.recessedFill}" fill-opacity="${surface.isSheer ? '0.45' : '1'}" fill-rule="evenodd" stroke="${hasInnerRuffle ? 'none' : ot.ink}" stroke-width="1.15"/>
      ${outerPleatsDecor.join('')}
    `,
    shadowMarkup: `
      ${outerPleatsShadow.join('')}
      <rect x="${hiIn + 1.5}" y="${hiIn + 1.5}" width="${W - (hiIn + 1.5) * 2}" height="${H - (hiIn + 1.5) * 2}" rx="8" fill="none" stroke="${MANGA_SHADOW_FILL}" stroke-opacity="${(0.14 * surface.shadowFactor).toFixed(2)}" stroke-width="4"/>
    `,
    highlightMarkup: `
      <rect x="${ho}" y="${ho}" width="${W - ho * 2}" height="${H - ho * 2}" rx="20" fill="none" stroke="#F43F5E" stroke-width="3" stroke-dasharray="8 5"/>
      <rect x="${hiIn}" y="${hiIn}" width="${W - hiIn * 2}" height="${H - hiIn * 2}" rx="7" fill="none" stroke="#FFFFFF" stroke-width="2.2" stroke-dasharray="8 5"/>
    `,
  };
}

/**
 * 絲帶邊框子層 C1：最內圈細緞帶滾邊（支援全 6 款緞帶花色與四角 45° 斜接摺痕）
 */
function buildInnerSatinTrimLayer(
  seg: BorderSegmentState,
  W: number,
  H: number,
  customTexture?: CustomTextureRenderContext | null
): RenderedBorderSegment {
  const innerColor = sanitizeHex(seg.color, '#FFFFFF');
  const it = buildMangaTokens(innerColor);
  const surface = resolveRibbonSurface(`border-${seg.id}`, innerColor, seg.pattern, {
    patternScale: 0.78,
    customTexture,
  });

  const trimOut = 29;
  const trimIn = 44.5;
  const innerTrimFrame = `M ${trimOut} ${trimOut + 9} Q ${trimOut} ${trimOut} ${trimOut + 9} ${trimOut} L ${W - trimOut - 9} ${trimOut} Q ${W - trimOut} ${trimOut} ${W - trimOut} ${trimOut + 9} L ${W - trimOut} ${H - trimOut - 9} Q ${W - trimOut} ${H - trimOut} ${W - trimOut - 9} ${H - trimOut} L ${trimOut + 9} ${H - trimOut} Q ${trimOut} ${H - trimOut} ${trimOut} ${H - trimOut - 9} Z M ${trimIn} ${trimIn + 5} L ${trimIn} ${H - trimIn - 5} Q ${trimIn} ${H - trimIn} ${trimIn + 5} ${H - trimIn} L ${W - trimIn - 5} ${H - trimIn} Q ${W - trimIn} ${H - trimIn} ${W - trimIn} ${H - trimIn - 5} L ${W - trimIn} ${trimIn + 5} Q ${W - trimIn} ${trimIn} ${W - trimIn - 5} ${trimIn} L ${trimIn + 5} ${trimIn} Q ${trimIn} ${trimIn} ${trimIn} ${trimIn + 5} Z`;

  const edgeRailsMarkup = surface.hasGoldEdge
    ? `
      <rect x="${trimOut + 2.2}" y="${trimOut + 2.2}" width="${W - (trimOut + 2.2) * 2}" height="${H - (trimOut + 2.2) * 2}" rx="6.5" fill="none" stroke="${surface.goldStroke}" stroke-width="2.1"/>
      <rect x="${trimOut + 2.2}" y="${trimOut + 2.2}" width="${W - (trimOut + 2.2) * 2}" height="${H - (trimOut + 2.2) * 2}" rx="6.5" fill="none" stroke="${surface.goldHighlight}" stroke-width="0.8" stroke-dasharray="3.5 2.5"/>
      <rect x="${trimIn - 2.2}" y="${trimIn - 2.2}" width="${W - (trimIn - 2.2) * 2}" height="${H - (trimIn - 2.2) * 2}" rx="4.5" fill="none" stroke="${surface.goldStroke}" stroke-width="2.1"/>
      <rect x="${trimIn - 2.2}" y="${trimIn - 2.2}" width="${W - (trimIn - 2.2) * 2}" height="${H - (trimIn - 2.2) * 2}" rx="4.5" fill="none" stroke="${surface.goldHighlight}" stroke-width="0.8" stroke-dasharray="3.5 2.5"/>
    `
    : surface.isSheer
      ? `
        <rect x="${trimOut + 2.6}" y="${trimOut + 2.6}" width="${W - (trimOut + 2.6) * 2}" height="${H - (trimOut + 2.6) * 2}" rx="6.5" fill="none" stroke="${it.fill}" stroke-opacity="0.75" stroke-width="1.1"/>
        <rect x="${trimIn - 2.6}" y="${trimIn - 2.6}" width="${W - (trimIn - 2.6) * 2}" height="${H - (trimIn - 2.6) * 2}" rx="4.5" fill="none" stroke="${it.fill}" stroke-opacity="0.75" stroke-width="1.1"/>
      `
      : `
        <rect x="${trimOut + 2.6}" y="${trimOut + 2.6}" width="${W - (trimOut + 2.6) * 2}" height="${H - (trimOut + 2.6) * 2}" rx="6.5" fill="none" stroke="${it.detailInk}" stroke-opacity="${(it.detailInkOpacity * 0.45).toFixed(2)}" stroke-width="0.85" stroke-dasharray="4 2.5"/>
        <rect x="${trimIn - 2.6}" y="${trimIn - 2.6}" width="${W - (trimIn - 2.6) * 2}" height="${H - (trimIn - 2.6) * 2}" rx="4.5" fill="none" stroke="${it.detailInk}" stroke-opacity="${(it.detailInkOpacity * 0.45).toFixed(2)}" stroke-width="0.85" stroke-dasharray="4 2.5"/>
      `;

  const innerDecor = `
    ${surface.defs}
    <rect x="${(trimOut + trimIn) * 0.5}" y="${(trimOut + trimIn) * 0.5}" width="${W - (trimOut + trimIn)}" height="${H - (trimOut + trimIn)}" rx="8" fill="none" stroke="transparent" stroke-width="24"/>
    <path d="${innerTrimFrame}" fill="${surface.fill}" fill-opacity="${surface.fillOpacity}" fill-rule="evenodd" stroke="${it.ink}" stroke-width="1.55" stroke-linejoin="round"/>
    ${edgeRailsMarkup}
    <path d="M ${trimOut + 1} ${trimOut + 1} L ${trimIn} ${trimIn} M ${W - trimOut - 1} ${trimOut + 1} L ${W - trimIn} ${trimIn} M ${W - trimOut - 1} ${H - trimOut - 1} L ${W - trimIn} ${H - trimIn} M ${trimOut + 1} ${H - trimOut - 1} L ${trimIn} ${H - trimIn}" stroke="${it.ink}" stroke-opacity="0.72" stroke-width="1.25" stroke-linecap="round"/>
  `;

  const innerShadow = `
    <rect x="${trimIn + 2.2}" y="${trimIn + 2.2}" width="${W - (trimIn + 2.2) * 2}" height="${H - (trimIn + 2.2) * 2}" rx="5" fill="none" stroke="${MANGA_SHADOW_FILL}" stroke-opacity="${(0.18 * surface.shadowFactor).toFixed(2)}" stroke-width="3.8"/>
    <rect x="${trimOut - 1}" y="${trimOut - 1}" width="${W - (trimOut - 1) * 2}" height="${H - (trimOut - 1) * 2}" rx="8" fill="none" stroke="${MANGA_SHADOW_FILL}" stroke-opacity="${(0.14 * surface.shadowFactor).toFixed(2)}" stroke-width="2.5"/>
  `;

  const innerHighlight = `
    <rect x="${trimOut}" y="${trimOut}" width="${W - trimOut * 2}" height="${H - trimOut * 2}" rx="8" fill="none" stroke="#F43F5E" stroke-width="2.8" stroke-dasharray="6 4"/>
    <rect x="${trimIn}" y="${trimIn}" width="${W - trimIn * 2}" height="${H - trimIn * 2}" rx="5" fill="none" stroke="#FFFFFF" stroke-width="2" stroke-dasharray="6 4"/>
  `;

  return {
    id: seg.id,
    label: seg.label,
    color: innerColor,
    decorMarkup: innerDecor,
    shadowMarkup: innerShadow,
    highlightMarkup: innerHighlight,
  };
}

/**
 * 絲帶邊框子層 C2：最內圈連續相連鏤空蕾絲滾邊
 * 與底層大蕾絲統一畫風：單一連續流暢花瓣內輪廓（徹底消除密集齒狀與瓣間分隔線），
 * 並以 fill-rule="evenodd" 實作真實鏤空橢圓與微孔雕花，讓小卡邊緣優雅透出。
 */
function buildInnerLaceTrimLayer(
  seg: BorderSegmentState,
  W: number,
  H: number
): RenderedBorderSegment {
  const laceColor = sanitizeHex(seg.color, '#FFFFFF');
  const lt = buildMangaTokens(laceColor);
  // 靠近緞帶圈的連續相連平帶精簡為 5px（33.8 → 38.8），剛好完美包覆緞帶與平布套內緣接縫（36..38）
  const trimOut = 33.8;
  const valleyIn = 38.8;
  const shoulderIn = 47.7;
  const crestIn = 52.0;
  const cornerPad = 46.7;

  const outerBand = buildRoundedRectPath(
    trimOut,
    trimOut,
    W - trimOut * 2,
    H - trimOut * 2,
    6.5
  );

  const topCount = scaleEdgeCount(7, W, 380);
  const sideCount = scaleEdgeCount(10, H, 505);
  const topSpan = W - cornerPad * 2;
  const sideSpan = H - cornerPad * 2;
  const topStep = topSpan / topCount;
  const sideStep = sideSpan / sideCount;

  // 建立單一連續相連的向內柔圓花瓣弧線（相鄰花瓣自然銜接，零斷開齒狀線）
  const buildInnerWaveSegments = (
    count: number,
    step: number,
    toWorld: (along: number, inset: number) => [number, number]
  ): string => {
    const segs: string[] = [];
    for (let i = 0; i < count; i++) {
      const s0 = i * step;
      const p = (frac: number, ins: number) => {
        const [wx, wy] = toWorld(s0 + step * frac, ins);
        return `${wx.toFixed(1)} ${wy.toFixed(1)}`;
      };
      segs.push(`C ${p(0.08, valleyIn + 5.2)} ${p(0.18, shoulderIn + 1.4)} ${p(0.28, shoulderIn + 2.6)}`);
      segs.push(`C ${p(0.36, crestIn + 0.4)} ${p(0.44, crestIn + 0.8)} ${p(0.5, crestIn + 0.8)}`);
      segs.push(`C ${p(0.56, crestIn + 0.8)} ${p(0.64, crestIn + 0.4)} ${p(0.72, shoulderIn + 2.6)}`);
      segs.push(`C ${p(0.82, shoulderIn + 1.4)} ${p(0.92, valleyIn + 5.2)} ${p(1, valleyIn)}`);
    }
    return segs.join(' ');
  };

  const topInner = buildInnerWaveSegments(topCount, topStep, (a, ins) => [cornerPad + a, ins]);
  const rightInner = buildInnerWaveSegments(sideCount, sideStep, (a, ins) => [W - ins, cornerPad + a]);
  const bottomInner = buildInnerWaveSegments(topCount, topStep, (a, ins) => [W - cornerPad - a, H - ins]);
  const leftInner = buildInnerWaveSegments(sideCount, sideStep, (a, ins) => [ins, H - cornerPad - a]);

  // 四個內轉角以平滑圓弧銜接相鄰邊，零空隙且無重疊雜線
  const cTR = `Q ${(W - valleyIn).toFixed(1)} ${valleyIn.toFixed(1)} ${(W - valleyIn).toFixed(1)} ${cornerPad.toFixed(1)}`;
  const cBR = `Q ${(W - valleyIn).toFixed(1)} ${(H - valleyIn).toFixed(1)} ${(W - cornerPad).toFixed(1)} ${(H - valleyIn).toFixed(1)}`;
  const cBL = `Q ${valleyIn.toFixed(1)} ${(H - valleyIn).toFixed(1)} ${valleyIn.toFixed(1)} ${(H - cornerPad).toFixed(1)}`;
  const cTL = `Q ${valleyIn.toFixed(1)} ${valleyIn.toFixed(1)} ${cornerPad.toFixed(1)} ${valleyIn.toFixed(1)}`;

  const innerScallopContour = `M ${cornerPad.toFixed(1)} ${valleyIn.toFixed(1)} ${topInner} ${cTR} ${rightInner} ${cBR} ${bottomInner} ${cBL} ${leftInner} ${cTL} Z`;

  const eyeletCutouts: string[] = [];
  const detailParts: string[] = [];

  const toWorldPoint = (
    cx: number,
    cy: number,
    angleDeg: number,
    lx: number,
    ly: number
  ): [number, number] => {
    const rad = (angleDeg * Math.PI) / 180;
    const c = Math.cos(rad);
    const s = Math.sin(rad);
    return [cx + lx * c - ly * s, cy + lx * s + ly * c];
  };

  const stitchOp = (lt.detailInkOpacity * 0.46).toFixed(2);
  const eyeletOp = (lt.detailInkOpacity * 0.68).toFixed(2);
  const sideOp = (lt.detailInkOpacity * 0.54).toFixed(2);

  // 每朵內圈蕾絲花瓣：真實鏤空橢圓花孔 ＋ 兩側小圓孔 ＋ 細緻繡花弧線 ＋ 波峰微珠點
  const pushInnerArchDetail = (cx: number, cy: number, angle: number, stepW: number) => {
    const hw = stepW * 0.5;
    const sideX = hw * 0.5;

    const [ex, ey] = toWorldPoint(cx, cy, angle, 0, 44.4);
    eyeletCutouts.push(buildRotatedEllipseSubpath(ex, ey, 3.2, 2.1, angle));

    const [sx1, sy1] = toWorldPoint(cx, cy, angle, -sideX, 41.6);
    const [sx2, sy2] = toWorldPoint(cx, cy, angle, sideX, 41.6);
    eyeletCutouts.push(buildRotatedEllipseSubpath(sx1, sy1, 1.3, 1.3, angle));
    eyeletCutouts.push(buildRotatedEllipseSubpath(sx2, sy2, 1.3, 1.3, angle));

    detailParts.push(
      `<g transform="translate(${cx.toFixed(1)} ${cy.toFixed(1)}) rotate(${angle})">
        <path d="M ${(-hw * 0.72).toFixed(1)} 39.4 Q 0 51.4 ${(hw * 0.72).toFixed(1)} 39.4" fill="none" stroke="${lt.detailInk}" stroke-opacity="${stitchOp}" stroke-width="0.82" stroke-dasharray="2.2 1.8" stroke-linecap="round"/>
        <ellipse cx="0" cy="44.4" rx="3.2" ry="2.1" fill="none" stroke="${lt.detailInk}" stroke-opacity="${eyeletOp}" stroke-width="0.85"/>
        <circle cx="${(-sideX).toFixed(1)}" cy="41.6" r="1.3" fill="none" stroke="${lt.detailInk}" stroke-opacity="${sideOp}" stroke-width="0.75"/>
        <circle cx="${sideX.toFixed(1)}" cy="41.6" r="1.3" fill="none" stroke="${lt.detailInk}" stroke-opacity="${sideOp}" stroke-width="0.75"/>
        <circle cx="0" cy="53.8" r="1.25" fill="${lt.fill}" stroke="${lt.ink}" stroke-width="0.85"/>
      </g>`
    );
  };

  for (let i = 0; i < topCount; i++) {
    const x = cornerPad + (i + 0.5) * topStep;
    pushInnerArchDetail(x, 0, 0, topStep);
    pushInnerArchDetail(x, H, 180, topStep);
  }
  for (let i = 0; i < sideCount; i++) {
    const y = cornerPad + (i + 0.5) * sideStep;
    pushInnerArchDetail(W, y, 90, sideStep);
    pushInnerArchDetail(0, y, -90, sideStep);
  }

  // 四角細緻鏤空圓孔收口
  const cornerEyelets: Array<[number, number]> = [
    [38.2, 38.2],
    [W - 38.2, 38.2],
    [W - 38.2, H - 38.2],
    [38.2, H - 38.2],
  ];
  for (const [cx, cy] of cornerEyelets) {
    eyeletCutouts.push(buildRotatedEllipseSubpath(cx, cy, 1.25, 1.25, 0));
    detailParts.push(
      `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="1.25" fill="none" stroke="${lt.detailInk}" stroke-opacity="${eyeletOp}" stroke-width="0.75"/>`
    );
  }

  const fullInnerLacePath = `${outerBand} ${innerScallopContour} ${eyeletCutouts.join(' ')}`;

  const decorMarkup = `
    <rect x="39" y="39" width="${W - 78}" height="${H - 78}" rx="6.5" fill="none" stroke="transparent" stroke-width="24"/>
    <path d="${fullInnerLacePath}" fill="${lt.fill}" fill-rule="evenodd" stroke="none"/>
    <path d="${outerBand}" fill="none" stroke="${lt.ink}" stroke-width="1.35" stroke-linejoin="round"/>
    <path d="${innerScallopContour}" fill="none" stroke="${lt.ink}" stroke-width="1.35" stroke-linejoin="round"/>
    <rect x="36.3" y="36.3" width="${W - 72.6}" height="${H - 72.6}" rx="5" fill="none" stroke="${lt.detailInk}" stroke-opacity="${(lt.detailInkOpacity * 0.48).toFixed(2)}" stroke-width="0.8" stroke-dasharray="3.5 2.5"/>
    ${detailParts.join('')}
  `;

  const shadowMarkup = `
    <g transform="translate(1.5 2.4)">
      <path d="${fullInnerLacePath}" fill="${MANGA_SHADOW_FILL}" fill-opacity="0.13" fill-rule="evenodd"/>
    </g>
  `;

  const highlightMarkup = `
    <rect x="${trimOut}" y="${trimOut}" width="${W - trimOut * 2}" height="${H - trimOut * 2}" rx="9" fill="none" stroke="#F43F5E" stroke-width="2.8" stroke-dasharray="6 4"/>
    <rect x="${crestIn}" y="${crestIn}" width="${W - crestIn * 2}" height="${H - crestIn * 2}" rx="6" fill="none" stroke="#FFFFFF" stroke-width="2" stroke-dasharray="6 4"/>
  `;

  return {
    id: seg.id,
    label: seg.label,
    color: laceColor,
    decorMarkup,
    shadowMarkup,
    highlightMarkup,
  };
}

/**
 * 風格 A｜絲帶痛卡套風（三層可組合邊框＋水玉／格紋／雪紡／自訂材質）：
 * 1. 底層（可選）：ribbon_lace_skirt — 超出 B8 卡緣的寬版大蕾絲裙邊
 * 2. 中層（必選）：ribbon_outer（單層／雙層外圈／平布套）＋ 可選 ribbon_mid（雙層內圈疊加緞帶）
 * 3. 最內圈（可選）：ribbon_inner — 細緞帶滾邊／細蕾絲滾邊／不壓邊
 */
function renderRibbonItaBorders(
  segments: BorderSegmentState[],
  carrier: CarrierGeometry,
  ribbonBorderConfig?: RibbonBorderConfig,
  options?: { customTexture?: CustomTextureRenderContext | null }
): RenderedBorderSegment[] {
  const W = carrier.viewBoxWidth;
  const H = carrier.viewBoxHeight;
  const cfg = normalizeRibbonBorderConfig(ribbonBorderConfig);
  const rendered: RenderedBorderSegment[] = [];

  // 1. 底層大蕾絲裙邊（選配）
  if (cfg.outerLace) {
    const laceSeg = segments.find((s) => s.id === 'ribbon_lace_skirt') ?? {
      id: 'ribbon_lace_skirt',
      label: '底層大蕾絲裙邊',
      color: '#FFFFFF',
    };
    rendered.push(buildOuterLaceSkirtLayer(laceSeg, W, H));
  }

  // 2. 中層主體：布套（無皺褶平布邊框）或 單／雙層立體緞帶裙邊
  const outerSeg = segments.find((s) => s.id === 'ribbon_outer') ?? {
    id: 'ribbon_outer',
    label:
      cfg.ribbonLayers === 'fabric'
        ? '平布套邊框'
        : cfg.ribbonLayers === 2
          ? '外層緞帶裙邊'
          : '外側粗緞帶裙邊',
    color: '#E87996',
  };

  if (cfg.ribbonLayers === 'fabric') {
    rendered.push(buildFlatFabricBorderLayer(outerSeg, W, H, options?.customTexture));
  } else {
    rendered.push(
      buildPleatedRibbonSkirtLayer(outerSeg, W, H, {
        baseInset: 36,
        topPleatCount: scaleEdgeCount(11, W, 380),
        sidePleatCount: scaleEdgeCount(15, H, 505),
        halfInner: 13.2,
        halfOuterRaised: 18,
        halfOuterRecessed: 16.5,
        outReachRaised: 52,
        outReachRecessed: 49,
        cornerOutReach: 52,
        backBandOutset: -7,
        highlightOutset: -16,
        innerRuffleReach:
          cfg.innerTrim === 'none' ? (cfg.ribbonLayers === 1 ? 10 : 6) : 0,
        customTexture: options?.customTexture,
      })
    );

    // 2B. 中層內圈疊加緞帶裙邊（選配：雙層模式）
    if (cfg.ribbonLayers === 2) {
      const midSeg = segments.find((s) => s.id === 'ribbon_mid') ?? {
        id: 'ribbon_mid',
        label: '內層緞帶裙邊',
        color: '#FFFFFF',
      };
      rendered.push(
        buildPleatedRibbonSkirtLayer(midSeg, W, H, {
          baseInset: 36,
          topPleatCount: scaleEdgeCount(11, W, 380),
          sidePleatCount: scaleEdgeCount(15, H, 505),
          halfInner: 12.5,
          halfOuterRaised: 15.8,
          halfOuterRecessed: 14,
          outReachRaised: 32,
          outReachRecessed: 29.5,
          cornerOutReach: 32,
          backBandOutset: 11,
          highlightOutset: 3,
          innerRuffleReach: cfg.innerTrim === 'none' ? 10 : 0,
          customTexture: options?.customTexture,
        })
      );
    }
  }

  // 3. 最內圈滾邊（選配：細緞帶／細蕾絲／無）
  if (cfg.innerTrim === 'satin') {
    const innerSeg = segments.find((s) => s.id === 'ribbon_inner') ?? {
      id: 'ribbon_inner',
      label: '內側細緞帶滾邊',
      color: '#FFFFFF',
    };
    rendered.push(buildInnerSatinTrimLayer(innerSeg, W, H, options?.customTexture));
  } else if (cfg.innerTrim === 'lace') {
    const innerSeg = segments.find((s) => s.id === 'ribbon_inner') ?? {
      id: 'ribbon_inner',
      label: '內側細蕾絲滾邊',
      color: '#FFFFFF',
    };
    rendered.push(buildInnerLaceTrimLayer(innerSeg, W, H));
  }

  return rendered;
}

/**
 * 風格 B｜奶油膠浮雕風（Milestone 6.5 荷葉邊浪花嘴擠花，日系漫畫線稿版）：
 * 沿 B8 四周連續擠出波浪荷葉褶邊，拆分為 A/B 交錯波段（支援單色連續浪花／雙色交錯浪花）。
 * 注：貝殼／玫瑰花嘴紋路列為後續擴充款式。
 */
function renderCreamGlueBorders(
  segments: BorderSegmentState[],
  carrier: CarrierGeometry
): RenderedBorderSegment[] {
  const W = carrier.viewBoxWidth;
  const H = carrier.viewBoxHeight;
  const segA = segments.find((s) => s.id === 'cream_odd') ?? {
    id: 'cream_odd',
    label: '荷葉擠花 A 區',
    color: '#F29BB5',
  };
  const segB = segments.find((s) => s.id === 'cream_even') ?? {
    id: 'cream_even',
    label: '荷葉擠花 B 區',
    color: '#FFFFFF',
  };

  const colorA = sanitizeHex(segA.color, '#FFFFFF');
  const colorB = sanitizeHex(segB.color, '#FFFFFF');

  // 四周連續荷葉波浪擠花採樣（中心距邊 20px，浪花總厚 ~31px，內緣止於 ~36px，嚴格避開安全區 46px）
  const ruffleSamples = sampleOrientedPerimeter(
    W,
    H,
    20,
    20,
    scaleEdgeCount(12, W, 380),
    scaleEdgeCount(16, H, 505)
  );

  const buildRuffleMarkup = (
    subset: PerimeterSample[],
    hex: string
  ): { decor: string; shadow: string; highlight: string } => {
    const t = buildMangaTokens(hex);

    const decor = subset
      .map((p) => {
        // 每組為「荷葉邊浪花嘴」雕塑褶片：外緣束緊、內緣呈自然 S 形雙波浪荷葉捲邊＋花嘴細齒壓紋
        const scale = p.isCorner ? 1.12 : 1;
        return `
          <g transform="translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) rotate(${p.angle}) scale(${scale})">
            <!-- 浪花褶片主體（未上色為俐落黑邊＋純白填充） -->
            <path d="M -16.5 -9.5 C -14.5 -16 -6 -16.2 0 -13.2 C 6 -16.2 14.5 -16 16.5 -9.5 C 18.4 -3.2 17.6 7.8 12.6 13.6 C 7.8 18.2 2.4 13.8 0 15.8 C -2.4 13.8 -7.8 18.2 -12.6 13.6 C -17.6 7.8 -18.4 -3.2 -16.5 -9.5 Z" fill="${t.fill}" stroke="${t.ink}" stroke-width="1.5" stroke-linejoin="round"/>
            <!-- 浪花底緣賽璐璐柔和暗面 -->
            ${
              !t.isUncoloredWhite
                ? `<path d="M -13.5 9.2 C -9 14.6 -3.5 11.4 0 13.4 C 3.5 11.4 9 14.6 13.5 9.2 C 11 15.8 5.2 15.6 0 14.8 C -5.2 15.6 -11 15.8 -13.5 9.2 Z" fill="${t.shade}" fill-opacity="${t.shadeOpacity.toFixed(2)}"/>`
                : ''
            }
            <!-- 荷葉邊花嘴細齒放射壓紋（3 條俐落彎折墨線） -->
            <path d="M -9.2 -11.4 C -10.8 -3 -9.4 5.2 -6.2 11.8" fill="none" stroke="${t.detailInk}" stroke-opacity="${(t.detailInkOpacity * 0.78).toFixed(2)}" stroke-width="1.05" stroke-linecap="round"/>
            <path d="M 0 -11.2 C 0.8 -2.8 -0.6 5.4 0 12.4" fill="none" stroke="${t.detailInk}" stroke-opacity="${(t.detailInkOpacity * 0.78).toFixed(2)}" stroke-width="1.05" stroke-linecap="round"/>
            <path d="M 9.2 -11.4 C 10.8 -3 9.4 5.2 6.2 11.8" fill="none" stroke="${t.detailInk}" stroke-opacity="${(t.detailInkOpacity * 0.78).toFixed(2)}" stroke-width="1.05" stroke-linecap="round"/>
            <!-- 荷葉捲邊反折線 -->
            <path d="M -11.5 9.6 C -7 12.6 -3 9.6 0 11.2 C 3 9.6 7 12.6 11.5 9.6" fill="none" stroke="${t.detailInk}" stroke-opacity="${(t.detailInkOpacity * 0.52).toFixed(2)}" stroke-width="0.9" stroke-linecap="round"/>
            <!-- 奶油波峰漫畫亮點高光 -->
            ${
              t.glintOpacity > 0
                ? `<path d="M -10.5 -7.5 C -5.5 -10.8 -1.8 -8.8 1.5 -10.2" fill="none" stroke="#FFFFFF" stroke-opacity="${t.glintOpacity.toFixed(2)}" stroke-width="2.4" stroke-linecap="round"/>
                   <circle cx="8.2" cy="-7.6" r="1.8" fill="#FFFFFF" fill-opacity="${t.glintOpacity.toFixed(2)}"/>`
                : ''
            }
          </g>
        `;
      })
      .join('');

    const shadow = subset
      .map((p) => {
        const scale = p.isCorner ? 1.12 : 1;
        return `
          <g transform="translate(${(p.x + 2).toFixed(1)} ${(p.y + 3).toFixed(1)}) rotate(${p.angle}) scale(${scale})">
            <path d="M -15.5 -8.5 C -13.5 -15 -5 -15.2 0 -12.4 C 5 -15.2 13.5 -15 15.5 -8.5 C 17.2 -2.4 16.5 7.4 12 13 C 7.4 17.2 2.2 13.2 0 15 C -2.2 13.2 -7.4 17.2 -12 13 C -16.5 7.4 -17.2 -2.4 -15.5 -8.5 Z" fill="${MANGA_SHADOW_FILL}" fill-opacity="0.16"/>
          </g>
        `;
      })
      .join('');

    const highlight = subset
      .map((p) => {
        const scale = p.isCorner ? 1.12 : 1;
        return `
          <g transform="translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) rotate(${p.angle}) scale(${scale})">
            <rect x="-17.5" y="-16" width="35" height="33" rx="12" fill="none" stroke="#F43F5E" stroke-width="2.2" stroke-dasharray="5 3"/>
          </g>
        `;
      })
      .join('');

    return { decor, shadow, highlight };
  };

  const oddPts = ruffleSamples.filter((p) => p.index % 2 === 0);
  const evenPts = ruffleSamples.filter((p) => p.index % 2 === 1);

  const oddRender = buildRuffleMarkup(oddPts, colorA);
  const evenRender = buildRuffleMarkup(evenPts, colorB);

  return [
    {
      id: segA.id,
      label: segA.label,
      color: colorA,
      decorMarkup: oddRender.decor,
      shadowMarkup: oddRender.shadow,
      highlightMarkup: oddRender.highlight,
    },
    {
      id: segB.id,
      label: segB.label,
      color: colorB,
      decorMarkup: evenRender.decor,
      shadowMarkup: evenRender.shadow,
      highlightMarkup: evenRender.highlight,
    },
  ];
}

/**
 * 風格 C｜韓系貼紙咕卡風（日系向量插畫／漫畫線稿版）：
 * - 底框：精緻金屬雙線鑲邊框＋四角漫畫星點角花（俐落黑邊＋金屬反光）
 * - 水鑽：交錯「四爪八角切面圓鑽」與「菱形馬眼鑽」（清晰台面切線＋漫畫閃點）
 */
function renderKoreanGukaBorders(
  segments: BorderSegmentState[],
  carrier: CarrierGeometry
): RenderedBorderSegment[] {
  const W = carrier.viewBoxWidth;
  const H = carrier.viewBoxHeight;
  const baseSeg = segments.find((s) => s.id === 'rhinestone_base') ?? {
    id: 'rhinestone_base',
    label: '細鑽金屬底框',
    color: '#D4AF37',
  };
  const gemSeg = segments.find((s) => s.id === 'rhinestone_gems') ?? {
    id: 'rhinestone_gems',
    label: '閃耀爪鑽亮片',
    color: '#FFFFFF',
  };

  const baseColor = sanitizeHex(baseSeg.color, '#FFFFFF');
  const bt = buildMangaTokens(baseColor);

  const gemColor = sanitizeHex(gemSeg.color, '#FFFFFF');
  const gt = buildMangaTokens(gemColor);

  // 雙重金屬框體（外條寬 8px 帶黑邊外輪廓與內輪廓 + 細內線 + 四角星花角飾）
  const outerBezelFrame = `M 9 23 Q 9 9 23 9 L ${W - 23} 9 Q ${W - 9} 9 ${W - 9} 23 L ${W - 9} ${H - 23} Q ${W - 9} ${H - 9} ${W - 23} ${H - 9} L 23 ${H - 9} Q 9 ${H - 9} 9 ${H - 23} Z M 17 23 L 17 ${H - 23} Q 17 ${H - 17} 23 ${H - 17} L ${W - 23} ${H - 17} Q ${W - 17} ${H - 17} ${W - 17} ${H - 23} L ${W - 17} 23 Q ${W - 17} 17 ${W - 23} 17 L 23 17 Q 17 17 17 23 Z`;

  const cornerBrackets = [
    { x: 26, y: 26, sx: 1, sy: 1 },
    { x: W - 26, y: 26, sx: -1, sy: 1 },
    { x: W - 26, y: H - 26, sx: -1, sy: -1 },
    { x: 26, y: H - 26, sx: 1, sy: -1 },
  ]
    .map(
      (c) => `
      <g transform="translate(${c.x} ${c.y}) scale(${c.sx} ${c.sy})">
        <path d="M 0 18 L 0 4 Q 0 0 4 0 L 18 0" fill="none" stroke="${bt.ink}" stroke-width="2.8" stroke-linecap="round"/>
        <path d="M 0 18 L 0 4 Q 0 0 4 0 L 18 0" fill="none" stroke="${bt.fill}" stroke-width="1.3" stroke-linecap="round"/>
        <path d="M 6 1 L 7.4 4.6 L 11 6 L 7.4 7.4 L 6 11 L 4.6 7.4 L 1 6 L 4.6 4.6 Z" fill="${bt.fill}" stroke="${bt.ink}" stroke-width="1" stroke-linejoin="round"/>
      </g>
    `
    )
    .join('');

  const baseDecor = `
    <rect x="13" y="13" width="${W - 26}" height="${H - 26}" rx="14" fill="none" stroke="transparent" stroke-width="20"/>
    <path d="${outerBezelFrame}" fill="${bt.fill}" fill-rule="evenodd" stroke="${bt.ink}" stroke-width="1.4" stroke-linejoin="round"/>
    ${
      bt.glintOpacity > 0
        ? `<rect x="12.2" y="12.2" width="${W - 24.4}" height="${H - 24.4}" rx="12" fill="none" stroke="#FFFFFF" stroke-opacity="${(bt.glintOpacity * 0.65).toFixed(2)}" stroke-width="1.6"/>`
        : ''
    }
    <rect x="22" y="22" width="${W - 44}" height="${H - 44}" rx="9" fill="none" stroke="${bt.ink}" stroke-opacity="0.72" stroke-width="1.1" stroke-dasharray="6 4"/>
    ${cornerBrackets}
  `;

  const baseShadow = `
    <rect x="14.5" y="14.5" width="${W - 29}" height="${H - 29}" rx="13" fill="none" stroke="${MANGA_SHADOW_FILL}" stroke-opacity="0.18" stroke-width="6"/>
  `;

  const baseHighlight = `
    <rect x="8.5" y="8.5" width="${W - 17}" height="${H - 17}" rx="15" fill="none" stroke="#F43F5E" stroke-width="3" stroke-dasharray="7 4"/>
  `;

  // 沿細框均勻鑲嵌的切面爪鑽（每顆自帶透明熱區，點擊精準不誤觸）
  const gemPoints = sampleOrientedPerimeter(
    W,
    H,
    13,
    13,
    scaleEdgeCount(14, W, 380),
    scaleEdgeCount(18, H, 505)
  );
  const gemDecor = gemPoints
    .map((p, idx) => {
      const tx = p.x.toFixed(1);
      const ty = p.y.toFixed(1);

      if (idx % 2 === 0) {
        // 四爪切面圓鑽（帶內八邊台面與四顆迷你鑲爪）
        return `
          <g transform="translate(${tx} ${ty})">
            <circle cx="0" cy="0" r="8" fill="transparent"/>
            <circle cx="0" cy="0" r="5.2" fill="${gt.fill}" stroke="${gt.ink}" stroke-width="1.25"/>
            <polygon points="0,-3.2 2.4,-2.2 3.2,0 2.4,2.2 0,3.2 -2.4,2.2 -3.2,0 -2.4,-2.2" fill="${gt.tint}" fill-opacity="${gt.isUncoloredWhite ? '0' : '0.45'}" stroke="${gt.detailInk}" stroke-opacity="${(gt.detailInkOpacity * 0.62).toFixed(2)}" stroke-width="0.7"/>
            <path d="M 0 -5 L 0 -3.2 M 5 0 L 3.2 0 M 0 5 L 0 3.2 M -5 0 L -3.2 0" stroke="${gt.detailInk}" stroke-opacity="${(gt.detailInkOpacity * 0.52).toFixed(2)}" stroke-width="0.65"/>
            <!-- 四顆鑲爪圓點 -->
            <circle cx="-3.6" cy="-3.6" r="1.15" fill="#FFFFFF" stroke="${gt.ink}" stroke-width="0.75"/>
            <circle cx="3.6" cy="-3.6" r="1.15" fill="#FFFFFF" stroke="${gt.ink}" stroke-width="0.75"/>
            <circle cx="3.6" cy="3.6" r="1.15" fill="#FFFFFF" stroke="${gt.ink}" stroke-width="0.75"/>
            <circle cx="-3.6" cy="3.6" r="1.15" fill="#FFFFFF" stroke="${gt.ink}" stroke-width="0.75"/>
            ${
              gt.glintOpacity > 0
                ? `<circle cx="-1.3" cy="-1.3" r="1.35" fill="#FFFFFF" fill-opacity="${gt.glintOpacity.toFixed(2)}"/>`
                : ''
            }
          </g>
        `;
      }

      // 切面菱形馬眼鑽（順著邊框切線方向延展）
      return `
        <g transform="translate(${tx} ${ty}) rotate(${p.angle})">
          <circle cx="0" cy="0" r="7.5" fill="transparent"/>
          <polygon points="-5.6,0 0,-3.8 5.6,0 0,3.8" fill="${gt.fill}" stroke="${gt.ink}" stroke-width="1.2" stroke-linejoin="round"/>
          <polygon points="-2.8,0 0,-1.8 2.8,0 0,1.8" fill="${gt.tint}" fill-opacity="${gt.isUncoloredWhite ? '0' : '0.48'}" stroke="${gt.detailInk}" stroke-opacity="${(gt.detailInkOpacity * 0.58).toFixed(2)}" stroke-width="0.65"/>
          <line x1="-5.2" y1="0" x2="-2.8" y2="0" stroke="${gt.detailInk}" stroke-opacity="0.5" stroke-width="0.65"/>
          <line x1="2.8" y1="0" x2="5.2" y2="0" stroke="${gt.detailInk}" stroke-opacity="0.5" stroke-width="0.65"/>
          ${
            gt.glintOpacity > 0
              ? `<circle cx="-1.2" cy="-0.8" r="1" fill="#FFFFFF" fill-opacity="${gt.glintOpacity.toFixed(2)}"/>`
              : ''
          }
        </g>
      `;
    })
    .join('');

  const gemShadow = gemPoints
    .map(
      (p) =>
        `<circle cx="${(p.x + 1.2).toFixed(1)}" cy="${(p.y + 1.6).toFixed(1)}" r="4.4" fill="${MANGA_SHADOW_FILL}" fill-opacity="0.16"/>`
    )
    .join('');

  const gemHighlight = gemPoints
    .map(
      (p) =>
        `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="6.8" fill="none" stroke="#F43F5E" stroke-width="1.8"/>`
    )
    .join('');

  return [
    {
      id: baseSeg.id,
      label: baseSeg.label,
      color: baseColor,
      decorMarkup: baseDecor,
      shadowMarkup: baseShadow,
      highlightMarkup: baseHighlight,
    },
    {
      id: gemSeg.id,
      label: gemSeg.label,
      color: gemColor,
      decorMarkup: gemDecor,
      shadowMarkup: gemShadow,
      highlightMarkup: gemHighlight,
    },
  ];
}

/** 依套版風格與載體幾何規格渲染固定底層邊框的所有分區（不可移動、各分區獨立換色與花色） */
export function renderTemplateBorderSegments(
  templateId: TemplateStyleId,
  segments: BorderSegmentState[],
  ribbonBorderConfig?: RibbonBorderConfig,
  carrier: CarrierGeometry = DEFAULT_CARRIER_GEOMETRY,
  options?: { customTexture?: CustomTextureRenderContext | null }
): RenderedBorderSegment[] {
  switch (templateId) {
    case 'ribbon_ita':
      return renderRibbonItaBorders(segments, carrier, ribbonBorderConfig, options);
    case 'cream_glue':
      return renderCreamGlueBorders(segments, carrier);
    case 'korean_guka':
      return renderKoreanGukaBorders(segments, carrier);
  }
}
