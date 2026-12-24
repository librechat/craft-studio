import {
  buildMangaTokens,
  MANGA_SHADOW_FILL,
} from '@/lib/mangaVectorStyle';
import type { AccessoryDefinition } from '@/types/canvas';

const HEADWEAR_SLOTS = [
  { x: 190, y: 42, rotation: 0 },
  { x: 190, y: 88, rotation: 0 },
  { x: 96, y: 54, rotation: 0 },
  { x: 284, y: 54, rotation: 0 },
];

const WING_SLOTS = [
  { x: 190, y: 248, rotation: 0 },
  { x: 190, y: 460, rotation: 0 },
  { x: 190, y: 52, rotation: 0 },
  { x: 56, y: 250, rotation: 0 },
  { x: 324, y: 250, rotation: 0 },
];

export const WINGS_HEADWEAR_ACCESSORIES: Record<
  | 'wing_angel'
  | 'wing_devil'
  | 'headwear_cat_ears'
  | 'headwear_bunny_ears'
  | 'headwear_dog_ears'
  | 'headwear_fox_ears'
  | 'headwear_angel_halo'
  | 'headwear_devil_horns',
  AccessoryDefinition
> = {
  /** 天使翅膀（成對羽毛翅膀，未上色為俐落黑白漫羽翼） */
  wing_angel: {
    typeId: 'wing_angel',
    name: '天使翅膀',
    shortName: '天使翅',
    group: 'wings_headwear',
    category: 'universal',
    materialCategory: 'resin_charms',
    defaultScale: 1,
    maxCount: 4,
    hitRadius: 42,
    previewViewBox: '-64 -34 128 68',
    spawnSlots: WING_SLOTS,
    renderDecor: (item) => {
      const t = buildMangaTokens(item.color, '#FFFFFF');
      const oneWing = `
        <path d="M 6 -4 C 14 -24 38 -27 56 -16 C 50 -10 46 -7 54 -3 C 46 2 41 3 47 8 C 38 11 32 10 36 16 C 25 18 16 14 6 7 Z" fill="${t.fill}" stroke="${t.ink}" stroke-width="1.7" stroke-linejoin="round"/>
        ${
          !t.isUncoloredWhite
            ? `<path d="M 8 5 C 18 11 27 14 34 14 C 31 10 35 8 42 7 C 33 6 22 4 9 1 Z" fill="${t.shade}" fill-opacity="${t.shadeOpacity.toFixed(2)}"/>`
            : ''
        }
        <path d="M 10 -3 C 23 -12 37 -14 48 -13 M 11 0 C 23 -5 35 -4 45 -3 M 11 3 C 21 3 31 5 39 7 M 13 6 C 21 9 27 11 31 13" fill="none" stroke="${t.detailInk}" stroke-opacity="${(t.detailInkOpacity * 0.72).toFixed(2)}" stroke-width="1.05" stroke-linecap="round"/>
      `;
      return `
        <g>${oneWing}</g>
        <g transform="scale(-1 1)">${oneWing}</g>
        <circle cx="0" cy="2" r="4.2" fill="${t.fill}" stroke="${t.ink}" stroke-width="1.5"/>
      `;
    },
    renderShadow: () => `
      <ellipse cx="-30" cy="2" rx="25" ry="16" fill="${MANGA_SHADOW_FILL}" fill-opacity="0.16"/>
      <ellipse cx="32" cy="2" rx="25" ry="16" fill="${MANGA_SHADOW_FILL}" fill-opacity="0.16"/>
    `,
  },

  /** 惡魔翅膀（成對哥德小蝙蝠翼） */
  wing_devil: {
    typeId: 'wing_devil',
    name: '惡魔翅膀',
    shortName: '惡魔翅',
    group: 'wings_headwear',
    category: 'universal',
    materialCategory: 'resin_charms',
    defaultScale: 1,
    maxCount: 4,
    hitRadius: 42,
    previewViewBox: '-64 -34 128 68',
    spawnSlots: WING_SLOTS,
    renderDecor: (item) => {
      const t = buildMangaTokens(item.color, '#FFFFFF');
      const oneWing = `
        <path d="M 6 -2 C 15 -14 28 -22 40 -24 C 38 -17 44 -17 55 -16 C 46 -7 44 1 46 11 C 37 6 30 9 27 17 C 20 10 13 9 6 7 Z" fill="${t.fill}" stroke="${t.ink}" stroke-width="1.75" stroke-linejoin="round"/>
        <path d="M 14 -6 C 25 -10 37 -9 45 7 M 12 0 C 21 0 26 4 27 15" fill="none" stroke="${t.detailInk}" stroke-opacity="${(t.detailInkOpacity * 0.75).toFixed(2)}" stroke-width="1.15" stroke-linecap="round"/>
        ${
          t.glintOpacity > 0
            ? `<path d="M 16 -12 C 24 -17 31 -19 36 -20" fill="none" stroke="#FFFFFF" stroke-opacity="${(t.glintOpacity * 0.75).toFixed(2)}" stroke-width="2" stroke-linecap="round"/>`
            : ''
        }
      `;
      return `
        <g>${oneWing}</g>
        <g transform="scale(-1 1)">${oneWing}</g>
        <polygon points="0,-4 4.5,2 0,8 -4.5,2" fill="${t.fill}" stroke="${t.ink}" stroke-width="1.45" stroke-linejoin="round"/>
      `;
    },
    renderShadow: () => `
      <ellipse cx="-29" cy="1" rx="24" ry="15" fill="${MANGA_SHADOW_FILL}" fill-opacity="0.17"/>
      <ellipse cx="31" cy="1" rx="24" ry="15" fill="${MANGA_SHADOW_FILL}" fill-opacity="0.17"/>
    `,
  },

  /** 貓耳頭飾（成對尖耳＋內耳絨毛漫畫線） */
  headwear_cat_ears: {
    typeId: 'headwear_cat_ears',
    name: '貓耳頭飾',
    shortName: '貓耳',
    group: 'wings_headwear',
    category: 'universal',
    materialCategory: 'deco_stickers',
    defaultScale: 1,
    maxCount: 3,
    hitRadius: 38,
    previewViewBox: '-56 -32 112 56',
    spawnSlots: HEADWEAR_SLOTS,
    renderDecor: (item) => {
      const t = buildMangaTokens(item.color, '#FFFFFF');
      const innerFill = t.isUncoloredWhite ? '#FFFFFF' : t.tint;
      const oneEar = `
        <path d="M 12 14 C 11 -2 19 -18 33 -23 C 44 -14 49 2 45 15 C 34 18 22 18 12 14 Z" fill="${t.fill}" stroke="${t.ink}" stroke-width="1.8" stroke-linejoin="round"/>
        <path d="M 19 11 C 19 0 24 -10 33 -14 C 39 -7 41 3 39 12 C 32 14 25 14 19 11 Z" fill="${innerFill}" fill-opacity="${t.isUncoloredWhite ? '1' : '0.68'}" stroke="${t.detailInk}" stroke-opacity="${(t.detailInkOpacity * 0.78).toFixed(2)}" stroke-width="1.2" stroke-linejoin="round"/>
        <path d="M 16 7 L 23 5 M 18 11 L 25 10" stroke="${t.detailInk}" stroke-opacity="${(t.detailInkOpacity * 0.7).toFixed(2)}" stroke-width="1.1" stroke-linecap="round"/>
      `;
      return `<g>${oneEar}</g><g transform="scale(-1 1)">${oneEar}</g>`;
    },
    renderShadow: () => `
      <ellipse cx="-29" cy="1" rx="17" ry="18" fill="${MANGA_SHADOW_FILL}" fill-opacity="0.15"/>
      <ellipse cx="31" cy="1" rx="17" ry="18" fill="${MANGA_SHADOW_FILL}" fill-opacity="0.15"/>
    `,
  },

  /** 兔耳頭飾（一立一微垂之超萌少女漫長兔耳） */
  headwear_bunny_ears: {
    typeId: 'headwear_bunny_ears',
    name: '兔耳頭飾',
    shortName: '兔耳',
    group: 'wings_headwear',
    category: 'universal',
    materialCategory: 'deco_stickers',
    defaultScale: 1,
    maxCount: 3,
    hitRadius: 40,
    previewViewBox: '-50 -44 100 76',
    spawnSlots: HEADWEAR_SLOTS,
    renderDecor: (item) => {
      const t = buildMangaTokens(item.color, '#FFFFFF');
      const innerFill = t.isUncoloredWhite ? '#FFFFFF' : t.tint;
      return `
        <!-- 左長直立兔耳 -->
        <path d="M -12 22 C -24 6 -34 -24 -22 -36 C -11 -41 -2 -16 -5 20 Z" fill="${t.fill}" stroke="${t.ink}" stroke-width="1.8" stroke-linejoin="round"/>
        <path d="M -12 16 C -20 4 -26 -18 -19 -28 C -13 -30 -7 -12 -9 15 Z" fill="${innerFill}" fill-opacity="${t.isUncoloredWhite ? '1' : '0.68'}" stroke="${t.detailInk}" stroke-opacity="${(t.detailInkOpacity * 0.72).toFixed(2)}" stroke-width="1.15" stroke-linejoin="round"/>
        <!-- 右微折可愛垂尖兔耳 -->
        <path d="M 8 20 C 6 -4 14 -30 27 -33 C 38 -35 42 -21 37 -12 C 33 -17 28 -18 24 -12 C 25 2 22 14 14 22 Z" fill="${t.fill}" stroke="${t.ink}" stroke-width="1.8" stroke-linejoin="round"/>
        <path d="M 12 14 C 11 -2 17 -20 25 -24 C 21 -12 20 4 15 15 Z" fill="${innerFill}" fill-opacity="${t.isUncoloredWhite ? '1' : '0.68'}" stroke="${t.detailInk}" stroke-opacity="${(t.detailInkOpacity * 0.72).toFixed(2)}" stroke-width="1.15" stroke-linejoin="round"/>
      `;
    },
    renderShadow: () => `
      <ellipse cx="-16" cy="-6" rx="10" ry="26" transform="rotate(-14 -16 -6)" fill="${MANGA_SHADOW_FILL}" fill-opacity="0.15"/>
      <ellipse cx="22" cy="-5" rx="12" ry="24" transform="rotate(14 22 -5)" fill="${MANGA_SHADOW_FILL}" fill-opacity="0.15"/>
    `,
  },

  /** 狗耳頭飾（柔軟垂墜小狗垂耳對） */
  headwear_dog_ears: {
    typeId: 'headwear_dog_ears',
    name: '狗耳頭飾',
    shortName: '狗耳',
    group: 'wings_headwear',
    category: 'universal',
    materialCategory: 'deco_stickers',
    defaultScale: 1,
    maxCount: 3,
    hitRadius: 38,
    previewViewBox: '-58 -26 116 58',
    spawnSlots: HEADWEAR_SLOTS,
    renderDecor: (item) => {
      const t = buildMangaTokens(item.color, '#FFFFFF');
      const oneEar = `
        <path d="M 16 -14 C 30 -18 46 -8 49 9 C 51 21 40 28 31 23 C 23 19 23 8 19 -2 C 16 -8 13 -12 16 -14 Z" fill="${t.fill}" stroke="${t.ink}" stroke-width="1.8" stroke-linejoin="round"/>
        ${
          !t.isUncoloredWhite
            ? `<path d="M 31 21 C 38 25 47 20 46 10 C 44 16 37 19 29 18 Z" fill="${t.shade}" fill-opacity="${t.shadeOpacity.toFixed(2)}"/>`
            : ''
        }
        <path d="M 24 -7 C 34 -7 41 2 41 12 M 26 2 C 31 5 34 11 34 17" fill="none" stroke="${t.detailInk}" stroke-opacity="${(t.detailInkOpacity * 0.65).toFixed(2)}" stroke-width="1.1" stroke-linecap="round"/>
      `;
      return `<g>${oneEar}</g><g transform="scale(-1 1)">${oneEar}</g>`;
    },
    renderShadow: () => `
      <ellipse cx="-33" cy="7" rx="16" ry="20" transform="rotate(14 -33 7)" fill="${MANGA_SHADOW_FILL}" fill-opacity="0.15"/>
      <ellipse cx="35" cy="7" rx="16" ry="20" transform="rotate(-14 35 7)" fill="${MANGA_SHADOW_FILL}" fill-opacity="0.15"/>
    `,
  },

  /** 狐狸耳頭飾（修長銳利狐耳＋內側蓬鬆毛簇） */
  headwear_fox_ears: {
    typeId: 'headwear_fox_ears',
    name: '狐狸耳頭飾',
    shortName: '狐狸耳',
    group: 'wings_headwear',
    category: 'universal',
    materialCategory: 'deco_stickers',
    defaultScale: 1,
    maxCount: 3,
    hitRadius: 40,
    previewViewBox: '-60 -36 120 62',
    spawnSlots: HEADWEAR_SLOTS,
    renderDecor: (item) => {
      const t = buildMangaTokens(item.color, '#FFFFFF');
      const oneEar = `
        <path d="M 10 15 C 12 -4 26 -24 48 -28 C 52 -10 48 8 38 18 C 28 20 18 19 10 15 Z" fill="${t.fill}" stroke="${t.ink}" stroke-width="1.8" stroke-linejoin="round"/>
        <!-- 狐耳尖端漫畫漸層感分界線 -->
        <path d="M 35 -21 C 40 -17 44 -14 48 -14" fill="none" stroke="${t.detailInk}" stroke-opacity="${(t.detailInkOpacity * 0.72).toFixed(2)}" stroke-width="1.25" stroke-linecap="round"/>
        <!-- 內耳蓬鬆三簇絨毛 -->
        <path d="M 17 13 C 19 2 28 -11 41 -17 C 41 -4 37 7 31 14 L 26 9 L 23 14 L 19 10 Z" fill="#FFFFFF" fill-opacity="${t.isUncoloredWhite ? '1' : '0.88'}" stroke="${t.ink}" stroke-width="1.2" stroke-linejoin="round"/>
      `;
      return `<g>${oneEar}</g><g transform="scale(-1 1)">${oneEar}</g>`;
    },
    renderShadow: () => `
      <ellipse cx="-30" cy="0" rx="18" ry="20" transform="rotate(-18 -30 0)" fill="${MANGA_SHADOW_FILL}" fill-opacity="0.15"/>
      <ellipse cx="32" cy="0" rx="18" ry="20" transform="rotate(18 32 0)" fill="${MANGA_SHADOW_FILL}" fill-opacity="0.15"/>
    `,
  },

  /** 天使光圈（懸浮少女漫閃耀光環） */
  headwear_angel_halo: {
    typeId: 'headwear_angel_halo',
    name: '天使光圈',
    shortName: '天使環',
    group: 'wings_headwear',
    category: 'universal',
    materialCategory: 'deco_stickers',
    defaultScale: 1,
    maxCount: 3,
    hitRadius: 36,
    previewViewBox: '-56 -26 112 52',
    spawnSlots: HEADWEAR_SLOTS,
    renderDecor: (item) => {
      const t = buildMangaTokens(item.color, '#FFFFFF');
      return `
        <!-- 雙層空心橢圓光圈（未上色為白底黑邊環，上色可變金／粉／藍光環） -->
        <path d="M -42 0 A 42 13 0 1 0 42 0 A 42 13 0 1 0 -42 0 Z M -33 0 A 33 7.5 0 1 1 33 0 A 33 7.5 0 1 1 -33 0 Z" fill="${t.fill}" fill-rule="evenodd" stroke="${t.ink}" stroke-width="1.65" stroke-linejoin="round"/>
        ${
          t.glintOpacity > 0
            ? `<path d="M -26 -8.5 C -12 -11.5 8 -11.5 22 -9" fill="none" stroke="#FFFFFF" stroke-opacity="${(t.glintOpacity * 0.88).toFixed(2)}" stroke-width="2" stroke-linecap="round"/>`
            : ''
        }
        <!-- 兩側迷你少女漫四芒小星 -->
        <path d="M -46 -13 L -44.5 -8.5 L -40 -7 L -44.5 -5.5 L -46 -1 L -47.5 -5.5 L -52 -7 L -47.5 -8.5 Z" fill="${t.fill}" stroke="${t.ink}" stroke-width="1.15" stroke-linejoin="round"/>
        <path d="M 46 -12 L 47.2 -8.4 L 50.8 -7.2 L 47.2 -6 L 46 -2.4 L 44.8 -6 L 41.2 -7.2 L 44.8 -8.4 Z" fill="${t.fill}" stroke="${t.ink}" stroke-width="1.15" stroke-linejoin="round"/>
      `;
    },
    renderShadow: () => `
      <ellipse cx="1.5" cy="4" rx="41" ry="12" fill="none" stroke="${MANGA_SHADOW_FILL}" stroke-opacity="0.18" stroke-width="5"/>
    `,
  },

  /** 惡魔角（成對彎曲小惡魔尖角） */
  headwear_devil_horns: {
    typeId: 'headwear_devil_horns',
    name: '惡魔角',
    shortName: '惡魔角',
    group: 'wings_headwear',
    category: 'universal',
    materialCategory: 'deco_stickers',
    defaultScale: 1,
    maxCount: 3,
    hitRadius: 36,
    previewViewBox: '-52 -30 104 54',
    spawnSlots: HEADWEAR_SLOTS,
    renderDecor: (item) => {
      const t = buildMangaTokens(item.color, '#FFFFFF');
      const oneHorn = `
        <path d="M 14 14 C 14 2 22 -8 33 -20 C 37 -24 41 -23 39 -17 C 37 -4 37 8 29 16 C 24 19 16 18 14 14 Z" fill="${t.fill}" stroke="${t.ink}" stroke-width="1.8" stroke-linejoin="round"/>
        <path d="M 18 10 C 22 10 26 11 29 13 M 22 2 C 26 2 30 3 33 5 M 27 -6 C 30 -6 33 -5 35 -4" fill="none" stroke="${t.detailInk}" stroke-opacity="${(t.detailInkOpacity * 0.65).toFixed(2)}" stroke-width="1.1" stroke-linecap="round"/>
        ${
          t.glintOpacity > 0
            ? `<path d="M 19 6 C 21 -2 26 -9 32 -15" fill="none" stroke="#FFFFFF" stroke-opacity="${(t.glintOpacity * 0.78).toFixed(2)}" stroke-width="2" stroke-linecap="round"/>`
            : ''
        }
      `;
      return `<g>${oneHorn}</g><g transform="scale(-1 1)">${oneHorn}</g>`;
    },
    renderShadow: () => `
      <ellipse cx="-26" cy="2" rx="12" ry="18" transform="rotate(-18 -26 2)" fill="${MANGA_SHADOW_FILL}" fill-opacity="0.16"/>
      <ellipse cx="28" cy="2" rx="12" ry="18" transform="rotate(18 28 2)" fill="${MANGA_SHADOW_FILL}" fill-opacity="0.16"/>
    `,
  },
};
