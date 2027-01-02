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

/**
 * 絲帶邊框子層 A：底層寬版大蕾絲裙邊（選配，自然外擴超出 B8 卡套與中層緞帶外緣）
 */
function buildOuterLaceSkirtLayer(
  seg: BorderSegmentState,
  W: number,
  H: number
): RenderedBorderSegment {
  const laceColor = sanitizeHex(seg.color, '#FFFFFF');
  const lt = buildMangaTokens(laceColor);
  const baseX = 24;
  const baseY = 24;
  const topScallops = scaleEdgeCount(12, W, 380);
  const sideScallops = scaleEdgeCount(16, H, 505);

  const decorParts: string[] = [];
  const shadowParts: string[] = [];

  const pushPetal = (
    cx: number,
    cy: number,
    angle: number,
    halfW: number,
    outReach: number
  ) => {
    const petalPath = `M ${(-halfW).toFixed(1)} 4 C ${(-halfW * 1.08).toFixed(1)} ${(-outReach * 0.62).toFixed(1)} ${(-halfW * 0.62).toFixed(1)} ${(-outReach).toFixed(1)} 0 ${(-outReach).toFixed(1)} C ${(halfW * 0.62).toFixed(1)} ${(-outReach).toFixed(1)} ${(halfW * 1.08).toFixed(1)} ${(-outReach * 0.62).toFixed(1)} ${halfW.toFixed(1)} 4 Z`;

    shadowParts.push(
      `<g transform="translate(${(cx + 2).toFixed(1)} ${(cy + 3).toFixed(1)}) rotate(${angle})">
        <path d="${petalPath}" fill="${MANGA_SHADOW_FILL}" fill-opacity="0.13"/>
      </g>`
    );

    decorParts.push(
      `<g transform="translate(${cx.toFixed(1)} ${cy.toFixed(1)}) rotate(${angle})">
        <path d="${petalPath}" fill="${lt.fill}" stroke="${lt.ink}" stroke-width="1.4" stroke-linejoin="round"/>
        <!-- 透空雕花蕾絲孔洞（配置於外露花瓣區段，不被中層緞帶遮蓋） -->
        <path d="M ${(-halfW * 0.62).toFixed(1)} ${(-outReach * 0.68).toFixed(1)} Q 0 ${(-outReach * 0.94).toFixed(1)} ${(halfW * 0.62).toFixed(1)} ${(-outReach * 0.68).toFixed(1)}" fill="none" stroke="${lt.detailInk}" stroke-opacity="${(lt.detailInkOpacity * 0.45).toFixed(2)}" stroke-width="0.85" stroke-dasharray="2.6 2"/>
        <ellipse cx="0" cy="${(-outReach * 0.78).toFixed(1)}" rx="${(halfW * 0.28).toFixed(1)}" ry="${(outReach * 0.1).toFixed(1)}" fill="#FFFFFF" stroke="${lt.detailInk}" stroke-opacity="${(lt.detailInkOpacity * 0.65).toFixed(2)}" stroke-width="0.9"/>
        <circle cx="${(-halfW * 0.46).toFixed(1)}" cy="${(-outReach * 0.66).toFixed(1)}" r="1.7" fill="#FFFFFF" stroke="${lt.detailInk}" stroke-opacity="${(lt.detailInkOpacity * 0.55).toFixed(2)}" stroke-width="0.75"/>
        <circle cx="${(halfW * 0.46).toFixed(1)}" cy="${(-outReach * 0.66).toFixed(1)}" r="1.7" fill="#FFFFFF" stroke="${lt.detailInk}" stroke-opacity="${(lt.detailInkOpacity * 0.55).toFixed(2)}" stroke-width="0.75"/>
        <!-- 花瓣頂端珠點花邊（ピコット） -->
        <circle cx="0" cy="${(-outReach - 2.6).toFixed(1)}" r="2.1" fill="${lt.fill}" stroke="${lt.ink}" stroke-width="1"/>
        <circle cx="${(-halfW * 0.46).toFixed(1)}" cy="${(-outReach + 1.4).toFixed(1)}" r="1.55" fill="${lt.fill}" stroke="${lt.ink}" stroke-width="0.9"/>
        <circle cx="${(halfW * 0.46).toFixed(1)}" cy="${(-outReach + 1.4).toFixed(1)}" r="1.55" fill="${lt.fill}" stroke="${lt.ink}" stroke-width="0.9"/>
      </g>`
    );
  };

  // 四角扇形展開大蕾絲瓣（每角 3 瓣）
  const corners = [
    { x: baseX + 6, y: baseY + 6, baseAngle: -45 },
    { x: W - baseX - 6, y: baseY + 6, baseAngle: 45 },
    { x: W - baseX - 6, y: H - baseY - 6, baseAngle: 135 },
    { x: baseX + 6, y: H - baseY - 6, baseAngle: 225 },
  ];
  for (const c of corners) {
    for (const delta of [-28, 0, 28]) {
      pushPetal(c.x, c.y, c.baseAngle + delta, 15, 63);
    }
  }

  // 上／下邊蕾絲花瓣
  const topLeft = baseX + 20;
  const topRight = W - baseX - 20;
  for (let i = 0; i < topScallops; i++) {
    const x = topLeft + ((topRight - topLeft) * (i + 0.5)) / topScallops;
    pushPetal(x, baseY, 0, 16.5, 62);
    pushPetal(x, H - baseY, 180, 16.5, 62);
  }

  // 左／右邊蕾絲花瓣
  const sideTop = baseY + 20;
  const sideBottom = H - baseY - 20;
  for (let i = 0; i < sideScallops; i++) {
    const y = sideTop + ((sideBottom - sideTop) * (i + 0.5)) / sideScallops;
    pushPetal(baseX, y, -90, 16.5, 62);
    pushPetal(W - baseX, y, 90, 16.5, 62);
  }

  // 底層寬環帶（避免花瓣根部露空並確保容易點擊選取）
  const backingPath = `M -22 14 Q -22 -22 14 -22 L ${W - 14} -22 Q ${W + 22} -22 ${W + 22} 14 L ${W + 22} ${H - 14} Q ${W + 22} ${H + 22} ${W - 14} ${H + 22} L 14 ${H + 22} Q -22 ${H + 22} -22 ${H - 14} Z M 34 34 L 34 ${H - 34} L ${W - 34} ${H - 34} L ${W - 34} 34 Z`;

  return {
    id: seg.id,
    label: seg.label,
    color: laceColor,
    decorMarkup: `
      <path d="${backingPath}" fill="${lt.fill}" fill-rule="evenodd" stroke="none"/>
      ${decorParts.join('')}
    `,
    shadowMarkup: shadowParts.join(''),
    highlightMarkup: `
      <rect x="-40" y="-40" width="${W + 80}" height="${H + 80}" rx="34" fill="none" stroke="#F43F5E" stroke-width="3" stroke-dasharray="8 5"/>
      <rect x="-16" y="-16" width="${W + 32}" height="${H + 32}" rx="24" fill="none" stroke="#FFFFFF" stroke-width="2" stroke-dasharray="6 5"/>
    `,
  };
}

/**
 * 絲帶邊框子層 B：中層立體盒褶緞帶裙邊（支援單層外圈／雙層內外疊加與全 6 款緞帶花色）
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
  }
): RenderedBorderSegment {
  const color = sanitizeHex(seg.color, '#FFFFFF');
  const ot = buildMangaTokens(color);
  const surface = resolveRibbonSurface(`border-${seg.id}`, color, seg.pattern);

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
          !ot.isUncoloredWhite && isRaised && !surface.isSheer
            ? `<path d="M ${(-halfOuter + 2).toFixed(1)} ${(-outReach + 2).toFixed(1)} L ${(-inHalf + 1.5).toFixed(1)} ${(inReach - 1).toFixed(1)} L ${(-inHalf + 5).toFixed(1)} ${(inReach - 1).toFixed(1)} L ${(-halfOuter + 5.5).toFixed(1)} ${(-outReach + 1.5).toFixed(1)} Z" fill="${ot.shade}" fill-opacity="${(ot.shadeOpacity * 0.5).toFixed(2)}"/>`
            : ''
        }
        <path d="M ${(-inHalf * 0.45).toFixed(1)} ${creaseStartY.toFixed(1)} L ${(-halfOuter * 0.52).toFixed(1)} ${(-outReach + 3.2).toFixed(1)} M ${(inHalf * 0.45).toFixed(1)} ${creaseStartY.toFixed(1)} L ${(halfOuter * 0.52).toFixed(1)} ${(-outReach + 3.2).toFixed(1)}" fill="none" stroke="${ot.detailInk}" stroke-opacity="${(ot.detailInkOpacity * (surface.isSheer ? 0.38 : 0.6)).toFixed(2)}" stroke-width="0.95" stroke-linecap="round"/>
        ${
          isRaised && (ot.glintOpacity > 0 || surface.isSheer)
            ? `<path d="M ${(-halfOuter * 0.55).toFixed(1)} ${(-outReach * 0.58).toFixed(1)} Q 0 ${(-outReach * 0.68).toFixed(1)} ${(halfOuter * 0.55).toFixed(1)} ${(-outReach * 0.58).toFixed(1)}" fill="none" stroke="#FFFFFF" stroke-opacity="${surface.isSheer ? '0.68' : (ot.glintOpacity * 0.72).toFixed(2)}" stroke-width="${surface.isSheer ? '2.4' : '2.0'}" stroke-linecap="round"/>`
            : ''
        }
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
    { x: skirtBaseX + 6, y: skirtBaseY + 6, baseAngle: -45 },
    { x: W - skirtBaseX - 6, y: skirtBaseY + 6, baseAngle: 45 },
    { x: W - skirtBaseX - 6, y: H - skirtBaseY - 6, baseAngle: 135 },
    { x: skirtBaseX + 6, y: H - skirtBaseY - 6, baseAngle: 225 },
  ];
  for (const c of corners) {
    for (const [idx, delta] of [-26, 0, 26].entries()) {
      allPleats.push({
        cx: c.x,
        cy: c.y,
        angle: c.baseAngle + delta,
        halfInner: opts.halfInner * 0.72,
        halfOuter: opts.halfOuterRecessed,
        outReach: opts.cornerOutReach,
        isRaised: idx === 1,
      });
    }
  }

  const topLeft = skirtBaseX + 20;
  const topRight = W - skirtBaseX - 20;
  for (let i = 0; i < opts.topPleatCount; i++) {
    const x = topLeft + ((topRight - topLeft) * (i + 0.5)) / opts.topPleatCount;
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

  const sideTop = skirtBaseY + 20;
  const sideBottom = H - skirtBaseY - 20;
  for (let i = 0; i < opts.sidePleatCount; i++) {
    const y = sideTop + ((sideBottom - sideTop) * (i + 0.5)) / opts.sidePleatCount;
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

  // 外側裙邊打底環帶（微透雪紡降不透明度維持透膚感；無內圈滾邊時不繪生硬內框線，讓摺裙自然收邊）
  const o = opts.backBandOutset;
  const r = Math.max(8, 18 - Math.max(0, o));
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
  H: number
): RenderedBorderSegment {
  const innerColor = sanitizeHex(seg.color, '#FFFFFF');
  const it = buildMangaTokens(innerColor);
  const surface = resolveRibbonSurface(`border-${seg.id}`, innerColor, seg.pattern, {
    patternScale: 0.78,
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
    ${
      it.glintOpacity > 0 || surface.isSheer
        ? `<rect x="${(trimOut + trimIn) * 0.5}" y="${(trimOut + trimIn) * 0.5}" width="${W - (trimOut + trimIn)}" height="${H - (trimOut + trimIn)}" rx="5.5" fill="none" stroke="#FFFFFF" stroke-opacity="${surface.isSheer ? '0.62' : (it.glintOpacity * 0.55).toFixed(2)}" stroke-width="2"/>`
        : ''
    }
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
 * 絲帶邊框子層 C2：最內圈厚實蕾絲滾邊（緊貼裙邊內接縫向內綻放之立體雕花蕾絲，實拍級存在感）
 */
function buildInnerLaceTrimLayer(
  seg: BorderSegmentState,
  W: number,
  H: number
): RenderedBorderSegment {
  const laceColor = sanitizeHex(seg.color, '#FFFFFF');
  const lt = buildMangaTokens(laceColor);
  const trimOut = 27;
  const trimMid = 39;
  const headerBand = `M ${trimOut} ${trimOut + 9} Q ${trimOut} ${trimOut} ${trimOut + 9} ${trimOut} L ${W - trimOut - 9} ${trimOut} Q ${W - trimOut} ${trimOut} ${W - trimOut} ${trimOut + 9} L ${W - trimOut} ${H - trimOut - 9} Q ${W - trimOut} ${H - trimOut} ${W - trimOut - 9} ${H - trimOut} L ${trimOut + 9} ${H - trimOut} Q ${trimOut} ${H - trimOut} ${trimOut} ${H - trimOut - 9} Z M ${trimMid} ${trimMid + 5} L ${trimMid} ${H - trimMid - 5} Q ${trimMid} ${H - trimMid} ${trimMid + 5} ${H - trimMid} L ${W - trimMid - 5} ${H - trimMid} Q ${W - trimMid} ${H - trimMid} ${W - trimMid} ${H - trimMid - 5} L ${W - trimMid} ${trimMid + 5} Q ${W - trimMid} ${trimMid} ${W - trimMid - 5} ${trimMid} L ${trimMid + 5} ${trimMid} Q ${trimMid} ${trimMid} ${trimMid} ${trimMid + 5} Z`;

  const samples = sampleOrientedPerimeter(
    W,
    H,
    trimMid,
    trimMid,
    scaleEdgeCount(14, W, 380),
    scaleEdgeCount(19, H, 505)
  );
  const scallops = samples
    .map((pt) => {
      // 局部座標 +Y 指向卡片中央，繪製 16.5px 豐盈雕花蕾絲瓣＋3 珠點花邊（清晰飽滿不纖細）
      const halfW = pt.isCorner ? 10.5 : 12.2;
      const depth = pt.isCorner ? 14.5 : 16.5;
      return `
        <g transform="translate(${pt.x.toFixed(1)} ${pt.y.toFixed(1)}) rotate(${pt.angle})">
          <path d="M ${(-halfW).toFixed(1)} -1.2 C ${(-halfW * 1.02).toFixed(1)} ${(depth * 0.72).toFixed(1)} ${(-halfW * 0.5).toFixed(1)} ${depth.toFixed(1)} 0 ${depth.toFixed(1)} C ${(halfW * 0.5).toFixed(1)} ${depth.toFixed(1)} ${(halfW * 1.02).toFixed(1)} ${(depth * 0.72).toFixed(1)} ${halfW.toFixed(1)} -1.2 Z" fill="${lt.fill}" stroke="${lt.ink}" stroke-width="1.35" stroke-linejoin="round"/>
          <path d="M ${(-halfW * 0.64).toFixed(1)} ${(depth * 0.25).toFixed(1)} Q 0 ${(depth * 0.84).toFixed(1)} ${(halfW * 0.64).toFixed(1)} ${(depth * 0.25).toFixed(1)}" fill="none" stroke="${lt.detailInk}" stroke-opacity="${(lt.detailInkOpacity * 0.42).toFixed(2)}" stroke-width="0.85" stroke-dasharray="2.4 1.8"/>
          <ellipse cx="0" cy="${(depth * 0.48).toFixed(1)}" rx="3.5" ry="2.4" fill="#FFFFFF" stroke="${lt.detailInk}" stroke-opacity="${(lt.detailInkOpacity * 0.66).toFixed(2)}" stroke-width="0.85"/>
          <circle cx="${(-halfW * 0.44).toFixed(1)}" cy="${(depth * 0.34).toFixed(1)}" r="1.25" fill="#FFFFFF" stroke="${lt.detailInk}" stroke-opacity="${(lt.detailInkOpacity * 0.52).toFixed(2)}" stroke-width="0.7"/>
          <circle cx="${(halfW * 0.44).toFixed(1)}" cy="${(depth * 0.34).toFixed(1)}" r="1.25" fill="#FFFFFF" stroke="${lt.detailInk}" stroke-opacity="${(lt.detailInkOpacity * 0.52).toFixed(2)}" stroke-width="0.7"/>
          <circle cx="0" cy="${(depth + 2).toFixed(1)}" r="1.75" fill="${lt.fill}" stroke="${lt.ink}" stroke-width="0.9"/>
          <circle cx="${(-halfW * 0.46).toFixed(1)}" cy="${(depth - 1).toFixed(1)}" r="1.25" fill="${lt.fill}" stroke="${lt.ink}" stroke-width="0.8"/>
          <circle cx="${(halfW * 0.46).toFixed(1)}" cy="${(depth - 1).toFixed(1)}" r="1.25" fill="${lt.fill}" stroke="${lt.ink}" stroke-width="0.8"/>
        </g>
      `;
    })
    .join('');

  const decorMarkup = `
    <rect x="${(trimOut + trimMid) * 0.5}" y="${(trimOut + trimMid) * 0.5}" width="${W - (trimOut + trimMid)}" height="${H - (trimOut + trimMid)}" rx="8" fill="none" stroke="transparent" stroke-width="28"/>
    ${scallops}
    <path d="${headerBand}" fill="${lt.fill}" fill-rule="evenodd" stroke="${lt.ink}" stroke-width="1.45" stroke-linejoin="round"/>
    <rect x="${(trimOut + trimMid) * 0.5}" y="${(trimOut + trimMid) * 0.5}" width="${W - (trimOut + trimMid)}" height="${H - (trimOut + trimMid)}" rx="7" fill="none" stroke="${lt.detailInk}" stroke-opacity="${(lt.detailInkOpacity * 0.55).toFixed(2)}" stroke-width="1" stroke-dasharray="4 2.5"/>
  `;

  const shadowMarkup = `
    <rect x="${trimMid + 7}" y="${trimMid + 7}" width="${W - (trimMid + 7) * 2}" height="${H - (trimMid + 7) * 2}" rx="8" fill="none" stroke="${MANGA_SHADOW_FILL}" stroke-opacity="0.16" stroke-width="5"/>
  `;

  const highlightMarkup = `
    <rect x="${trimOut}" y="${trimOut}" width="${W - trimOut * 2}" height="${H - trimOut * 2}" rx="9" fill="none" stroke="#F43F5E" stroke-width="2.8" stroke-dasharray="6 4"/>
    <rect x="${trimMid + 14}" y="${trimMid + 14}" width="${W - (trimMid + 14) * 2}" height="${H - (trimMid + 14) * 2}" rx="6" fill="none" stroke="#FFFFFF" stroke-width="2" stroke-dasharray="6 4"/>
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
 * 風格 A｜絲帶痛卡套風（Milestone 8.7 三層可組合邊框＋6 款緞帶花色）：
 * 1. 底層（可選）：ribbon_lace_skirt — 超出 B8 卡緣的寬版大蕾絲裙邊
 * 2. 中層（必選）：ribbon_outer（單層／雙層外圈）＋ 可選 ribbon_mid（雙層內圈疊加緞帶）
 * 3. 最內圈（可選）：ribbon_inner — 細緞帶滾邊／細蕾絲滾邊／不壓邊
 */
function renderRibbonItaBorders(
  segments: BorderSegmentState[],
  carrier: CarrierGeometry,
  ribbonBorderConfig?: RibbonBorderConfig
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

  // 2A. 中層外圈緞帶裙邊（必選）
  const outerSeg = segments.find((s) => s.id === 'ribbon_outer') ?? {
    id: 'ribbon_outer',
    label: cfg.ribbonLayers === 2 ? '外層緞帶裙邊' : '外側粗緞帶裙邊',
    color: '#E87996',
  };
  rendered.push(
    buildPleatedRibbonSkirtLayer(outerSeg, W, H, {
      baseInset: 36,
      topPleatCount: scaleEdgeCount(10, W, 380),
      sidePleatCount: scaleEdgeCount(14, H, 505),
      halfInner: 14,
      halfOuterRaised: 18.5,
      halfOuterRecessed: 16.5,
      outReachRaised: 52,
      outReachRecessed: 49,
      cornerOutReach: 51,
      backBandOutset: -7,
      highlightOutset: -16,
      innerRuffleReach:
        cfg.innerTrim === 'none' ? (cfg.ribbonLayers === 1 ? 10 : 6) : 0,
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
      })
    );
  }

  // 3. 最內圈滾邊（選配：細緞帶／細蕾絲／無）
  if (cfg.innerTrim === 'satin') {
    const innerSeg = segments.find((s) => s.id === 'ribbon_inner') ?? {
      id: 'ribbon_inner',
      label: '內側細緞帶滾邊',
      color: '#FFFFFF',
    };
    rendered.push(buildInnerSatinTrimLayer(innerSeg, W, H));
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
  carrier: CarrierGeometry = DEFAULT_CARRIER_GEOMETRY
): RenderedBorderSegment[] {
  switch (templateId) {
    case 'ribbon_ita':
      return renderRibbonItaBorders(segments, carrier, ribbonBorderConfig);
    case 'cream_glue':
      return renderCreamGlueBorders(segments, carrier);
    case 'korean_guka':
      return renderKoreanGukaBorders(segments, carrier);
  }
}
