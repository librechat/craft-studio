import {
  buildMangaTokens,
  getHexLuminance,
  mixHex,
  sanitizeHex,
} from '@/lib/mangaVectorStyle';
import type { RibbonBorderConfig, RibbonPatternId } from '@/types/canvas';

/** 絲帶痛卡套預設三層邊框設定（向後相容舊版：無底層大蕾絲＋單層緞帶＋內圈細緞帶） */
export const DEFAULT_RIBBON_BORDER_CONFIG: RibbonBorderConfig = {
  outerLace: false,
  ribbonLayers: 1,
  innerTrim: 'satin',
};

export interface RibbonPatternDefinition {
  id: RibbonPatternId;
  name: string;
  shortName: string;
  description: string;
}

export const RIBBON_PATTERN_LIST: RibbonPatternDefinition[] = [
  {
    id: 'solid',
    name: '素色緞面',
    shortName: '素色',
    description: '經典絲光素面緞帶，百搭任何應援色',
  },
  {
    id: 'gold_edge',
    name: '兩側滾金線',
    shortName: '滾金線',
    description: '緞帶雙側織入細緻香檳金金屬線邊，華麗感倍增',
  },
  {
    id: 'plaid',
    name: '學院格紋',
    shortName: '學院格',
    description: '日系制服／蘇格蘭風交錯格紋與細條紋',
  },
  {
    id: 'gingham',
    name: '棋盤格',
    shortName: '棋盤格',
    description: '甜美復古雙色棋盤／野餐格紋',
  },
  {
    id: 'stripe',
    name: '條紋',
    shortName: '條紋',
    description: '沿緞帶延伸的俐落雙色條紋織帶',
  },
  {
    id: 'sheer_organdy',
    name: '微透雪紡',
    shortName: '微透雪紡',
    description: '半透明歐根紗輕盈薄紗＋細網格與實邊鎖線',
  },
];

export const RIBBON_PATTERN_META: Record<RibbonPatternId, RibbonPatternDefinition> =
  Object.fromEntries(
    RIBBON_PATTERN_LIST.map((def) => [def.id, def])
  ) as Record<RibbonPatternId, RibbonPatternDefinition>;

const VALID_PATTERN_SET = new Set<string>(RIBBON_PATTERN_LIST.map((d) => d.id));

export function normalizeRibbonPattern(
  raw: string | null | undefined
): RibbonPatternId {
  if (raw && VALID_PATTERN_SET.has(raw)) {
    return raw as RibbonPatternId;
  }
  return 'solid';
}

export function normalizeRibbonBorderConfig(
  raw: Partial<RibbonBorderConfig> | null | undefined
): RibbonBorderConfig {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_RIBBON_BORDER_CONFIG };
  }
  const outerLace = Boolean(raw.outerLace);
  const ribbonLayers: 1 | 2 = raw.ribbonLayers === 2 ? 2 : 1;
  const innerTrim =
    raw.innerTrim === 'none' || raw.innerTrim === 'lace' || raw.innerTrim === 'satin'
      ? raw.innerTrim
      : 'satin';
  return { outerLace, ribbonLayers, innerTrim };
}

/** 判斷指定的邊框分區是否支援緞帶花色（大蕾絲與內圈細蕾絲為蕾絲材質，不套用緞帶布紋） */
export function borderSegmentSupportsPattern(
  segmentId: string,
  config?: RibbonBorderConfig | null
): boolean {
  if (segmentId === 'ribbon_outer' || segmentId === 'ribbon_mid') {
    return true;
  }
  if (segmentId === 'ribbon_inner') {
    const resolved = normalizeRibbonBorderConfig(config);
    return resolved.innerTrim === 'satin';
  }
  return false;
}

export interface ResolvedRibbonSurface {
  pattern: RibbonPatternId;
  /** 須置於 SVG 內的 <defs><pattern .../></defs>（素色或滾金線為空字串） */
  defs: string;
  /** 主填色值（Hex 或 url(#unique-pattern-id)） */
  fill: string;
  /** 凹褶／背層填色（供盒褶裙邊呈現層次；花紋款同樣維持花紋） */
  recessedFill: string;
  /** 主層填色不透明度（微透雪紡約 0.62 呈現半透薄紗感，其餘 0.96～0.98） */
  fillOpacity: string;
  /** 凹褶層不透明度 */
  recessedOpacity: string;
  /** 是否為兩側滾金線款（渲染器於緞帶外緣疊加香檳金金屬邊線） */
  hasGoldEdge: boolean;
  /** 滾金線主色（香檳金） */
  goldStroke: string;
  /** 滾金線高光細虛線色 */
  goldHighlight: string;
  /** 是否為微透雪紡／歐根紗款（渲染器加上細鎖邊實線與輕盈陰影） */
  isSheer: boolean;
  /** 陰影層不透明度縮放倍率（微透雪紡陰影更輕柔） */
  shadowFactor: number;
}

function sanitizeScopeId(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_-]/g, '_');
}

/**
 * 依元件唯一識別範圍（scopeId）、底色 Hex 與花色樣式，產生零 ID 碰撞的純向量 SVG 填色與 `<defs>`。
 *
 * 技術保證：
 * - 所有 `<pattern>` 皆採 `patternUnits="userSpaceOnUse"`，確保隨元件旋轉／縮放保持正確花紋方向與密度
 * - 零 `<filter>` / `<foreignObject>`，100% 相容 iOS Safari / LINE WebView 與 Native Canvas 2D 匯出
 */
export function resolveRibbonSurface(
  scopeId: string,
  rawHex: string,
  rawPattern?: RibbonPatternId | null,
  options?: { patternScale?: number }
): ResolvedRibbonSurface {
  const hex = sanitizeHex(rawHex, '#FFFFFF');
  const pattern = normalizeRibbonPattern(rawPattern);
  const tokens = buildMangaTokens(hex, '#FFFFFF');
  const scale = options?.patternScale ?? 1;

  const goldStroke = '#E4BA52';
  const goldHighlight = '#FFF3C4';

  if (pattern === 'solid' || pattern === 'gold_edge') {
    return {
      pattern,
      defs: '',
      fill: tokens.fill,
      recessedFill: tokens.isUncoloredWhite
        ? '#FFFFFF'
        : tokens.isVeryDark
          ? '#0A080D'
          : mixHex(hex, '#1A1420', 0.1),
      fillOpacity: '1',
      recessedOpacity: '1',
      hasGoldEdge: pattern === 'gold_edge',
      goldStroke,
      goldHighlight,
      isSheer: false,
      shadowFactor: 1,
    };
  }

  const lum = getHexLuminance(hex);
  const isVeryLight = lum > 0.72;
  const isDark = lum < 0.2;
  const hexCode = hex.slice(1);
  const safeScope = sanitizeScopeId(scopeId);
  const scaleTag = scale === 1 ? '' : `s${Math.round(scale * 10)}`;
  const patId = `rp-${safeScope}-${pattern}-${hexCode}${scaleTag}`;

  let patternBody = '';

  if (pattern === 'plaid') {
    // 學院格紋（日系制服／蘇格蘭風交錯雙向織帶＋雙細線）
    const size = Number((18 * scale).toFixed(2));
    const bandA = isVeryLight
      ? tokens.isUncoloredWhite
        ? '#B8B0BE'
        : mixHex(hex, '#2A1D36', 0.32)
      : mixHex(hex, '#160E1F', 0.48);
    const bandOpacity = isVeryLight ? '0.46' : isDark ? '0.62' : '0.44';
    const pinColor = isVeryLight ? '#52495A' : '#FFFFFF';
    const pinOpacity = isVeryLight ? '0.52' : '0.78';
    const accentPin = isVeryLight ? '#C9983A' : '#FCE59B';
    const b1 = Number((size * 0.34).toFixed(2));
    const bPos = Number((size * 0.14).toFixed(2));
    const p1 = Number((size * 0.74).toFixed(2));
    const p2 = Number((size * 0.85).toFixed(2));

    patternBody = `
      <pattern id="${patId}" width="${size}" height="${size}" patternUnits="userSpaceOnUse">
        <rect width="${size}" height="${size}" fill="${tokens.fill}"/>
        <rect x="0" y="${bPos}" width="${size}" height="${b1}" fill="${bandA}" fill-opacity="${bandOpacity}"/>
        <rect x="${bPos}" y="0" width="${b1}" height="${size}" fill="${bandA}" fill-opacity="${bandOpacity}"/>
        <line x1="0" y1="${p1}" x2="${size}" y2="${p1}" stroke="${pinColor}" stroke-opacity="${pinOpacity}" stroke-width="${(1.15 * scale).toFixed(2)}"/>
        <line x1="${p1}" y1="0" x2="${p1}" y2="${size}" stroke="${pinColor}" stroke-opacity="${pinOpacity}" stroke-width="${(1.15 * scale).toFixed(2)}"/>
        <line x1="0" y1="${p2}" x2="${size}" y2="${p2}" stroke="${accentPin}" stroke-opacity="0.72" stroke-width="${(0.8 * scale).toFixed(2)}"/>
        <line x1="${p2}" y1="0" x2="${p2}" y2="${size}" stroke="${accentPin}" stroke-opacity="0.72" stroke-width="${(0.8 * scale).toFixed(2)}"/>
      </pattern>
    `;
  } else if (pattern === 'gingham') {
    // 棋盤格（甜美復古野餐格紋：白底＋橫直半透交織＋交叉實色格）
    const size = Number((12 * scale).toFixed(2));
    const half = Number((size * 0.5).toFixed(2));
    const baseBg = tokens.isUncoloredWhite
      ? '#FFFFFF'
      : isDark
        ? mixHex(hex, '#FFFFFF', 0.65)
        : '#FFFFFF';
    const squareFill = tokens.isUncoloredWhite ? '#A79EAE' : tokens.fill;
    const midOpacity = tokens.isUncoloredWhite ? '0.32' : '0.42';

    patternBody = `
      <pattern id="${patId}" width="${size}" height="${size}" patternUnits="userSpaceOnUse">
        <rect width="${size}" height="${size}" fill="${baseBg}"/>
        <rect x="0" y="0" width="${size}" height="${half}" fill="${squareFill}" fill-opacity="${midOpacity}"/>
        <rect x="0" y="0" width="${half}" height="${size}" fill="${squareFill}" fill-opacity="${midOpacity}"/>
        <rect x="0" y="0" width="${half}" height="${half}" fill="${squareFill}" fill-opacity="0.92"/>
      </pattern>
    `;
  } else if (pattern === 'stripe') {
    // 條紋（沿緞帶延伸的俐落雙色粗細條紋織帶）
    const size = Number((10 * scale).toFixed(2));
    const stripeColor = tokens.isUncoloredWhite
      ? '#9A90A2'
      : isVeryLight
        ? mixHex(hex, '#2A1D36', 0.34)
        : '#FFFFFF';
    const stripeOpacity = tokens.isUncoloredWhite ? '0.58' : isVeryLight ? '0.62' : '0.82';
    const thickY = Number((size * 0.22).toFixed(2));
    const thickH = Number((size * 0.32).toFixed(2));
    const thinY = Number((size * 0.72).toFixed(2));

    patternBody = `
      <pattern id="${patId}" width="${size}" height="${size}" patternUnits="userSpaceOnUse">
        <rect width="${size}" height="${size}" fill="${tokens.fill}"/>
        <rect x="0" y="${thickY}" width="${size}" height="${thickH}" fill="${stripeColor}" fill-opacity="${stripeOpacity}"/>
        <line x1="0" y1="${thinY}" x2="${size}" y2="${thinY}" stroke="${stripeColor}" stroke-opacity="${(Number(stripeOpacity) * 0.72).toFixed(2)}" stroke-width="${(0.95 * scale).toFixed(2)}"/>
      </pattern>
    `;
  } else {
    // 微透雪紡／歐根紗（sheer_organdy）：半透緞面底色＋超細斜向紗網交織＋柔和絲光斜紋
    const size = Number((7 * scale).toFixed(2));
    const meshStroke = isVeryLight ? '#B9B0C0' : '#FFFFFF';
    const meshOpacity = isVeryLight ? '0.32' : '0.44';
    const baseOpacity = tokens.isUncoloredWhite ? '0.42' : '0.52';

    patternBody = `
      <pattern id="${patId}" width="${size}" height="${size}" patternUnits="userSpaceOnUse">
        <rect width="${size}" height="${size}" fill="${tokens.fill}" fill-opacity="${baseOpacity}"/>
        <path d="M 0 ${size} L ${size} 0 M ${(-size * 0.5).toFixed(2)} ${(size * 0.5).toFixed(2)} L ${(size * 0.5).toFixed(2)} ${(-size * 0.5).toFixed(2)} M ${(size * 0.5).toFixed(2)} ${(size * 1.5).toFixed(2)} L ${(size * 1.5).toFixed(2)} ${(size * 0.5).toFixed(2)}" stroke="${meshStroke}" stroke-opacity="${meshOpacity}" stroke-width="0.7"/>
        <path d="M 0 0 L ${size} ${size}" stroke="${meshStroke}" stroke-opacity="${(Number(meshOpacity) * 0.55).toFixed(2)}" stroke-width="0.55"/>
      </pattern>
    `;
  }

  const isSheer = pattern === 'sheer_organdy';
  const fillUrl = `url(#${patId})`;

  return {
    pattern,
    defs: `<defs>${patternBody.trim()}</defs>`,
    fill: fillUrl,
    recessedFill: fillUrl,
    fillOpacity: isSheer ? '0.88' : '1',
    recessedOpacity: isSheer ? '0.72' : '1',
    hasGoldEdge: false,
    goldStroke,
    goldHighlight,
    isSheer,
    shadowFactor: isSheer ? 0.45 : 1,
  };
}

/**
 * 產生調色盤「緞帶花色選擇器」用的迷你 SVG 縮圖字串（即時套用目前選中部件顏色）
 */
export function buildRibbonPatternPreviewSvg(
  pattern: RibbonPatternId,
  rawHex: string,
  scopeKey: string = 'ui-preview'
): string {
  const hex = sanitizeHex(rawHex, '#E87996');
  const tokens = buildMangaTokens(hex, '#FFFFFF');
  const surface = resolveRibbonSurface(`${scopeKey}-${pattern}`, hex, pattern, {
    patternScale: 0.9,
  });

  // 模擬微透雪紡背後可見的淡格背景，讓使用者在白底按鈕中一眼看出半透薄紗質感
  const sheerBackdrop = surface.isSheer
    ? `<rect x="2" y="2" width="44" height="24" rx="5" fill="#F4F4F5"/>
       <path d="M 2 14 H 46 M 16 2 V 26 M 32 2 V 26" stroke="#D4D4D8" stroke-width="1" stroke-dasharray="2 2"/>`
    : '';

  const goldRails = surface.hasGoldEdge
    ? `<line x1="4" y1="6.2" x2="44" y2="6.2" stroke="${surface.goldStroke}" stroke-width="2.1" stroke-linecap="round"/>
       <line x1="4" y1="6.2" x2="44" y2="6.2" stroke="${surface.goldHighlight}" stroke-width="0.8" stroke-dasharray="3 2.5" stroke-linecap="round"/>
       <line x1="4" y1="21.8" x2="44" y2="21.8" stroke="${surface.goldStroke}" stroke-width="2.1" stroke-linecap="round"/>
       <line x1="4" y1="21.8" x2="44" y2="21.8" stroke="${surface.goldHighlight}" stroke-width="0.8" stroke-dasharray="3 2.5" stroke-linecap="round"/>`
    : '';

  const sheerSelvedge = surface.isSheer
    ? `<rect x="3.8" y="3.8" width="40.4" height="20.4" rx="3.4" fill="none" stroke="${tokens.fill}" stroke-opacity="0.78" stroke-width="1.1"/>
       <line x1="6" y1="9" x2="42" y2="9" stroke="#FFFFFF" stroke-opacity="0.65" stroke-width="1.5" stroke-linecap="round"/>`
    : '';

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 28" class="h-full w-full">${surface.defs}${sheerBackdrop}<rect x="2" y="2" width="44" height="24" rx="5" fill="${surface.fill}" fill-opacity="${surface.fillOpacity}" stroke="none"/>${goldRails}${sheerSelvedge}<rect x="2" y="2" width="44" height="24" rx="5" fill="none" stroke="${tokens.ink}" stroke-width="1.5"/></svg>`;
}

/**
 * 將標記中分散於各 `<g>` 的 `<defs>...</defs>` 區塊乾淨提升合併為單一根層 `<defs>`，
 * 避免 iOS Safari / LINE WebView 在 SVG → Canvas 匯出時遇到巢狀 defs 相容問題。
 */
export function hoistSvgDefs(markup: string): {
  defsBlock: string;
  body: string;
} {
  const defsContents: string[] = [];
  const body = markup.replace(/<defs>([\s\S]*?)<\/defs>/g, (_match, inner: string) => {
    const trimmed = inner.trim();
    if (trimmed) {
      defsContents.push(trimmed);
    }
    return '';
  });

  return {
    defsBlock: defsContents.length > 0 ? `<defs>\n${defsContents.join('\n')}\n</defs>` : '',
    body,
  };
}
