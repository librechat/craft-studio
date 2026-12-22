import { sanitizeHex, shiftHexBrightness } from '@/data/accessories';
import { B8_GEOMETRY } from '@/lib/b8Geometry';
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

/** 沿四周邊緣等距採樣點位（供蕾絲花邊、奶油膠擠花、細鑽排列共用） */
function samplePerimeterPoints(
  insetX: number,
  insetY: number,
  topCount: number,
  sideCount: number
): Array<{ x: number; y: number; edge: 'top' | 'right' | 'bottom' | 'left'; index: number }> {
  const left = insetX;
  const right = W - insetX;
  const top = insetY;
  const bottom = H - insetY;
  const pts: Array<{ x: number; y: number; edge: 'top' | 'right' | 'bottom' | 'left'; index: number }> = [];
  let idx = 0;

  // 頂邊（左 -> 右）
  for (let i = 0; i < topCount; i++) {
    const t = i / topCount;
    pts.push({ x: left + (right - left) * t, y: top, edge: 'top', index: idx++ });
  }
  // 右邊（上 -> 下）
  for (let i = 0; i < sideCount; i++) {
    const t = i / sideCount;
    pts.push({ x: right, y: top + (bottom - top) * t, edge: 'right', index: idx++ });
  }
  // 底邊（右 -> 左）
  for (let i = 0; i < topCount; i++) {
    const t = i / topCount;
    pts.push({ x: right - (right - left) * t, y: bottom, edge: 'bottom', index: idx++ });
  }
  // 左邊（下 -> 上）
  for (let i = 0; i < sideCount; i++) {
    const t = i / sideCount;
    pts.push({ x: left, y: bottom - (bottom - top) * t, edge: 'left', index: idx++ });
  }

  return pts;
}

/** 風格 A｜絲帶痛卡套風：外層半透明緞帶包邊 + 內層蕾絲滾邊（雙層分區換色） */
function renderRibbonItaBorders(segments: BorderSegmentState[]): RenderedBorderSegment[] {
  const outerSeg = segments.find((s) => s.id === 'ribbon_outer') ?? {
    id: 'ribbon_outer',
    label: '外層半透明緞帶',
    color: '#E87996',
  };
  const innerSeg = segments.find((s) => s.id === 'ribbon_inner') ?? {
    id: 'ribbon_inner',
    label: '內層蕾絲滾邊',
    color: '#FFF6F8',
  };

  const outerColor = sanitizeHex(outerSeg.color);
  const outerLight = shiftHexBrightness(outerColor, 34);
  const outerDeep = shiftHexBrightness(outerColor, -34);

  const innerColor = sanitizeHex(innerSeg.color, '#FFF6F8');
  const innerDeep = shiftHexBrightness(innerColor, -26);

  // 緞帶外框：evenodd 中空框體（寬 24px，嚴格位於中央 65% 安全區外）
  const outerFramePath = `M 4 18 Q 4 4 18 4 L ${W - 18} 4 Q ${W - 4} 4 ${W - 4} 18 L ${W - 4} ${H - 18} Q ${W - 4} ${H - 4} ${W - 18} ${H - 4} L 18 ${H - 4} Q 4 ${H - 4} 4 ${H - 18} Z M 28 28 L 28 ${H - 28} L ${W - 28} ${H - 28} L ${W - 28} 28 Z`;

  // 緞帶細摺皺壓線
  const pleatLines = [
    ...Array.from({ length: 13 }, (_, i) => {
      const x = 36 + i * 26;
      return `<line x1="${x}" y1="6" x2="${x}" y2="27" stroke="${outerDeep}" stroke-opacity="0.28" stroke-width="1.2"/><line x1="${x}" y1="${H - 27}" x2="${x}" y2="${H - 6}" stroke="${outerDeep}" stroke-opacity="0.28" stroke-width="1.2"/>`;
    }),
    ...Array.from({ length: 17 }, (_, i) => {
      const y = 38 + i * 26.5;
      return `<line x1="6" y1="${y}" x2="27" y2="${y}" stroke="${outerDeep}" stroke-opacity="0.28" stroke-width="1.2"/><line x1="${W - 27}" y1="${y}" x2="${W - 6}" y2="${y}" stroke="${outerDeep}" stroke-opacity="0.28" stroke-width="1.2"/>`;
    }),
  ].join('');

  const outerDecor = `
    <path d="${outerFramePath}" fill="${outerColor}" fill-opacity="0.86" fill-rule="evenodd"/>
    ${pleatLines}
    <rect x="9" y="9" width="${W - 18}" height="${H - 18}" rx="14" fill="none" stroke="${outerLight}" stroke-opacity="0.72" stroke-width="2"/>
    <rect x="27" y="27" width="${W - 54}" height="${H - 54}" rx="8" fill="none" stroke="${outerDeep}" stroke-opacity="0.45" stroke-width="1.5"/>
  `;

  const outerShadow = `
    <rect x="29" y="29" width="${W - 58}" height="${H - 58}" rx="8" fill="none" stroke="#2A1B2E" stroke-opacity="0.2" stroke-width="5"/>
    <rect x="6" y="6" width="${W - 12}" height="${H - 12}" rx="16" fill="none" stroke="#2A1B2E" stroke-opacity="0.14" stroke-width="3"/>
  `;

  const outerHighlight = `
    <rect x="5" y="5" width="${W - 10}" height="${H - 10}" rx="16" fill="none" stroke="#F43F5E" stroke-width="3" stroke-dasharray="8 5"/>
    <rect x="27" y="27" width="${W - 54}" height="${H - 54}" rx="8" fill="none" stroke="#FFFFFF" stroke-width="2.5" stroke-dasharray="8 5"/>
  `;

  // 內層蕾絲花邊：緊貼緞帶內側（x=31..349, y=31..474），不進入安全臉部區 x=46..334, y=60..445
  const lacePoints = samplePerimeterPoints(31, 31, 22, 30);
  const laceScallops = lacePoints
    .map((p) => {
      return `
        <circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="6.8" fill="${innerColor}" fill-opacity="0.95" stroke="${innerDeep}" stroke-opacity="0.35" stroke-width="0.8"/>
        <circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="2.1" fill="#FFFFFF" fill-opacity="0.75"/>
      `;
    })
    .join('');

  const innerDecor = `
    <rect x="33" y="33" width="${W - 66}" height="${H - 66}" rx="8" fill="none" stroke="transparent" stroke-width="10"/>
    ${laceScallops}
    <rect x="29" y="29" width="${W - 58}" height="${H - 58}" rx="7" fill="none" stroke="${innerColor}" stroke-width="3.2"/>
  `;

  const innerShadow = `
    <rect x="36" y="36" width="${W - 72}" height="${H - 72}" rx="8" fill="none" stroke="#2A1B2E" stroke-opacity="0.15" stroke-width="4"/>
  `;

  const innerHighlight = `
    <rect x="31" y="31" width="${W - 62}" height="${H - 62}" rx="9" fill="none" stroke="#F43F5E" stroke-width="3" stroke-dasharray="6 4"/>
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

/** 風格 B｜奶油膠浮雕風：四周連續貝殼擠花邊框，拆分為 A/B 交錯區段（支援單色／雙色交錯） */
function renderCreamGlueBorders(segments: BorderSegmentState[]): RenderedBorderSegment[] {
  const segA = segments.find((s) => s.id === 'cream_odd') ?? {
    id: 'cream_odd',
    label: '奶油擠花 A 區',
    color: '#F29BB5',
  };
  const segB = segments.find((s) => s.id === 'cream_even') ?? {
    id: 'cream_even',
    label: '奶油擠花 B 區',
    color: '#FFF5EB',
  };

  const colorA = sanitizeHex(segA.color);
  const colorB = sanitizeHex(segB.color, '#FFF5EB');

  // 46 朵連續蓬鬆擠花沿外緣排列（中心距邊 21px，半徑 16px，內緣止於 ~37px，完全不擋臉部安全區 46px）
  const pipingPoints = samplePerimeterPoints(21, 22, 10, 13);

  const buildPuffMarkup = (
    subset: typeof pipingPoints,
    hex: string
  ): { decor: string; shadow: string; highlight: string } => {
    const light = shiftHexBrightness(hex, 40);
    const deep = shiftHexBrightness(hex, -30);

    const decor = subset
      .map((p) => {
        const cx = p.x.toFixed(1);
        const cy = p.y.toFixed(1);
        const r = 15.6;
        return `
          <g>
            <circle cx="${cx}" cy="${cy}" r="${r}" fill="${hex}" stroke="${deep}" stroke-opacity="0.38" stroke-width="1.2"/>
            <path d="M ${(p.x - 9).toFixed(1)} ${(p.y - 3).toFixed(1)} Q ${cx} ${(p.y - 12).toFixed(1)} ${(p.x + 9).toFixed(1)} ${(p.y - 3).toFixed(1)}" fill="none" stroke="${light}" stroke-opacity="0.78" stroke-width="2.6" stroke-linecap="round"/>
            <path d="M ${(p.x - 8).toFixed(1)} ${(p.y + 5).toFixed(1)} Q ${cx} ${(p.y + 11).toFixed(1)} ${(p.x + 8).toFixed(1)} ${(p.y + 5).toFixed(1)}" fill="none" stroke="${deep}" stroke-opacity="0.28" stroke-width="2" stroke-linecap="round"/>
            <circle cx="${(p.x - 4.5).toFixed(1)}" cy="${(p.y - 5.5).toFixed(1)}" r="3.4" fill="#FFFFFF" fill-opacity="0.58"/>
            <circle cx="${cx}" cy="${cy}" r="3.2" fill="${light}" fill-opacity="0.65"/>
          </g>
        `;
      })
      .join('');

    const shadow = subset
      .map(
        (p) =>
          `<circle cx="${(p.x + 2.2).toFixed(1)}" cy="${(p.y + 3.2).toFixed(1)}" r="15.2" fill="#2A1B2E" fill-opacity="0.16"/>`
      )
      .join('');

    const highlight = subset
      .map(
        (p) =>
          `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="17.2" fill="none" stroke="#F43F5E" stroke-width="2.4" stroke-dasharray="5 3"/>`
      )
      .join('');

    return { decor, shadow, highlight };
  };

  const oddPts = pipingPoints.filter((p) => p.index % 2 === 0);
  const evenPts = pipingPoints.filter((p) => p.index % 2 === 1);

  const oddRender = buildPuffMarkup(oddPts, colorA);
  const evenRender = buildPuffMarkup(evenPts, colorB);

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

/** 風格 C｜韓系貼紙咕卡風：細鑽飾條底框 + 交錯水鑽亮片點（雙區獨立換色） */
function renderKoreanGukaBorders(segments: BorderSegmentState[]): RenderedBorderSegment[] {
  const baseSeg = segments.find((s) => s.id === 'rhinestone_base') ?? {
    id: 'rhinestone_base',
    label: '細鑽飾條底框',
    color: '#F3C969',
  };
  const gemSeg = segments.find((s) => s.id === 'rhinestone_gems') ?? {
    id: 'rhinestone_gems',
    label: '閃耀水鑽亮片',
    color: '#FFFFFF',
  };

  const baseColor = sanitizeHex(baseSeg.color);
  const baseLight = shiftHexBrightness(baseColor, 46);
  const baseDeep = shiftHexBrightness(baseColor, -30);

  const gemColor = sanitizeHex(gemSeg.color, '#FFFFFF');
  const gemDeep = shiftHexBrightness(gemColor, -34);

  // 細鑽條金屬底托框（纖細通透，邊緣僅 16px）
  const baseDecor = `
    <rect x="13" y="13" width="${W - 26}" height="${H - 26}" rx="15" fill="none" stroke="transparent" stroke-width="18"/>
    <rect x="12" y="12" width="${W - 24}" height="${H - 24}" rx="15" fill="none" stroke="${baseColor}" stroke-width="6.5"/>
    <rect x="12" y="12" width="${W - 24}" height="${H - 24}" rx="15" fill="none" stroke="${baseLight}" stroke-opacity="0.75" stroke-width="2"/>
    <rect x="21" y="21" width="${W - 42}" height="${H - 42}" rx="11" fill="none" stroke="${baseColor}" stroke-opacity="0.7" stroke-width="1.6"/>
    <path d="M27 42 L27 27 L42 27 M${W - 42} 27 L${W - 27} 27 L${W - 27} 42 M27 ${H - 42} L27 ${H - 27} L42 ${H - 27} M${W - 42} ${H - 27} L${W - 27} ${H - 27} L${W - 27} ${H - 42}" fill="none" stroke="${baseDeep}" stroke-opacity="0.65" stroke-width="2" stroke-linecap="round"/>
  `;

  const baseShadow = `
    <rect x="14" y="14" width="${W - 28}" height="${H - 28}" rx="15" fill="none" stroke="#2A1B2E" stroke-opacity="0.18" stroke-width="5"/>
  `;

  const baseHighlight = `
    <rect x="10" y="10" width="${W - 20}" height="${H - 20}" rx="16" fill="none" stroke="#F43F5E" stroke-width="3" stroke-dasharray="7 4"/>
  `;

  // 沿細框均勻排列的水鑽＋切面亮片點（每顆水鑽自帶點擊熱區，避免遮蓋底框點擊）
  const gemPoints = samplePerimeterPoints(12, 12, 16, 22);
  const gemDecor = gemPoints
    .map((p, idx) => {
      const x = p.x.toFixed(1);
      const y = p.y.toFixed(1);
      if (idx % 2 === 0) {
        // 菱形水鑽
        return `
          <circle cx="${x}" cy="${y}" r="7.5" fill="transparent"/>
          <polygon points="${x},${(p.y - 4.6).toFixed(1)} ${(p.x + 4.6).toFixed(1)},${y} ${x},${(p.y + 4.6).toFixed(1)} ${(p.x - 4.6).toFixed(1)},${y}" fill="${gemColor}" stroke="${gemDeep}" stroke-opacity="0.55" stroke-width="0.8"/>
          <circle cx="${(p.x - 1).toFixed(1)}" cy="${(p.y - 1).toFixed(1)}" r="1.4" fill="#FFFFFF"/>
        `;
      }
      // 圓形亮片點
      return `
        <circle cx="${x}" cy="${y}" r="6.5" fill="transparent"/>
        <circle cx="${x}" cy="${y}" r="3.1" fill="${gemColor}" stroke="${gemDeep}" stroke-opacity="0.45" stroke-width="0.7"/>
        <circle cx="${(p.x - 0.9).toFixed(1)}" cy="${(p.y - 0.9).toFixed(1)}" r="1.1" fill="#FFFFFF"/>
      `;
    })
    .join('');

  const gemShadow = gemPoints
    .map(
      (p) =>
        `<circle cx="${(p.x + 1.2).toFixed(1)}" cy="${(p.y + 1.5).toFixed(1)}" r="3.4" fill="#2A1B2E" fill-opacity="0.16"/>`
    )
    .join('');

  const gemHighlight = gemPoints
    .map(
      (p) =>
        `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="6" fill="none" stroke="#F43F5E" stroke-width="1.8"/>`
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
