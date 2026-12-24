import { B8_GEOMETRY } from '@/lib/b8Geometry';
import {
  buildMangaTokens,
  MANGA_SHADOW_FILL,
  sanitizeHex,
} from '@/lib/mangaVectorStyle';
import type { BorderSegmentState, TemplateStyleId } from '@/types/canvas';

export interface RenderedBorderSegment {
  id: string;
  label: string;
  color: string;
  decorMarkup: string;
  shadowMarkup: string;
  /** 選取該邊框分區時的高亮輪廓標記（僅於互動 UI 顯示，匯出不含此層） */
  highlightMarkup: string;
}

const W = B8_GEOMETRY.viewBoxWidth; // 380
const H = B8_GEOMETRY.viewBoxHeight; // 505

interface PerimeterSample {
  x: number;
  y: number;
  /** 切線方向角（度）：0° 朝右（頂邊）、90° 朝下（右邊）、180° 朝左（底邊）、270° 朝上（左邊）；局部座標 +Y 恆指向卡片中央 */
  angle: number;
  edge: 'top' | 'right' | 'bottom' | 'left';
  isCorner: boolean;
  index: number;
}

/** 沿 B8 四周等距採樣點位與邊緣切線方向（供蕾絲花邊、荷葉邊奶油擠花、細鑽爪鑲共用） */
function sampleOrientedPerimeter(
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
 * 風格 A｜絲帶痛卡套風（對照實拍參考圖升級版 — 日系向量插畫／漫畫線稿）：
 * - 外層（ribbon_outer）：寬版立體打褶緞帶裙邊（ボックスプリーツ／フリル裙邊，自然外擴超出硬卡套外緣，含四角扇形展開褶皺與摺谷陰影）
 * - 內層（ribbon_inner）：俐落內側細緞帶滾邊（平整包覆裙邊接縫，含四角 45° 斜接摺痕與細緻緞帶車縫邊線）
 */
function renderRibbonItaBorders(segments: BorderSegmentState[]): RenderedBorderSegment[] {
  const outerSeg = segments.find((s) => s.id === 'ribbon_outer') ?? {
    id: 'ribbon_outer',
    label: '外側粗緞帶裙邊',
    color: '#E87996',
  };
  const innerSeg = segments.find((s) => s.id === 'ribbon_inner') ?? {
    id: 'ribbon_inner',
    label: '內側細緞帶滾邊',
    color: '#FFFFFF',
  };

  const outerColor = sanitizeHex(outerSeg.color, '#FFFFFF');
  const ot = buildMangaTokens(outerColor);
  const innerColor = sanitizeHex(innerSeg.color, '#FFFFFF');
  const it = buildMangaTokens(innerColor);

  // =========================================================================
  // 1. 外側粗緞帶裙邊：立體盒褶／荷葉摺裙（內緣固定於 22px，外緣蓬鬆外擴至 -13px 超出卡套邊緣）
  // =========================================================================
  const skirtBaseX = 22;
  const skirtBaseY = 22;
  const topPleatCount = 11;
  const sidePleatCount = 15;
  const outerPleatsDecor: string[] = [];
  const outerPleatsShadow: string[] = [];

  // 輔助函式：繪製單片立體打褶緞帶裙片（局部座標：沿邊緣切線 X，-Y 朝外擴、+Y 朝卡套內緣）
  const buildBoxPleatFlap = (
    cx: number,
    cy: number,
    angle: number,
    halfInner: number,
    halfOuter: number,
    outReach: number,
    isRaised: boolean
  ) => {
    const fillHex = isRaised || ot.isUncoloredWhite ? ot.fill : ot.shade;
    const fillOpacity = isRaised || ot.isUncoloredWhite ? '0.97' : '0.88';
    const d = `M ${(-halfInner).toFixed(1)} 2 L ${(-halfOuter).toFixed(1)} ${(-outReach).toFixed(1)} Q 0 ${(-outReach - 2.6).toFixed(1)} ${halfOuter.toFixed(1)} ${(-outReach).toFixed(1)} L ${halfInner.toFixed(1)} 2 Z`;

    outerPleatsShadow.push(
      `<g transform="translate(${(cx + 2).toFixed(1)} ${(cy + 3).toFixed(1)}) rotate(${angle})">
        <path d="${d}" fill="${MANGA_SHADOW_FILL}" fill-opacity="${isRaised ? '0.18' : '0.13'}"/>
      </g>`
    );

    outerPleatsDecor.push(
      `<g transform="translate(${cx.toFixed(1)} ${cy.toFixed(1)}) rotate(${angle})">
        <path d="${d}" fill="${fillHex}" fill-opacity="${fillOpacity}" stroke="${ot.ink}" stroke-width="1.5" stroke-linejoin="round"/>
        <!-- 褶谷內凹陰影與摺痕漫畫線 -->
        ${
          !ot.isUncoloredWhite && isRaised
            ? `<path d="M ${(-halfOuter + 2).toFixed(1)} ${(-outReach + 2).toFixed(1)} L ${(-halfInner + 1.5).toFixed(1)} 1 L ${(-halfInner + 5).toFixed(1)} 1 L ${(-halfOuter + 5.5).toFixed(1)} ${(-outReach + 1.5).toFixed(1)} Z" fill="${ot.shade}" fill-opacity="${(ot.shadeOpacity * 0.72).toFixed(2)}"/>`
            : ''
        }
        <path d="M ${(-halfInner * 0.45).toFixed(1)} 0.5 L ${(-halfOuter * 0.52).toFixed(1)} ${(-outReach + 3.2).toFixed(1)} M ${(halfInner * 0.45).toFixed(1)} 0.5 L ${(halfOuter * 0.52).toFixed(1)} ${(-outReach + 3.2).toFixed(1)}" fill="none" stroke="${ot.detailInk}" stroke-opacity="${(ot.detailInkOpacity * 0.62).toFixed(2)}" stroke-width="0.95" stroke-linecap="round"/>
        ${
          isRaised && ot.glintOpacity > 0
            ? `<path d="M ${(-halfOuter * 0.55).toFixed(1)} ${(-outReach * 0.58).toFixed(1)} Q 0 ${(-outReach * 0.68).toFixed(1)} ${(halfOuter * 0.55).toFixed(1)} ${(-outReach * 0.58).toFixed(1)}" fill="none" stroke="#FFFFFF" stroke-opacity="${(ot.glintOpacity * 0.78).toFixed(2)}" stroke-width="2.1" stroke-linecap="round"/>`
            : ''
        }
        <!-- 裙邊外緣細緻緞帶滾線 -->
        <path d="M ${(-halfOuter + 1.5).toFixed(1)} ${(-outReach + 2.6).toFixed(1)} Q 0 ${(-outReach + 0.4).toFixed(1)} ${(halfOuter - 1.5).toFixed(1)} ${(-outReach + 2.6).toFixed(1)}" fill="none" stroke="${ot.detailInk}" stroke-opacity="${(ot.detailInkOpacity * 0.45).toFixed(2)}" stroke-width="0.85" stroke-linecap="round"/>
      </g>`
    );
  };

  // 先繪底層凹褶片（奇數片），再繪上層凸褶片（偶數片）營造真實重疊盒褶立體裙邊
  const allPleats: Array<{
    cx: number;
    cy: number;
    angle: number;
    halfInner: number;
    halfOuter: number;
    outReach: number;
    isRaised: boolean;
  }> = [];

  // 四角扇形展開褶（每角 3 片扇形褶自然包覆圓角）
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
        halfInner: 9.5,
        halfOuter: 15.5,
        outReach: 34,
        isRaised: idx === 1,
      });
    }
  }

  // 頂邊與底邊盒褶裙片
  const topLeft = skirtBaseX + 20;
  const topRight = W - skirtBaseX - 20;
  for (let i = 0; i < topPleatCount; i++) {
    const x = topLeft + ((topRight - topLeft) * (i + 0.5)) / topPleatCount;
    const isRaised = i % 2 === 0;
    allPleats.push(
      {
        cx: x,
        cy: skirtBaseY,
        angle: 0,
        halfInner: 13.5,
        halfOuter: isRaised ? 17.5 : 15.5,
        outReach: isRaised ? 34 : 31.5,
        isRaised,
      },
      {
        cx: x,
        cy: H - skirtBaseY,
        angle: 180,
        halfInner: 13.5,
        halfOuter: isRaised ? 17.5 : 15.5,
        outReach: isRaised ? 34 : 31.5,
        isRaised,
      }
    );
  }

  // 左邊與右邊盒褶裙片
  const sideTop = skirtBaseY + 20;
  const sideBottom = H - skirtBaseY - 20;
  for (let i = 0; i < sidePleatCount; i++) {
    const y = sideTop + ((sideBottom - sideTop) * (i + 0.5)) / sidePleatCount;
    const isRaised = i % 2 === 0;
    allPleats.push(
      {
        cx: skirtBaseX,
        cy: y,
        angle: -90,
        halfInner: 13.5,
        halfOuter: isRaised ? 17.5 : 15.5,
        outReach: isRaised ? 34 : 31.5,
        isRaised,
      },
      {
        cx: W - skirtBaseX,
        cy: y,
        angle: 90,
        halfInner: 13.5,
        halfOuter: isRaised ? 17.5 : 15.5,
        outReach: isRaised ? 34 : 31.5,
        isRaised,
      }
    );
  }

  // 先畫底層凹褶再畫上層凸褶
  for (const p of allPleats.filter((item) => !item.isRaised)) {
    buildBoxPleatFlap(p.cx, p.cy, p.angle, p.halfInner, p.halfOuter, p.outReach, false);
  }
  for (const p of allPleats.filter((item) => item.isRaised)) {
    buildBoxPleatFlap(p.cx, p.cy, p.angle, p.halfInner, p.halfOuter, p.outReach, true);
  }

  // 外側裙邊打底環帶（確保褶片縫隙絕不漏白，並提供完整點擊熱區）
  const skirtBackBand = `M -4 14 Q -4 -4 14 -4 L ${W - 14} -4 Q ${W + 4} -4 ${W + 4} 14 L ${W + 4} ${H - 14} Q ${W + 4} ${H + 4} ${W - 14} ${H + 4} L 14 ${H + 4} Q -4 ${H + 4} -4 ${H - 14} Z M 22 22 L 22 ${H - 22} L ${W - 22} ${H - 22} L ${W - 22} 22 Z`;

  const outerDecor = `
    <path d="${skirtBackBand}" fill="${ot.isUncoloredWhite ? '#FFFFFF' : ot.shade}" fill-opacity="0.82" fill-rule="evenodd" stroke="${ot.ink}" stroke-width="1.2"/>
    ${outerPleatsDecor.join('')}
  `;

  const outerShadow = `
    ${outerPleatsShadow.join('')}
    <rect x="24" y="24" width="${W - 48}" height="${H - 48}" rx="8" fill="none" stroke="${MANGA_SHADOW_FILL}" stroke-opacity="0.16" stroke-width="4.5"/>
  `;

  const outerHighlight = `
    <rect x="-12" y="-12" width="${W + 24}" height="${H + 24}" rx="22" fill="none" stroke="#F43F5E" stroke-width="3" stroke-dasharray="8 5"/>
    <rect x="22" y="22" width="${W - 44}" height="${H - 44}" rx="7" fill="none" stroke="#FFFFFF" stroke-width="2.2" stroke-dasharray="8 5"/>
  `;

  // =========================================================================
  // 2. 內側細緞帶滾邊：緊貼卡窗四周之平整細鍛帶包邊（寬 11.5px，完全覆蓋裙邊內接縫，嚴格位於安全區外）
  // =========================================================================
  const trimOut = 18;
  const trimIn = 29.5;
  const innerTrimFrame = `M ${trimOut} ${trimOut + 8} Q ${trimOut} ${trimOut} ${trimOut + 8} ${trimOut} L ${W - trimOut - 8} ${trimOut} Q ${W - trimOut} ${trimOut} ${W - trimOut} ${trimOut + 8} L ${W - trimOut} ${H - trimOut - 8} Q ${W - trimOut} ${H - trimOut} ${W - trimOut - 8} ${H - trimOut} L ${trimOut + 8} ${H - trimOut} Q ${trimOut} ${H - trimOut} ${trimOut} ${H - trimOut - 8} Z M ${trimIn} ${trimIn + 4} L ${trimIn} ${H - trimIn - 4} Q ${trimIn} ${H - trimIn} ${trimIn + 4} ${H - trimIn} L ${W - trimIn - 4} ${H - trimIn} Q ${W - trimIn} ${H - trimIn} ${W - trimIn} ${H - trimIn - 4} L ${W - trimIn} ${trimIn + 4} Q ${W - trimIn} ${trimIn} ${W - trimIn - 4} ${trimIn} L ${trimIn + 4} ${trimIn} Q ${trimIn} ${trimIn} ${trimIn} ${trimIn + 4} Z`;

  // 四角 45° 斜接緞帶摺縫線＋雙側細緻織帶車縫邊線
  const innerDecor = `
    <rect x="${(trimOut + trimIn) * 0.5}" y="${(trimOut + trimIn) * 0.5}" width="${W - (trimOut + trimIn)}" height="${H - (trimOut + trimIn)}" rx="7" fill="none" stroke="transparent" stroke-width="18"/>
    <path d="${innerTrimFrame}" fill="${it.fill}" fill-opacity="0.98" fill-rule="evenodd" stroke="${it.ink}" stroke-width="1.55" stroke-linejoin="round"/>
    <!-- 細緞帶外／內兩條細緻織紋邊線 -->
    <rect x="${trimOut + 2.6}" y="${trimOut + 2.6}" width="${W - (trimOut + 2.6) * 2}" height="${H - (trimOut + 2.6) * 2}" rx="6.5" fill="none" stroke="${it.detailInk}" stroke-opacity="${(it.detailInkOpacity * 0.45).toFixed(2)}" stroke-width="0.85" stroke-dasharray="4 2.5"/>
    <rect x="${trimIn - 2.6}" y="${trimIn - 2.6}" width="${W - (trimIn - 2.6) * 2}" height="${H - (trimIn - 2.6) * 2}" rx="4.5" fill="none" stroke="${it.detailInk}" stroke-opacity="${(it.detailInkOpacity * 0.45).toFixed(2)}" stroke-width="0.85" stroke-dasharray="4 2.5"/>
    <!-- 緞帶絲光反光中線 -->
    ${
      it.glintOpacity > 0
        ? `<rect x="${(trimOut + trimIn) * 0.5}" y="${(trimOut + trimIn) * 0.5}" width="${W - (trimOut + trimIn)}" height="${H - (trimOut + trimIn)}" rx="5.5" fill="none" stroke="#FFFFFF" stroke-opacity="${(it.glintOpacity * 0.55).toFixed(2)}" stroke-width="2"/>`
        : ''
    }
    <!-- 四角斜接 45° 摺痕 -->
    <path d="M ${trimOut + 1} ${trimOut + 1} L ${trimIn} ${trimIn} M ${W - trimOut - 1} ${trimOut + 1} L ${W - trimIn} ${trimIn} M ${W - trimOut - 1} ${H - trimOut - 1} L ${W - trimIn} ${H - trimIn} M ${trimOut + 1} ${H - trimOut - 1} L ${trimIn} ${H - trimIn}" stroke="${it.ink}" stroke-opacity="0.72" stroke-width="1.25" stroke-linecap="round"/>
  `;

  const innerShadow = `
    <rect x="${trimIn + 2.2}" y="${trimIn + 2.2}" width="${W - (trimIn + 2.2) * 2}" height="${H - (trimIn + 2.2) * 2}" rx="5" fill="none" stroke="${MANGA_SHADOW_FILL}" stroke-opacity="0.18" stroke-width="3.8"/>
    <rect x="${trimOut - 1}" y="${trimOut - 1}" width="${W - (trimOut - 1) * 2}" height="${H - (trimOut - 1) * 2}" rx="8" fill="none" stroke="${MANGA_SHADOW_FILL}" stroke-opacity="0.14" stroke-width="2.5"/>
  `;

  const innerHighlight = `
    <rect x="${trimOut}" y="${trimOut}" width="${W - trimOut * 2}" height="${H - trimOut * 2}" rx="8" fill="none" stroke="#F43F5E" stroke-width="2.8" stroke-dasharray="6 4"/>
    <rect x="${trimIn}" y="${trimIn}" width="${W - trimIn * 2}" height="${H - trimIn * 2}" rx="5" fill="none" stroke="#FFFFFF" stroke-width="2" stroke-dasharray="6 4"/>
  `;

  return [
    {
      id: outerSeg.id,
      label: outerSeg.label,
      color: outerColor,
      decorMarkup: outerDecor,
      shadowMarkup: outerShadow,
      highlightMarkup: outerHighlight,
    },
    {
      id: innerSeg.id,
      label: innerSeg.label,
      color: innerColor,
      decorMarkup: innerDecor,
      shadowMarkup: innerShadow,
      highlightMarkup: innerHighlight,
    },
  ];
}

/**
 * 風格 B｜奶油膠浮雕風（Milestone 6.5 荷葉邊浪花嘴擠花，日系漫畫線稿版）：
 * 沿 B8 四周連續擠出波浪荷葉褶邊，拆分為 A/B 交錯波段（支援單色連續浪花／雙色交錯浪花）。
 * 注：貝殼／玫瑰花嘴紋路列為後續擴充款式。
 */
function renderCreamGlueBorders(segments: BorderSegmentState[]): RenderedBorderSegment[] {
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
  const ruffleSamples = sampleOrientedPerimeter(20, 20, 12, 16);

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
function renderKoreanGukaBorders(segments: BorderSegmentState[]): RenderedBorderSegment[] {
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
  const gemPoints = sampleOrientedPerimeter(13, 13, 14, 18);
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

/** 依套版風格渲染固定底層邊框的所有分區（不可移動、各分區獨立換色） */
export function renderTemplateBorderSegments(
  templateId: TemplateStyleId,
  segments: BorderSegmentState[]
): RenderedBorderSegment[] {
  switch (templateId) {
    case 'ribbon_ita':
      return renderRibbonItaBorders(segments);
    case 'cream_glue':
      return renderCreamGlueBorders(segments);
    case 'korean_guka':
      return renderKoreanGukaBorders(segments);
  }
}
