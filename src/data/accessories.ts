import { FRUITS_SWEETS_ACCESSORIES } from '@/data/accessoryPacks/fruitsSweets';
import { NATURE_CHARM_ACCESSORIES } from '@/data/accessoryPacks/natureCharms';
import { RIBBON_CRAFT_ACCESSORIES } from '@/data/accessoryPacks/ribbonCraft';
import { STICKER_EXTRA_ACCESSORIES } from '@/data/accessoryPacks/stickerExtras';
import { WINGS_HEADWEAR_ACCESSORIES } from '@/data/accessoryPacks/wingsHeadwear';
import {
  renderCustomTextStickerDecor,
  renderCustomTextStickerShadow,
} from '@/lib/customTextSticker';
import {
  buildMangaTokens,
  MANGA_SHADOW_FILL,
  sanitizeHex,
  shiftHexBrightness,
} from '@/lib/mangaVectorStyle';
import { resolveRibbonSurface } from '@/lib/ribbonPatterns';
import type {
  AccessoryDefinition,
  AccessoryGroupId,
  AccessoryTypeId,
} from '@/types/canvas';

export { sanitizeHex, shiftHexBrightness };

export interface AccessoryGroupDefinition {
  id: AccessoryGroupId;
  label: string;
  shortLabel: string;
}

/** 配件庫可摺疊分類定義（涵蓋批次 1 既有配件與批次 2 全部 14 大熱門配件類） */
export const ACCESSORY_GROUPS: AccessoryGroupDefinition[] = [
  { id: 'ribbons_chains', label: '蝴蝶結與鍊條', shortLabel: '緞帶鍊條' },
  { id: 'gems_pearls', label: '珍珠、水鑽與皇冠', shortLabel: '珠鑽皇冠' },
  { id: 'wings_headwear', label: '翅膀與頭飾', shortLabel: '翅膀頭飾' },
  { id: 'fruits_sweets', label: '水果與甜點', shortLabel: '水果甜點' },
  { id: 'nature_transparent', label: '花卉、貝殼與透明件', shortLabel: '花貝透明' },
  { id: 'charms_metals', label: '愛心、星星與金屬吊飾', shortLabel: '吊飾金屬' },
  { id: 'stickers_deco', label: '貼紙與應援文字', shortLabel: '貼紙文字' },
];

/**
 * 模組化裝飾配件登錄檔（Accessory Registry）
 *
 * Milestone 6.5 日系向量插畫／黑白漫畫線稿標準：
 * - 所有配件未上色（#FFFFFF）時皆為「俐落黑邊（#1F1A22）＋ 純白填充 ＋ 細緻漫畫摺線」；
 * - 雙色配件（如雙層蝴蝶結）支援外層主色（color）與內層輔色（accentColor）獨立換色；
 * - 零 <text> / <filter> / <foreignObject>，確保 50%～300% 縮放與 iOS Safari PNG 匯出 100% 銳利。
 */
export const ACCESSORY_REGISTRY: Record<AccessoryTypeId, AccessoryDefinition> = {
  /** 1. 雙層有尾蝴蝶結（對照實拍參考圖重製：寬版挺括梯形緞帶結＋斜剪尾帶＋雙層獨立換色） */
  bow: {
    typeId: 'bow',
    name: '雙層有尾蝴蝶結',
    shortName: '有尾結',
    group: 'ribbons_chains',
    category: 'ribbon_ita',
    materialCategory: 'ribbon_lace',
    defaultScale: 1,
    maxCount: 6,
    hitRadius: 46,
    previewViewBox: '-64 -38 128 102',
    dualColor: {
      primaryLabel: '外層主色',
      accentLabel: '內層輔色',
      defaultAccentColor: '#FFFFFF',
    },
    supportsRibbonPattern: true,
    spawnSlots: [
      { x: 190, y: 32, rotation: 0 },
      { x: 190, y: 472, rotation: 0 },
      { x: 64, y: 50, rotation: 0 },
      { x: 316, y: 50, rotation: 0 },
      { x: 64, y: 454, rotation: 0 },
      { x: 316, y: 454, rotation: 0 },
    ],
    renderDecor: (item, options) => {
      const p = buildMangaTokens(item.color, '#FFFFFF');
      const a = buildMangaTokens(item.accentColor ?? '#FFFFFF', '#FFFFFF');
      const ps = resolveRibbonSurface(`${item.instanceId}-p`, item.color, item.pattern, {
        patternScale: 0.85,
        customTexture: options?.customTexture,
      });
      const as = resolveRibbonSurface(
        `${item.instanceId}-a`,
        item.accentColor ?? '#FFFFFF',
        item.accentPattern,
        { patternScale: 0.72, customTexture: options?.customTexture }
      );

      const outerGoldTrim = ps.hasGoldEdge
        ? `
          <path d="M -10 -5.5 L -52 -24.5 M -10 6.5 L -50 21.5 M 10 -5.5 L 52 -24.5 M 10 6.5 L 50 21.5" fill="none" stroke="${ps.goldStroke}" stroke-width="2.4" stroke-linecap="round"/>
          <path d="M -10 -5.5 L -52 -24.5 M -10 6.5 L -50 21.5 M 10 -5.5 L 52 -24.5 M 10 6.5 L 50 21.5" fill="none" stroke="${ps.goldHighlight}" stroke-width="0.85" stroke-dasharray="3 2.5" stroke-linecap="round"/>
          <path d="M -10 10 L -42 44 M 10 10 L 42 44" fill="none" stroke="${ps.goldStroke}" stroke-width="2.1" stroke-linecap="round"/>
        `
        : ps.isSheer
          ? `<path d="M -10 -5.5 L -50 -22.8 M -10 6.2 L -48 20.2 M 10 -5.5 L 50 -22.8 M 10 6.2 L 48 20.2" fill="none" stroke="${p.fill}" stroke-opacity="0.72" stroke-width="1.35" stroke-linecap="round"/>`
          : '';

      const innerGoldTrim = as.hasGoldEdge
        ? `
          <path d="M -8 -3.8 L -36 -15.5 M -8 4.2 L -35 13.8 M 8 -3.8 L 36 -15.5 M 8 4.2 L 35 13.8" fill="none" stroke="${as.goldStroke}" stroke-width="2" stroke-linecap="round"/>
          <path d="M -8 -3.8 L -36 -15.5 M -8 4.2 L -35 13.8 M 8 -3.8 L 36 -15.5 M 8 4.2 L 35 13.8" fill="none" stroke="${as.goldHighlight}" stroke-width="0.75" stroke-dasharray="2.5 2" stroke-linecap="round"/>
        `
        : as.isSheer
          ? `<path d="M -8 -3.8 L -34 -14.5 M -8 4.0 L -33 13.0 M 8 -3.8 L 34 -14.5 M 8 4.0 L 33 13.0" fill="none" stroke="${a.fill}" stroke-opacity="0.72" stroke-width="1.15" stroke-linecap="round"/>`
          : '';

      return `
        ${ps.defs}${as.defs}
        <!-- 外層寬版斜剪長尾帶（主色＋花色＋尾端雙色滾邊條） -->
        <path d="M -8 6 L -45 47 L -30 43 L -22 57 L -2 10 Z" fill="${ps.fill}" fill-opacity="${ps.fillOpacity}" stroke="${p.ink}" stroke-width="1.7" stroke-linejoin="round"/>
        <path d="M 8 6 L 45 47 L 30 43 L 22 57 L 2 10 Z" fill="${ps.fill}" fill-opacity="${ps.fillOpacity}" stroke="${p.ink}" stroke-width="1.7" stroke-linejoin="round"/>
        <!-- 尾帶輔色滾條（還原參考圖尾端撞色裝飾橫條） -->
        <path d="M -39 40 L -25 49.5 L -22.5 44.5 L -35 35.5 Z" fill="${as.fill}" fill-opacity="${as.fillOpacity}" stroke="${a.ink}" stroke-width="1.2" stroke-linejoin="round"/>
        <path d="M 39 40 L 25 49.5 L 22.5 44.5 L 35 35.5 Z" fill="${as.fill}" fill-opacity="${as.fillOpacity}" stroke="${a.ink}" stroke-width="1.2" stroke-linejoin="round"/>
        <path d="M -10 13 L -28 38 M 10 13 L 28 38" fill="none" stroke="${p.detailInk}" stroke-opacity="${(p.detailInkOpacity * 0.55).toFixed(2)}" stroke-width="1" stroke-linecap="round"/>

        <!-- 外層寬版挺括梯形大結耳（主色＋花色） -->
        <path d="M -6 -7 L -54 -27 C -60 -17 -61 15 -52 24 L -6 8 Z" fill="${ps.fill}" fill-opacity="${ps.fillOpacity}" stroke="${p.ink}" stroke-width="1.8" stroke-linejoin="round"/>
        <path d="M 6 -7 L 54 -27 C 60 -17 61 15 52 24 L 6 8 Z" fill="${ps.fill}" fill-opacity="${ps.fillOpacity}" stroke="${p.ink}" stroke-width="1.8" stroke-linejoin="round"/>
        ${outerGoldTrim}
        <!-- 外層結耳立體厚度摺緣與下緣暗面 -->
        <path d="M -51 -22 C -47 -12 -47 10 -50 20 M 51 -22 C 47 -12 47 10 50 20" fill="none" stroke="${p.detailInk}" stroke-opacity="${(p.detailInkOpacity * 0.48).toFixed(2)}" stroke-width="1.1" stroke-linecap="round"/>
        ${
          !p.isUncoloredWhite && !ps.isSheer && !ps.hasCustomTexture
            ? `<path d="M -10 5 L -50 21 C -53 16 -53 10 -50 5 L -11 1.5 Z" fill="${p.shade}" fill-opacity="${(p.shadeOpacity * 0.72).toFixed(2)}"/>
               <path d="M 10 5 L 50 21 C 53 16 53 10 50 5 L 11 1.5 Z" fill="${p.shade}" fill-opacity="${(p.shadeOpacity * 0.72).toFixed(2)}"/>`
            : ''
        }
        ${
          p.glintOpacity > 0 || ps.isSheer
            ? `<path d="M -18 -13 L -44 -21 M 18 -13 L 44 -21" fill="none" stroke="#FFFFFF" stroke-opacity="${ps.isSheer ? '0.72' : (p.glintOpacity * 0.78).toFixed(2)}" stroke-width="2.6" stroke-linecap="round"/>`
            : ''
        }
        <path d="M -12 -4 L -42 -14 M -12 4 L -40 13" fill="none" stroke="${p.detailInk}" stroke-opacity="${(p.detailInkOpacity * 0.62).toFixed(2)}" stroke-width="1.05" stroke-linecap="round"/>
        <path d="M 12 -4 L 42 -14 M 12 4 L 40 13" fill="none" stroke="${p.detailInk}" stroke-opacity="${(p.detailInkOpacity * 0.62).toFixed(2)}" stroke-width="1.05" stroke-linecap="round"/>

        <!-- 內層疊加立體小結耳（輔色＋獨立花色） -->
        <path d="M -5 -5 L -38 -18 C -42 -11 -42 11 -37 16 L -5 5 Z" fill="${as.fill}" fill-opacity="${as.fillOpacity}" stroke="${a.ink}" stroke-width="1.6" stroke-linejoin="round"/>
        <path d="M 5 -5 L 38 -18 C 42 -11 42 11 37 16 L 5 5 Z" fill="${as.fill}" fill-opacity="${as.fillOpacity}" stroke="${a.ink}" stroke-width="1.6" stroke-linejoin="round"/>
        ${innerGoldTrim}
        ${
          !a.isUncoloredWhite && !as.isSheer && !as.hasCustomTexture
            ? `<path d="M -8 3 L -35 14 C -37 10 -37 6 -35 3 L -9 0.5 Z" fill="${a.shade}" fill-opacity="${(a.shadeOpacity * 0.7).toFixed(2)}"/>
               <path d="M 8 3 L 35 14 C 37 10 37 6 35 3 L 9 0.5 Z" fill="${a.shade}" fill-opacity="${(a.shadeOpacity * 0.7).toFixed(2)}"/>`
            : ''
        }
        <path d="M -10 -2 L -29 -8 M -10 2 L -29 8" fill="none" stroke="${a.detailInk}" stroke-opacity="${(a.detailInkOpacity * 0.72).toFixed(2)}" stroke-width="1.05" stroke-linecap="round"/>
        <path d="M 10 -2 L 29 -8 M 10 2 L 29 8" fill="none" stroke="${a.detailInk}" stroke-opacity="${(a.detailInkOpacity * 0.72).toFixed(2)}" stroke-width="1.05" stroke-linecap="round"/>
        ${
          a.glintOpacity > 0 || as.isSheer
            ? `<path d="M -14 -8 L -30 -13 M 14 -8 L 30 -13" fill="none" stroke="#FFFFFF" stroke-opacity="${as.isSheer ? '0.72' : (a.glintOpacity * 0.8).toFixed(2)}" stroke-width="2" stroke-linecap="round"/>`
            : ''
        }

        <!-- 中央緊束緞帶結心（保持平整俐落，方便直接疊放「寶石花盤扣」或獨立使用） -->
        <rect x="-9.5" y="-10.5" width="19" height="21" rx="5" fill="${as.fill}" fill-opacity="${as.fillOpacity}" stroke="${a.ink}" stroke-width="1.65"/>
        <path d="M -6.5 -5 Q 0 -6.8 6.5 -5 M -6.5 5 Q 0 6.8 6.5 5" fill="none" stroke="${a.detailInk}" stroke-opacity="${(a.detailInkOpacity * 0.58).toFixed(2)}" stroke-width="1" stroke-linecap="round"/>
      `;
    },
    renderShadow: () => `
      <path d="M -6 10 L -43 51 L -28 47 L -20 60 L 0 14 Z" fill="${MANGA_SHADOW_FILL}" fill-opacity="0.2"/>
      <path d="M 10 10 L 47 51 L 32 47 L 24 60 L 4 14 Z" fill="${MANGA_SHADOW_FILL}" fill-opacity="0.2"/>
      <path d="M -4 -4 L -52 -24 C -58 -14 -59 18 -50 27 L -4 11 Z" fill="${MANGA_SHADOW_FILL}" fill-opacity="0.18"/>
      <path d="M 8 -4 L 56 -24 C 62 -14 63 18 54 27 L 8 11 Z" fill="${MANGA_SHADOW_FILL}" fill-opacity="0.18"/>
      <rect x="-7.5" y="-7.5" width="19" height="21" rx="5" fill="${MANGA_SHADOW_FILL}" fill-opacity="0.22"/>
    `,
  },

  /** 2. 垂墜長鍊條（直向流蘇珠鍊，適合掛在卡套兩側或蝴蝶結下方） */
  chain_draped: {
    typeId: 'chain_draped',
    name: '垂墜長鍊條',
    shortName: '垂墜鍊',
    group: 'ribbons_chains',
    category: 'ribbon_ita',
    materialCategory: 'pearl_chain',
    defaultScale: 1,
    maxCount: 6,
    hitRadius: 34,
    previewViewBox: '-36 -66 72 132',
    spawnSlots: [
      { x: 22, y: 176, rotation: 0 },
      { x: 358, y: 176, rotation: 0 },
      { x: 22, y: 344, rotation: 0 },
      { x: 358, y: 344, rotation: 0 },
      { x: 54, y: 118, rotation: -8 },
      { x: 326, y: 118, rotation: 8 },
    ],
    renderDecor: (item) => {
      const t = buildMangaTokens(item.color, '#FFFFFF');
      const beads = [
        { cx: 0, cy: -48, r: 4.2 },
        { cx: -2.2, cy: -34, r: 4.8 },
        { cx: -3.2, cy: -19, r: 5.2 },
        { cx: -1.5, cy: -3, r: 5.8 },
        { cx: 1.8, cy: 13, r: 5.4 },
        { cx: 2.6, cy: 28, r: 4.8 },
        { cx: 0.4, cy: 42, r: 4.4 },
      ];
      // 串接金屬細鍊環
      const chainSpine = `<path d="M 0 -58 Q -5 -26 0 -2 Q 5 22 0 54" fill="none" stroke="${t.ink}" stroke-width="2.1" stroke-linecap="round"/>
        <path d="M 0 -58 Q -5 -26 0 -2 Q 5 22 0 54" fill="none" stroke="${t.fill}" stroke-width="0.9" stroke-linecap="round"/>`;
      // 頂部掛扣圓環
      const topClasp = `<circle cx="0" cy="-58" r="3.4" fill="none" stroke="${t.ink}" stroke-width="1.6"/>`;
      // 每顆珍珠（黑邊 + 填色 + 賽璐璐下緣陰影 + 漫畫高光點）
      const beadMarkup = beads
        .map(
          (b) => `
          <circle cx="${b.cx}" cy="${b.cy}" r="${b.r}" fill="${t.fill}" stroke="${t.ink}" stroke-width="1.45"/>
          ${
            !t.isUncoloredWhite
              ? `<path d="M ${(b.cx - b.r * 0.65).toFixed(1)} ${(b.cy + b.r * 0.35).toFixed(1)} A ${b.r} ${b.r} 0 0 0 ${(b.cx + b.r * 0.72).toFixed(1)} ${(b.cy + b.r * 0.15).toFixed(1)}" fill="none" stroke="${t.shade}" stroke-opacity="${(t.shadeOpacity * 0.9).toFixed(2)}" stroke-width="1.5" stroke-linecap="round"/>`
              : ''
          }
          <circle cx="${(b.cx - b.r * 0.32).toFixed(1)}" cy="${(b.cy - b.r * 0.32).toFixed(1)}" r="${(b.r * 0.3).toFixed(1)}" fill="#FFFFFF"/>
        `
        )
        .join('');
      // 底部垂墜水滴珍珠尾飾
      const dropTip = `
        <path d="M 0 49 C -5 54 -5.8 60.5 0 62 C 5.8 60.5 5 54 0 49 Z" fill="${t.fill}" stroke="${t.ink}" stroke-width="1.45" stroke-linejoin="round"/>
        <circle cx="-1.3" cy="56.2" r="1.3" fill="#FFFFFF"/>
      `;
      return `${chainSpine}${topClasp}${beadMarkup}${dropTip}`;
    },
    renderShadow: () => {
      const beads = [
        { cx: 1.8, cy: -46, r: 4.1 },
        { cx: -0.4, cy: -32, r: 4.7 },
        { cx: -1.4, cy: -17, r: 5.1 },
        { cx: 0.3, cy: -1, r: 5.7 },
        { cx: 3.6, cy: 15, r: 5.3 },
        { cx: 4.4, cy: 30, r: 4.7 },
        { cx: 2.2, cy: 44, r: 4.3 },
        { cx: 1.8, cy: 57, r: 4.4 },
      ];
      return beads
        .map(
          (b) =>
            `<circle cx="${b.cx}" cy="${b.cy}" r="${b.r}" fill="${MANGA_SHADOW_FILL}" fill-opacity="0.17"/>`
        )
        .join('');
    },
  },

  /** 3. 縱向 U 型雙掛鍊（上下雙端向上懸吊之縱向深 U 字珠鍊，適合掛於蝴蝶結下方或卡套兩側） */
  chain_vertical_u: {
    typeId: 'chain_vertical_u',
    name: '縱向雙掛鍊',
    shortName: 'U型鍊',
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
      // 雙邊頂端懸吊、深 U 字垂掛之對稱珠串座標
      const beads = [
        { cx: -24, cy: -44, r: 3.9 },
        { cx: -24.5, cy: -30, r: 4.2 },
        { cx: -24, cy: -15, r: 4.5 },
        { cx: -22.5, cy: 0, r: 4.8 },
        { cx: -19.5, cy: 15, r: 5.1 },
        { cx: -14, cy: 29, r: 5.4 },
        { cx: -6.8, cy: 40, r: 5.6 },
        { cx: 0, cy: 44.5, r: 6.1 },
        { cx: 6.8, cy: 40, r: 5.6 },
        { cx: 14, cy: 29, r: 5.4 },
        { cx: 19.5, cy: 15, r: 5.1 },
        { cx: 22.5, cy: 0, r: 4.8 },
        { cx: 24, cy: -15, r: 4.5 },
        { cx: 24.5, cy: -30, r: 4.2 },
        { cx: 24, cy: -44, r: 3.9 },
      ];
      // 雙端向上懸吊之深 U 字鍊骨與左右頂端掛扣環
      const uChain = `
        <path d="M -24 -54 C -25 -10 -24 44.5 0 44.5 C 24 44.5 25 -10 24 -54" fill="none" stroke="${t.ink}" stroke-width="2.1" stroke-linecap="round"/>
        <path d="M -24 -54 C -25 -10 -24 44.5 0 44.5 C 24 44.5 25 -10 24 -54" fill="none" stroke="${t.fill}" stroke-width="0.9" stroke-linecap="round"/>
        <circle cx="-24" cy="-55.5" r="3.1" fill="none" stroke="${t.ink}" stroke-width="1.5"/>
        <circle cx="24" cy="-55.5" r="3.1" fill="none" stroke="${t.ink}" stroke-width="1.5"/>
      `;
      const beadMarkup = beads
        .map(
          (b) => `
          <circle cx="${b.cx}" cy="${b.cy}" r="${b.r}" fill="${t.fill}" stroke="${t.ink}" stroke-width="1.4"/>
          ${
            !t.isUncoloredWhite
              ? `<path d="M ${(b.cx - b.r * 0.62).toFixed(1)} ${(b.cy + b.r * 0.35).toFixed(1)} A ${b.r} ${b.r} 0 0 0 ${(b.cx + b.r * 0.68).toFixed(1)} ${(b.cy + b.r * 0.16).toFixed(1)}" fill="none" stroke="${t.shade}" stroke-opacity="${(t.shadeOpacity * 0.88).toFixed(2)}" stroke-width="1.4" stroke-linecap="round"/>`
              : ''
          }
          <circle cx="${(b.cx - b.r * 0.32).toFixed(1)}" cy="${(b.cy - b.r * 0.32).toFixed(1)}" r="${(b.r * 0.3).toFixed(1)}" fill="#FFFFFF"/>
        `
        )
        .join('');
      // U 字底端正中水滴珍珠小吊飾
      const bottomDrop = `
        <line x1="0" y1="50.5" x2="0" y2="54.2" stroke="${t.ink}" stroke-width="1.35"/>
        <path d="M 0 53.5 C -4 57.5 -4.4 62.6 0 64 C 4.4 62.6 4 57.5 0 53.5 Z" fill="${t.fill}" stroke="${t.ink}" stroke-width="1.35" stroke-linejoin="round"/>
        <circle cx="-1" cy="59.3" r="1.05" fill="#FFFFFF"/>
      `;
      return `${uChain}${beadMarkup}${bottomDrop}`;
    },
    renderShadow: () => {
      const beads = [
        { cx: -22.2, cy: -42, r: 3.8 },
        { cx: -22.7, cy: -28, r: 4.1 },
        { cx: -22.2, cy: -13, r: 4.4 },
        { cx: -20.7, cy: 2, r: 4.7 },
        { cx: -17.7, cy: 17, r: 5 },
        { cx: -12.2, cy: 31, r: 5.3 },
        { cx: -5, cy: 42, r: 5.5 },
        { cx: 1.8, cy: 46.5, r: 6 },
        { cx: 8.6, cy: 42, r: 5.5 },
        { cx: 15.8, cy: 31, r: 5.3 },
        { cx: 21.3, cy: 17, r: 5 },
        { cx: 24.3, cy: 2, r: 4.7 },
        { cx: 25.8, cy: -13, r: 4.4 },
        { cx: 26.3, cy: -28, r: 4.1 },
        { cx: 25.8, cy: -42, r: 3.8 },
        { cx: 1.8, cy: 60, r: 3.6 },
      ];
      return beads
        .map(
          (b) =>
            `<circle cx="${b.cx}" cy="${b.cy}" r="${b.r}" fill="${MANGA_SHADOW_FILL}" fill-opacity="0.16"/>`
        )
        .join('');
    },
  },

  /** 4. 橫向鍊條（橫跨頂端／底端或斜掛之弧形垂墜珠鍊） */
  chain_horizontal: {
    typeId: 'chain_horizontal',
    name: '橫向鍊條',
    shortName: '橫向鍊',
    group: 'ribbons_chains',
    category: 'ribbon_ita',
    materialCategory: 'pearl_chain',
    defaultScale: 1,
    maxCount: 6,
    hitRadius: 34,
    previewViewBox: '-68 -36 136 72',
    spawnSlots: [
      { x: 190, y: 478, rotation: 0 },
      { x: 190, y: 26, rotation: 0 },
      { x: 102, y: 42, rotation: -16 },
      { x: 278, y: 42, rotation: 16 },
      { x: 102, y: 462, rotation: 16 },
      { x: 278, y: 462, rotation: -16 },
    ],
    renderDecor: (item) => {
      const t = buildMangaTokens(item.color, '#FFFFFF');
      const beads = [
        { cx: -56, cy: -10, r: 4.1 },
        { cx: -43, cy: -3.5, r: 4.6 },
        { cx: -29, cy: 1.8, r: 5.1 },
        { cx: -14.5, cy: 5.2, r: 5.6 },
        { cx: 0, cy: 6.4, r: 6.2 },
        { cx: 14.5, cy: 5.2, r: 5.6 },
        { cx: 29, cy: 1.8, r: 5.1 },
        { cx: 43, cy: -3.5, r: 4.6 },
        { cx: 56, cy: -10, r: 4.1 },
      ];
      // 柔和垂弧主鏈線 + 雙端扣環
      const arcChain = `
        <path d="M -62 -13 Q 0 18 62 -13" fill="none" stroke="${t.ink}" stroke-width="2.1" stroke-linecap="round"/>
        <path d="M -62 -13 Q 0 18 62 -13" fill="none" stroke="${t.fill}" stroke-width="0.9" stroke-linecap="round"/>
        <circle cx="-63" cy="-13.5" r="2.8" fill="none" stroke="${t.ink}" stroke-width="1.45"/>
        <circle cx="63" cy="-13.5" r="2.8" fill="none" stroke="${t.ink}" stroke-width="1.45"/>
      `;
      const beadMarkup = beads
        .map(
          (b) => `
          <circle cx="${b.cx}" cy="${b.cy}" r="${b.r}" fill="${t.fill}" stroke="${t.ink}" stroke-width="1.45"/>
          ${
            !t.isUncoloredWhite
              ? `<path d="M ${(b.cx - b.r * 0.62).toFixed(1)} ${(b.cy + b.r * 0.36).toFixed(1)} A ${b.r} ${b.r} 0 0 0 ${(b.cx + b.r * 0.68).toFixed(1)} ${(b.cy + b.r * 0.16).toFixed(1)}" fill="none" stroke="${t.shade}" stroke-opacity="${(t.shadeOpacity * 0.88).toFixed(2)}" stroke-width="1.45" stroke-linecap="round"/>`
              : ''
          }
          <circle cx="${(b.cx - b.r * 0.32).toFixed(1)}" cy="${(b.cy - b.r * 0.32).toFixed(1)}" r="${(b.r * 0.3).toFixed(1)}" fill="#FFFFFF"/>
        `
        )
        .join('');
      // 正中央迷你小垂墜珠
      const centerDrop = `
        <line x1="0" y1="12.6" x2="0" y2="17" stroke="${t.ink}" stroke-width="1.35"/>
        <path d="M 0 16.5 C -4 20.5 -4.4 25.5 0 26.8 C 4.4 25.5 4 20.5 0 16.5 Z" fill="${t.fill}" stroke="${t.ink}" stroke-width="1.35" stroke-linejoin="round"/>
        <circle cx="-1" cy="22.2" r="1" fill="#FFFFFF"/>
      `;
      return `${arcChain}${beadMarkup}${centerDrop}`;
    },
    renderShadow: () => {
      const beads = [
        { cx: -54, cy: -7.5, r: 4 },
        { cx: -41, cy: -1, r: 4.5 },
        { cx: -27, cy: 4.3, r: 5 },
        { cx: -12.5, cy: 7.7, r: 5.5 },
        { cx: 2, cy: 8.9, r: 6.1 },
        { cx: 16.5, cy: 7.7, r: 5.5 },
        { cx: 31, cy: 4.3, r: 5 },
        { cx: 45, cy: -1, r: 4.5 },
        { cx: 58, cy: -7.5, r: 4 },
      ];
      return beads
        .map(
          (b) =>
            `<circle cx="${b.cx}" cy="${b.cy}" r="${b.r}" fill="${MANGA_SHADOW_FILL}" fill-opacity="0.17"/>`
        )
        .join('');
    },
  },

  /** 舊版相容停用項目（確保既有 M7 分享連結與舊快取正常渲染，但不在新配件庫顯示） */
  pearl_corner: {
    typeId: 'pearl_corner',
    name: '珍珠轉角鏈（舊版）',
    shortName: '轉角鏈',
    group: 'ribbons_chains',
    category: 'ribbon_ita',
    materialCategory: 'pearl_chain',
    defaultScale: 1,
    maxCount: 6,
    hitRadius: 34,
    deprecated: true,
    spawnSlots: [
      { x: 40, y: 44, rotation: 0 },
      { x: 340, y: 44, rotation: 90 },
      { x: 340, y: 461, rotation: 180 },
      { x: 40, y: 461, rotation: 270 },
    ],
    renderDecor: (item) => {
      const t = buildMangaTokens(item.color, '#FFFFFF');
      const beads = [
        { cx: -18, cy: 26, r: 4.5 },
        { cx: -17, cy: 14, r: 5 },
        { cx: -14, cy: 2, r: 5.5 },
        { cx: -7, cy: -8, r: 6.2 },
        { cx: 4, cy: -14, r: 5.5 },
        { cx: 16, cy: -17, r: 5 },
        { cx: 28, cy: -18, r: 4.5 },
      ];
      const chainLine = `<path d="M-18 26 Q-16 -16 28 -18" fill="none" stroke="${t.ink}" stroke-width="2" stroke-linecap="round"/>`;
      const dots = beads
        .map(
          (b) => `
          <circle cx="${b.cx}" cy="${b.cy}" r="${b.r}" fill="${t.fill}" stroke="${t.ink}" stroke-width="1.4"/>
          <circle cx="${(b.cx - b.r * 0.32).toFixed(1)}" cy="${(b.cy - b.r * 0.32).toFixed(1)}" r="${(b.r * 0.32).toFixed(1)}" fill="#FFFFFF"/>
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
            `<circle cx="${b.cx}" cy="${b.cy}" r="${b.r}" fill="${MANGA_SHADOW_FILL}" fill-opacity="0.18"/>`
        )
        .join('');
    },
  },

  /** 4. 立體愛心配件（日系漫畫澎澎果凍愛心） */
  cream_heart: {
    typeId: 'cream_heart',
    name: '立體愛心',
    shortName: '立體愛心',
    group: 'charms_metals',
    category: 'cream_glue',
    materialCategory: 'resin_charms',
    defaultScale: 1,
    maxCount: 6,
    hitRadius: 30,
    previewViewBox: '-36 -34 72 68',
    spawnSlots: [
      { x: 320, y: 112, rotation: 14 },
      { x: 60, y: 394, rotation: -14 },
      { x: 324, y: 438, rotation: 10 },
      { x: 58, y: 118, rotation: -12 },
      { x: 190, y: 472, rotation: 0 },
      { x: 190, y: 34, rotation: 0 },
    ],
    renderDecor: (item) => {
      const t = buildMangaTokens(item.color, '#FFFFFF');
      return `
        <!-- 愛心澎澎主體（未上色為俐落黑邊＋純白填充） -->
        <path d="M 0 24 C -5 19.5 -27 5.5 -27 -9.5 C -27 -20.8 -17.8 -26.5 -8.5 -26.5 C -2.8 -26.5 0 -21 0 -17.2 C 0 -21 2.8 -26.5 8.5 -26.5 C 17.8 -26.5 27 -20.8 27 -9.5 C 27 5.5 5 19.5 0 24 Z" fill="${t.fill}" stroke="${t.ink}" stroke-width="1.8" stroke-linejoin="round"/>
        <!-- 右下賽璐璐立體暗月牙 -->
        ${
          !t.isUncoloredWhite
            ? `<path d="M 21.5 -10 C 22 3 6 15.5 0 20.8 C 7 15 24.5 4.5 24.5 -9.5 C 24.5 -15 21.5 -19 17.2 -21.2 C 20.2 -18.2 21.5 -14.2 21.5 -10 Z" fill="${t.shade}" fill-opacity="${t.shadeOpacity.toFixed(2)}"/>`
            : ''
        }
        <!-- 內輪廓細漫畫線（增加立體鼓脹感） -->
        <path d="M 18 -13 C 20 -5 14 6 4 14.5" fill="none" stroke="${t.detailInk}" stroke-opacity="${(t.detailInkOpacity * 0.42).toFixed(2)}" stroke-width="1" stroke-linecap="round"/>
        <!-- 左上漫畫光澤反光條 + 亮點 -->
        <path d="M -18 -12.5 C -20.5 -7 -19 0.5 -13 5.5" fill="none" stroke="${t.isUncoloredWhite ? t.ink : '#FFFFFF'}" stroke-opacity="${t.isUncoloredWhite ? '0.62' : t.glintOpacity.toFixed(2)}" stroke-width="${t.isUncoloredWhite ? '1.35' : '3.4'}" stroke-linecap="round"/>
        <circle cx="-12.5" cy="-18.2" r="${t.isUncoloredWhite ? '1.8' : '2.5'}" fill="${t.isUncoloredWhite ? t.ink : '#FFFFFF'}" fill-opacity="${t.isUncoloredWhite ? '0.62' : '0.95'}"/>
      `;
    },
    renderShadow: () => `
      <path d="M 2 28 C -3 23.5 -25 9.5 -25 -5.5 C -25 -16.8 -15.8 -22.5 -6.5 -22.5 C -0.8 -22.5 2 -17 2 -13.2 C 2 -17 4.8 -22.5 10.5 -22.5 C 19.8 -22.5 29 -16.8 29 -5.5 C 29 9.5 7 23.5 2 28 Z" fill="${MANGA_SHADOW_FILL}" fill-opacity="0.2"/>
    `,
  },

  /** 5. 立體星星配件（日系漫畫圓潤五角星） */
  cream_star: {
    typeId: 'cream_star',
    name: '立體星星',
    shortName: '立體星星',
    group: 'charms_metals',
    category: 'cream_glue',
    materialCategory: 'resin_charms',
    defaultScale: 1,
    maxCount: 6,
    hitRadius: 30,
    previewViewBox: '-36 -36 72 72',
    spawnSlots: [
      { x: 64, y: 438, rotation: -12 },
      { x: 320, y: 438, rotation: 16 },
      { x: 320, y: 66, rotation: 12 },
      { x: 56, y: 260, rotation: -16 },
      { x: 324, y: 260, rotation: 14 },
      { x: 62, y: 68, rotation: -10 },
    ],
    renderDecor: (item) => {
      const t = buildMangaTokens(item.color, '#FFFFFF');
      return `
        <!-- 圓潤澎澎五角星主體 -->
        <path d="M 0 -27 C 2.4 -27 6.8 -13.8 8.6 -10.8 C 10.6 -9.4 25.4 -9.4 26.4 -6.8 C 27.4 -4.2 15.8 3.6 13.8 6.4 C 13.2 9.4 17.8 22.8 15.4 24.6 C 13 26.4 3.4 17.6 0 16.8 C -3.4 17.6 -13 26.4 -15.4 24.6 C -17.8 22.8 -13.2 9.4 -13.8 6.4 C -15.8 3.6 -27.4 -4.2 -26.4 -6.8 C -25.4 -9.4 -10.6 -9.4 -8.6 -10.8 C -6.8 -13.8 -2.4 -27 0 -27 Z" fill="${t.fill}" stroke="${t.ink}" stroke-width="1.8" stroke-linejoin="round"/>
        <!-- 右下賽璐璐暗稜 -->
        ${
          !t.isUncoloredWhite
            ? `<path d="M 0 15.2 C 3.4 16 11.4 23.2 14.2 22.4 C 15.4 19.6 11.2 9.4 12.2 5.6 C 14.4 2.8 23.2 -3.6 23.8 -6 C 18.8 -2 10.4 3.2 8.2 5.8 C 7.4 9.6 10.2 16 8.2 17.4 C 5.8 18.2 2.4 13.4 0 13.2 Z" fill="${t.shade}" fill-opacity="${t.shadeOpacity.toFixed(2)}"/>`
            : ''
        }
        <!-- 中心立體星稜細線（強化漫畫立體折面感） -->
        <path d="M 0 -17 L 0 -5 M 15 -4.8 L 4.5 -1.4 M 9.5 14 L 2.8 4.6 M -9.5 14 L -2.8 4.6 M -15 -4.8 L -4.5 -1.4" fill="none" stroke="${t.detailInk}" stroke-opacity="${(t.detailInkOpacity * 0.45).toFixed(2)}" stroke-width="1" stroke-linecap="round"/>
        <!-- 左上漫畫反光條 -->
        <path d="M -3.5 -17.5 L -6.8 -9.5 M -15.5 -5.8 L -9.5 -3.5" fill="none" stroke="${t.isUncoloredWhite ? t.ink : '#FFFFFF'}" stroke-opacity="${t.isUncoloredWhite ? '0.58' : t.glintOpacity.toFixed(2)}" stroke-width="${t.isUncoloredWhite ? '1.3' : '2.8'}" stroke-linecap="round"/>
      `;
    },
    renderShadow: () => `
      <path d="M 2 -23 C 4.4 -23 8.8 -9.8 10.6 -6.8 C 12.6 -5.4 27.4 -5.4 28.4 -2.8 C 29.4 -0.2 17.8 7.6 15.8 10.4 C 15.2 13.4 19.8 26.8 17.4 28.6 C 15 30.4 5.4 21.6 2 20.8 C -1.4 21.6 -11 30.4 -13.4 28.6 C -15.8 26.8 -11.2 13.4 -11.8 10.4 C -13.8 7.6 -25.4 -0.2 -24.4 -2.8 C -23.4 -5.4 -8.6 -5.4 -6.6 -6.8 C -4.8 -9.8 -0.4 -23 2 -23 Z" fill="${MANGA_SHADOW_FILL}" fill-opacity="0.2"/>
    `,
  },

  /** 6. 閃亮皇冠配件（精緻日系王子／公主冠冕，支援皇冠主色＋寶石點綴雙色） */
  cream_crown: {
    typeId: 'cream_crown',
    name: '閃亮皇冠',
    shortName: '皇冠',
    group: 'gems_pearls',
    category: 'cream_glue',
    materialCategory: 'resin_charms',
    defaultScale: 1,
    maxCount: 3,
    hitRadius: 34,
    previewViewBox: '-42 -36 84 68',
    dualColor: {
      primaryLabel: '皇冠主色',
      accentLabel: '寶石點綴',
      defaultAccentColor: '#FFFFFF',
    },
    spawnSlots: [
      { x: 70, y: 44, rotation: -16 },
      { x: 190, y: 28, rotation: 0 },
      { x: 310, y: 44, rotation: 16 },
    ],
    renderDecor: (item) => {
      const t = buildMangaTokens(item.color, '#FFFFFF');
      const g = buildMangaTokens(item.accentColor ?? '#FFFFFF', '#FFFFFF');
      return `
        <!-- 皇冠後層拱弧（營造立體冠身；未上色為純白黑邊） -->
        <path d="M -21 10 L -15 -9 L -4 2 L 4 2 L 15 -9 L 21 10 Z" fill="${t.isUncoloredWhite ? '#FFFFFF' : t.shade}" stroke="${t.ink}" stroke-width="1.45" stroke-linejoin="round"/>
        <!-- 皇冠前層三尖王冠主體 -->
        <path d="M -25 13 C -27 2 -30 -8 -31 -12 C -22 -4 -14 -1 -11 -1 C -7 -6 -3 -15 0 -22 C 3 -15 7 -6 11 -1 C 14 -1 22 -4 31 -12 C 30 -8 27 2 25 13 Z" fill="${t.fill}" stroke="${t.ink}" stroke-width="1.7" stroke-linejoin="round"/>
        <!-- 底座裝飾束帶 -->
        <rect x="-26.5" y="10.5" width="53" height="8.5" rx="4.2" fill="${t.fill}" stroke="${t.ink}" stroke-width="1.65"/>
        <line x1="-22" y1="14.7" x2="22" y2="14.7" stroke="${t.detailInk}" stroke-opacity="${(t.detailInkOpacity * 0.55).toFixed(2)}" stroke-width="0.95" stroke-dasharray="3 3"/>
        <!-- 頂部三顆圓珠冠尖＋十字小飾 -->
        <circle cx="-31" cy="-14.5" r="3.8" fill="${t.fill}" stroke="${t.ink}" stroke-width="1.45"/>
        <circle cx="0" cy="-24.8" r="4.6" fill="${t.fill}" stroke="${t.ink}" stroke-width="1.5"/>
        <circle cx="31" cy="-14.5" r="3.8" fill="${t.fill}" stroke="${t.ink}" stroke-width="1.45"/>
        <circle cx="-1.2" cy="-26" r="1.4" fill="#FFFFFF"/>
        <!-- 中央切面稜形寶石（可獨立換色） -->
        <polygon points="0,-6 6.2,1.5 0,9 -6.2,1.5" fill="${g.fill}" stroke="${g.ink}" stroke-width="1.45" stroke-linejoin="round"/>
        <polygon points="0,-2.5 2.8,1.5 0,5.5 -2.8,1.5" fill="${g.tint}" fill-opacity="${g.isUncoloredWhite ? '0' : '0.5'}" stroke="${g.detailInk}" stroke-opacity="0.55" stroke-width="0.7"/>
        <!-- 兩側迷你寶石點 -->
        <circle cx="-14.5" cy="4.2" r="2.7" fill="${g.fill}" stroke="${g.ink}" stroke-width="1.2"/>
        <circle cx="14.5" cy="4.2" r="2.7" fill="${g.fill}" stroke="${g.ink}" stroke-width="1.2"/>
        <!-- 金屬斜向漫畫反光 -->
        ${
          t.glintOpacity > 0
            ? `<path d="M -21 6 L -17 -3 M -4 -14 L -2 -9" fill="none" stroke="#FFFFFF" stroke-opacity="${(t.glintOpacity * 0.85).toFixed(2)}" stroke-width="2" stroke-linecap="round"/>`
            : ''
        }
      `;
    },
    renderShadow: () => `
      <path d="M -23 17 L -29 -8 L -9 3 L 2 -18 L 13 3 L 33 -8 L 27 17 Z" fill="${MANGA_SHADOW_FILL}" fill-opacity="0.2"/>
      <rect x="-24.5" y="14.5" width="53" height="8.5" rx="4.2" fill="${MANGA_SHADOW_FILL}" fill-opacity="0.22"/>
    `,
  },

  /** 7. 星芒貼紙組（日系少女漫閃耀四芒星群） */
  sticker_sparkle: {
    typeId: 'sticker_sparkle',
    name: '星芒貼紙',
    shortName: '星芒',
    group: 'stickers_deco',
    category: 'korean_guka',
    materialCategory: 'deco_stickers',
    defaultScale: 1,
    maxCount: 8,
    hitRadius: 28,
    previewViewBox: '-34 -34 68 68',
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
      const t = buildMangaTokens(item.color, '#FFFFFF');
      return `
        <!-- 主修長少女漫四芒星 -->
        <path d="M 0 -27 C 2.2 -9 7.8 -2.2 24 0 C 7.8 2.2 2.2 9 0 27 C -2.2 9 -7.8 2.2 -24 0 C -7.8 -2.2 -2.2 -9 0 -27 Z" fill="${t.fill}" stroke="${t.ink}" stroke-width="1.65" stroke-linejoin="round"/>
        <!-- 內部細十字光軸線 -->
        <path d="M 0 -15 L 0 15 M -12 0 L 12 0" stroke="${t.detailInk}" stroke-opacity="${(t.detailInkOpacity * 0.45).toFixed(2)}" stroke-width="0.9" stroke-linecap="round"/>
        <circle cx="0" cy="0" r="3.4" fill="#FFFFFF" fill-opacity="${t.isUncoloredWhite ? '0' : '0.82'}"/>
        <!-- 右上伴生小四芒星 -->
        <path d="M 18 -23 C 19 -16 21.5 -13.5 28 -12.5 C 21.5 -11.5 19 -9 18 -2 C 17 -9 14.5 -11.5 8 -12.5 C 14.5 -13.5 17 -16 18 -23 Z" fill="${t.fill}" stroke="${t.ink}" stroke-width="1.4" stroke-linejoin="round"/>
        <!-- 左下空心菱形閃光＋圓光點 -->
        <polygon points="-16,10 -12,15 -16,20 -20,15" fill="${t.fill}" stroke="${t.ink}" stroke-width="1.35" stroke-linejoin="round"/>
        <circle cx="-18" cy="-14" r="2.6" fill="${t.fill}" stroke="${t.ink}" stroke-width="1.25"/>
        <circle cx="15" cy="18" r="2.1" fill="${t.fill}" stroke="${t.ink}" stroke-width="1.2"/>
      `;
    },
    renderShadow: () => `
      <path d="M 2 -25 C 4.2 -7 9.8 -0.2 26 2 C 9.8 4.2 4.2 11 2 29 C -0.2 11 -5.8 4.2 -22 2 C -5.8 -0.2 -0.2 -7 2 -25 Z" fill="${MANGA_SHADOW_FILL}" fill-opacity="0.16"/>
    `,
  },

  /** 8. 精緻蝴蝶貼紙（日系插畫鳳蝶線稿） */
  sticker_butterfly: {
    typeId: 'sticker_butterfly',
    name: '精緻蝴蝶',
    shortName: '蝴蝶',
    group: 'stickers_deco',
    category: 'korean_guka',
    materialCategory: 'deco_stickers',
    defaultScale: 1,
    maxCount: 6,
    hitRadius: 32,
    previewViewBox: '-38 -32 76 64',
    spawnSlots: [
      { x: 58, y: 74, rotation: -18 },
      { x: 322, y: 416, rotation: 16 },
      { x: 320, y: 122, rotation: 22 },
      { x: 58, y: 360, rotation: -20 },
      { x: 268, y: 42, rotation: 12 },
      { x: 108, y: 464, rotation: -14 },
    ],
    renderDecor: (item) => {
      const t = buildMangaTokens(item.color, '#FFFFFF');
      return `
        <!-- 上翅（左右對稱帶優雅波浪翼緣） -->
        <path d="M -2 -3 C -10 -24 -32 -25 -32 -7 C -32 3 -22 7 -15 6 C -9 6 -4 4 -2 1 Z" fill="${t.fill}" stroke="${t.ink}" stroke-width="1.65" stroke-linejoin="round"/>
        <path d="M 2 -3 C 10 -24 32 -25 32 -7 C 32 3 22 7 15 6 C 9 6 4 4 2 1 Z" fill="${t.fill}" stroke="${t.ink}" stroke-width="1.65" stroke-linejoin="round"/>
        <!-- 下翅（帶鳳蝶燕尾弧線） -->
        <path d="M -2 2 C -14 4 -26 11 -22 20 C -19 26 -13 22 -12 27 C -9 22 -3 16 -1 7 Z" fill="${t.fill}" stroke="${t.ink}" stroke-width="1.55" stroke-linejoin="round"/>
        <path d="M 2 2 C 14 4 26 11 22 20 C 19 26 13 22 12 27 C 9 22 3 16 1 7 Z" fill="${t.fill}" stroke="${t.ink}" stroke-width="1.55" stroke-linejoin="round"/>
        <!-- 精緻蝶翅翅脈與眼斑點綴（日系插畫細線） -->
        <path d="M -4 -3 C -13 -12 -22 -14 -27 -8 M -4 0 C -14 -4 -22 -3 -26 1 M -3 5 C -11 9 -16 14 -18 18" fill="none" stroke="${t.detailInk}" stroke-opacity="${(t.detailInkOpacity * 0.65).toFixed(2)}" stroke-width="0.95" stroke-linecap="round"/>
        <path d="M 4 -3 C 13 -12 22 -14 27 -8 M 4 0 C 14 -4 22 -3 26 1 M 3 5 C 11 9 16 14 18 18" fill="none" stroke="${t.detailInk}" stroke-opacity="${(t.detailInkOpacity * 0.65).toFixed(2)}" stroke-width="0.95" stroke-linecap="round"/>
        <ellipse cx="-18" cy="-8" rx="4.2" ry="2.8" transform="rotate(-20 -18 -8)" fill="#FFFFFF" stroke="${t.detailInk}" stroke-opacity="0.55" stroke-width="0.8"/>
        <ellipse cx="18" cy="-8" rx="4.2" ry="2.8" transform="rotate(20 18 -8)" fill="#FFFFFF" stroke="${t.detailInk}" stroke-opacity="0.55" stroke-width="0.8"/>
        <circle cx="-13" cy="14" r="2.2" fill="#FFFFFF" stroke="${t.detailInk}" stroke-opacity="0.5" stroke-width="0.75"/>
        <circle cx="13" cy="14" r="2.2" fill="#FFFFFF" stroke="${t.detailInk}" stroke-opacity="0.5" stroke-width="0.75"/>
        <!-- 蝶身與捲曲觸角 -->
        <ellipse cx="0" cy="3" rx="2.4" ry="12" fill="${t.ink}"/>
        <circle cx="0" cy="-9.5" r="2.3" fill="${t.ink}"/>
        <path d="M -1 -11 C -4 -19 -9 -22 -13 -19 M 1 -11 C 4 -19 9 -22 13 -19" fill="none" stroke="${t.ink}" stroke-width="1.35" stroke-linecap="round"/>
        <circle cx="-13.5" cy="-18.8" r="1.3" fill="${t.ink}"/>
        <circle cx="13.5" cy="-18.8" r="1.3" fill="${t.ink}"/>
      `;
    },
    renderShadow: () => `
      <ellipse cx="-15" cy="3" rx="16" ry="14" fill="${MANGA_SHADOW_FILL}" fill-opacity="0.14"/>
      <ellipse cx="17" cy="3" rx="16" ry="14" fill="${MANGA_SHADOW_FILL}" fill-opacity="0.14"/>
    `,
  },

  /** 9. 應援短字標籤（100% 純向量路徑文字 LOVE，零 <text> 跨裝置零跑版） */
  sticker_letter_tag: {
    typeId: 'sticker_letter_tag',
    name: '應援短字標',
    shortName: '短字標',
    group: 'stickers_deco',
    category: 'korean_guka',
    materialCategory: 'deco_stickers',
    defaultScale: 1,
    maxCount: 3,
    hitRadius: 36,
    previewViewBox: '-68 -30 136 60',
    spawnSlots: [
      { x: 190, y: 466, rotation: 0 },
      { x: 190, y: 36, rotation: 0 },
      { x: 190, y: 432, rotation: -3 },
    ],
    renderDecor: (item) => {
      const t = buildMangaTokens(item.color, '#FFFFFF');
      const letterInk = t.isVeryDark ? '#FFFFFF' : t.ink;
      const heartFill = t.isUncoloredWhite ? '#FFFFFF' : t.fill;
      return `
        <!-- 漫畫貼紙膠囊外框（未上色時為純白底＋黑框；上色時套色並保留清爽閱讀對比） -->
        <rect x="-60" y="-16.5" width="120" height="33" rx="16.5" fill="${t.fill}" stroke="${t.ink}" stroke-width="1.8"/>
        <rect x="-54" y="-11.5" width="108" height="23" rx="11.5" fill="#FFFFFF" fill-opacity="${t.isUncoloredWhite ? '1' : t.isVeryDark ? '0.16' : '0.82'}" stroke="${t.detailInk}" stroke-opacity="${(t.detailInkOpacity * 0.55).toFixed(2)}" stroke-width="1" stroke-dasharray="3.5 2.5"/>
        <!-- 左右小愛心裝飾 -->
        <path d="M -43 0.5 C -43 -3.2 -39.5 -5 -37.5 -2.2 C -35.5 -5 -32 -3.2 -32 0.5 C -32 4.2 -37.5 7.2 -37.5 7.2 C -37.5 7.2 -43 4.2 -43 0.5 Z" fill="${heartFill}" stroke="${t.ink}" stroke-width="1.25" stroke-linejoin="round"/>
        <path d="M 32 0.5 C 32 -3.2 35.5 -5 37.5 -2.2 C 39.5 -5 43 -3.2 43 0.5 C 43 4.2 37.5 7.2 37.5 7.2 C 37.5 7.2 32 4.2 32 0.5 Z" fill="${heartFill}" stroke="${t.ink}" stroke-width="1.25" stroke-linejoin="round"/>
        <!-- 純向量路徑手寫感字體 LOVE（不使用文字標籤，iOS Safari / Canvas 匯出 100% 一致） -->
        <g fill="none" stroke="${letterInk}" stroke-width="2.35" stroke-linecap="round" stroke-linejoin="round">
          <!-- L -->
          <path d="M -23 -6 L -23 6 L -15.5 6"/>
          <!-- O -->
          <ellipse cx="-6.5" cy="0" rx="4.8" ry="6"/>
          <!-- V -->
          <path d="M 3 -6 L 7.8 6 L 12.6 -6"/>
          <!-- E -->
          <path d="M 24.5 -6 L 17.5 -6 L 17.5 6 L 24.5 6 M 17.5 0 L 23 0"/>
        </g>
      `;
    },
    renderShadow: () => `
      <rect x="-58" y="-13.5" width="120" height="33" rx="16.5" fill="${MANGA_SHADOW_FILL}" fill-opacity="0.16"/>
    `,
  },

  ...RIBBON_CRAFT_ACCESSORIES,
  ...STICKER_EXTRA_ACCESSORIES,
  ...WINGS_HEADWEAR_ACCESSORIES,
  ...FRUITS_SWEETS_ACCESSORIES,
  ...NATURE_CHARM_ACCESSORIES,

  /** 輕量自訂短字／字母貼紙（1..12 字元、4 款安全字型、雙色填色＋描邊、禁用水平翻轉） */
  sticker_custom_text: {
    typeId: 'sticker_custom_text',
    name: '自訂文字貼紙',
    shortName: '自訂字',
    group: 'stickers_deco',
    category: 'korean_guka',
    materialCategory: 'deco_stickers',
    defaultScale: 1,
    maxCount: 4,
    hitRadius: 38,
    previewViewBox: '-52 -22 104 44',
    disableFlip: true,
    dualColor: {
      primaryLabel: '字色',
      accentLabel: '描邊色',
      defaultAccentColor: '#FFFFFF',
    },
    spawnSlots: [
      { x: 190, y: 462, rotation: 0 },
      { x: 190, y: 38, rotation: 0 },
      { x: 190, y: 422, rotation: 0 },
      { x: 190, y: 78, rotation: 0 },
    ],
    renderDecor: renderCustomTextStickerDecor,
    renderShadow: renderCustomTextStickerShadow,
  },

  /** 使用者本機上傳之自定義配件圖片（採純貼紙外擴描邊，與內建配件共用統一圖層順序） */
  custom_image: {
    typeId: 'custom_image',
    name: '自定義配件',
    shortName: '自訂圖',
    group: 'stickers_deco',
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

/** 內建可選用向量配件清單（自動排除 custom_image 與舊版停用項目） */
export const ACCESSORY_LIST: AccessoryDefinition[] = Object.values(
  ACCESSORY_REGISTRY
).filter((def) => def.typeId !== 'custom_image' && !def.deprecated);
