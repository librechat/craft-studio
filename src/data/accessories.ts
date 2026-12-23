import type { AccessoryDefinition, AccessoryTypeId } from '@/types/canvas';

/** 嚴格校驗 Hex 色碼，避免非預期字串進入 SVG 標記 */
export function sanitizeHex(hex: string, fallback = '#E87996'): string {
  return /^#[0-9A-Fa-f]{6}$/.test(hex) ? hex.toUpperCase() : fallback;
}

/** 簡易色彩微調（純位移明暗，用於同色系立體層次高光／深緣） */
export function shiftHexBrightness(hex: string, delta: number): string {
  const safe = sanitizeHex(hex);
  const r = Math.max(0, Math.min(255, Number.parseInt(safe.slice(1, 3), 16) + delta));
  const g = Math.max(0, Math.min(255, Number.parseInt(safe.slice(3, 5), 16) + delta));
  const b = Math.max(0, Math.min(255, Number.parseInt(safe.slice(5, 7), 16) + delta));
  const toHex = (n: number) => n.toString(16).padStart(2, '0').toUpperCase();
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

/**
 * 模組化裝飾配件登錄檔（Accessory Registry）
 * 所有可互動裝飾部件皆集中於此註冊：款式、幾何向量（主色層 + multiply 光影層）、
 * 數量上限與預設安全落點皆可於單一處管理與擴充。
 */
export const ACCESSORY_REGISTRY: Record<AccessoryTypeId, AccessoryDefinition> = {
  bow: {
    typeId: 'bow',
    name: '蝴蝶結',
    category: 'ribbon_ita',
    materialCategory: 'ribbon_lace',
    defaultScale: 1,
    maxCount: 6,
    hitRadius: 42,
    spawnSlots: [
      { x: 190, y: 34, rotation: 0 },
      { x: 190, y: 474, rotation: 0 },
      { x: 60, y: 52, rotation: -22 },
      { x: 320, y: 52, rotation: 22 },
      { x: 60, y: 454, rotation: 20 },
      { x: 320, y: 454, rotation: -20 },
    ],
    renderDecor: (item) => {
      const c = sanitizeHex(item.color);
      const light = shiftHexBrightness(c, 36);
      const deep = shiftHexBrightness(c, -34);
      const pearl = sanitizeHex(item.accentColor ?? '#FFF9F2', '#FFF9F2');
      return `
        <path d="M-12 6 L-34 46 L-18 39 L-8 49 L-2 8 Z" fill="${deep}" stroke="#FFFFFF" stroke-opacity="0.45" stroke-width="1"/>
        <path d="M12 6 L34 46 L18 39 L8 49 L2 8 Z" fill="${deep}" stroke="#FFFFFF" stroke-opacity="0.45" stroke-width="1"/>
        <path d="M-4 -4 C-22 -28 -54 -22 -52 2 C-50 22 -20 20 -4 6 Z" fill="${c}" stroke="${deep}" stroke-width="1.3"/>
        <path d="M4 -4 C22 -28 54 -22 52 2 C50 22 20 20 4 6 Z" fill="${c}" stroke="${deep}" stroke-width="1.3"/>
        <path d="M-10 -2 C-24 -16 -42 -12 -40 1 C-38 11 -22 10 -10 3 Z" fill="${light}" fill-opacity="0.55"/>
        <path d="M10 -2 C24 -16 42 -12 40 1 C38 11 22 10 10 3 Z" fill="${light}" fill-opacity="0.55"/>
        <path d="M-14 -1 C-26 -5 -38 -2 -44 3 M14 -1 C26 -5 38 -2 44 3" fill="none" stroke="${deep}" stroke-opacity="0.45" stroke-width="1.4" stroke-linecap="round"/>
        <rect x="-11" y="-10" width="22" height="20" rx="8" fill="${c}" stroke="${deep}" stroke-width="1.4"/>
        <circle cx="0" cy="0" r="6" fill="${pearl}" stroke="#E5D5C5" stroke-width="1.2"/>
        <circle cx="-2" cy="-2" r="2" fill="#FFFFFF" fill-opacity="0.9"/>
      `;
    },
    renderShadow: () => `
      <path d="M-12 10 L-33 49 L-17 42 L-7 52 L-1 11 Z" fill="#2A1B2E" fill-opacity="0.22"/>
      <path d="M12 10 L33 49 L17 42 L7 52 L1 11 Z" fill="#2A1B2E" fill-opacity="0.22"/>
      <ellipse cx="-26" cy="9" rx="24" ry="12" fill="#2A1B2E" fill-opacity="0.18"/>
      <ellipse cx="26" cy="9" rx="24" ry="12" fill="#2A1B2E" fill-opacity="0.18"/>
      <path d="M-9 -6 L-28 -2 M-9 4 L-26 7 M9 -6 L28 -2 M9 4 L26 7" stroke="#2A1B2E" stroke-opacity="0.22" stroke-width="2" stroke-linecap="round"/>
      <circle cx="1" cy="3" r="8" fill="#2A1B2E" fill-opacity="0.2"/>
    `,
  },

  pearl_corner: {
    typeId: 'pearl_corner',
    name: '珍珠轉角鏈',
    category: 'ribbon_ita',
    materialCategory: 'pearl_chain',
    defaultScale: 1,
    maxCount: 6,
    hitRadius: 34,
    spawnSlots: [
      { x: 40, y: 44, rotation: 0 },
      { x: 340, y: 44, rotation: 90 },
      { x: 340, y: 461, rotation: 180 },
      { x: 40, y: 461, rotation: 270 },
      { x: 36, y: 252, rotation: -45 },
      { x: 344, y: 252, rotation: 135 },
    ],
    renderDecor: (item) => {
      const c = sanitizeHex(item.color);
      const deep = shiftHexBrightness(c, -28);
      // L 型弧形串珠鏈條（默認貼合左上轉角，旋轉 90/180/270 貼合其餘三角）
      const beads = [
        { cx: -18, cy: 26, r: 4.5 },
        { cx: -17, cy: 14, r: 5 },
        { cx: -14, cy: 2, r: 5.5 },
        { cx: -7, cy: -8, r: 6.2 },
        { cx: 4, cy: -14, r: 5.5 },
        { cx: 16, cy: -17, r: 5 },
        { cx: 28, cy: -18, r: 4.5 },
      ];
      const chainLine = `<path d="M-18 26 Q-16 -16 28 -18" fill="none" stroke="${deep}" stroke-opacity="0.55" stroke-width="1.8" stroke-linecap="round"/>`;
      const dots = beads
        .map(
          (b) => `
          <circle cx="${b.cx}" cy="${b.cy}" r="${b.r}" fill="${c}" stroke="${deep}" stroke-opacity="0.5" stroke-width="0.9"/>
          <circle cx="${(b.cx - b.r * 0.32).toFixed(1)}" cy="${(b.cy - b.r * 0.32).toFixed(1)}" r="${(b.r * 0.34).toFixed(1)}" fill="#FFFFFF" fill-opacity="0.92"/>
        `
        )
        .join('');
      return `${chainLine}${dots}`;
    },
    renderShadow: () => {
      const beads = [
        { cx: -16, cy: 28, r: 4.3 },
        { cx: -15, cy: 16, r: 4.8 },
        { cx: -12, cy: 4, r: 5.3 },
        { cx: -5, cy: -6, r: 6 },
        { cx: 6, cy: -12, r: 5.3 },
        { cx: 18, cy: -15, r: 4.8 },
        { cx: 30, cy: -16, r: 4.3 },
      ];
      return beads
        .map(
          (b) =>
            `<circle cx="${b.cx}" cy="${b.cy}" r="${b.r}" fill="#2A1B2E" fill-opacity="0.18"/>`
        )
        .join('');
    },
  },

  cream_heart: {
    typeId: 'cream_heart',
    name: '立體愛心配件',
    category: 'cream_glue',
    materialCategory: 'resin_charms',
    defaultScale: 1,
    maxCount: 5,
    hitRadius: 30,
    spawnSlots: [
      { x: 320, y: 112, rotation: 14 },
      { x: 60, y: 394, rotation: -14 },
      { x: 324, y: 438, rotation: 10 },
      { x: 58, y: 118, rotation: -12 },
      { x: 190, y: 472, rotation: 0 },
    ],
    renderDecor: (item) => {
      const c = sanitizeHex(item.color);
      const light = shiftHexBrightness(c, 42);
      const deep = shiftHexBrightness(c, -28);
      return `
        <path d="M0 24 C-4 20 -26 5 -26 -9 C-26 -20 -17 -26 -8 -26 C-2 -26 0 -20 0 -17 C0 -20 2 -26 8 -26 C17 -26 26 -20 26 -9 C26 5 4 20 0 24 Z" fill="${c}" stroke="#FFFFFF" stroke-width="2.6" stroke-linejoin="round"/>
        <path d="M0 24 C-4 20 -26 5 -26 -9 C-26 -20 -17 -26 -8 -26 C-2 -26 0 -20 0 -17 C0 -20 2 -26 8 -26 C17 -26 26 -20 26 -9 C26 5 4 20 0 24 Z" fill="none" stroke="${deep}" stroke-opacity="0.45" stroke-width="1"/>
        <path d="M-16 -14 C-19 -9 -18 -2 -12 3" fill="none" stroke="#FFFFFF" stroke-opacity="0.88" stroke-width="4" stroke-linecap="round"/>
        <circle cx="-11" cy="-18" r="2.6" fill="#FFFFFF" fill-opacity="0.92"/>
        <ellipse cx="10" cy="-9" rx="6" ry="4" transform="rotate(-24 10 -9)" fill="${light}" fill-opacity="0.45"/>
      `;
    },
    renderShadow: () => `
      <path d="M2 28 C-2 24 -24 9 -24 -5 C-24 -16 -15 -22 -6 -22 C0 -22 2 -16 2 -13 C2 -16 4 -22 10 -22 C19 -22 28 -16 28 -5 C28 9 6 24 2 28 Z" fill="#2A1B2E" fill-opacity="0.22"/>
    `,
  },

  cream_star: {
    typeId: 'cream_star',
    name: '澎澎星星配件',
    category: 'cream_glue',
    materialCategory: 'resin_charms',
    defaultScale: 1,
    maxCount: 5,
    hitRadius: 30,
    spawnSlots: [
      { x: 64, y: 438, rotation: -12 },
      { x: 320, y: 438, rotation: 16 },
      { x: 320, y: 66, rotation: 12 },
      { x: 56, y: 260, rotation: -16 },
      { x: 324, y: 260, rotation: 14 },
    ],
    renderDecor: (item) => {
      const c = sanitizeHex(item.color);
      const deep = shiftHexBrightness(c, -28);
      return `
        <path d="M0 -27 L7.5 -9.5 L26.5 -7.5 L12 5.5 L16 24.5 L0 14.5 L-16 24.5 L-12 5.5 L-26.5 -7.5 L-7.5 -9.5 Z" fill="${c}" stroke="#FFFFFF" stroke-width="2.6" stroke-linejoin="round"/>
        <path d="M0 -27 L7.5 -9.5 L26.5 -7.5 L12 5.5 L16 24.5 L0 14.5 L-16 24.5 L-12 5.5 L-26.5 -7.5 L-7.5 -9.5 Z" fill="none" stroke="${deep}" stroke-opacity="0.45" stroke-width="1"/>
        <path d="M-3 -17 L-6 -7 M-15 -5 L-7 -2" fill="none" stroke="#FFFFFF" stroke-opacity="0.85" stroke-width="3.2" stroke-linecap="round"/>
        <circle cx="0" cy="0" r="4.5" fill="#FFFFFF" fill-opacity="0.4"/>
      `;
    },
    renderShadow: () => `
      <path d="M2 -23 L9.5 -5.5 L28.5 -3.5 L14 9.5 L18 28.5 L2 18.5 L-14 28.5 L-10 9.5 L-24.5 -3.5 L-5.5 -5.5 Z" fill="#2A1B2E" fill-opacity="0.22"/>
    `,
  },

  cream_crown: {
    typeId: 'cream_crown',
    name: '閃亮皇冠配件',
    category: 'cream_glue',
    materialCategory: 'resin_charms',
    defaultScale: 1,
    maxCount: 3,
    hitRadius: 32,
    spawnSlots: [
      { x: 70, y: 46, rotation: -16 },
      { x: 190, y: 30, rotation: 0 },
      { x: 310, y: 46, rotation: 16 },
    ],
    renderDecor: (item) => {
      const c = sanitizeHex(item.color);
      const light = shiftHexBrightness(c, 42);
      const deep = shiftHexBrightness(c, -30);
      const gem = sanitizeHex(item.accentColor ?? '#FFF8E8', '#FFF8E8');
      return `
        <path d="M-24 14 L-28 -11 L-11 0 L0 -19 L11 0 L28 -11 L24 14 Z" fill="${c}" stroke="#FFFFFF" stroke-width="2.4" stroke-linejoin="round"/>
        <path d="M-24 14 L-28 -11 L-11 0 L0 -19 L11 0 L28 -11 L24 14 Z" fill="none" stroke="${deep}" stroke-opacity="0.5" stroke-width="1"/>
        <rect x="-25" y="10" width="50" height="8" rx="4" fill="${deep}" stroke="#FFFFFF" stroke-width="1.5"/>
        <circle cx="-28" cy="-13" r="4" fill="${light}" stroke="#FFFFFF" stroke-width="1.2"/>
        <circle cx="0" cy="-21" r="4.8" fill="${light}" stroke="#FFFFFF" stroke-width="1.3"/>
        <circle cx="28" cy="-13" r="4" fill="${light}" stroke="#FFFFFF" stroke-width="1.2"/>
        <circle cx="0" cy="4" r="4.5" fill="${gem}" stroke="${deep}" stroke-width="1"/>
        <circle cx="-13" cy="5" r="2.6" fill="#FFFFFF" fill-opacity="0.88"/>
        <circle cx="13" cy="5" r="2.6" fill="#FFFFFF" fill-opacity="0.88"/>
      `;
    },
    renderShadow: () => `
      <path d="M-22 18 L-26 -7 L-9 4 L2 -15 L13 4 L30 -7 L26 18 Z" fill="#2A1B2E" fill-opacity="0.22"/>
      <rect x="-23" y="14" width="50" height="8" rx="4" fill="#2A1B2E" fill-opacity="0.22"/>
    `,
  },

  sticker_sparkle: {
    typeId: 'sticker_sparkle',
    name: '星芒貼紙組',
    category: 'korean_guka',
    materialCategory: 'deco_stickers',
    defaultScale: 1,
    maxCount: 8,
    hitRadius: 28,
    spawnSlots: [
      { x: 326, y: 66, rotation: 8 },
      { x: 54, y: 424, rotation: -10 },
      { x: 58, y: 170, rotation: 12 },
      { x: 324, y: 332, rotation: -8 },
      { x: 112, y: 36, rotation: 0 },
      { x: 268, y: 468, rotation: 15 },
      { x: 326, y: 184, rotation: -12 },
      { x: 54, y: 312, rotation: 10 },
    ],
    renderDecor: (item) => {
      const c = sanitizeHex(item.color);
      const light = shiftHexBrightness(c, 52);
      return `
        <path d="M0 -24 C2 -8 8 -2 24 0 C8 2 2 8 0 24 C-2 8 -8 2 -24 0 C-8 -2 -2 -8 0 -24 Z" fill="${c}" stroke="#FFFFFF" stroke-width="2.4" stroke-linejoin="round"/>
        <path d="M0 -13 C1 -4 4 -1 13 0 C4 1 1 4 0 13 C-1 4 -4 1 -13 0 C-4 -1 -1 -4 0 -13 Z" fill="${light}" fill-opacity="0.72"/>
        <path d="M18 -20 C19 -14 21 -12 27 -11 C21 -10 19 -8 18 -2 C17 -8 15 -10 9 -11 C15 -12 17 -14 18 -20 Z" fill="${c}" stroke="#FFFFFF" stroke-width="1.6"/>
        <circle cx="-16" cy="16" r="3.6" fill="${c}" stroke="#FFFFFF" stroke-width="1.4"/>
      `;
    },
    renderShadow: () => `
      <path d="M2 -22 C4 -6 10 0 26 2 C10 4 4 10 2 26 C0 10 -6 4 -22 2 C-6 0 0 -6 2 -22 Z" fill="#2A1B2E" fill-opacity="0.16"/>
    `,
  },

  sticker_butterfly: {
    typeId: 'sticker_butterfly',
    name: '透明感蝴蝶貼紙',
    category: 'korean_guka',
    materialCategory: 'deco_stickers',
    defaultScale: 1,
    maxCount: 6,
    hitRadius: 30,
    spawnSlots: [
      { x: 58, y: 74, rotation: -18 },
      { x: 322, y: 416, rotation: 16 },
      { x: 320, y: 122, rotation: 22 },
      { x: 58, y: 360, rotation: -20 },
      { x: 268, y: 42, rotation: 12 },
      { x: 108, y: 464, rotation: -14 },
    ],
    renderDecor: (item) => {
      const c = sanitizeHex(item.color);
      const light = shiftHexBrightness(c, 55);
      const deep = shiftHexBrightness(c, -26);
      return `
        <path d="M-2 -2 C-12 -24 -32 -20 -28 -2 C-26 6 -14 6 -3 2 Z" fill="${c}" fill-opacity="0.88" stroke="#FFFFFF" stroke-width="2.2"/>
        <path d="M2 -2 C12 -24 32 -20 28 -2 C26 6 14 6 3 2 Z" fill="${c}" fill-opacity="0.88" stroke="#FFFFFF" stroke-width="2.2"/>
        <path d="M-2 3 C-16 4 -25 18 -14 23 C-6 26 -1 14 -1 6 Z" fill="${c}" fill-opacity="0.8" stroke="#FFFFFF" stroke-width="2"/>
        <path d="M2 3 C16 4 25 18 14 23 C6 26 1 14 1 6 Z" fill="${c}" fill-opacity="0.8" stroke="#FFFFFF" stroke-width="2"/>
        <circle cx="-15" cy="-6" r="4.2" fill="${light}" fill-opacity="0.72"/>
        <circle cx="15" cy="-6" r="4.2" fill="${light}" fill-opacity="0.72"/>
        <ellipse cx="0" cy="2" rx="2.4" ry="11" fill="${deep}"/>
        <path d="M-1 -8 Q-6 -18 -10 -19 M1 -8 Q6 -18 10 -19" fill="none" stroke="${deep}" stroke-width="1.3" stroke-linecap="round"/>
      `;
    },
    renderShadow: () => `
      <ellipse cx="-14" cy="2" rx="14" ry="12" fill="#2A1B2E" fill-opacity="0.14"/>
      <ellipse cx="14" cy="2" rx="14" ry="12" fill="#2A1B2E" fill-opacity="0.14"/>
    `,
  },

  sticker_letter_tag: {
    typeId: 'sticker_letter_tag',
    name: '字母貼留白標籤',
    category: 'korean_guka',
    materialCategory: 'deco_stickers',
    defaultScale: 1,
    maxCount: 3,
    hitRadius: 36,
    spawnSlots: [
      { x: 190, y: 466, rotation: 0 },
      { x: 190, y: 36, rotation: 0 },
      { x: 190, y: 432, rotation: -3 },
    ],
    renderDecor: (item) => {
      const c = sanitizeHex(item.color);
      const deep = shiftHexBrightness(c, -35);
      return `
        <rect x="-64" y="-17" width="128" height="34" rx="17" fill="#FFFFFF" fill-opacity="0.92" stroke="${c}" stroke-width="2.4"/>
        <rect x="-58" y="-12" width="116" height="24" rx="12" fill="none" stroke="${c}" stroke-opacity="0.55" stroke-width="1.2" stroke-dasharray="4 3"/>
        <path d="M-45 0 C-45 -4 -41 -6 -39 -3 C-37 -6 -33 -4 -33 0 C-33 4 -39 7 -39 7 C-39 7 -45 4 -45 0 Z" fill="${c}"/>
        <path d="M33 0 C33 -4 37 -6 39 -3 C41 -6 45 -4 45 0 C45 4 39 7 39 7 C39 7 33 4 33 0 Z" fill="${c}"/>
        <text x="0" y="4.5" text-anchor="middle" fill="${deep}" font-family="sans-serif" font-size="11.5" font-weight="700" letter-spacing="2.2">MY BIAS</text>
      `;
    },
    renderShadow: () => `
      <rect x="-62" y="-14" width="128" height="34" rx="17" fill="#2A1B2E" fill-opacity="0.16"/>
    `,
  },

  /** 使用者本機上傳之自定義配件圖片（由獨立點陣圖層與離屏偏色引擎渲染） */
  custom_image: {
    typeId: 'custom_image',
    name: '自定義配件',
    category: 'universal',
    materialCategory: 'deco_stickers',
    defaultScale: 1,
    maxCount: 12,
    hitRadius: 38,
    spawnSlots: [
      { x: 64, y: 64, rotation: -10 },
      { x: 316, y: 64, rotation: 10 },
      { x: 316, y: 440, rotation: 8 },
      { x: 64, y: 440, rotation: -8 },
      { x: 190, y: 42, rotation: 0 },
      { x: 190, y: 468, rotation: 0 },
    ],
    renderDecor: () => '',
    renderShadow: () => '',
  },
};

/** 內建向量配件清單（不含使用者臨時上傳之 custom_image） */
export const ACCESSORY_LIST: AccessoryDefinition[] = Object.values(
  ACCESSORY_REGISTRY
).filter((def) => def.typeId !== 'custom_image');
