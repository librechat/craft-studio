import {
  buildMangaTokens,
  MANGA_SHADOW_FILL,
} from '@/lib/mangaVectorStyle';
import { resolveRibbonSurface } from '@/lib/ribbonPatterns';
import type { AccessoryDefinition } from '@/types/canvas';

/**
 * 輔助函式：沿任意路徑採樣點繪製細緻交錯金屬橢圓環鍊（用於金屬垂墜鍊／金屬 U 型鍊／金屬橫鍊）
 */
function renderMetalLinksFromSamples(
  samples: Array<{ x: number; y: number; deg: number }>,
  ink: string,
  fill: string
): string {
  return samples
    .map((s, i) => {
      const px = s.x.toFixed(1);
      const py = s.y.toFixed(1);
      const deg = s.deg.toFixed(1);
      const isFlat = i % 2 === 0;
      return isFlat
        ? `<ellipse cx="${px}" cy="${py}" rx="4.2" ry="2.2" transform="rotate(${deg} ${px} ${py})" fill="none" stroke="${ink}" stroke-width="2.25"/>
           <ellipse cx="${px}" cy="${py}" rx="4.2" ry="2.2" transform="rotate(${deg} ${px} ${py})" fill="none" stroke="${fill}" stroke-width="1"/>`
        : `<line x1="${(s.x - 2.6).toFixed(1)}" y1="${py}" x2="${(s.x + 2.6).toFixed(1)}" y2="${py}" transform="rotate(${deg} ${px} ${py})" stroke="${ink}" stroke-width="2.4" stroke-linecap="round"/>
           <line x1="${(s.x - 2.4).toFixed(1)}" y1="${py}" x2="${(s.x + 2.4).toFixed(1)}" y2="${py}" transform="rotate(${deg} ${px} ${py})" stroke="${fill}" stroke-width="1.1" stroke-linecap="round"/>`;
    })
    .join('');
}

function sampleQuadCurve(
  x0: number,
  y0: number,
  cx: number,
  cy: number,
  x1: number,
  y1: number,
  steps: number
): Array<{ x: number; y: number; deg: number }> {
  const out: Array<{ x: number; y: number; deg: number }> = [];
  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    const inv = 1 - u;
    const x = inv * inv * x0 + 2 * inv * u * cx + u * u * x1;
    const y = inv * inv * y0 + 2 * inv * u * cy + u * u * y1;
    const dx = 2 * inv * (cx - x0) + 2 * u * (x1 - cx);
    const dy = 2 * inv * (cy - y0) + 2 * u * (y1 - cy);
    out.push({ x, y, deg: (Math.atan2(dy, dx) * 180) / Math.PI });
  }
  return out;
}

function sampleCubicCurve(
  x0: number,
  y0: number,
  c1x: number,
  c1y: number,
  c2x: number,
  c2y: number,
  x1: number,
  y1: number,
  steps: number
): Array<{ x: number; y: number; deg: number }> {
  const out: Array<{ x: number; y: number; deg: number }> = [];
  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    const inv = 1 - u;
    const x =
      inv * inv * inv * x0 +
      3 * inv * inv * u * c1x +
      3 * inv * u * u * c2x +
      u * u * u * x1;
    const y =
      inv * inv * inv * y0 +
      3 * inv * inv * u * c1y +
      3 * inv * u * u * c2y +
      u * u * u * y1;
    const dx =
      3 * inv * inv * (c1x - x0) +
      6 * inv * u * (c2x - c1x) +
      3 * u * u * (x1 - c2x);
    const dy =
      3 * inv * inv * (c1y - y0) +
      6 * inv * u * (c2y - c1y) +
      3 * u * u * (y1 - c2y);
    out.push({ x, y, deg: (Math.atan2(dy, dx) * 180) / Math.PI });
  }
  return out;
}

/**
 * Milestone 6.5 批次 2B｜日系實體緞帶痛卡套（リボン硬質ケースデコ）核心元件組
 */
export const RIBBON_CRAFT_ACCESSORIES: Record<
  | 'bow_tie'
  | 'ribbon_lace_up'
  | 'ribbon_lace_trim'
  | 'ribbon_lace_corner'
  | 'ribbon_rose'
  | 'chain_metal_draped'
  | 'chain_metal_u'
  | 'chain_metal_swag'
  | 'bijou_brooch',
  AccessoryDefinition
> = {
  /** 1. 無尾領結蝴蝶結（單色，立體寬版挺括摺耳，方便疊在雙層大結上組出多層結構或擺放對角） */
  bow_tie: {
    typeId: 'bow_tie',
    name: '無尾領結',
    shortName: '領結',
    group: 'ribbons_chains',
    category: 'ribbon_ita',
    materialCategory: 'ribbon_lace',
    defaultScale: 1,
    maxCount: 8,
    hitRadius: 38,
    previewViewBox: '-56 -32 112 64',
    supportsRibbonPattern: true,
    spawnSlots: [
      { x: 304, y: 468, rotation: 0 },
      { x: 76, y: 468, rotation: 0 },
      { x: 190, y: 34, rotation: 0 },
      { x: 76, y: 44, rotation: 0 },
      { x: 304, y: 44, rotation: 0 },
      { x: 190, y: 472, rotation: 0 },
    ],
    renderDecor: (item, options) => {
      const t = buildMangaTokens(item.color, '#FFFFFF');
      const s = resolveRibbonSurface(item.instanceId, item.color, item.pattern, {
        patternScale: 0.82,
        customTexture: options?.customTexture,
      });
      const goldTrim = s.hasGoldEdge
        ? `
          <path d="M -8 -4.5 L -42 -19.8 M -8 4.8 L -42 19.8 M 8 -4.5 L 42 -19.8 M 8 4.8 L 42 19.8" fill="none" stroke="${s.goldStroke}" stroke-width="2.2" stroke-linecap="round"/>
          <path d="M -8 -4.5 L -42 -19.8 M -8 4.8 L -42 19.8 M 8 -4.5 L 42 -19.8 M 8 4.8 L 42 19.8" fill="none" stroke="${s.goldHighlight}" stroke-width="0.8" stroke-dasharray="3 2.5" stroke-linecap="round"/>
        `
        : s.isSheer
          ? `<path d="M -8 -4.5 L -40 -18.5 M -8 4.8 L -40 18.5 M 8 -4.5 L 40 -18.5 M 8 4.8 L 40 18.5" fill="none" stroke="${t.fill}" stroke-opacity="0.72" stroke-width="1.25" stroke-linecap="round"/>`
          : '';
      return `
        ${s.defs}
        <!-- 左右挺括梯形立體結耳（外寬內收，支援全 6 款緞帶花色） -->
        <path d="M -6 -6 L -44 -22 C -49 -15 -50 15 -44 22 L -6 6 Z" fill="${s.fill}" fill-opacity="${s.fillOpacity}" stroke="${t.ink}" stroke-width="1.75" stroke-linejoin="round"/>
        <path d="M 6 -6 L 44 -22 C 49 -15 50 15 44 22 L 6 6 Z" fill="${s.fill}" fill-opacity="${s.fillOpacity}" stroke="${t.ink}" stroke-width="1.75" stroke-linejoin="round"/>
        ${goldTrim}
        <!-- 內緣立體摺疊厚度邊（呈現實體緞帶對摺後的管狀深度） -->
        <path d="M -42 -18 C -39 -10 -39 10 -42 18 M 42 -18 C 39 -10 39 10 42 18" fill="none" stroke="${t.detailInk}" stroke-opacity="${(t.detailInkOpacity * 0.52).toFixed(2)}" stroke-width="1.1" stroke-linecap="round"/>
        ${
          !t.isUncoloredWhite && !s.isSheer && !s.hasCustomTexture
            ? `<path d="M -9 4 L -43 19 C -45 14 -45 8 -43 4 L -10 1 Z" fill="${t.shade}" fill-opacity="${(t.shadeOpacity * 0.72).toFixed(2)}"/>
               <path d="M 9 4 L 43 19 C 45 14 45 8 43 4 L 10 1 Z" fill="${t.shade}" fill-opacity="${(t.shadeOpacity * 0.72).toFixed(2)}"/>`
            : ''
        }
        <!-- 放射收腰摺皺線（上／中／下三道俐落捏褶） -->
        <path d="M -9 -3.5 L -33 -11 M -9 0 L -36 0 M -9 3.5 L -33 11" fill="none" stroke="${t.detailInk}" stroke-opacity="${(t.detailInkOpacity * 0.72).toFixed(2)}" stroke-width="1.1" stroke-linecap="round"/>
        <path d="M 9 -3.5 L 33 -11 M 9 0 L 36 0 M 9 3.5 L 33 11" fill="none" stroke="${t.detailInk}" stroke-opacity="${(t.detailInkOpacity * 0.72).toFixed(2)}" stroke-width="1.1" stroke-linecap="round"/>
        <!-- 緞帶絲光亮面 -->
        ${
          t.glintOpacity > 0 || s.isSheer
            ? `<path d="M -16 -9.5 L -36 -15.5 M 16 -9.5 L 36 -15.5" fill="none" stroke="#FFFFFF" stroke-opacity="${s.isSheer ? '0.72' : (t.glintOpacity * 0.8).toFixed(2)}" stroke-width="2.4" stroke-linecap="round"/>`
            : ''
        }
        <!-- 中央緊束緞帶結帶 -->
        <rect x="-8.5" y="-9.5" width="17" height="19" rx="4.5" fill="${s.fill}" fill-opacity="${s.fillOpacity}" stroke="${t.ink}" stroke-width="1.7"/>
        <path d="M -5.5 -4.5 Q 0 -6 5.5 -4.5 M -5.5 4.5 Q 0 6 5.5 4.5" fill="none" stroke="${t.detailInk}" stroke-opacity="${(t.detailInkOpacity * 0.6).toFixed(2)}" stroke-width="0.95" stroke-linecap="round"/>
      `;
    },
    renderShadow: () => `
      <path d="M -4 -3 L -42 -19 C -47 -12 -48 18 -42 25 L -4 9 Z" fill="${MANGA_SHADOW_FILL}" fill-opacity="0.18"/>
      <path d="M 8 -3 L 46 -19 C 51 -12 52 18 46 25 L 8 9 Z" fill="${MANGA_SHADOW_FILL}" fill-opacity="0.18"/>
      <rect x="-6.5" y="-6.5" width="17" height="19" rx="4.5" fill="${MANGA_SHADOW_FILL}" fill-opacity="0.2"/>
    `,
  },

  /** 2. X 形細帶（編み上げ／馬甲式連續交叉綁帶，具真實上下交疊層次） */
  ribbon_lace_up: {
    typeId: 'ribbon_lace_up',
    name: 'X形細帶',
    shortName: 'X形細帶',
    group: 'ribbons_chains',
    category: 'ribbon_ita',
    materialCategory: 'ribbon_lace',
    defaultScale: 1,
    maxCount: 6,
    hitRadius: 34,
    previewViewBox: '-30 -72 60 144',
    supportsRibbonPattern: true,
    spawnSlots: [
      { x: 24, y: 252, rotation: 0 },
      { x: 356, y: 252, rotation: 0 },
      { x: 24, y: 148, rotation: 0 },
      { x: 356, y: 148, rotation: 0 },
      { x: 24, y: 356, rotation: 0 },
      { x: 356, y: 356, rotation: 0 },
    ],
    renderDecor: (item, options) => {
      const t = buildMangaTokens(item.color, '#FFFFFF');
      const s = resolveRibbonSurface(item.instanceId, item.color, item.pattern, {
        patternScale: 0.7,
        customTexture: options?.customTexture,
      });
      // 4 組連續 X 交叉細帶（總高 124px、寬 30px，適合貼合卡套側邊緞帶，旋轉 90° 可貼上下邊）
      const halfW = 14.5;
      const step = 30;
      const startY = -60;
      const underStraps: string[] = [];
      const overStraps: string[] = [];
      const sideFolds: string[] = [];

      for (let i = 0; i < 4; i++) {
        const y0 = startY + i * step;
        const y1 = y0 + step;
        const leftToRightOver = i % 2 === 0;

        const strapA = `
          <polygon points="${(-halfW).toFixed(1)},${(y0 - 3).toFixed(1)} ${(-halfW + 3.2).toFixed(1)},${(y0 - 5).toFixed(1)} ${(halfW + 0.5).toFixed(1)},${(y1 - 1.5).toFixed(1)} ${(halfW - 2.8).toFixed(1)},${(y1 + 2.5).toFixed(1)}" fill="${s.fill}" fill-opacity="${s.fillOpacity}" stroke="${t.ink}" stroke-width="1.35" stroke-linejoin="round"/>
          <line x1="${(-halfW + 2.5).toFixed(1)}" y1="${(y0 - 1.8).toFixed(1)}" x2="${(halfW - 2.5).toFixed(1)}" y2="${(y1 - 1.2).toFixed(1)}" stroke="${s.hasGoldEdge ? s.goldStroke : t.detailInk}" stroke-opacity="${s.hasGoldEdge ? '0.95' : (t.detailInkOpacity * 0.35).toFixed(2)}" stroke-width="${s.hasGoldEdge ? '1.35' : '0.75'}" stroke-dasharray="${s.hasGoldEdge ? 'none' : '3 2.5'}"/>
        `;
        const strapB = `
          <polygon points="${halfW.toFixed(1)},${(y0 - 3).toFixed(1)} ${(halfW - 3.2).toFixed(1)},${(y0 - 5).toFixed(1)} ${(-halfW - 0.5).toFixed(1)},${(y1 - 1.5).toFixed(1)} ${(-halfW + 2.8).toFixed(1)},${(y1 + 2.5).toFixed(1)}" fill="${s.fill}" fill-opacity="${s.fillOpacity}" stroke="${t.ink}" stroke-width="1.35" stroke-linejoin="round"/>
          <line x1="${(halfW - 2.5).toFixed(1)}" y1="${(y0 - 1.8).toFixed(1)}" x2="${(-halfW + 2.5).toFixed(1)}" y2="${(y1 - 1.2).toFixed(1)}" stroke="${s.hasGoldEdge ? s.goldStroke : t.detailInk}" stroke-opacity="${s.hasGoldEdge ? '0.95' : (t.detailInkOpacity * 0.35).toFixed(2)}" stroke-width="${s.hasGoldEdge ? '1.35' : '0.75'}" stroke-dasharray="${s.hasGoldEdge ? 'none' : '3 2.5'}"/>
        `;

        // 交叉壓痕陰影（未上色純白時不疊灰斑，保留俐落交錯墨線；上色時輕柔壓暗下層細帶）
        const midY = (y0 + y1) * 0.5 - 1.5;
        const crossShade =
          !t.isUncoloredWhite && !s.isSheer && !s.hasCustomTexture
            ? `<circle cx="0" cy="${midY.toFixed(1)}" r="4.2" fill="${t.shade}" fill-opacity="${(t.shadeOpacity * 0.85).toFixed(2)}"/>`
            : '';

        if (leftToRightOver) {
          underStraps.push(strapB, crossShade);
          overStraps.push(strapA);
        } else {
          underStraps.push(strapA, crossShade);
          overStraps.push(strapB);
        }

        // 左右邊緣細帶回折小轉角扣點
        sideFolds.push(
          `<circle cx="${(-halfW + 0.5).toFixed(1)}" cy="${(y0 - 1).toFixed(1)}" r="2" fill="${s.fill}" fill-opacity="${s.fillOpacity}" stroke="${t.ink}" stroke-width="1.05"/>`,
          `<circle cx="${(halfW - 0.5).toFixed(1)}" cy="${(y0 - 1).toFixed(1)}" r="2" fill="${s.fill}" fill-opacity="${s.fillOpacity}" stroke="${t.ink}" stroke-width="1.05"/>`
        );
      }

      sideFolds.push(
        `<circle cx="${(-halfW + 0.5).toFixed(1)}" cy="${(startY + 4 * step - 1).toFixed(1)}" r="2" fill="${s.fill}" fill-opacity="${s.fillOpacity}" stroke="${t.ink}" stroke-width="1.05"/>`,
        `<circle cx="${(halfW - 0.5).toFixed(1)}" cy="${(startY + 4 * step - 1).toFixed(1)}" r="2" fill="${s.fill}" fill-opacity="${s.fillOpacity}" stroke="${t.ink}" stroke-width="1.05"/>`
      );

      return `${s.defs}${underStraps.join('')}${overStraps.join('')}${sideFolds.join('')}`;
    },
    renderShadow: () => {
      const segs: string[] = [];
      for (let i = 0; i < 4; i++) {
        const y0 = -58 + i * 30;
        const y1 = y0 + 30;
        segs.push(
          `<line x1="-13" y1="${y0}" x2="16" y2="${y1}" stroke="${MANGA_SHADOW_FILL}" stroke-opacity="0.15" stroke-width="5.5" stroke-linecap="round"/>`,
          `<line x1="16" y1="${y0}" x2="-13" y2="${y1}" stroke="${MANGA_SHADOW_FILL}" stroke-opacity="0.15" stroke-width="5.5" stroke-linecap="round"/>`
        );
      }
      return segs.join('');
    },
  },

  /** 3. 蕾絲花邊條（局部點綴用透空花瓣蕾絲條，可不對稱貼於單邊或墊在蝴蝶結下） */
  ribbon_lace_trim: {
    typeId: 'ribbon_lace_trim',
    name: '蕾絲花邊條',
    shortName: '蕾絲條',
    group: 'ribbons_chains',
    category: 'ribbon_ita',
    materialCategory: 'ribbon_lace',
    defaultScale: 1,
    maxCount: 6,
    hitRadius: 34,
    previewViewBox: '-24 -70 48 140',
    spawnSlots: [
      { x: 34, y: 252, rotation: 0 },
      { x: 346, y: 252, rotation: 0 },
      { x: 34, y: 378, rotation: 0 },
      { x: 346, y: 126, rotation: 0 },
    ],
    renderDecor: (item) => {
      const t = buildMangaTokens(item.color, '#FFFFFF');
      const petals: string[] = [];
      const count = 8;
      const span = 112;
      for (let i = 0; i < count; i++) {
        const cy = -span * 0.5 + (span * (i + 0.5)) / count;
        petals.push(`
          <g transform="translate(-4 ${cy.toFixed(1)})">
            <path d="M 0 -7.2 C 9.5 -7.2 13.5 -3.6 13.5 0 C 13.5 3.6 9.5 7.2 0 7.2 Z" fill="${t.fill}" stroke="${t.ink}" stroke-width="1.3" stroke-linejoin="round"/>
            <ellipse cx="6.2" cy="0" rx="2.6" ry="2" fill="#FFFFFF" stroke="${t.detailInk}" stroke-opacity="${(t.detailInkOpacity * 0.62).toFixed(2)}" stroke-width="0.8"/>
            <circle cx="15.2" cy="0" r="1.4" fill="${t.fill}" stroke="${t.ink}" stroke-width="0.85"/>
          </g>
        `);
      }
      return `
        ${petals.join('')}
        <rect x="-10" y="-60" width="6.5" height="120" rx="2.5" fill="${t.fill}" stroke="${t.ink}" stroke-width="1.4"/>
        <line x1="-6.8" y1="-56" x2="-6.8" y2="56" stroke="${t.detailInk}" stroke-opacity="${(t.detailInkOpacity * 0.5).toFixed(2)}" stroke-width="0.9" stroke-dasharray="3 2.5"/>
      `;
    },
    renderShadow: () => `
      <rect x="-8" y="-58" width="21" height="120" rx="8" fill="${MANGA_SHADOW_FILL}" fill-opacity="0.12"/>
    `,
  },

  /** 3B. 直角三角形蕾絲角飾（專為卡套四個角落設計，可旋轉 90°/180°/270° 貼合任意一角） */
  ribbon_lace_corner: {
    typeId: 'ribbon_lace_corner',
    name: '三角蕾絲角飾',
    shortName: '角蕾絲',
    group: 'ribbons_chains',
    category: 'ribbon_ita',
    materialCategory: 'ribbon_lace',
    defaultScale: 1,
    maxCount: 8,
    hitRadius: 34,
    previewViewBox: '-36 -36 72 72',
    spawnSlots: [
      { x: 46, y: 46, rotation: 0 },
      { x: 334, y: 46, rotation: 0 },
      { x: 334, y: 459, rotation: 0 },
      { x: 46, y: 459, rotation: 0 },
      { x: 56, y: 66, rotation: 0 },
      { x: 324, y: 440, rotation: 0 },
    ],
    renderDecor: (item) => {
      const t = buildMangaTokens(item.color, '#FFFFFF');
      // 沿直角三角形斜邊（(24, -26) -> (-26, 24)）均勻排列 5 瓣蕾絲花邊（朝內斜向展開）
      const scallopCount = 5;
      const scallops: string[] = [];
      for (let i = 0; i < scallopCount; i++) {
        const u = (i + 0.5) / scallopCount;
        const sx = 24 - 50 * u;
        const sy = -26 + 50 * u;
        scallops.push(`
          <g transform="translate(${sx.toFixed(1)} ${sy.toFixed(1)}) rotate(-45)">
            <path d="M -7.4 0 C -7.4 7.5 -3.6 10.6 0 10.6 C 3.6 10.6 7.4 7.5 7.4 0 Z" fill="${t.fill}" stroke="${t.ink}" stroke-width="1.25" stroke-linejoin="round"/>
            <ellipse cx="0" cy="5.4" rx="2.1" ry="1.6" fill="#FFFFFF" stroke="${t.detailInk}" stroke-opacity="${(t.detailInkOpacity * 0.6).toFixed(2)}" stroke-width="0.75"/>
            <circle cx="0" cy="12.2" r="1.25" fill="${t.fill}" stroke="${t.ink}" stroke-width="0.8"/>
          </g>
        `);
      }

      return `
        <!-- 斜邊花瓣蕾絲 -->
        ${scallops.join('')}
        <!-- 直角三角形蕾絲主底片（直角位於左上 (-26, -26)） -->
        <path d="M -26 -26 L 26 -26 L -26 26 Z" fill="${t.fill}" stroke="${t.ink}" stroke-width="1.55" stroke-linejoin="round"/>
        <!-- 內層鏤空雕花蕾絲紋（花瓣圓孔＋角落車縫線） -->
        <path d="M -21 -21 L 14 -21 M -21 -21 L -21 14" fill="none" stroke="${t.detailInk}" stroke-opacity="${(t.detailInkOpacity * 0.52).toFixed(2)}" stroke-width="0.95" stroke-dasharray="3.5 2.5" stroke-linecap="round"/>
        <circle cx="-11" cy="-11" r="6.2" fill="#FFFFFF" stroke="${t.detailInk}" stroke-opacity="${(t.detailInkOpacity * 0.72).toFixed(2)}" stroke-width="1.05"/>
        <circle cx="-11" cy="-11" r="2.2" fill="${t.fill}" stroke="${t.ink}" stroke-width="0.95"/>
        <circle cx="3" cy="-17" r="2.8" fill="#FFFFFF" stroke="${t.detailInk}" stroke-opacity="0.65" stroke-width="0.9"/>
        <circle cx="-17" cy="3" r="2.8" fill="#FFFFFF" stroke="${t.detailInk}" stroke-opacity="0.65" stroke-width="0.9"/>
      `;
    },
    renderShadow: () => `
      <path d="M -24 -23 L 30 -23 L -24 31 Z" fill="${MANGA_SHADOW_FILL}" fill-opacity="0.14"/>
    `,
  },

  /** 3C. 緞帶折玫瑰（日系痛卡套常見無葉手工摺疊捲緞帶玫瑰，適合多色叢集點綴） */
  ribbon_rose: {
    typeId: 'ribbon_rose',
    name: '緞帶折玫瑰',
    shortName: '緞帶花',
    group: 'ribbons_chains',
    category: 'ribbon_ita',
    materialCategory: 'ribbon_lace',
    defaultScale: 1,
    maxCount: 10,
    hitRadius: 28,
    previewViewBox: '-34 -34 68 68',
    supportsRibbonPattern: true,
    spawnSlots: [
      { x: 318, y: 126, rotation: 0 },
      { x: 64, y: 382, rotation: 0 },
      { x: 318, y: 382, rotation: 0 },
      { x: 64, y: 126, rotation: 0 },
      { x: 288, y: 154, rotation: 0 },
      { x: 92, y: 356, rotation: 0 },
    ],
    renderDecor: (item, options) => {
      const t = buildMangaTokens(item.color, '#FFFFFF');
      const s = resolveRibbonSurface(item.instanceId, item.color, item.pattern, {
        patternScale: 0.78,
        customTexture: options?.customTexture,
      });
      // 實體緞帶手摺玫瑰（巻きバラ）：支援全 6 款緞帶花色
      const outerPetals = Array.from({ length: 5 }, (_, i) => {
        const deg = i * 72;
        return `
          <g transform="rotate(${deg})">
            <path d="M -11 -13 L 2 -24 C 12 -22 21 -14 22 -4 L 11 4 L -6 -3 Z" fill="${s.fill}" fill-opacity="${s.fillOpacity}" stroke="${t.ink}" stroke-width="1.6" stroke-linejoin="round"/>
            ${
              !t.isUncoloredWhite && !s.isSheer && !s.hasCustomTexture
                ? `<path d="M -7 -10 L 3 -19 C 9 -18 14 -13 16 -7 L 9 -3 Z" fill="${t.shade}" fill-opacity="${(t.shadeOpacity * 0.48).toFixed(2)}"/>`
                : ''
            }
            ${
              s.hasGoldEdge
                ? `<path d="M 1.5 -22.2 C 11 -20.5 19.2 -13.2 20.2 -4.5" fill="none" stroke="${s.goldStroke}" stroke-width="2" stroke-linecap="round"/>`
                : ''
            }
            <!-- 緞帶反折稜角線 -->
            <path d="M -4 -17 L 12 -14" fill="none" stroke="${t.detailInk}" stroke-opacity="${(t.detailInkOpacity * 0.65).toFixed(2)}" stroke-width="1" stroke-linecap="round"/>
            ${
              t.glintOpacity > 0 || s.isSheer
                ? `<path d="M 1 -21 C 7 -20 13 -16 16 -10" fill="none" stroke="#FFFFFF" stroke-opacity="${s.isSheer ? '0.72' : (t.glintOpacity * 0.72).toFixed(2)}" stroke-width="1.8" stroke-linecap="round"/>`
                : ''
            }
          </g>
        `;
      }).join('');

      const midPetals = Array.from({ length: 4 }, (_, i) => {
        const deg = i * 90 + 22;
        return `
          <g transform="rotate(${deg})">
            <path d="M -7 -8 L 1 -15 C 8 -14 14 -8 14 -1 L 6 4 L -5 -1 Z" fill="${s.fill}" fill-opacity="${s.fillOpacity}" stroke="${t.ink}" stroke-width="1.45" stroke-linejoin="round"/>
            <path d="M -2 -10 L 8 -8" fill="none" stroke="${s.hasGoldEdge ? s.goldStroke : t.detailInk}" stroke-opacity="${s.hasGoldEdge ? '0.9' : (t.detailInkOpacity * 0.6).toFixed(2)}" stroke-width="${s.hasGoldEdge ? '1.3' : '0.9'}" stroke-linecap="round"/>
          </g>
        `;
      }).join('');

      return `
        ${s.defs}
        ${outerPetals}
        ${midPetals}
        <!-- 緊捲緞帶花心三角旋摺 -->
        <circle cx="0" cy="0" r="7.5" fill="${s.fill}" fill-opacity="${s.fillOpacity}" stroke="${t.ink}" stroke-width="1.45"/>
        <path d="M -4.2 -1.5 C -4.5 -5 1 -6.2 4 -3.2 C 6.2 -0.5 4.2 4.5 0 4.5 C -3.5 4.5 -5 1.2 -2.2 -1.2 C 0 -2.8 2.4 -1 1.6 1.2" fill="none" stroke="${t.detailInk}" stroke-opacity="${(t.detailInkOpacity * 0.88).toFixed(2)}" stroke-width="1.3" stroke-linecap="round"/>
      `;
    },
    renderShadow: () => `
      <circle cx="2" cy="3" r="22.5" fill="${MANGA_SHADOW_FILL}" fill-opacity="0.2"/>
    `,
  },

  /** 4A. 金屬垂墜鍊（直向單垂細金屬環鏈＋底端菱形小金屬垂飾） */
  chain_metal_draped: {
    typeId: 'chain_metal_draped',
    name: '金屬垂墜鍊',
    shortName: '金垂鍊',
    group: 'ribbons_chains',
    category: 'ribbon_ita',
    materialCategory: 'pearl_chain',
    defaultScale: 1,
    maxCount: 6,
    hitRadius: 34,
    previewViewBox: '-30 -68 60 136',
    spawnSlots: [
      { x: 24, y: 184, rotation: 0 },
      { x: 356, y: 184, rotation: 0 },
      { x: 24, y: 348, rotation: 0 },
      { x: 356, y: 348, rotation: 0 },
      { x: 64, y: 120, rotation: 0 },
      { x: 316, y: 120, rotation: 0 },
    ],
    renderDecor: (item) => {
      const t = buildMangaTokens(item.color, '#FFFFFF');
      const samples = sampleCubicCurve(0, -54, -4, -18, 4, 18, 0, 48, 17);
      const links = renderMetalLinksFromSamples(samples, t.ink, t.fill);
      const topClasp = `<circle cx="0" cy="-58" r="3.4" fill="none" stroke="${t.ink}" stroke-width="1.65"/>`;
      // 底端精緻金屬菱鑽吊墜
      const tipCharm = `
        <polygon points="0,48 5.2,55.5 0,63 -5.2,55.5" fill="${t.fill}" stroke="${t.ink}" stroke-width="1.45" stroke-linejoin="round"/>
        <circle cx="0" cy="55.5" r="1.6" fill="#FFFFFF"/>
      `;
      return `${topClasp}${links}${tipCharm}`;
    },
    renderShadow: () => `
      <path d="M 2 -54 C -2 -18 6 18 2 52" fill="none" stroke="${MANGA_SHADOW_FILL}" stroke-opacity="0.15" stroke-width="5" stroke-linecap="round"/>
      <circle cx="2" cy="57" r="4.8" fill="${MANGA_SHADOW_FILL}" fill-opacity="0.16"/>
    `,
  },

  /** 4B. 金屬 U 型鍊（縱向雙邊頂端懸吊深 U 字細金屬環鍊＋底端小吊飾） */
  chain_metal_u: {
    typeId: 'chain_metal_u',
    name: '金屬U型鍊',
    shortName: '金U鍊',
    group: 'ribbons_chains',
    category: 'ribbon_ita',
    materialCategory: 'pearl_chain',
    defaultScale: 1,
    maxCount: 6,
    hitRadius: 38,
    previewViewBox: '-40 -68 80 136',
    spawnSlots: [
      { x: 46, y: 152, rotation: 0 },
      { x: 334, y: 152, rotation: 0 },
      { x: 190, y: 92, rotation: 0 },
      { x: 46, y: 368, rotation: 0 },
      { x: 334, y: 368, rotation: 0 },
      { x: 190, y: 446, rotation: 0 },
    ],
    renderDecor: (item) => {
      const t = buildMangaTokens(item.color, '#FFFFFF');
      const leftSamples = sampleCubicCurve(-24, -52, -25, -8, -22, 44, 0, 44, 17);
      const rightSamples = sampleCubicCurve(0, 44, 22, 44, 25, -8, 24, -52, 17);
      const links = renderMetalLinksFromSamples(
        [...leftSamples, ...rightSamples.slice(1)],
        t.ink,
        t.fill
      );
      const clasps = `
        <circle cx="-24" cy="-55.5" r="3.2" fill="none" stroke="${t.ink}" stroke-width="1.55"/>
        <circle cx="24" cy="-55.5" r="3.2" fill="none" stroke="${t.ink}" stroke-width="1.55"/>
      `;
      const bottomCharm = `
        <circle cx="0" cy="48.5" r="2.2" fill="none" stroke="${t.ink}" stroke-width="1.35"/>
        <polygon points="0,50 4.8,57 0,63.5 -4.8,57" fill="${t.fill}" stroke="${t.ink}" stroke-width="1.4" stroke-linejoin="round"/>
        <circle cx="-0.8" cy="55.8" r="1.2" fill="#FFFFFF"/>
      `;
      return `${clasps}${links}${bottomCharm}`;
    },
    renderShadow: () => `
      <path d="M -22 -50 C -23 -6 -20 46 2 46 C 24 46 27 -6 26 -50" fill="none" stroke="${MANGA_SHADOW_FILL}" stroke-opacity="0.14" stroke-width="5" stroke-linecap="round"/>
      <circle cx="2" cy="59" r="4.4" fill="${MANGA_SHADOW_FILL}" fill-opacity="0.16"/>
    `,
  },

  /** 4C. 金屬橫鍊（橫向雙層優雅垂墜細金屬環鍊，適合掛於大蝴蝶結下或卡套上下緣） */
  chain_metal_swag: {
    typeId: 'chain_metal_swag',
    name: '金屬橫鍊',
    shortName: '金橫鍊',
    group: 'ribbons_chains',
    category: 'ribbon_ita',
    materialCategory: 'pearl_chain',
    defaultScale: 1,
    maxCount: 6,
    hitRadius: 34,
    previewViewBox: '-64 -26 128 62',
    spawnSlots: [
      { x: 190, y: 74, rotation: 0 },
      { x: 190, y: 444, rotation: 0 },
      { x: 102, y: 84, rotation: 0 },
      { x: 278, y: 84, rotation: 0 },
      { x: 102, y: 422, rotation: 0 },
      { x: 278, y: 422, rotation: 0 },
    ],
    renderDecor: (item) => {
      const t = buildMangaTokens(item.color, '#FFFFFF');
      const upperChain = renderMetalLinksFromSamples(
        sampleQuadCurve(-52, -12, 0, 14, 52, -12, 16),
        t.ink,
        t.fill
      );
      const lowerChain = renderMetalLinksFromSamples(
        sampleQuadCurve(-52, -12, 0, 38, 52, -12, 20),
        t.ink,
        t.fill
      );
      const clasps = `
        <circle cx="-54" cy="-13" r="3.2" fill="${t.fill}" stroke="${t.ink}" stroke-width="1.45"/>
        <circle cx="54" cy="-13" r="3.2" fill="${t.fill}" stroke="${t.ink}" stroke-width="1.45"/>
      `;
      return `${upperChain}${lowerChain}${clasps}`;
    },
    renderShadow: () => `
      <path d="M -50 -9 Q 2 17 54 -9" fill="none" stroke="${MANGA_SHADOW_FILL}" stroke-opacity="0.14" stroke-width="4" stroke-linecap="round"/>
      <path d="M -50 -9 Q 2 41 54 -9" fill="none" stroke="${MANGA_SHADOW_FILL}" stroke-opacity="0.14" stroke-width="4" stroke-linecap="round"/>
    `,
  },

  /** 5. 寶石花盤扣（センターパーツ：橢圓切面寶石＋珍珠雕花金屬框，支援雙色獨立換色） */
  bijou_brooch: {
    typeId: 'bijou_brooch',
    name: '寶石花盤扣',
    shortName: '寶石扣',
    group: 'gems_pearls',
    category: 'ribbon_ita',
    materialCategory: 'rhinestone_strip',
    defaultScale: 1,
    maxCount: 6,
    hitRadius: 22,
    previewViewBox: '-28 -34 56 68',
    dualColor: {
      primaryLabel: '寶石主色',
      accentLabel: '花框輔色',
      defaultAccentColor: '#FFFFFF',
    },
    spawnSlots: [
      { x: 190, y: 34, rotation: 0 },
      { x: 304, y: 468, rotation: 0 },
      { x: 76, y: 468, rotation: 0 },
      { x: 190, y: 472, rotation: 0 },
      { x: 76, y: 44, rotation: 0 },
      { x: 304, y: 44, rotation: 0 },
    ],
    renderDecor: (item) => {
      const gem = buildMangaTokens(item.color, '#FFFFFF');
      const frame = buildMangaTokens(item.accentColor ?? '#FFFFFF', '#FFFFFF');

      // 外圍 12 顆古典珍珠／鑽飾花邊環繞橢圓金屬框
      const haloBeads = Array.from({ length: 12 }, (_, i) => {
        const rad = (i * 30 * Math.PI) / 180;
        const bx = (Math.cos(rad) * 16.5).toFixed(1);
        const by = (Math.sin(rad) * 21.5).toFixed(1);
        const r = i % 3 === 0 ? 3.5 : 2.7;
        return `
          <circle cx="${bx}" cy="${by}" r="${r}" fill="${frame.fill}" stroke="${frame.ink}" stroke-width="1.25"/>
          <circle cx="${(Number(bx) - 0.8).toFixed(1)}" cy="${(Number(by) - 0.8).toFixed(1)}" r="0.95" fill="#FFFFFF"/>
        `;
      }).join('');

      return `
        <!-- 巴洛克上下端金屬尖花裝飾 -->
        <path d="M 0 -28.5 L 4.5 -21.5 L 0 -18 L -4.5 -21.5 Z M 0 28.5 L 4.5 21.5 L 0 18 L -4.5 21.5 Z" fill="${frame.fill}" stroke="${frame.ink}" stroke-width="1.35" stroke-linejoin="round"/>
        <!-- 橢圓金屬底托花盤 -->
        <ellipse cx="0" cy="0" rx="16.5" ry="21.5" fill="${frame.fill}" stroke="${frame.ink}" stroke-width="1.6"/>
        ${haloBeads}
        <!-- 中央切面橢圓寶石主體 -->
        <ellipse cx="0" cy="0" rx="11.5" ry="15.8" fill="${gem.fill}" stroke="${gem.ink}" stroke-width="1.65"/>
        <!-- 寶石內八角台面切線 -->
        <polygon points="0,-10.2 6.5,-6.2 7.2,0 6.5,6.2 0,10.2 -6.5,6.2 -7.2,0 -6.5,-6.2" fill="${gem.tint}" fill-opacity="${gem.isUncoloredWhite ? '0' : '0.42'}" stroke="${gem.detailInk}" stroke-opacity="${(gem.detailInkOpacity * 0.65).toFixed(2)}" stroke-width="0.95" stroke-linejoin="round"/>
        <path d="M 0 -15.5 L 0 -10.2 M 11.2 0 L 7.2 0 M 0 15.5 L 0 10.2 M -11.2 0 L -7.2 0 M 8 -10.5 L 6.5 -6.2 M -8 -10.5 L -6.5 -6.2 M 8 10.5 L 6.5 6.2 M -8 10.5 L -6.5 6.2" stroke="${gem.detailInk}" stroke-opacity="${(gem.detailInkOpacity * 0.52).toFixed(2)}" stroke-width="0.8"/>
        <!-- 少女漫晶亮十字閃點高光 -->
        <path d="M -4.2 -11.5 C -3.6 -8.4 -2.3 -7.1 0.8 -6.5 C -2.3 -5.9 -3.6 -4.6 -4.2 -1.5 C -4.8 -4.6 -6.1 -5.9 -9.2 -6.5 C -6.1 -7.1 -4.8 -8.4 -4.2 -11.5 Z" fill="#FFFFFF" stroke="${gem.ink}" stroke-width="0.7" stroke-linejoin="round"/>
        <circle cx="4.5" cy="8.5" r="1.5" fill="#FFFFFF"/>
      `;
    },
    renderShadow: () => `
      <ellipse cx="2" cy="3.5" rx="19.5" ry="24.5" fill="${MANGA_SHADOW_FILL}" fill-opacity="0.22"/>
    `,
  },
};
