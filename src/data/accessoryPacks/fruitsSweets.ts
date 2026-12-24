import {
  buildMangaTokens,
  MANGA_SHADOW_FILL,
} from '@/lib/mangaVectorStyle';
import type { AccessoryDefinition } from '@/types/canvas';

const FRUIT_SWEET_SLOTS = [
  { x: 60, y: 112, rotation: 0 },
  { x: 320, y: 112, rotation: 0 },
  { x: 60, y: 400, rotation: 0 },
  { x: 320, y: 400, rotation: 0 },
  { x: 190, y: 468, rotation: 0 },
  { x: 190, y: 38, rotation: 0 },
];

/**
 * 水果與甜點類日系插畫貼紙素材（僅替換主體主色）：
 * - 未上色（#FFFFFF）時：全體包含葉蒂／棒棍／夾心皆維持「俐落黑邊＋純白填充」黑白漫畫基準；
 * - 上色後：主體套用使用者選定顏色，葉片／果梗／奶油夾心自動呈現清爽固定插畫配色。
 */
export const FRUITS_SWEETS_ACCESSORIES: Record<
  | 'fruit_strawberry'
  | 'fruit_cherry'
  | 'fruit_lemon'
  | 'sweet_gummy_bear'
  | 'sweet_candy'
  | 'sweet_lollipop'
  | 'sweet_macaron',
  AccessoryDefinition
> = {
  /** 草莓（主體換色，葉蒂固定清爽綠；未上色為全白黑邊） */
  fruit_strawberry: {
    typeId: 'fruit_strawberry',
    name: '草莓',
    shortName: '草莓',
    group: 'fruits_sweets',
    category: 'cream_glue',
    materialCategory: 'resin_charms',
    defaultScale: 1,
    maxCount: 8,
    hitRadius: 28,
    previewViewBox: '-32 -34 64 68',
    spawnSlots: FRUIT_SWEET_SLOTS,
    renderDecor: (item) => {
      const t = buildMangaTokens(item.color, '#FFFFFF');
      const leafFill = t.isUncoloredWhite ? '#FFFFFF' : '#74C67A';
      const seedFill = t.isUncoloredWhite ? t.ink : '#FFF9E8';
      return `
        <!-- 草莓飽滿果身 -->
        <path d="M 0 -13 C 14 -13 21 -3 17 11 C 14 21 5 27 0 27 C -5 27 -14 21 -17 11 C -21 -3 -14 -13 0 -13 Z" fill="${t.fill}" stroke="${t.ink}" stroke-width="1.8" stroke-linejoin="round"/>
        ${
          !t.isUncoloredWhite
            ? `<path d="M 14 -4 C 15 9 8 20 0 24.5 C 7 22 14 14 16.5 6 C 18 0 16.5 -4 14 -4 Z" fill="${t.shade}" fill-opacity="${t.shadeOpacity.toFixed(2)}"/>`
            : ''
        }
        <!-- 草莓籽點 -->
        <g fill="${seedFill}" stroke="${t.ink}" stroke-width="${t.isUncoloredWhite ? '0' : '0.7'}">
          <ellipse cx="-8" cy="1" rx="1.4" ry="2.2"/>
          <ellipse cx="0" cy="-1" rx="1.4" ry="2.2"/>
          <ellipse cx="8" cy="1" rx="1.4" ry="2.2"/>
          <ellipse cx="-5" cy="10" rx="1.4" ry="2.2"/>
          <ellipse cx="5" cy="10" rx="1.4" ry="2.2"/>
          <ellipse cx="0" cy="18" rx="1.3" ry="2"/>
        </g>
        <!-- 左上漫畫光澤 -->
        ${
          t.glintOpacity > 0
            ? `<path d="M -12 -5 C -14 0 -13 5 -10 8" fill="none" stroke="#FFFFFF" stroke-opacity="${t.glintOpacity.toFixed(2)}" stroke-width="2.4" stroke-linecap="round"/>`
            : ''
        }
        <!-- 頂部葉蒂與小果梗 -->
        <path d="M 0 -16 L 1 -26" stroke="${t.ink}" stroke-width="2.1" stroke-linecap="round"/>
        <path d="M 0 -16 C -6 -22 -16 -19 -17 -12 C -11 -10 -7 -12 -5 -8 C -2 -11 0 -7 0 -6 C 0 -7 2 -11 5 -8 C 7 -12 11 -10 17 -12 C 16 -19 6 -22 0 -16 Z" fill="${leafFill}" stroke="${t.ink}" stroke-width="1.6" stroke-linejoin="round"/>
      `;
    },
    renderShadow: () => `
      <path d="M 2 -10 C 16 -10 23 0 19 14 C 16 24 7 30 2 30 C -3 30 -12 24 -15 14 C -19 0 -12 -10 2 -10 Z" fill="${MANGA_SHADOW_FILL}" fill-opacity="0.18"/>
    `,
  },

  /** 櫻桃（雙顆果實換主色，葉片與果梗固定清爽綠） */
  fruit_cherry: {
    typeId: 'fruit_cherry',
    name: '櫻桃',
    shortName: '櫻桃',
    group: 'fruits_sweets',
    category: 'cream_glue',
    materialCategory: 'resin_charms',
    defaultScale: 1,
    maxCount: 8,
    hitRadius: 30,
    previewViewBox: '-34 -34 68 68',
    spawnSlots: FRUIT_SWEET_SLOTS,
    renderDecor: (item) => {
      const t = buildMangaTokens(item.color, '#FFFFFF');
      const leafFill = t.isUncoloredWhite ? '#FFFFFF' : '#74C67A';
      return `
        <!-- 雙彎曲果梗 -->
        <path d="M -12 4 C -10 -10 -3 -19 4 -24 C 4 -14 10 -4 14 7" fill="none" stroke="${t.ink}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
        <!-- 頂端小綠葉 -->
        <path d="M 4 -23 C 12 -28 24 -25 24 -16 C 17 -12 8 -14 4 -23 Z" fill="${leafFill}" stroke="${t.ink}" stroke-width="1.55" stroke-linejoin="round"/>
        <path d="M 6 -22 C 12 -21 17 -19 20 -17" fill="none" stroke="${t.ink}" stroke-opacity="0.55" stroke-width="0.9" stroke-linecap="round"/>
        <!-- 左櫻桃果實 -->
        <path d="M -13 1 C -21 1 -25 8 -23 16 C -21 23 -14 25 -10 23 C -6 25 -1 22 0 15 C 1 8 -4 1 -10 2 C -11 3 -12 3 -13 1 Z" fill="${t.fill}" stroke="${t.ink}" stroke-width="1.75" stroke-linejoin="round"/>
        <!-- 右櫻桃果實 -->
        <path d="M 14 4 C 7 4 2 10 3 18 C 5 25 11 27 15 25 C 20 27 25 23 26 16 C 27 9 22 3 16 4 C 15 5 14.5 5 14 4 Z" fill="${t.fill}" stroke="${t.ink}" stroke-width="1.75" stroke-linejoin="round"/>
        <!-- 漫畫晶亮雙反光點 -->
        <ellipse cx="-17" cy="10" rx="2.6" ry="3.8" transform="rotate(-18 -17 10)" fill="${t.isUncoloredWhite ? t.ink : '#FFFFFF'}" fill-opacity="${t.isUncoloredWhite ? '0.45' : '0.92'}"/>
        <ellipse cx="9.5" cy="13" rx="2.5" ry="3.6" transform="rotate(-16 9.5 13)" fill="${t.isUncoloredWhite ? t.ink : '#FFFFFF'}" fill-opacity="${t.isUncoloredWhite ? '0.45' : '0.92'}"/>
      `;
    },
    renderShadow: () => `
      <circle cx="-10" cy="16" r="11.5" fill="${MANGA_SHADOW_FILL}" fill-opacity="0.18"/>
      <circle cx="16" cy="19" r="11.5" fill="${MANGA_SHADOW_FILL}" fill-opacity="0.18"/>
    `,
  },

  /** 檸檬片（日系清爽切片柑橘，主色套用於果皮與果肉） */
  fruit_lemon: {
    typeId: 'fruit_lemon',
    name: '檸檬片',
    shortName: '檸檬',
    group: 'fruits_sweets',
    category: 'cream_glue',
    materialCategory: 'resin_charms',
    defaultScale: 1,
    maxCount: 8,
    hitRadius: 28,
    previewViewBox: '-34 -34 68 68',
    spawnSlots: FRUIT_SWEET_SLOTS,
    renderDecor: (item) => {
      const t = buildMangaTokens(item.color, '#FFFFFF');
      const pithFill = '#FFFFFF';
      const pulpOpacity = t.isUncoloredWhite ? '0' : '0.78';
      const wedges = Array.from({ length: 8 }, (_, i) => {
        const a1 = ((i * 45 + 6) * Math.PI) / 180;
        const a2 = (((i + 1) * 45 - 6) * Math.PI) / 180;
        const rIn = 3.2;
        const rOut = 17.5;
        const x1 = (Math.cos(a1) * rIn).toFixed(1);
        const y1 = (Math.sin(a1) * rIn).toFixed(1);
        const x2 = (Math.cos(a1) * rOut).toFixed(1);
        const y2 = (Math.sin(a1) * rOut).toFixed(1);
        const x3 = (Math.cos(a2) * rOut).toFixed(1);
        const y3 = (Math.sin(a2) * rOut).toFixed(1);
        const x4 = (Math.cos(a2) * rIn).toFixed(1);
        const y4 = (Math.sin(a2) * rIn).toFixed(1);
        return `<path d="M ${x1} ${y1} L ${x2} ${y2} A ${rOut} ${rOut} 0 0 1 ${x3} ${y3} L ${x4} ${y4} Z" fill="${t.fill}" fill-opacity="${pulpOpacity}" stroke="${t.ink}" stroke-width="1.1" stroke-linejoin="round"/>`;
      }).join('');

      return `
        <!-- 外層柑橘皮 -->
        <circle cx="0" cy="0" r="24" fill="${t.fill}" stroke="${t.ink}" stroke-width="1.8"/>
        <!-- 白色果皮內層 -->
        <circle cx="0" cy="0" r="20.2" fill="${pithFill}" stroke="${t.ink}" stroke-width="1.15"/>
        <!-- 八瓣果肉 -->
        ${wedges}
        <circle cx="0" cy="0" r="2.6" fill="#FFFFFF" stroke="${t.ink}" stroke-width="1.05"/>
      `;
    },
    renderShadow: () => `
      <circle cx="2" cy="3" r="24" fill="${MANGA_SHADOW_FILL}" fill-opacity="0.18"/>
    `,
  },

  /** 軟糖小熊（日韓奶油膠必備透明感小熊軟糖） */
  sweet_gummy_bear: {
    typeId: 'sweet_gummy_bear',
    name: '軟糖小熊',
    shortName: '軟糖熊',
    group: 'fruits_sweets',
    category: 'cream_glue',
    materialCategory: 'resin_charms',
    defaultScale: 1,
    maxCount: 6,
    hitRadius: 30,
    previewViewBox: '-30 -36 60 72',
    spawnSlots: FRUIT_SWEET_SLOTS,
    renderDecor: (item) => {
      const t = buildMangaTokens(item.color, '#FFFFFF');
      return `
        <!-- 熊耳 -->
        <circle cx="-12.5" cy="-21.5" r="6.2" fill="${t.fill}" stroke="${t.ink}" stroke-width="1.7"/>
        <circle cx="12.5" cy="-21.5" r="6.2" fill="${t.fill}" stroke="${t.ink}" stroke-width="1.7"/>
        <!-- 身體與雙腿 -->
        <rect x="-13.5" y="-3" width="27" height="26" rx="11" fill="${t.fill}" stroke="${t.ink}" stroke-width="1.75"/>
        <!-- 熊頭 -->
        <ellipse cx="0" cy="-11.5" rx="15" ry="13" fill="${t.fill}" stroke="${t.ink}" stroke-width="1.75"/>
        <!-- 小熊圓手與圓腳 -->
        <ellipse cx="-14" cy="4" rx="5.5" ry="4.5" transform="rotate(-18 -14 4)" fill="${t.fill}" stroke="${t.ink}" stroke-width="1.6"/>
        <ellipse cx="14" cy="4" rx="5.5" ry="4.5" transform="rotate(18 14 4)" fill="${t.fill}" stroke="${t.ink}" stroke-width="1.6"/>
        <ellipse cx="-9.5" cy="21.5" rx="6.2" ry="5.5" fill="${t.fill}" stroke="${t.ink}" stroke-width="1.65"/>
        <ellipse cx="9.5" cy="21.5" rx="6.2" ry="5.5" fill="${t.fill}" stroke="${t.ink}" stroke-width="1.65"/>
        <!-- 肚皮微光橢圓＋口鼻表情 -->
        <ellipse cx="0" cy="9" rx="7" ry="6.2" fill="${t.tint}" fill-opacity="${t.isUncoloredWhite ? '0' : '0.42'}" stroke="${t.detailInk}" stroke-opacity="${(t.detailInkOpacity * 0.48).toFixed(2)}" stroke-width="0.95"/>
        <ellipse cx="0" cy="-8.5" rx="5.2" ry="3.8" fill="${t.tint}" fill-opacity="${t.isUncoloredWhite ? '0' : '0.5'}" stroke="${t.detailInk}" stroke-opacity="${(t.detailInkOpacity * 0.55).toFixed(2)}" stroke-width="0.9"/>
        <circle cx="-5.5" cy="-13.2" r="1.4" fill="${t.detailInk}"/>
        <circle cx="5.5" cy="-13.2" r="1.4" fill="${t.detailInk}"/>
        <ellipse cx="0" cy="-9.5" rx="1.7" ry="1.1" fill="${t.detailInk}"/>
        <!-- 軟糖果凍反光弧 -->
        ${
          t.glintOpacity > 0
            ? `<path d="M -9 -18 C -6 -21 -2 -21.5 1 -21" fill="none" stroke="#FFFFFF" stroke-opacity="${t.glintOpacity.toFixed(2)}" stroke-width="2.2" stroke-linecap="round"/>`
            : ''
        }
      `;
    },
    renderShadow: () => `
      <ellipse cx="2" cy="-8.5" rx="15" ry="13" fill="${MANGA_SHADOW_FILL}" fill-opacity="0.18"/>
      <rect x="-11.5" y="0" width="27" height="26" rx="11" fill="${MANGA_SHADOW_FILL}" fill-opacity="0.18"/>
    `,
  },

  /** 糖果（雙側旋轉皺褶糖紙包裹硬糖） */
  sweet_candy: {
    typeId: 'sweet_candy',
    name: '糖果',
    shortName: '糖果',
    group: 'fruits_sweets',
    category: 'cream_glue',
    materialCategory: 'resin_charms',
    defaultScale: 1,
    maxCount: 8,
    hitRadius: 30,
    previewViewBox: '-40 -26 80 52',
    spawnSlots: FRUIT_SWEET_SLOTS,
    renderDecor: (item) => {
      const t = buildMangaTokens(item.color, '#FFFFFF');
      return `
        <!-- 左糖紙尾翼 -->
        <path d="M -15 0 L -33 -12 C -36 -5 -33 0 -36 7 L -32 13 L -15 2 Z" fill="${t.fill}" stroke="${t.ink}" stroke-width="1.65" stroke-linejoin="round"/>
        <path d="M -17 -1 L -28 -5 M -17 1 L -28 6" stroke="${t.detailInk}" stroke-opacity="${(t.detailInkOpacity * 0.65).toFixed(2)}" stroke-width="1" stroke-linecap="round"/>
        <!-- 右糖紙尾翼 -->
        <path d="M 15 0 L 33 -12 C 36 -5 33 0 36 7 L 32 13 L 15 2 Z" fill="${t.fill}" stroke="${t.ink}" stroke-width="1.65" stroke-linejoin="round"/>
        <path d="M 17 -1 L 28 -5 M 17 1 L 28 6" stroke="${t.detailInk}" stroke-opacity="${(t.detailInkOpacity * 0.65).toFixed(2)}" stroke-width="1" stroke-linecap="round"/>
        <!-- 圓形糖果本體＋條紋 -->
        <ellipse cx="0" cy="0" rx="16.5" ry="14.5" fill="${t.fill}" stroke="${t.ink}" stroke-width="1.8"/>
        <path d="M -8 -12.8 C -3 -4 -3 4 -8 12.8 M 2 -14 C 7 -4 7 4 2 14" fill="none" stroke="${t.isUncoloredWhite ? t.ink : '#FFFFFF'}" stroke-opacity="${t.isUncoloredWhite ? '0.68' : '0.88'}" stroke-width="${t.isUncoloredWhite ? '1.35' : '3.2'}" stroke-linecap="round"/>
        <circle cx="-8.5" cy="-6" r="2.2" fill="#FFFFFF" fill-opacity="0.92"/>
      `;
    },
    renderShadow: () => `
      <ellipse cx="2" cy="3" rx="17" ry="14.5" fill="${MANGA_SHADOW_FILL}" fill-opacity="0.18"/>
    `,
  },

  /** 棒棒糖（雙色螺旋圓糖＋純白棒棍，僅替換主色） */
  sweet_lollipop: {
    typeId: 'sweet_lollipop',
    name: '棒棒糖',
    shortName: '棒棒糖',
    group: 'fruits_sweets',
    category: 'cream_glue',
    materialCategory: 'resin_charms',
    defaultScale: 1,
    maxCount: 6,
    hitRadius: 32,
    previewViewBox: '-28 -36 56 76',
    spawnSlots: FRUIT_SWEET_SLOTS,
    renderDecor: (item) => {
      const t = buildMangaTokens(item.color, '#FFFFFF');
      return `
        <!-- 白色紙棒 -->
        <rect x="-2.6" y="7" width="5.2" height="27" rx="2.6" fill="#FFFFFF" stroke="${t.ink}" stroke-width="1.55"/>
        <!-- 圓形棒棒糖主體 -->
        <circle cx="0" cy="-11" r="19" fill="${t.fill}" stroke="${t.ink}" stroke-width="1.8"/>
        <!-- 螺旋紋路（未上色為俐落黑線螺旋，上色後為白糖漩渦＋墨線描邊） -->
        <path d="M 0 -11 C 0 -15 5 -16 6.5 -12 C 8.5 -6 1 -2 -5 -5.5 C -12 -9.5 -9.5 -20 -1 -22.5 C 9 -25 16.5 -16.5 14 -6.5 C 12 1.5 2 5 -6.5 2" fill="none" stroke="${t.isUncoloredWhite ? t.ink : '#FFFFFF'}" stroke-opacity="${t.isUncoloredWhite ? '0.82' : '0.92'}" stroke-width="${t.isUncoloredWhite ? '1.6' : '3.4'}" stroke-linecap="round"/>
        ${
          !t.isUncoloredWhite
            ? `<path d="M 0 -11 C 0 -15 5 -16 6.5 -12 C 8.5 -6 1 -2 -5 -5.5 C -12 -9.5 -9.5 -20 -1 -22.5 C 9 -25 16.5 -16.5 14 -6.5" fill="none" stroke="${t.detailInk}" stroke-opacity="0.38" stroke-width="0.9" stroke-linecap="round"/>`
            : ''
        }
        <!-- 棒口小圓結 -->
        <rect x="-5.5" y="7.5" width="11" height="4.2" rx="2.1" fill="${t.fill}" stroke="${t.ink}" stroke-width="1.3"/>
      `;
    },
    renderShadow: () => `
      <circle cx="2" cy="-8" r="19" fill="${MANGA_SHADOW_FILL}" fill-opacity="0.18"/>
      <rect x="-0.6" y="10" width="5.2" height="27" rx="2.6" fill="${MANGA_SHADOW_FILL}" fill-opacity="0.14"/>
    `,
  },

  /** 馬卡龍（圓潤上下糖殼換主色，中間固定奶油白夾心） */
  sweet_macaron: {
    typeId: 'sweet_macaron',
    name: '馬卡龍',
    shortName: '馬卡龍',
    group: 'fruits_sweets',
    category: 'cream_glue',
    materialCategory: 'resin_charms',
    defaultScale: 1,
    maxCount: 6,
    hitRadius: 30,
    previewViewBox: '-34 -28 68 56',
    spawnSlots: FRUIT_SWEET_SLOTS,
    renderDecor: (item) => {
      const t = buildMangaTokens(item.color, '#FFFFFF');
      const creamFill = t.isUncoloredWhite ? '#FFFFFF' : '#FFFDF7';
      return `
        <!-- 下糖殼 -->
        <path d="M -23 5 C -23 15 -14 20 0 20 C 14 20 23 15 23 5 Z" fill="${t.fill}" stroke="${t.ink}" stroke-width="1.75" stroke-linejoin="round"/>
        <!-- 中間奶油白夾心（固定奶油白；未上色為純白） -->
        <rect x="-24.5" y="-3.5" width="49" height="9" rx="4.5" fill="${creamFill}" stroke="${t.ink}" stroke-width="1.6"/>
        <!-- 上糖殼蕾絲裙邊（pied） -->
        <path d="M -23.5 -3.5 Q -19 -6 -14.5 -3.5 Q -10 -6 -5.5 -3.5 Q -1 -6 3.5 -3.5 Q 8 -6 12.5 -3.5 Q 17 -6 23.5 -3.5" fill="none" stroke="${t.ink}" stroke-width="1.15" stroke-linecap="round"/>
        <!-- 上糖殼飽滿圓頂 -->
        <path d="M -23.5 -3.5 C -23.5 -15 -14 -20 0 -20 C 14 -20 23.5 -15 23.5 -3.5 Z" fill="${t.fill}" stroke="${t.ink}" stroke-width="1.75" stroke-linejoin="round"/>
        <!-- 糖殼漫畫高光 -->
        ${
          t.glintOpacity > 0
            ? `<path d="M -14 -12 C -8 -15.5 -1 -16 4 -15" fill="none" stroke="#FFFFFF" stroke-opacity="${t.glintOpacity.toFixed(2)}" stroke-width="2.6" stroke-linecap="round"/>`
            : ''
        }
      `;
    },
    renderShadow: () => `
      <ellipse cx="2" cy="4" rx="24" ry="18" fill="${MANGA_SHADOW_FILL}" fill-opacity="0.18"/>
    `,
  },
};
