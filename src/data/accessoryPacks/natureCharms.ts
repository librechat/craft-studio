import {
  buildMangaTokens,
  MANGA_SHADOW_FILL,
} from '@/lib/mangaVectorStyle';
import type { AccessoryDefinition } from '@/types/canvas';

const NATURE_CHARM_SLOTS = [
  { x: 58, y: 124, rotation: 0 },
  { x: 322, y: 124, rotation: 0 },
  { x: 58, y: 386, rotation: 0 },
  { x: 322, y: 386, rotation: 0 },
  { x: 190, y: 468, rotation: 0 },
  { x: 190, y: 38, rotation: 0 },
];

export const NATURE_CHARM_ACCESSORIES: Record<
  | 'flower_daisy'
  | 'flower_rose'
  | 'shell_scallop'
  | 'shell_conch'
  | 'clear_bubble'
  | 'clear_bubble_single'
  | 'clear_ice_cube'
  | 'clear_water_drop'
  | 'charm_cross'
  | 'charm_heart_lock'
  | 'charm_safety_pin'
  | 'charm_button',
  AccessoryDefinition
> = {
  /** 小花（五瓣日系可愛雛菊花，散點印章高頻款） */
  flower_daisy: {
    typeId: 'flower_daisy',
    name: '小花',
    shortName: '小花',
    group: 'scatter_stamps',
    category: 'universal',
    materialCategory: 'resin_charms',
    defaultScale: 1,
    maxCount: 12,
    hitRadius: 28,
    previewViewBox: '-34 -34 68 68',
    isScatterStamp: true,
    spawnSlots: NATURE_CHARM_SLOTS,
    renderDecor: (item) => {
      const t = buildMangaTokens(item.color, '#FFFFFF');
      const centerFill = t.isUncoloredWhite ? '#FFFFFF' : '#FFE48F';
      const petals = Array.from({ length: 5 }, (_, i) => {
        const angle = i * 72;
        return `
          <g transform="rotate(${angle})">
            <path d="M 0 -5 C -8 -8 -10.5 -22 0 -24.5 C 10.5 -22 8 -8 0 -5 Z" fill="${t.fill}" stroke="${t.ink}" stroke-width="1.65" stroke-linejoin="round"/>
            <path d="M 0 -9 L 0 -17" stroke="${t.detailInk}" stroke-opacity="${(t.detailInkOpacity * 0.45).toFixed(2)}" stroke-width="1" stroke-linecap="round"/>
          </g>
        `;
      }).join('');
      return `
        ${petals}
        <circle cx="0" cy="0" r="7.2" fill="${centerFill}" stroke="${t.ink}" stroke-width="1.65"/>
        <circle cx="-2" cy="-2" r="1.4" fill="#FFFFFF"/>
        <circle cx="2" cy="1.8" r="0.9" fill="${t.ink}" fill-opacity="0.5"/>
        <circle cx="-1.8" cy="2.2" r="0.9" fill="${t.ink}" fill-opacity="0.5"/>
      `;
    },
    renderShadow: () => `
      <circle cx="2" cy="3" r="22" fill="${MANGA_SHADOW_FILL}" fill-opacity="0.16"/>
    `,
  },

  /** 玫瑰花（日系少女漫捲瓣玫瑰，散點印章款） */
  flower_rose: {
    typeId: 'flower_rose',
    name: '玫瑰花',
    shortName: '玫瑰',
    group: 'scatter_stamps',
    category: 'universal',
    materialCategory: 'resin_charms',
    defaultScale: 1,
    maxCount: 10,
    hitRadius: 30,
    previewViewBox: '-36 -34 72 68',
    isScatterStamp: true,
    spawnSlots: NATURE_CHARM_SLOTS,
    renderDecor: (item) => {
      const t = buildMangaTokens(item.color, '#FFFFFF');
      const leafFill = t.isUncoloredWhite ? '#FFFFFF' : '#74C67A';
      return `
        <!-- 兩側小玫瑰葉 -->
        <path d="M -14 10 C -26 11 -31 20 -25 25 C -17 25 -11 19 -11 12 Z" fill="${leafFill}" stroke="${t.ink}" stroke-width="1.5" stroke-linejoin="round"/>
        <path d="M 14 -8 C 25 -14 31 -8 27 0 C 21 3 15 0 13 -5 Z" fill="${leafFill}" stroke="${t.ink}" stroke-width="1.5" stroke-linejoin="round"/>
        <!-- 外層玫瑰大花瓣 -->
        <path d="M 0 -22 C 14 -24 24 -12 22 2 C 21 15 10 23 -2 22 C -15 21 -24 10 -22 -4 C -20 -16 -10 -21 0 -22 Z" fill="${t.fill}" stroke="${t.ink}" stroke-width="1.8" stroke-linejoin="round"/>
        <!-- 中層捲瓣波紋線 -->
        <path d="M -15 -4 C -15 -14 -4 -17 6 -14 C 15 -11 17 0 12 9 C 6 16 -6 16 -12 9 C -16 4 -16 -1 -15 -4 Z" fill="${t.fill}" stroke="${t.detailInk}" stroke-opacity="${(t.detailInkOpacity * 0.82).toFixed(2)}" stroke-width="1.4" stroke-linejoin="round"/>
        <!-- 內層玫瑰螺旋花心 -->
        <path d="M -6 -2 C -7 -8 0 -11 5 -8 C 10 -5 9 3 4 6 C -2 9 -9 5 -8 -2 M -2 -1 C -2 -4 2 -4.5 3.5 -2 C 4.8 0.5 2 3.5 -1 2.2" fill="none" stroke="${t.detailInk}" stroke-opacity="${(t.detailInkOpacity * 0.88).toFixed(2)}" stroke-width="1.4" stroke-linecap="round"/>
        ${
          t.glintOpacity > 0
            ? `<path d="M -14 -12 C -10 -16 -4 -18 1 -18" fill="none" stroke="#FFFFFF" stroke-opacity="${(t.glintOpacity * 0.78).toFixed(2)}" stroke-width="2" stroke-linecap="round"/>`
            : ''
        }
      `;
    },
    renderShadow: () => `
      <circle cx="2" cy="3" r="22" fill="${MANGA_SHADOW_FILL}" fill-opacity="0.18"/>
    `,
  },

  /** 扇貝（經典放射條紋貝殼） */
  shell_scallop: {
    typeId: 'shell_scallop',
    name: '扇貝',
    shortName: '扇貝',
    group: 'charms_metals',
    category: 'universal',
    materialCategory: 'resin_charms',
    defaultScale: 1,
    maxCount: 6,
    hitRadius: 30,
    previewViewBox: '-34 -30 68 60',
    spawnSlots: NATURE_CHARM_SLOTS,
    renderDecor: (item) => {
      const t = buildMangaTokens(item.color, '#FFFFFF');
      return `
        <!-- 扇貝底座雙耳 -->
        <path d="M -10 14 L -15 21 L -4 20 L 0 22 L 4 20 L 15 21 L 10 14 Z" fill="${t.fill}" stroke="${t.ink}" stroke-width="1.55" stroke-linejoin="round"/>
        <!-- 扇形波浪貝殼主體 -->
        <path d="M -7 16 L -25 -2 C -26 -10 -19 -14 -14 -12 C -12 -19 -5 -22 0 -19 C 5 -22 12 -19 14 -12 C 19 -14 26 -10 25 -2 L 7 16 Z" fill="${t.fill}" stroke="${t.ink}" stroke-width="1.75" stroke-linejoin="round"/>
        <!-- 放射扇貝肋紋 -->
        <path d="M 0 15 L 0 -17 M -2 15 L -12 -11 M 2 15 L 12 -11 M -4 15 L -20 -3 M 4 15 L 20 -3" fill="none" stroke="${t.detailInk}" stroke-opacity="${(t.detailInkOpacity * 0.68).toFixed(2)}" stroke-width="1.15" stroke-linecap="round"/>
        ${
          t.glintOpacity > 0
            ? `<path d="M -14 -6 C -8 -13 0 -15 6 -14" fill="none" stroke="#FFFFFF" stroke-opacity="${(t.glintOpacity * 0.72).toFixed(2)}" stroke-width="2" stroke-linecap="round"/>`
            : ''
        }
      `;
    },
    renderShadow: () => `
      <ellipse cx="2" cy="2" rx="23" ry="18" fill="${MANGA_SHADOW_FILL}" fill-opacity="0.18"/>
    `,
  },

  /** 海螺（優雅螺旋海洋螺殼） */
  shell_conch: {
    typeId: 'shell_conch',
    name: '海螺',
    shortName: '海螺',
    group: 'charms_metals',
    category: 'universal',
    materialCategory: 'resin_charms',
    defaultScale: 1,
    maxCount: 6,
    hitRadius: 30,
    previewViewBox: '-30 -34 60 68',
    spawnSlots: NATURE_CHARM_SLOTS,
    renderDecor: (item) => {
      const t = buildMangaTokens(item.color, '#FFFFFF');
      return `
        <!-- 螺殼分層旋轉主體 -->
        <path d="M 0 -27 C 4 -22 8 -18 9 -13 C 14 -11 17 -6 15 -1 C 21 3 22 12 16 18 C 10 24 -6 26 -14 19 C -21 13 -20 3 -14 -2 C -15 -7 -12 -12 -8 -13 C -7 -18 -4 -22 0 -27 Z" fill="${t.fill}" stroke="${t.ink}" stroke-width="1.75" stroke-linejoin="round"/>
        <!-- 螺旋分層弧紋 -->
        <path d="M -7 -13 C -2 -10 5 -10 9 -13 M -13 -2 C -5 2 6 2 15 -1 M -16 9 C -6 15 8 15 17 9" fill="none" stroke="${t.detailInk}" stroke-opacity="${(t.detailInkOpacity * 0.72).toFixed(2)}" stroke-width="1.25" stroke-linecap="round"/>
        <!-- 螺口內捲線 -->
        <path d="M 8 19 C 3 16 1 11 4 7" fill="none" stroke="${t.detailInk}" stroke-opacity="${(t.detailInkOpacity * 0.65).toFixed(2)}" stroke-width="1.2" stroke-linecap="round"/>
        ${
          t.glintOpacity > 0
            ? `<path d="M -11 4 C -12 8 -10 12 -7 14" fill="none" stroke="#FFFFFF" stroke-opacity="${(t.glintOpacity * 0.8).toFixed(2)}" stroke-width="2.2" stroke-linecap="round"/>`
            : ''
        }
      `;
    },
    renderShadow: () => `
      <ellipse cx="2" cy="4" rx="18" ry="22" fill="${MANGA_SHADOW_FILL}" fill-opacity="0.16"/>
    `,
  },

  /** 泡泡（透亮肥皂／氣泡群貼紙，保持晶透半透明感且不疊灰影） */
  clear_bubble: {
    typeId: 'clear_bubble',
    name: '透明泡泡',
    shortName: '泡泡',
    group: 'charms_metals',
    category: 'korean_guka',
    materialCategory: 'deco_stickers',
    defaultScale: 1,
    maxCount: 10,
    hitRadius: 28,
    previewViewBox: '-34 -34 68 68',
    spawnSlots: NATURE_CHARM_SLOTS,
    renderDecor: (item) => {
      const t = buildMangaTokens(item.color, '#FFFFFF');
      const fillOpacity = t.isUncoloredWhite ? '0.32' : '0.42';
      return `
        <!-- 主透亮大泡泡（保持晶透透明度＋純白高光＋俐落黑邊） -->
        <circle cx="-4" cy="2" r="17.5" fill="${t.fill}" fill-opacity="${fillOpacity}" stroke="${t.ink}" stroke-width="1.65"/>
        <path d="M -14 -4 C -13 -10 -7 -13 -2 -12.5" fill="none" stroke="#FFFFFF" stroke-width="2.8" stroke-linecap="round"/>
        <path d="M -14 -4 C -13 -10 -7 -13 -2 -12.5" fill="none" stroke="${t.ink}" stroke-opacity="0.32" stroke-width="0.7" stroke-linecap="round"/>
        <circle cx="-13.5" cy="3.5" r="2" fill="#FFFFFF"/>
        <path d="M 4 12 C 7.5 10.5 9.5 7.5 10 4" fill="none" stroke="${t.detailInk}" stroke-opacity="${(t.detailInkOpacity * 0.45).toFixed(2)}" stroke-width="1.15" stroke-linecap="round"/>
        <!-- 右上伴生中泡泡 -->
        <circle cx="17.5" cy="-14" r="8.2" fill="${t.fill}" fill-opacity="${fillOpacity}" stroke="${t.ink}" stroke-width="1.5"/>
        <path d="M 13.5 -17.5 C 14.5 -19.5 16.5 -20 18.5 -19.5" fill="none" stroke="#FFFFFF" stroke-width="1.9" stroke-linecap="round"/>
        <!-- 右下迷你氣泡 -->
        <circle cx="20" cy="12" r="4.8" fill="${t.fill}" fill-opacity="${fillOpacity}" stroke="${t.ink}" stroke-width="1.35"/>
        <circle cx="18.6" cy="10.6" r="1.2" fill="#FFFFFF"/>
      `;
    },
    renderShadow: () => '',
  },

  /** 單顆圓形透明泡泡（散點印章高頻專用：單一晶透圓泡泡，連點補縫超自然） */
  clear_bubble_single: {
    typeId: 'clear_bubble_single',
    name: '單顆泡泡',
    shortName: '圓泡泡',
    group: 'scatter_stamps',
    category: 'korean_guka',
    materialCategory: 'deco_stickers',
    defaultScale: 1,
    maxCount: 16,
    hitRadius: 20,
    previewViewBox: '-22 -22 44 44',
    isScatterStamp: true,
    spawnSlots: NATURE_CHARM_SLOTS,
    renderDecor: (item) => {
      const t = buildMangaTokens(item.color, '#FFFFFF');
      const fillOpacity = t.isUncoloredWhite ? '0.32' : '0.42';
      return `
        <circle cx="0" cy="0" r="14" fill="${t.fill}" fill-opacity="${fillOpacity}" stroke="${t.ink}" stroke-width="1.55"/>
        <path d="M -8.5 -3.8 C -7.5 -8.5 -2.8 -10.6 1.5 -10" fill="none" stroke="#FFFFFF" stroke-width="2.4" stroke-linecap="round"/>
        <path d="M -8.5 -3.8 C -7.5 -8.5 -2.8 -10.6 1.5 -10" fill="none" stroke="${t.ink}" stroke-opacity="0.28" stroke-width="0.65" stroke-linecap="round"/>
        <circle cx="-8.2" cy="2.6" r="1.6" fill="#FFFFFF"/>
        <path d="M 4.5 9 C 7.4 7.8 9.2 5.2 9.6 2.2" fill="none" stroke="${t.detailInk}" stroke-opacity="${(t.detailInkOpacity * 0.42).toFixed(2)}" stroke-width="1.05" stroke-linecap="round"/>
      `;
    },
    renderShadow: () => '',
  },

  /** 冰塊（日韓熱門「氷パーツ」晶透切角冰塊，保持透明晶透質感且無底灰影） */
  clear_ice_cube: {
    typeId: 'clear_ice_cube',
    name: '透明冰塊',
    shortName: '冰塊',
    group: 'charms_metals',
    category: 'korean_guka',
    materialCategory: 'resin_charms',
    defaultScale: 1,
    maxCount: 8,
    hitRadius: 28,
    previewViewBox: '-34 -34 68 68',
    spawnSlots: NATURE_CHARM_SLOTS,
    renderDecor: (item) => {
      const t = buildMangaTokens(item.color, '#FFFFFF');
      const fillOpacity = t.isUncoloredWhite ? '0.42' : '0.5';
      return `
        <!-- 融化感圓潤立體冰塊外廓（晶透半透明＋俐落黑邊） -->
        <path d="M -16 -20 C -6 -22 8 -22 17 -19 C 22 -12 22 6 19 16 C 12 22 -8 22 -17 18 C -22 10 -22 -10 -16 -20 Z" fill="${t.fill}" fill-opacity="${fillOpacity}" stroke="${t.ink}" stroke-width="1.75" stroke-linejoin="round"/>
        <!-- 內折射立體稜面線 -->
        <path d="M -11 -12 C -3 -13 6 -13 11 -10 C 13 -3 13 6 10 11 C 3 13 -6 13 -11 10 C -13 3 -13 -5 -11 -12 Z" fill="#FFFFFF" fill-opacity="0.34" stroke="${t.detailInk}" stroke-opacity="${(t.detailInkOpacity * 0.58).toFixed(2)}" stroke-width="1.15" stroke-linejoin="round"/>
        <path d="M -16 -17 L -11 -11 M 16 -17 L 11 -10 M 16 15 L 10 11 M -16 16 L -11 10" stroke="${t.detailInk}" stroke-opacity="${(t.detailInkOpacity * 0.5).toFixed(2)}" stroke-width="1" stroke-linecap="round"/>
        <!-- 晶透高光斜條與小星點 -->
        <path d="M -8 -7 L 2 -7 L -8 3 Z" fill="#FFFFFF"/>
        <circle cx="6" cy="5" r="2.2" fill="#FFFFFF"/>
      `;
    },
    renderShadow: () => '',
  },

  /** 水滴（晶透露珠水滴組，保持晶透半透明且無底灰影） */
  clear_water_drop: {
    typeId: 'clear_water_drop',
    name: '透明水滴',
    shortName: '水滴',
    group: 'charms_metals',
    category: 'korean_guka',
    materialCategory: 'resin_charms',
    defaultScale: 1,
    maxCount: 10,
    hitRadius: 26,
    previewViewBox: '-30 -34 60 68',
    spawnSlots: NATURE_CHARM_SLOTS,
    renderDecor: (item) => {
      const t = buildMangaTokens(item.color, '#FFFFFF');
      const fillOpacity = t.isUncoloredWhite ? '0.38' : '0.48';
      return `
        <!-- 主水滴（保持晶透半透明＋純白反光＋俐落黑邊） -->
        <path d="M -3 -24 C 5 -11 14 -1 14 9 C 14 18.5 6.5 25 -3 25 C -12.5 25 -20 18.5 -20 9 C -20 -1 -11 -11 -3 -24 Z" fill="${t.fill}" fill-opacity="${fillOpacity}" stroke="${t.ink}" stroke-width="1.75" stroke-linejoin="round"/>
        <path d="M -12 5 C -13 11 -10 16 -5 18" fill="none" stroke="#FFFFFF" stroke-width="2.8" stroke-linecap="round"/>
        <circle cx="-11.5" cy="-1.5" r="1.9" fill="#FFFFFF"/>
        <path d="M 5 16 C 8.5 14 10 10.5 10 6.5" fill="none" stroke="${t.detailInk}" stroke-opacity="${(t.detailInkOpacity * 0.45).toFixed(2)}" stroke-width="1.1" stroke-linecap="round"/>
        <!-- 右上小水珠 -->
        <path d="M 18 -14 C 21 -8 24.5 -4 24.5 0 C 24.5 4 21.5 6.8 18 6.8 C 14.5 6.8 11.5 4 11.5 0 C 11.5 -4 15 -8 18 -14 Z" fill="${t.fill}" fill-opacity="${fillOpacity}" stroke="${t.ink}" stroke-width="1.45" stroke-linejoin="round"/>
        <circle cx="15.4" cy="0.6" r="1.4" fill="#FFFFFF"/>
      `;
    },
    renderShadow: () => '',
  },

  /** 十字架（暗黑學院／哥德華麗三葉尖十字架） */
  charm_cross: {
    typeId: 'charm_cross',
    name: '哥德十字架',
    shortName: '十字架',
    group: 'charms_metals',
    category: 'universal',
    materialCategory: 'resin_charms',
    defaultScale: 1,
    maxCount: 6,
    hitRadius: 32,
    previewViewBox: '-30 -38 60 76',
    spawnSlots: NATURE_CHARM_SLOTS,
    renderDecor: (item) => {
      const t = buildMangaTokens(item.color, '#FFFFFF');
      return `
        <!-- 頂部金屬小掛環 -->
        <circle cx="0" cy="-31" r="3.4" fill="none" stroke="${t.ink}" stroke-width="1.6"/>
        <!-- 華麗收腰哥德十字架主體 -->
        <path d="M 0 -27 C 4.5 -27 6 -23 4 -19 L 4 -9 L 15 -9 C 19 -11 23 -9.5 23 -5 C 23 -0.5 19 1 15 -1 L 4 -1 L 4 21 C 6 25 4.5 30 0 30 C -4.5 30 -6 25 -4 21 L -4 -1 L -15 -1 C -19 1 -23 -0.5 -23 -5 C -23 -9.5 -19 -11 -15 -9 L -4 -9 L -4 -19 C -6 -23 -4.5 -27 0 -27 Z" fill="${t.fill}" stroke="${t.ink}" stroke-width="1.75" stroke-linejoin="round"/>
        <!-- 十字脊線與中央小菱鑽 -->
        <path d="M 0 -22 L 0 24 M -17 -5 L 17 -5" stroke="${t.detailInk}" stroke-opacity="${(t.detailInkOpacity * 0.58).toFixed(2)}" stroke-width="1.05" stroke-linecap="round"/>
        <polygon points="0,-10.5 5.2,-5 0,0.5 -5.2,-5" fill="#FFFFFF" stroke="${t.ink}" stroke-width="1.35" stroke-linejoin="round"/>
      `;
    },
    renderShadow: () => `
      <path d="M 2 -24 L 6 -6 L 24 -6 L 24 0 L 6 0 L 6 32 L -2 32 L -2 0 L -20 0 L -20 -6 L -2 -6 L -2 -24 Z" fill="${MANGA_SHADOW_FILL}" fill-opacity="0.18"/>
    `,
  },

  /** 愛心鎖頭（少女漫金屬心形掛鎖） */
  charm_heart_lock: {
    typeId: 'charm_heart_lock',
    name: '愛心鎖頭',
    shortName: '愛心鎖',
    group: 'charms_metals',
    category: 'universal',
    materialCategory: 'resin_charms',
    defaultScale: 1,
    maxCount: 6,
    hitRadius: 30,
    previewViewBox: '-30 -34 60 68',
    spawnSlots: NATURE_CHARM_SLOTS,
    renderDecor: (item) => {
      const t = buildMangaTokens(item.color, '#FFFFFF');
      return `
        <!-- 鎖環 U 形金屬扣 -->
        <path d="M -11 -9 L -11 -18 C -11 -26.5 11 -26.5 11 -18 L 11 -9" fill="none" stroke="${t.ink}" stroke-width="5.2" stroke-linecap="round"/>
        <path d="M -11 -9 L -11 -18 C -11 -26.5 11 -26.5 11 -18 L 11 -9" fill="none" stroke="${t.fill}" stroke-width="2.2" stroke-linecap="round"/>
        <!-- 心形鎖體 -->
        <path d="M 0 26 C -5 22 -22 10 -22 -2 C -22 -11 -14.5 -16 -7 -16 C -2.4 -16 0 -11.8 0 -9.2 C 0 -11.8 2.4 -16 7 -16 C 14.5 -16 22 -11 22 -2 C 22 10 5 22 0 26 Z" fill="${t.fill}" stroke="${t.ink}" stroke-width="1.8" stroke-linejoin="round"/>
        <!-- 中央鎖孔 -->
        <circle cx="0" cy="1.5" r="3.6" fill="${t.detailInk}" fill-opacity="${(t.detailInkOpacity * 0.92).toFixed(2)}"/>
        <polygon points="-1.8,3.8 1.8,3.8 3.2,12 -3.2,12" fill="${t.detailInk}" fill-opacity="${(t.detailInkOpacity * 0.92).toFixed(2)}"/>
        <!-- 光澤反光 -->
        ${
          t.glintOpacity > 0
            ? `<path d="M -15 -5 C -16 0 -14 5 -10 9" fill="none" stroke="#FFFFFF" stroke-opacity="${t.glintOpacity.toFixed(2)}" stroke-width="2.4" stroke-linecap="round"/>`
            : ''
        }
      `;
    },
    renderShadow: () => `
      <path d="M 2 29 C -3 25 -20 13 -20 1 C -20 -8 -12.5 -13 -5 -13 C -0.4 -13 2 -8.8 2 -6.2 C 2 -8.8 4.4 -13 9 -13 C 16.5 -13 24 -8 24 1 C 24 13 7 25 2 29 Z" fill="${MANGA_SHADOW_FILL}" fill-opacity="0.18"/>
    `,
  },

  /** 別針（Y2K 龐克甜酷安全別針） */
  charm_safety_pin: {
    typeId: 'charm_safety_pin',
    name: '金屬別針',
    shortName: '別針',
    group: 'charms_metals',
    category: 'korean_guka',
    materialCategory: 'resin_charms',
    defaultScale: 1,
    maxCount: 6,
    hitRadius: 34,
    previewViewBox: '-56 -22 112 44',
    spawnSlots: NATURE_CHARM_SLOTS,
    renderDecor: (item) => {
      const t = buildMangaTokens(item.color, '#FFFFFF');
      return `
        <!-- 下方主針身＋左端捲簧圓環 -->
        <path d="M 34 6 L -34 6 C -42 6 -45 -5 -36 -7 C -29 -8.5 -27 0 -33 3" fill="none" stroke="${t.ink}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M 34 6 L -34 6 C -42 6 -45 -5 -36 -7 C -29 -8.5 -27 0 -33 3" fill="none" stroke="${t.fill}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/>
        <!-- 上方細針幹 -->
        <path d="M -32 -7 L 30 -7" fill="none" stroke="${t.ink}" stroke-width="4.4" stroke-linecap="round"/>
        <path d="M -32 -7 L 30 -7" fill="none" stroke="${t.fill}" stroke-width="1.8" stroke-linecap="round"/>
        <!-- 右端安全針頭扣蓋 -->
        <path d="M 24 -12 L 41 -11 C 47 -10.5 49 -4 48 2 C 47 8.5 42 11 35 11 L 26 10 C 23 5 25 -2 32 -2 L 38 -2 L 38 -7 L 24 -7 Z" fill="${t.fill}" stroke="${t.ink}" stroke-width="1.65" stroke-linejoin="round"/>
        <circle cx="38.5" cy="4.5" r="2.1" fill="${t.detailInk}" fill-opacity="0.55"/>
      `;
    },
    renderShadow: () => `
      <rect x="-42" y="-7" width="90" height="19" rx="9" fill="${MANGA_SHADOW_FILL}" fill-opacity="0.14"/>
    `,
  },

  /** 鈕扣（日系雜貨風圓形四孔鈕扣） */
  charm_button: {
    typeId: 'charm_button',
    name: '可愛鈕扣',
    shortName: '鈕扣',
    group: 'charms_metals',
    category: 'universal',
    materialCategory: 'resin_charms',
    defaultScale: 1,
    maxCount: 8,
    hitRadius: 26,
    previewViewBox: '-30 -30 60 60',
    spawnSlots: NATURE_CHARM_SLOTS,
    renderDecor: (item) => {
      const t = buildMangaTokens(item.color, '#FFFFFF');
      return `
        <!-- 外圓鈕扣主體 -->
        <circle cx="0" cy="0" r="21" fill="${t.fill}" stroke="${t.ink}" stroke-width="1.8"/>
        <!-- 內凹圓框 -->
        <circle cx="0" cy="0" r="15.2" fill="${t.fill}" stroke="${t.detailInk}" stroke-opacity="${(t.detailInkOpacity * 0.65).toFixed(2)}" stroke-width="1.25"/>
        <!-- 四孔縫線孔洞 -->
        <circle cx="-5.2" cy="-5.2" r="2.3" fill="#FFFFFF" stroke="${t.ink}" stroke-width="1.25"/>
        <circle cx="5.2" cy="-5.2" r="2.3" fill="#FFFFFF" stroke="${t.ink}" stroke-width="1.25"/>
        <circle cx="-5.2" cy="5.2" r="2.3" fill="#FFFFFF" stroke="${t.ink}" stroke-width="1.25"/>
        <circle cx="5.2" cy="5.2" r="2.3" fill="#FFFFFF" stroke="${t.ink}" stroke-width="1.25"/>
        <!-- 交叉十字縫線 -->
        <path d="M -5.2 -5.2 L 5.2 5.2 M 5.2 -5.2 L -5.2 5.2" stroke="${t.ink}" stroke-width="1.85" stroke-linecap="round"/>
        ${
          t.glintOpacity > 0
            ? `<path d="M -14 -11 C -10 -15.5 -4 -17.5 1 -17.5" fill="none" stroke="#FFFFFF" stroke-opacity="${(t.glintOpacity * 0.78).toFixed(2)}" stroke-width="2" stroke-linecap="round"/>`
            : ''
        }
      `;
    },
    renderShadow: () => `
      <circle cx="2" cy="3" r="21" fill="${MANGA_SHADOW_FILL}" fill-opacity="0.18"/>
    `,
  },
};
