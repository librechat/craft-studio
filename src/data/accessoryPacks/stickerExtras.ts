import {
  buildMangaTokens,
  MANGA_SHADOW_FILL,
} from '@/lib/mangaVectorStyle';
import type { AccessoryDefinition } from '@/types/canvas';

const STICKER_SLOTS = [
  { x: 58, y: 74, rotation: 0 },
  { x: 322, y: 74, rotation: 0 },
  { x: 58, y: 428, rotation: 0 },
  { x: 322, y: 428, rotation: 0 },
  { x: 190, y: 36, rotation: 0 },
  { x: 190, y: 468, rotation: 0 },
  { x: 48, y: 252, rotation: 0 },
  { x: 332, y: 252, rotation: 0 },
];

export const STICKER_EXTRA_ACCESSORIES: Record<
  | 'pearl_dot'
  | 'rhinestone_gem'
  | 'sticker_doodle_heart'
  | 'sticker_music_note'
  | 'sticker_washi_tape'
  | 'sticker_word_cute'
  | 'sticker_word_angel',
  AccessoryDefinition
> = {
  /** 珍珠（單顆圓潤珍珠，可任意縮放散點補縫） */
  pearl_dot: {
    typeId: 'pearl_dot',
    name: '珍珠',
    shortName: '珍珠',
    group: 'gems_pearls',
    category: 'universal',
    materialCategory: 'pearl_chain',
    defaultScale: 1,
    maxCount: 16,
    hitRadius: 20,
    previewViewBox: '-24 -24 48 48',
    spawnSlots: STICKER_SLOTS,
    renderDecor: (item) => {
      const t = buildMangaTokens(item.color, '#FFFFFF');
      return `
        <circle cx="0" cy="0" r="13.5" fill="${t.fill}" stroke="${t.ink}" stroke-width="1.75"/>
        ${
          !t.isUncoloredWhite
            ? `<path d="M -8.5 6.8 A 12 12 0 0 0 9.8 3.2" fill="none" stroke="${t.shade}" stroke-opacity="${(t.shadeOpacity * 0.95).toFixed(2)}" stroke-width="2.6" stroke-linecap="round"/>`
            : `<path d="M -7 7.5 A 10.5 10.5 0 0 0 8.5 3.5" fill="none" stroke="${t.ink}" stroke-opacity="0.28" stroke-width="1.2" stroke-linecap="round"/>`
        }
        <ellipse cx="-4.6" cy="-4.6" rx="3.8" ry="2.6" transform="rotate(-32 -4.6 -4.6)" fill="#FFFFFF" fill-opacity="0.95"/>
        <circle cx="-8.2" cy="-0.4" r="1.3" fill="#FFFFFF" fill-opacity="0.92"/>
      `;
    },
    renderShadow: () => `
      <circle cx="1.8" cy="2.6" r="13.5" fill="${MANGA_SHADOW_FILL}" fill-opacity="0.18"/>
    `,
  },

  /** 水鑽（切面八角閃鑽＋小星芒） */
  rhinestone_gem: {
    typeId: 'rhinestone_gem',
    name: '水鑽',
    shortName: '水鑽',
    group: 'gems_pearls',
    category: 'korean_guka',
    materialCategory: 'rhinestone_strip',
    defaultScale: 1,
    maxCount: 16,
    hitRadius: 22,
    previewViewBox: '-28 -28 56 56',
    spawnSlots: STICKER_SLOTS,
    renderDecor: (item) => {
      const t = buildMangaTokens(item.color, '#FFFFFF');
      return `
        <polygon points="0,-16.5 11.8,-11.8 16.5,0 11.8,11.8 0,16.5 -11.8,11.8 -16.5,0 -11.8,-11.8" fill="${t.fill}" stroke="${t.ink}" stroke-width="1.7" stroke-linejoin="round"/>
        <polygon points="0,-9.5 6.8,-6.8 9.5,0 6.8,6.8 0,9.5 -6.8,6.8 -9.5,0 -6.8,-6.8" fill="${t.tint}" fill-opacity="${t.isUncoloredWhite ? '0' : '0.45'}" stroke="${t.detailInk}" stroke-opacity="${(t.detailInkOpacity * 0.72).toFixed(2)}" stroke-width="1.05" stroke-linejoin="round"/>
        <path d="M 0 -16.5 L 0 -9.5 M 11.8 -11.8 L 6.8 -6.8 M 16.5 0 L 9.5 0 M 11.8 11.8 L 6.8 6.8 M 0 16.5 L 0 9.5 M -11.8 11.8 L -6.8 6.8 M -16.5 0 L -9.5 0 M -11.8 -11.8 L -6.8 -6.8" stroke="${t.detailInk}" stroke-opacity="${(t.detailInkOpacity * 0.58).toFixed(2)}" stroke-width="0.9"/>
        <path d="M -7 -11 C -6.3 -7.8 -4.8 -6.3 -1.6 -5.6 C -4.8 -4.9 -6.3 -3.4 -7 -0.2 C -7.7 -3.4 -9.2 -4.9 -12.4 -5.6 C -9.2 -6.3 -7.7 -7.8 -7 -11 Z" fill="#FFFFFF" stroke="${t.ink}" stroke-width="0.8" stroke-linejoin="round"/>
      `;
    },
    renderShadow: () => `
      <circle cx="1.8" cy="2.6" r="15.5" fill="${MANGA_SHADOW_FILL}" fill-opacity="0.18"/>
    `,
  },

  /** 塗鴉愛心（韓系手繪雙線塗鴉愛心貼紙） */
  sticker_doodle_heart: {
    typeId: 'sticker_doodle_heart',
    name: '塗鴉愛心',
    shortName: '塗鴉心',
    group: 'stickers_deco',
    category: 'korean_guka',
    materialCategory: 'deco_stickers',
    defaultScale: 1,
    maxCount: 10,
    hitRadius: 28,
    previewViewBox: '-34 -34 68 68',
    spawnSlots: STICKER_SLOTS,
    renderDecor: (item) => {
      const t = buildMangaTokens(item.color, '#FFFFFF');
      return `
        <!-- 貼紙微白描邊底襯（保留手繪感） -->
        <path d="M -1 22 C -8 16 -24 5 -25 -8 C -25.5 -18.5 -16 -24 -7.5 -22 C -2.5 -20.8 -0.5 -15 0.5 -13 C 2 -16 6.5 -23.5 14 -22.5 C 22 -21.5 26.5 -13.5 24.5 -5 C 21.5 7 7.5 16.5 -1 22 Z" fill="${t.fill}" stroke="${t.ink}" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"/>
        <!-- 雙層隨性手繪塗鴉筆觸線 -->
        <path d="M 1 18 C -7 12.5 -20 3.5 -21.5 -7 C -22 -15 -14 -19.5 -7.5 -18.5 M 12 -18.5 C 18.5 -17.5 21.5 -11 19.5 -4.5 C 17 4.5 7.5 12.5 0.5 17.5" fill="none" stroke="${t.detailInk}" stroke-opacity="${(t.detailInkOpacity * 0.72).toFixed(2)}" stroke-width="1.15" stroke-linecap="round" stroke-dasharray="16 3 8 3"/>
        <!-- 手繪小箭頭／塗鴉斜線點綴 -->
        <path d="M -13 -10 L -10 -14 M -9 -8 L -5 -13" stroke="${t.isUncoloredWhite ? t.ink : '#FFFFFF'}" stroke-opacity="${t.isUncoloredWhite ? '0.68' : '0.9'}" stroke-width="1.8" stroke-linecap="round"/>
        <path d="M 18 -19 L 22 -23 M 23 -15 L 27 -16" stroke="${t.ink}" stroke-width="1.45" stroke-linecap="round"/>
      `;
    },
    renderShadow: () => `
      <path d="M 1 25 C -6 19 -22 8 -23 -5 C -23.5 -15.5 -14 -21 -5.5 -19 C -0.5 -17.8 1.5 -12 2.5 -10 C 4 -13 8.5 -20.5 16 -19.5 C 24 -18.5 28.5 -10.5 26.5 -2 C 23.5 10 9.5 19.5 1 25 Z" fill="${MANGA_SHADOW_FILL}" fill-opacity="0.16"/>
    `,
  },

  /** 音符貼紙（可愛日系雙八分音符＋迷你單音符） */
  sticker_music_note: {
    typeId: 'sticker_music_note',
    name: '音符貼紙',
    shortName: '音符',
    group: 'stickers_deco',
    category: 'korean_guka',
    materialCategory: 'deco_stickers',
    defaultScale: 1,
    maxCount: 10,
    hitRadius: 28,
    previewViewBox: '-34 -34 68 68',
    spawnSlots: STICKER_SLOTS,
    renderDecor: (item) => {
      const t = buildMangaTokens(item.color, '#FFFFFF');
      return `
        <!-- 雙連八分音符（♫） -->
        <path d="M -11 12 L -11 -16 L 17 -22 L 17 6 L 12.5 6 L 12.5 -14.5 L -6.5 -10.5 L -6.5 12 Z" fill="${t.fill}" stroke="${t.ink}" stroke-width="1.7" stroke-linejoin="round"/>
        <ellipse cx="-14.5" cy="13.5" rx="7.8" ry="5.6" transform="rotate(-18 -14.5 13.5)" fill="${t.fill}" stroke="${t.ink}" stroke-width="1.75"/>
        <ellipse cx="10.2" cy="8.2" rx="7.8" ry="5.6" transform="rotate(-18 10.2 8.2)" fill="${t.fill}" stroke="${t.ink}" stroke-width="1.75"/>
        <!-- 音符符頭高光點 -->
        <ellipse cx="-16.5" cy="11.5" rx="2.2" ry="1.2" transform="rotate(-24 -16.5 11.5)" fill="#FFFFFF" fill-opacity="0.92"/>
        <ellipse cx="8.2" cy="6.2" rx="2.2" ry="1.2" transform="rotate(-24 8.2 6.2)" fill="#FFFFFF" fill-opacity="0.92"/>
        <!-- 音符上橫槓線條 -->
        <path d="M -7 -12 L 13.5 -16.4" stroke="${t.detailInk}" stroke-opacity="${(t.detailInkOpacity * 0.65).toFixed(2)}" stroke-width="1.2" stroke-linecap="round"/>
        <!-- 右下迷你八分小音符點綴 -->
        <path d="M 22 -8 L 22 -20 C 26 -19 28 -16 26.5 -13" fill="none" stroke="${t.ink}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
        <ellipse cx="19.5" cy="-7" rx="3.4" ry="2.4" transform="rotate(-16 19.5 -7)" fill="${t.fill}" stroke="${t.ink}" stroke-width="1.35"/>
      `;
    },
    renderShadow: () => `
      <ellipse cx="-12.5" cy="16" rx="7.8" ry="5.6" transform="rotate(-18 -12.5 16)" fill="${MANGA_SHADOW_FILL}" fill-opacity="0.18"/>
      <ellipse cx="12.2" cy="10.7" rx="7.8" ry="5.6" transform="rotate(-18 12.2 10.7)" fill="${MANGA_SHADOW_FILL}" fill-opacity="0.18"/>
      <path d="M -9 14 L -9 -14 L 19 -20 L 19 8 L 14.5 8 L 14.5 -12.5 L -4.5 -8.5 L -4.5 14 Z" fill="${MANGA_SHADOW_FILL}" fill-opacity="0.15"/>
    `,
  },

  /** 紙膠帶（日系手撕鋸齒邊格紋／點點紙膠帶條） */
  sticker_washi_tape: {
    typeId: 'sticker_washi_tape',
    name: '紙膠帶',
    shortName: '紙膠帶',
    group: 'stickers_deco',
    category: 'korean_guka',
    materialCategory: 'deco_stickers',
    defaultScale: 1,
    maxCount: 8,
    hitRadius: 34,
    previewViewBox: '-62 -28 124 56',
    spawnSlots: [
      { x: 66, y: 42, rotation: 0 },
      { x: 314, y: 42, rotation: 0 },
      { x: 66, y: 462, rotation: 0 },
      { x: 314, y: 462, rotation: 0 },
      { x: 190, y: 24, rotation: 0 },
      { x: 190, y: 480, rotation: 0 },
    ],
    renderDecor: (item) => {
      const t = buildMangaTokens(item.color, '#FFFFFF');
      return `
        <!-- 手撕鋸齒兩端之半透明和紙膠帶 -->
        <path d="M -52 -13 L 52 -13 L 48.5 -8 L 53 -2.5 L 49 3.5 L 52.5 9 L 49 13 L -52 13 L -48.5 8 L -53 2.5 L -49 -3.5 L -52.5 -8.5 Z" fill="${t.fill}" fill-opacity="0.88" stroke="${t.ink}" stroke-width="1.55" stroke-linejoin="round"/>
        <!-- 格紋細條與圓點印花（保持手繪輕透感） -->
        <line x1="-45" y1="-6.5" x2="45" y2="-6.5" stroke="${t.detailInk}" stroke-opacity="${(t.detailInkOpacity * 0.35).toFixed(2)}" stroke-width="0.95"/>
        <line x1="-45" y1="6.5" x2="45" y2="6.5" stroke="${t.detailInk}" stroke-opacity="${(t.detailInkOpacity * 0.35).toFixed(2)}" stroke-width="0.95"/>
        <circle cx="-34" cy="0" r="2.2" fill="#FFFFFF" fill-opacity="0.85" stroke="${t.detailInk}" stroke-opacity="0.45" stroke-width="0.8"/>
        <circle cx="-17" cy="0" r="2.2" fill="#FFFFFF" fill-opacity="0.85" stroke="${t.detailInk}" stroke-opacity="0.45" stroke-width="0.8"/>
        <circle cx="0" cy="0" r="2.2" fill="#FFFFFF" fill-opacity="0.85" stroke="${t.detailInk}" stroke-opacity="0.45" stroke-width="0.8"/>
        <circle cx="17" cy="0" r="2.2" fill="#FFFFFF" fill-opacity="0.85" stroke="${t.detailInk}" stroke-opacity="0.45" stroke-width="0.8"/>
        <circle cx="34" cy="0" r="2.2" fill="#FFFFFF" fill-opacity="0.85" stroke="${t.detailInk}" stroke-opacity="0.45" stroke-width="0.8"/>
      `;
    },
    renderShadow: () => `
      <rect x="-50" y="-10" width="102" height="25" rx="2" fill="${MANGA_SHADOW_FILL}" fill-opacity="0.12"/>
    `,
  },

  /** 短字貼 CUTE（100% 純向量路徑手寫字母，零文字標籤） */
  sticker_word_cute: {
    typeId: 'sticker_word_cute',
    name: '短字貼 CUTE',
    shortName: 'CUTE貼',
    group: 'stickers_deco',
    category: 'korean_guka',
    materialCategory: 'deco_stickers',
    defaultScale: 1,
    maxCount: 4,
    hitRadius: 34,
    previewViewBox: '-64 -28 128 56',
    spawnSlots: [
      { x: 190, y: 466, rotation: 0 },
      { x: 190, y: 36, rotation: 0 },
      { x: 96, y: 454, rotation: 0 },
      { x: 284, y: 454, rotation: 0 },
    ],
    renderDecor: (item) => {
      const t = buildMangaTokens(item.color, '#FFFFFF');
      const letterInk = t.isVeryDark ? '#FFFFFF' : t.ink;
      return `
        <!-- 雲朵圓角貼紙底框 -->
        <path d="M -48 -14 C -42 -18 -26 -17 -16 -15 C -6 -19 8 -19 18 -15 C 28 -18 42 -17 48 -14 C 57 -9 57 9 48 14 C 40 18 26 17 16 15 C 6 19 -8 19 -18 15 C -28 18 -42 17 -48 14 C -57 9 -57 -9 -48 -14 Z" fill="${t.fill}" fill-opacity="0.96" stroke="${t.ink}" stroke-width="1.8" stroke-linejoin="round"/>
        <!-- 四芒小閃星點綴 -->
        <path d="M -41 -6 L -39.8 -2.2 L -36 -1 L -39.8 0.2 L -41 4 L -42.2 0.2 L -46 -1 L -42.2 -2.2 Z" fill="#FFFFFF" stroke="${t.ink}" stroke-width="1" stroke-linejoin="round"/>
        <path d="M 41 -4 L 42.2 -0.2 L 46 1 L 42.2 2.2 L 41 6 L 39.8 2.2 L 36 1 L 39.8 -0.2 Z" fill="#FFFFFF" stroke="${t.ink}" stroke-width="1" stroke-linejoin="round"/>
        <!-- 純向量手寫字 CUTE -->
        <g fill="none" stroke="${letterInk}" stroke-width="2.45" stroke-linecap="round" stroke-linejoin="round">
          <!-- C -->
          <path d="M -22 -4.5 C -24.5 -7.2 -30.5 -6.2 -31 0 C -31.5 6.2 -24.5 7.2 -22 4.5"/>
          <!-- U -->
          <path d="M -14.5 -6 L -14.5 2 C -14.5 7.2 -5.5 7.2 -5.5 2 L -5.5 -6"/>
          <!-- T -->
          <path d="M 1.5 -6 L 12.5 -6 M 7 -6 L 7 6.2"/>
          <!-- E -->
          <path d="M 27.5 -6 L 19.5 -6 L 19.5 6 L 27.5 6 M 19.5 0 L 25.8 0"/>
        </g>
      `;
    },
    renderShadow: () => `
      <rect x="-54" y="-13" width="110" height="31" rx="15" fill="${MANGA_SHADOW_FILL}" fill-opacity="0.16"/>
    `,
  },

  /** 短字貼 ANGEL（帶天使小翅膀＋光環之純向量短字貼） */
  sticker_word_angel: {
    typeId: 'sticker_word_angel',
    name: '短字貼 ANGEL',
    shortName: 'ANGEL貼',
    group: 'stickers_deco',
    category: 'korean_guka',
    materialCategory: 'deco_stickers',
    defaultScale: 1,
    maxCount: 4,
    hitRadius: 36,
    previewViewBox: '-68 -30 136 60',
    spawnSlots: [
      { x: 190, y: 36, rotation: 0 },
      { x: 190, y: 466, rotation: 0 },
      { x: 100, y: 42, rotation: 0 },
      { x: 280, y: 42, rotation: 0 },
    ],
    renderDecor: (item) => {
      const t = buildMangaTokens(item.color, '#FFFFFF');
      const letterInk = t.isVeryDark ? '#FFFFFF' : t.ink;
      return `
        <!-- 貼紙緞帶尾翼外框 -->
        <path d="M -56 -11 C -62 -14 -64 -4 -58 0 C -64 4 -60 12 -52 11 L -44 13 L 44 13 L 52 11 C 60 12 64 4 58 0 C 64 -4 62 -14 56 -11 L 44 -13 L -44 -13 Z" fill="${t.fill}" fill-opacity="0.96" stroke="${t.ink}" stroke-width="1.75" stroke-linejoin="round"/>
        <!-- 頂端迷你天使光圈 -->
        <ellipse cx="0" cy="-19" rx="13" ry="3.4" fill="none" stroke="${t.ink}" stroke-width="2.6"/>
        <ellipse cx="0" cy="-19" rx="13" ry="3.4" fill="none" stroke="${t.fill}" stroke-width="1.15"/>
        <!-- 純向量字體 ANGEL -->
        <g fill="none" stroke="${letterInk}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
          <!-- A -->
          <path d="M -37 5.5 L -32.5 -5.8 L -28 5.5 M -35.6 1.8 L -29.4 1.8"/>
          <!-- N -->
          <path d="M -21.5 5.5 L -21.5 -5.8 L -13 5.5 L -13 -5.8"/>
          <!-- G -->
          <path d="M 3 -4 C 0.8 -6.6 -5 -6 -5.5 0 C -6 6 0.2 6.8 3.2 4.5 L 3.2 0.5 L -0.5 0.5"/>
          <!-- E -->
          <path d="M 18 -5.8 L 10.5 -5.8 L 10.5 5.5 L 18 5.5 M 10.5 -0.2 L 16.5 -0.2"/>
          <!-- L -->
          <path d="M 24.5 -5.8 L 24.5 5.5 L 32 5.5"/>
        </g>
      `;
    },
    renderShadow: () => `
      <rect x="-56" y="-10" width="114" height="27" rx="13" fill="${MANGA_SHADOW_FILL}" fill-opacity="0.16"/>
    `,
  },
};
