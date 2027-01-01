import { DEFAULT_OVERLAY_TRANSFORM } from '@/lib/carrierGeometry';
import { MANGA_INK } from '@/lib/mangaVectorStyle';
import type { BuiltinOverlayPresetId, CustomOverlayState } from '@/types/canvas';

export interface BuiltinOverlayPreset {
  id: BuiltinOverlayPresetId;
  name: string;
  shortName: string;
  description: string;
  defaultOpacity: number;
  naturalWidth: number;
  naturalHeight: number;
  svgString: string;
  dataUrl: string;
}

const W = 345;
const H = 490;

function toSvgDataUrl(svgString: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgString)}`;
}

/** 1. 拍立得白邊（經典 Instax 比例下方寬留白相紙窗框＋俐落黑框線稿） */
function buildPolaroidFrameSvg(): string {
  // 外框 0..345 x 0..490；內側全透明視窗 22..323 x 24..394（保留寬 96px 經典拍立得底邊）
  const framePath = `M 0 0 H ${W} V ${H} H 0 Z M 22 24 V 394 H 323 V 24 Z`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W * 2}" height="${H * 2}">
  <!-- 拍立得純白相紙外框（中間全透明） -->
  <path d="${framePath}" fill="#FFFFFF" fill-rule="evenodd"/>
  <!-- 內框頂部微內凹陰影條（模擬拍立得相紙層次） -->
  <rect x="22" y="24" width="301" height="6" fill="${MANGA_INK}" fill-opacity="0.1"/>
  <rect x="22" y="24" width="4.5" height="370" fill="${MANGA_INK}" fill-opacity="0.06"/>
  <!-- 俐落日系漫畫相紙內窗黑框線 -->
  <rect x="22" y="24" width="301" height="370" rx="2" fill="none" stroke="${MANGA_INK}" stroke-width="2"/>
  <rect x="17" y="19" width="311" height="380" rx="4" fill="none" stroke="${MANGA_INK}" stroke-opacity="0.22" stroke-width="1"/>
  <!-- 外緣細漫畫邊框 -->
  <rect x="2" y="2" width="${W - 4}" height="${H - 4}" rx="8" fill="none" stroke="${MANGA_INK}" stroke-opacity="0.55" stroke-width="1.6"/>
  <!-- 底部拍立得留白區低調手繪小點綴（虛線簽名線＋迷你白底黑邊愛心） -->
  <line x1="42" y1="454" x2="258" y2="454" stroke="${MANGA_INK}" stroke-opacity="0.26" stroke-width="1.2" stroke-dasharray="4 5" stroke-linecap="round"/>
  <path d="M 286 456 C 283 453 274 446 274 440 C 274 435.2 278 432.6 282 432.6 C 284.5 432.6 286 434.8 286 436.2 C 286 434.8 287.5 432.6 290 432.6 C 294 432.6 298 435.2 298 440 C 298 446 289 453 286 456 Z" fill="#FFFFFF" stroke="${MANGA_INK}" stroke-width="1.6" stroke-linejoin="round"/>
  <path d="M 308 434 C 308.6 437.4 310.2 439 313.6 439.6 C 310.2 440.2 308.6 441.8 308 445.2 C 307.4 441.8 305.8 440.2 302.4 439.6 C 305.8 439 307.4 437.4 308 434 Z" fill="#FFFFFF" stroke="${MANGA_INK}" stroke-width="1.25" stroke-linejoin="round"/>
</svg>`;
}

/** 2. 蕾絲窗框（日系浪漫雕花拱形蕾絲內框，中央 72%+ 全透明不遮臉） */
function buildLaceWindowSvg(): string {
  const petals: string[] = [];

  // 頂邊與底邊花瓣蕾絲（向內展開）
  const topSteps = 13;
  for (let i = 0; i < topSteps; i++) {
    const cx = 36 + ((W - 72) * i) / (topSteps - 1);
    petals.push(
      `<g transform="translate(${cx.toFixed(1)} 18)">
        <path d="M -11 0 C -11 11 -5.5 15 0 15 C 5.5 15 11 11 11 0 Z" fill="#FFFFFF" stroke="${MANGA_INK}" stroke-width="1.35" stroke-linejoin="round"/>
        <ellipse cx="0" cy="7.5" rx="3" ry="2.2" fill="none" stroke="${MANGA_INK}" stroke-opacity="0.65" stroke-width="0.9"/>
        <circle cx="0" cy="17.5" r="1.6" fill="#FFFFFF" stroke="${MANGA_INK}" stroke-width="0.95"/>
      </g>`,
      `<g transform="translate(${cx.toFixed(1)} ${H - 18}) rotate(180)">
        <path d="M -11 0 C -11 11 -5.5 15 0 15 C 5.5 15 11 11 11 0 Z" fill="#FFFFFF" stroke="${MANGA_INK}" stroke-width="1.35" stroke-linejoin="round"/>
        <ellipse cx="0" cy="7.5" rx="3" ry="2.2" fill="none" stroke="${MANGA_INK}" stroke-opacity="0.65" stroke-width="0.9"/>
        <circle cx="0" cy="17.5" r="1.6" fill="#FFFFFF" stroke="${MANGA_INK}" stroke-width="0.95"/>
      </g>`
    );
  }

  // 左邊與右邊花瓣蕾絲（向內展開）
  const sideSteps = 18;
  for (let i = 0; i < sideSteps; i++) {
    const cy = 44 + ((H - 88) * i) / (sideSteps - 1);
    petals.push(
      `<g transform="translate(18 ${cy.toFixed(1)}) rotate(-90)">
        <path d="M -11 0 C -11 11 -5.5 15 0 15 C 5.5 15 11 11 11 0 Z" fill="#FFFFFF" stroke="${MANGA_INK}" stroke-width="1.35" stroke-linejoin="round"/>
        <ellipse cx="0" cy="7.5" rx="3" ry="2.2" fill="none" stroke="${MANGA_INK}" stroke-opacity="0.65" stroke-width="0.9"/>
        <circle cx="0" cy="17.5" r="1.6" fill="#FFFFFF" stroke="${MANGA_INK}" stroke-width="0.95"/>
      </g>`,
      `<g transform="translate(${W - 18} ${cy.toFixed(1)}) rotate(90)">
        <path d="M -11 0 C -11 11 -5.5 15 0 15 C 5.5 15 11 11 11 0 Z" fill="#FFFFFF" stroke="${MANGA_INK}" stroke-width="1.35" stroke-linejoin="round"/>
        <ellipse cx="0" cy="7.5" rx="3" ry="2.2" fill="none" stroke="${MANGA_INK}" stroke-opacity="0.65" stroke-width="0.9"/>
        <circle cx="0" cy="17.5" r="1.6" fill="#FFFFFF" stroke="${MANGA_INK}" stroke-width="0.95"/>
      </g>`
    );
  }

  // 四角雕花拱形角飾（歐式窗框優雅弧度）
  const corners = [
    { x: 18, y: 18, sx: 1, sy: 1 },
    { x: W - 18, y: 18, sx: -1, sy: 1 },
    { x: W - 18, y: H - 18, sx: -1, sy: -1 },
    { x: 18, y: H - 18, sx: 1, sy: -1 },
  ]
    .map(
      (c) => `<g transform="translate(${c.x} ${c.y}) scale(${c.sx} ${c.sy})">
        <path d="M 0 0 L 58 0 C 36 4 14 22 0 58 Z" fill="#FFFFFF" stroke="${MANGA_INK}" stroke-width="1.45" stroke-linejoin="round"/>
        <path d="M 6 6 C 20 8 30 16 36 6 M 6 6 C 8 20 16 30 6 36" fill="none" stroke="${MANGA_INK}" stroke-opacity="0.58" stroke-width="1" stroke-linecap="round"/>
        <circle cx="15" cy="15" r="5" fill="#FFFFFF" stroke="${MANGA_INK}" stroke-width="1.2"/>
        <circle cx="15" cy="15" r="1.8" fill="${MANGA_INK}" fill-opacity="0.65"/>
        <circle cx="29" cy="11" r="2.2" fill="#FFFFFF" stroke="${MANGA_INK}" stroke-width="1"/>
        <circle cx="11" cy="29" r="2.2" fill="#FFFFFF" stroke="${MANGA_INK}" stroke-width="1"/>
      </g>`
    )
    .join('');

  const outerRim = `M 0 0 H ${W} V ${H} H 0 Z M 18 18 V ${H - 18} H ${W - 18} V 18 Z`;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W * 2}" height="${H * 2}">
  <!-- 外層蕾絲白邊框條 -->
  <path d="${outerRim}" fill="#FFFFFF" fill-rule="evenodd"/>
  ${petals.join('')}
  ${corners}
  <!-- 窗框雙重精細車縫線 -->
  <rect x="18" y="18" width="${W - 36}" height="${H - 36}" rx="4" fill="none" stroke="${MANGA_INK}" stroke-width="1.6"/>
  <rect x="10" y="10" width="${W - 20}" height="${H - 20}" rx="6" fill="none" stroke="${MANGA_INK}" stroke-opacity="0.45" stroke-width="1" stroke-dasharray="4 3.5"/>
</svg>`;
}

/** 3. 閃膜（日韓推活星幻碎閃透明卡膜：斜向折射光帶＋邊緣少女漫四芒星／星點，中央不遮臉） */
function buildHoloSparkleSvg(): string {
  const bigSparkles = [
    { x: 48, y: 54, s: 1.05 },
    { x: 296, y: 74, s: 0.95 },
    { x: 42, y: 248, s: 0.72 },
    { x: 306, y: 268, s: 0.78 },
    { x: 56, y: 424, s: 0.92 },
    { x: 292, y: 432, s: 1.1 },
    { x: 174, y: 38, s: 0.75 },
    { x: 168, y: 454, s: 0.72 },
  ]
    .map(
      (sp) => `<g transform="translate(${sp.x} ${sp.y}) scale(${sp.s})">
        <path d="M 0 -17 C 1.4 -5.5 5 -1.4 15 0 C 5 1.4 1.4 5.5 0 17 C -1.4 5.5 -5 1.4 -15 0 C -5 -1.4 -1.4 -5.5 0 -17 Z" fill="#FFFFFF" fill-opacity="0.94" stroke="${MANGA_INK}" stroke-opacity="0.45" stroke-width="1" stroke-linejoin="round"/>
      </g>`
    )
    .join('');

  const miniStars = [
    { x: 88, y: 36, r: 6.5 },
    { x: 252, y: 44, r: 5.5 },
    { x: 312, y: 146, r: 6 },
    { x: 34, y: 158, r: 5.5 },
    { x: 36, y: 346, r: 6.5 },
    { x: 310, y: 356, r: 6 },
    { x: 102, y: 456, r: 5.5 },
    { x: 244, y: 450, r: 6.5 },
    { x: 76, y: 106, r: 4.5 },
    { x: 274, y: 118, r: 4.5 },
    { x: 72, y: 388, r: 4.5 },
    { x: 270, y: 382, r: 4.8 },
  ]
    .map(
      (m) =>
        `<path d="M ${m.x} ${(m.y - m.r).toFixed(1)} L ${(m.x + m.r * 0.28).toFixed(1)} ${(m.y - m.r * 0.28).toFixed(1)} L ${(m.x + m.r).toFixed(1)} ${m.y} L ${(m.x + m.r * 0.28).toFixed(1)} ${(m.y + m.r * 0.28).toFixed(1)} L ${m.x} ${(m.y + m.r).toFixed(1)} L ${(m.x - m.r * 0.28).toFixed(1)} ${(m.y + m.r * 0.28).toFixed(1)} L ${(m.x - m.r).toFixed(1)} ${m.y} L ${(m.x - m.r * 0.28).toFixed(1)} ${(m.y - m.r * 0.28).toFixed(1)} Z" fill="#FFFFFF" fill-opacity="0.9"/>`
    )
    .join('');

  const confettiDots = [
    [28, 86, 2.6],
    [66, 72, 2.0],
    [126, 48, 2.2],
    [216, 42, 2.4],
    [276, 56, 2.0],
    [320, 102, 2.5],
    [26, 208, 2.2],
    [318, 212, 2.4],
    [24, 300, 2.0],
    [322, 308, 2.2],
    [42, 396, 2.4],
    [94, 434, 2.1],
    [136, 464, 2.3],
    [210, 460, 2.2],
    [264, 426, 2.0],
    [316, 404, 2.5],
  ]
    .map(
      ([cx, cy, r]) =>
        `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#FFFFFF" fill-opacity="0.86"/>`
    )
    .join('');

  const bokehRings = [
    [54, 128, 12],
    [292, 168, 14],
    [48, 368, 13],
    [286, 336, 11],
    [130, 56, 9],
    [224, 444, 10],
  ]
    .map(
      ([cx, cy, r]) =>
        `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#FFFFFF" fill-opacity="0.14" stroke="#FFFFFF" stroke-opacity="0.52" stroke-width="1.2"/>`
    )
    .join('');

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W * 2}" height="${H * 2}">
  <defs>
    <linearGradient id="holo_band_a" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0"/>
      <stop offset="22%" stop-color="#FFFFFF" stop-opacity="0.28"/>
      <stop offset="32%" stop-color="#FDE7F3" stop-opacity="0.16"/>
      <stop offset="44%" stop-color="#FFFFFF" stop-opacity="0"/>
      <stop offset="68%" stop-color="#E0F2FE" stop-opacity="0.2"/>
      <stop offset="78%" stop-color="#FFFFFF" stop-opacity="0.32"/>
      <stop offset="100%" stop-color="#FFFFFF" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="holo_band_b" x1="100%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.22"/>
      <stop offset="30%" stop-color="#FFFFFF" stop-opacity="0"/>
      <stop offset="70%" stop-color="#FEF3C7" stop-opacity="0.12"/>
      <stop offset="100%" stop-color="#FFFFFF" stop-opacity="0.24"/>
    </linearGradient>
  </defs>
  <!-- 雙層斜向星幻折射光膜 -->
  <rect x="0" y="0" width="${W}" height="${H}" fill="url(#holo_band_a)"/>
  <rect x="0" y="0" width="${W}" height="${H}" fill="url(#holo_band_b)"/>
  <!-- 斜向細閃折射光束線 -->
  <g stroke="#FFFFFF" stroke-linecap="round">
    <line x1="-20" y1="120" x2="160" y2="-20" stroke-opacity="0.34" stroke-width="10"/>
    <line x1="-10" y1="146" x2="188" y2="-10" stroke-opacity="0.24" stroke-width="3.5"/>
    <line x1="175" y1="510" x2="365" y2="355" stroke-opacity="0.34" stroke-width="11"/>
    <line x1="150" y1="510" x2="365" y2="330" stroke-opacity="0.22" stroke-width="3.5"/>
  </g>
  ${bokehRings}
  ${confettiDots}
  ${miniStars}
  ${bigSparkles}
</svg>`;
}

/** 4. 雷射全息膜（斜向虹彩霓虹棱鏡折射光帶＋邊緣幾何閃片，中央臉部區域維持低透明度不擋臉） */
function buildHoloPrismSvg(): string {
  const edgePrisms = [
    { x: 34, y: 46, s: 1.0, rot: -15, fill: '#F9A8D4' },
    { x: 308, y: 62, s: 0.95, rot: 20, fill: '#93C5FD' },
    { x: 28, y: 170, s: 0.72, rot: 12, fill: '#A7F3D0' },
    { x: 316, y: 196, s: 0.8, rot: -22, fill: '#FDE68A' },
    { x: 32, y: 332, s: 0.85, rot: 18, fill: '#C4B5FD' },
    { x: 314, y: 356, s: 0.78, rot: -14, fill: '#F9A8D4' },
    { x: 52, y: 444, s: 1.05, rot: 8, fill: '#7DD3FC' },
    { x: 292, y: 442, s: 1.0, rot: -18, fill: '#A7F3D0' },
    { x: 144, y: 26, s: 0.7, rot: 0, fill: '#FDE68A' },
    { x: 214, y: 464, s: 0.72, rot: 15, fill: '#C4B5FD' },
  ]
    .map(
      (p) => `<g transform="translate(${p.x} ${p.y}) rotate(${p.rot}) scale(${p.s})">
        <polygon points="0,-13 9,0 0,13 -9,0" fill="${p.fill}" fill-opacity="0.46" stroke="#FFFFFF" stroke-opacity="0.88" stroke-width="1.15" stroke-linejoin="round"/>
        <polygon points="0,-7 4.6,0 0,7 -4.6,0" fill="#FFFFFF" fill-opacity="0.72"/>
      </g>`
    )
    .join('');

  const microGlints = [
    [66, 34, 5.5],
    [276, 40, 5.2],
    [22, 110, 4.8],
    [324, 124, 5.0],
    [24, 268, 4.5],
    [322, 276, 5.2],
    [30, 406, 5.0],
    [316, 412, 4.8],
    [110, 466, 5.5],
    [252, 460, 5.0],
  ]
    .map(
      ([cx, cy, r]) =>
        `<path d="M ${cx} ${(cy - r).toFixed(1)} L ${(cx + r * 0.25).toFixed(1)} ${(cy - r * 0.25).toFixed(1)} L ${(cx + r).toFixed(1)} ${cy} L ${(cx + r * 0.25).toFixed(1)} ${(cy + r * 0.25).toFixed(1)} L ${cx} ${(cy + r).toFixed(1)} L ${(cx - r * 0.25).toFixed(1)} ${(cy + r * 0.25).toFixed(1)} L ${(cx - r).toFixed(1)} ${cy} L ${(cx - r * 0.25).toFixed(1)} ${(cy - r * 0.25).toFixed(1)} Z" fill="#FFFFFF" fill-opacity="0.92"/>`
    )
    .join('');

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W * 2}" height="${H * 2}">
  <defs>
    <linearGradient id="prism_rainbow_a" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#F472B6" stop-opacity="0.28"/>
      <stop offset="16%" stop-color="#FBBF24" stop-opacity="0.22"/>
      <stop offset="30%" stop-color="#34D399" stop-opacity="0.1"/>
      <stop offset="48%" stop-color="#FFFFFF" stop-opacity="0"/>
      <stop offset="66%" stop-color="#38BDF8" stop-opacity="0.12"/>
      <stop offset="82%" stop-color="#A78BFA" stop-opacity="0.24"/>
      <stop offset="100%" stop-color="#F472B6" stop-opacity="0.3"/>
    </linearGradient>
    <linearGradient id="prism_rainbow_b" x1="100%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#60A5FA" stop-opacity="0.24"/>
      <stop offset="20%" stop-color="#FFFFFF" stop-opacity="0.26"/>
      <stop offset="38%" stop-color="#FFFFFF" stop-opacity="0"/>
      <stop offset="62%" stop-color="#FFFFFF" stop-opacity="0"/>
      <stop offset="80%" stop-color="#FDE047" stop-opacity="0.2"/>
      <stop offset="100%" stop-color="#C084FC" stop-opacity="0.26"/>
    </linearGradient>
    <linearGradient id="prism_beam" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#F9A8D4" stop-opacity="0.45"/>
      <stop offset="34%" stop-color="#FDE68A" stop-opacity="0.35"/>
      <stop offset="68%" stop-color="#67E8F9" stop-opacity="0.4"/>
      <stop offset="100%" stop-color="#C4B5FD" stop-opacity="0.45"/>
    </linearGradient>
  </defs>
  <!-- 柔和虹彩雙向折射底膜（中央區域保持通透零霧化） -->
  <rect x="0" y="0" width="${W}" height="${H}" fill="url(#prism_rainbow_a)"/>
  <rect x="0" y="0" width="${W}" height="${H}" fill="url(#prism_rainbow_b)"/>
  <!-- 斜向雷射棱鏡光束（避開臉部中央） -->
  <g stroke="url(#prism_beam)" stroke-linecap="round">
    <line x1="-24" y1="112" x2="152" y2="-24" stroke-width="14"/>
    <line x1="-16" y1="142" x2="184" y2="-16" stroke-width="4.5" stroke-opacity="0.8"/>
    <line x1="178" y1="514" x2="368" y2="352" stroke-width="14"/>
    <line x1="148" y1="514" x2="368" y2="324" stroke-width="4.5" stroke-opacity="0.8"/>
  </g>
  <!-- 細緻棱鏡彩虹外框線 -->
  <rect x="6" y="6" width="${W - 12}" height="${H - 12}" rx="8" fill="none" stroke="url(#prism_beam)" stroke-width="2.4" stroke-opacity="0.72"/>
  ${edgePrisms}
  ${microGlints}
</svg>`;
}

const polaroidSvg = buildPolaroidFrameSvg();
const laceSvg = buildLaceWindowSvg();
const holoSvg = buildHoloSparkleSvg();
const prismSvg = buildHoloPrismSvg();

export const BUILTIN_OVERLAY_PRESETS: Record<
  BuiltinOverlayPresetId,
  BuiltinOverlayPreset
> = {
  polaroid_frame: {
    id: 'polaroid_frame',
    name: '拍立得白邊',
    shortName: '拍立得',
    description: '經典下方寬留白相紙窗框＋俐落黑框線，可任意偏色變彩色相紙框',
    defaultOpacity: 1,
    naturalWidth: W * 2,
    naturalHeight: H * 2,
    svgString: polaroidSvg,
    dataUrl: toSvgDataUrl(polaroidSvg),
  },
  lace_window: {
    id: 'lace_window',
    name: '蕾絲窗框',
    shortName: '蕾絲窗框',
    description: '浪漫日系花瓣雕花蕾絲透明片，保留中央 72%+ 清晰不遮臉',
    defaultOpacity: 1,
    naturalWidth: W * 2,
    naturalHeight: H * 2,
    svgString: laceSvg,
    dataUrl: toSvgDataUrl(laceSvg),
  },
  holo_sparkle: {
    id: 'holo_sparkle',
    name: '星幻閃膜',
    shortName: '閃膜',
    description: '斜向折射光膜＋邊緣少女漫四芒星碎閃，自帶日韓小卡閃膜質感',
    defaultOpacity: 0.92,
    naturalWidth: W * 2,
    naturalHeight: H * 2,
    svgString: holoSvg,
    dataUrl: toSvgDataUrl(holoSvg),
  },
  holo_prism: {
    id: 'holo_prism',
    name: '雷射全息膜',
    shortName: '雷射膜',
    description: '虹彩斜向雷射折射光帶＋邊緣幾何棱鏡閃片，中央通透不遮臉',
    defaultOpacity: 0.9,
    naturalWidth: W * 2,
    naturalHeight: H * 2,
    svgString: prismSvg,
    dataUrl: toSvgDataUrl(prismSvg),
  },
};

export const BUILTIN_OVERLAY_LIST: BuiltinOverlayPreset[] = [
  BUILTIN_OVERLAY_PRESETS.polaroid_frame,
  BUILTIN_OVERLAY_PRESETS.lace_window,
  BUILTIN_OVERLAY_PRESETS.holo_sparkle,
  BUILTIN_OVERLAY_PRESETS.holo_prism,
];

export function isBuiltinOverlayPresetId(
  value: unknown
): value is BuiltinOverlayPresetId {
  return (
    value === 'polaroid_frame' ||
    value === 'lace_window' ||
    value === 'holo_sparkle' ||
    value === 'holo_prism'
  );
}

/** 依內建透明片 ID 建立完整可用之 CustomOverlayState */
export function createBuiltinOverlayState(
  presetId: BuiltinOverlayPresetId,
  overrides?: {
    opacity?: number;
    tintColor?: string | null;
    tintStrength?: number;
    transform?: CustomOverlayState['transform'];
  }
): CustomOverlayState {
  const preset = BUILTIN_OVERLAY_PRESETS[presetId];
  return {
    presetId: preset.id,
    objectUrl: preset.dataUrl,
    fileName: preset.name,
    naturalWidth: preset.naturalWidth,
    naturalHeight: preset.naturalHeight,
    opacity: overrides?.opacity ?? preset.defaultOpacity,
    tintColor: overrides?.tintColor ?? null,
    tintStrength: overrides?.tintStrength ?? 0.78,
    transform: overrides?.transform ?? { ...DEFAULT_OVERLAY_TRANSFORM },
  };
}
