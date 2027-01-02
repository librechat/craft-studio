import type { CuratedPaletteMood } from '@/data/curatedPalettes';
import type {
  AccessoryGroupId,
  AccessoryTypeId,
  BuiltinOverlayPresetId,
  CarrierId,
  DecorItemInstance,
  RibbonBorderConfig,
  RibbonPatternId,
  TemplateStyleId,
} from '@/types/canvas';
import type { PaletteStyleId } from '@/types/color';
import type { Locale } from './types';

type LocalizedRecord<T> = Record<Locale, T>;

export interface LocalizedLabelPair {
  name: string;
  shortName: string;
}

export interface LocalizedAccessoryEntry extends LocalizedLabelPair {
  dualColor?: { primary: string; accent: string };
}

export interface LocalizedTemplateEntry {
  name: string;
  shortName: string;
  badge: string;
  description: string;
}

export interface LocalizedPatternEntry {
  name: string;
  shortName: string;
  description: string;
}

export interface LocalizedOverlayEntry {
  name: string;
  shortName: string;
  description: string;
}

export interface LocalizedPaletteStyleEntry {
  name: string;
  shortName: string;
  tagline: string;
}

// ============================================================================
// 1. 載體名稱（對應 CarrierId）
// ============================================================================
const CARRIER_NAMES: Record<CarrierId, LocalizedRecord<string>> = {
  b8_toploader: {
    'zh-TW': 'B8 硬卡套',
    ja: 'B8 硬質ケース',
    ko: 'B8 탑로더',
    en: 'B8 Toploader',
  },
};

export function getLocalizedCarrierName(id: CarrierId, locale: Locale): string {
  return CARRIER_NAMES[id]?.[locale] ?? CARRIER_NAMES.b8_toploader[locale];
}

// ============================================================================
// 2. 卡套風格套版（3 套）
// ============================================================================
const TEMPLATE_CATALOG: Record<TemplateStyleId, LocalizedRecord<LocalizedTemplateEntry>> = {
  ribbon_ita: {
    'zh-TW': {
      name: '絲帶痛卡套風',
      shortName: '絲帶痛卡套',
      badge: '風格 A',
      description:
        '三層可組合緞帶／蕾絲裙邊（大蕾絲底層、單／雙層緞帶裙邊、細緞帶或細蕾絲內框）與 6 款花色紋理。',
    },
    ja: {
      name: 'フリルリボン風',
      shortName: 'フリルリボン',
      badge: 'Style A',
      description:
        '3層カスタム枠（土台レース・1〜2重フリルリボン・内枠細リボン/レース）＋6種リボン柄対応。',
    },
    ko: {
      name: '프릴 리본 탑꾸',
      shortName: '리본 탑꾸',
      badge: 'Style A',
      description:
        '3단 조합 리본·레이스 테두리(바깥 레이스·1~2단 프릴·안쪽 마감)와 6종 리본 패턴 지원.',
    },
    en: {
      name: 'Ruffle Ribbon Deco',
      shortName: 'Ribbon Deco',
      badge: 'Style A',
      description:
        'Customizable 3-layer ribbon & lace frame (outer lace, 1–2 layer pleated ribbon, inner trim) with 6 fabric patterns.',
    },
  },
  cream_glue: {
    'zh-TW': {
      name: '奶油膠浮雕風',
      shortName: '奶油膠浮雕',
      badge: '風格 B',
      description: '四周波浪荷葉擠花邊框（支援單色／雙色交錯）搭配黃金三角大配件。',
    },
    ja: {
      name: 'ホイップデコ風',
      shortName: 'ホイップデコ',
      badge: 'Style B',
      description: 'フリル口金の波型ホイップ枠（単色／2色交互）＋大きめパーツ配置。',
    },
    ko: {
      name: '데코덴 크림 탑꾸',
      shortName: '데코덴 크림',
      badge: 'Style B',
      description: '프릴 깍지 웨이브 크림 테두리(단색·투톤)와 포인트 파츠 조합.',
    },
    en: {
      name: 'Decoden Cream',
      shortName: 'Decoden',
      badge: 'Style B',
      description: 'Ruffle-piped cream frame (single or two-tone) with statement charms.',
    },
  },
  korean_guka: {
    'zh-TW': {
      name: '韓系貼紙咕卡風',
      shortName: '韓系貼紙咕卡',
      badge: '風格 B',
      description: '細鑽金屬邊框飾條與亮片，搭配對角線貼紙與字母貼清爽留白構圖。',
    },
    ja: {
      name: '韓国風シールデコ',
      shortName: '韓国風シール',
      badge: 'Style B',
      description: 'ラインストーン枠＋対角線シール＆英字タグの抜け感レイアウト。',
    },
    ko: {
      name: '키치 스티커 탑꾸',
      shortName: '스티커 탑꾸',
      badge: 'Style B',
      description: '슬림 큐빅 테두리와 대각선 스티커·레터링 태그의 깔끔한 여백 구도.',
    },
    en: {
      name: 'Korean Sticker Deco',
      shortName: 'Sticker Deco',
      badge: 'Style B',
      description: 'Polco-style slim rhinestone frame with airy diagonal stickers & word tags.',
    },
  },
};

export function getLocalizedTemplate(
  id: TemplateStyleId,
  locale: Locale
): LocalizedTemplateEntry {
  return TEMPLATE_CATALOG[id][locale];
}

// ============================================================================
// 3. 緞帶花色／紋理（6 款）
// ============================================================================
const RIBBON_PATTERN_CATALOG: Record<
  RibbonPatternId,
  LocalizedRecord<LocalizedPatternEntry>
> = {
  solid: {
    'zh-TW': { name: '素色緞面', shortName: '素色', description: '經典柔和絲光素面緞帶' },
    ja: { name: '無地サテン', shortName: '無地', description: '定番の艶やか無地サテンリボン' },
    ko: { name: '무지 새틴', shortName: '무지', description: '클래식한 광택 단색 새틴 리본' },
    en: { name: 'Solid Satin', shortName: 'Solid', description: 'Classic smooth satin ribbon' },
  },
  gold_edge: {
    'zh-TW': { name: '兩側滾金線', shortName: '滾金線', description: '緞帶雙側鑲香檳金織邊' },
    ja: { name: 'ゴールドエッジ', shortName: '金ライン', description: '両端にシャンパンゴールドの縁取り' },
    ko: { name: '골드 라인', shortName: '골드선', description: '양쪽 가장자리 샴페인 골드 라인' },
    en: { name: 'Gold Edge', shortName: 'Gold', description: 'Metallic champagne gold edge trim' },
  },
  plaid: {
    'zh-TW': { name: '學院格紋', shortName: '學院格', description: '經典英倫／日系制服交錯蘇格蘭格紋' },
    ja: { name: 'タータンチェック', shortName: 'タータン', description: '制服風のトラッドなタータンチェック' },
    ko: { name: '타탄 체크', shortName: '타탄', description: '스쿨룩 감성의 클래식 타탄 체크' },
    en: { name: 'Tartan Plaid', shortName: 'Plaid', description: 'Classic preppy school-uniform tartan' },
  },
  gingham: {
    'zh-TW': { name: '棋盤格', shortName: '棋盤格', description: '雙色交錯可愛格紋／野餐格' },
    ja: { name: 'ギンガムチェック', shortName: 'ギンガム', description: '可愛い2色交差のギンガムチェック' },
    ko: { name: '깅엄 체크', shortName: '깅엄', description: '귀여운 투톤 깅엄 체커보드 패턴' },
    en: { name: 'Gingham', shortName: 'Gingham', description: 'Cute two-tone gingham checkerboard' },
  },
  stripe: {
    'zh-TW': { name: '條紋', shortName: '條紋', description: '俐落雙色條紋緞帶（經典制服／應援風）' },
    ja: { name: 'ストライプ', shortName: 'ストライプ', description: 'すっきりした2色ストライプリボン' },
    ko: { name: '스트라이프', shortName: '줄무늬', description: '깔끔한 투톤 스트라이프 리본' },
    en: { name: 'Striped', shortName: 'Stripe', description: 'Crisp two-tone varsity stripe ribbon' },
  },
  polka_dot: {
    'zh-TW': { name: '水玉圓點', shortName: '水玉', description: '可愛復古交錯圓點水玉印花材質' },
    ja: { name: '水玉ドット', shortName: '水玉', description: '可愛いクラシカルな水玉ドット柄' },
    ko: { name: '도트 무늬', shortName: '도트', description: '귀여운 클래식 물방울 도트 패턴' },
    en: { name: 'Polka Dot', shortName: 'Dots', description: 'Classic playful white polka-dot pattern' },
  },
  sheer_organdy: {
    'zh-TW': { name: '微透雪紡', shortName: '雪紡', description: '輕盈半透歐根紗／雪紡材質（隱約透出底色）' },
    ja: { name: 'シアーオーガンジー', shortName: 'シアー', description: '下地がふんわり透ける軽やかオーガンジー' },
    ko: { name: '시스루 오간자', shortName: '오간자', description: '은은하게 비치는 가벼운 시스루 오간자' },
    en: { name: 'Sheer Organza', shortName: 'Sheer', description: 'Translucent airy organza ribbon' },
  },
  custom_texture: {
    'zh-TW': { name: '自訂材質', shortName: '自訂', description: '上傳本機布料或花紋圖片自由鋪排' },
    ja: { name: 'カスタム柄', shortName: 'カスタム', description: '手元の生地や柄画像を読み込んで適用' },
    ko: { name: '커스텀 원단', shortName: '커스텀', description: '내 원단·패턴 이미지를 올려 자유롭게 적용' },
    en: { name: 'Custom Texture', shortName: 'Custom', description: 'Upload your own fabric or pattern image' },
  },
};

export function getLocalizedRibbonPattern(
  id: RibbonPatternId,
  locale: Locale
): LocalizedPatternEntry {
  return RIBBON_PATTERN_CATALOG[id][locale];
}

// ============================================================================
// 4. 內建透明片（3 款）
// ============================================================================
const OVERLAY_PRESET_CATALOG: Record<
  BuiltinOverlayPresetId,
  LocalizedRecord<LocalizedOverlayEntry>
> = {
  polaroid_frame: {
    'zh-TW': {
      name: '拍立得白邊',
      shortName: '拍立得',
      description: '經典下厚相框與角落小愛心',
    },
    ja: {
      name: 'チェキ風白枠',
      shortName: 'チェキ枠',
      description: '定番の下広フレーム＋角のミニハート',
    },
    ko: {
      name: '폴라로이드 프레임',
      shortName: '폴라로이드',
      description: '클래식 화이트 프레임과 하단 미니 하트',
    },
    en: {
      name: 'Polaroid Frame',
      shortName: 'Polaroid',
      description: 'Classic instant-photo white frame with mini heart',
    },
  },
  lace_window: {
    'zh-TW': {
      name: '蕾絲窗框',
      shortName: '蕾絲窗框',
      description: '日系精緻花邊拱門與星點窗框',
    },
    ja: {
      name: 'レースアーチ枠',
      shortName: 'レース枠',
      description: '繊細なアーチ型レース＆きらめき星フレーム',
    },
    ko: {
      name: '레이스 프레임',
      shortName: '레이스',
      description: '우아한 레이스 아치와 별빛 프레임',
    },
    en: {
      name: 'Lace Window',
      shortName: 'Lace',
      description: 'Delicate arched lace border with starlight dots',
    },
  },
  holo_sparkle: {
    'zh-TW': {
      name: '星幻閃膜',
      shortName: '星幻閃膜',
      description: '細緻十字星芒與斜向光束閃膜',
    },
    ja: {
      name: 'ホログラムシート',
      shortName: 'ホログラム',
      description: '繊細なキラキラ星＆斜めオーロラ光沢',
    },
    ko: {
      name: '별빛 홀로그램',
      shortName: '홀로그램',
      description: '영롱한 별빛 반짝이와 사선 광택 필름',
    },
    en: {
      name: 'Holo Sparkle',
      shortName: 'Holo',
      description: 'Starlight holographic shimmer & diagonal sheen',
    },
  },
  holo_prism: {
    'zh-TW': {
      name: '雷射全息膜',
      shortName: '雷射膜',
      description: '斜向霓虹稜鏡光束與細緻十字高光',
    },
    ja: {
      name: 'プリズムシート',
      shortName: 'プリズム',
      description: '虹色の斜めプリズム＆細かなホロ反射',
    },
    ko: {
      name: '레이저 프리즘',
      shortName: '프리즘',
      description: '사선 레인보우 프리즘 광택과 미세 반짝이',
    },
    en: {
      name: 'Holo Prism',
      shortName: 'Prism',
      description: 'Diagonal rainbow prism beam with fine glints',
    },
  },
};

export function getLocalizedOverlayPreset(
  id: BuiltinOverlayPresetId,
  locale: Locale
): LocalizedOverlayEntry {
  return OVERLAY_PRESET_CATALOG[id][locale];
}

// ============================================================================
// 5. 配件庫 7 大分類
// ============================================================================
const ACCESSORY_GROUP_CATALOG: Record<
  AccessoryGroupId,
  LocalizedRecord<{ label: string; shortLabel: string }>
> = {
  path_brushes: {
    'zh-TW': { label: '拉弧筆刷', shortLabel: '拉弧筆刷' },
    ja: { label: 'カーブブラシ', shortLabel: 'ブラシ' },
    ko: { label: '커브 브러시', shortLabel: '브러시' },
    en: { label: 'Curve Brushes', shortLabel: 'Brushes' },
  },
  scatter_stamps: {
    'zh-TW': { label: '散點印章', shortLabel: '散點印章' },
    ja: { label: 'スタンプ配置', shortLabel: 'スタンプ' },
    ko: { label: '스탬프 배치', shortLabel: '스탬프' },
    en: { label: 'Scatter Stamps', shortLabel: 'Stamps' },
  },
  ribbons_chains: {
    'zh-TW': { label: '蝴蝶結與緞帶', shortLabel: '蝴蝶結' },
    ja: { label: 'リボン・パーツ', shortLabel: 'リボン' },
    ko: { label: '리본 & 장식', shortLabel: '리본' },
    en: { label: 'Bows & Ribbons', shortLabel: 'Bows' },
  },
  wings_headwear: {
    'zh-TW': { label: '翅膀與頭飾', shortLabel: '翅膀頭飾' },
    ja: { label: '羽・けもみみ・角', shortLabel: '羽・耳' },
    ko: { label: '날개 & 동물귀', shortLabel: '날개·귀' },
    en: { label: 'Wings & Ears', shortLabel: 'Wings' },
  },
  fruits_sweets: {
    'zh-TW': { label: '水果與甜點', shortLabel: '水果甜點' },
    ja: { label: 'フルーツ・スイーツ', shortLabel: 'スイーツ' },
    ko: { label: '과일 & 디저트', shortLabel: '디저트' },
    en: { label: 'Fruits & Sweets', shortLabel: 'Sweets' },
  },
  charms_metals: {
    'zh-TW': { label: '吊飾與珠寶', shortLabel: '吊飾珠寶' },
    ja: { label: 'チャーム・ビジュー', shortLabel: 'チャーム' },
    ko: { label: '참 & 주얼리', shortLabel: '참·주얼' },
    en: { label: 'Charms & Jewels', shortLabel: 'Charms' },
  },
  stickers_deco: {
    'zh-TW': { label: '應援文字', shortLabel: '文字' },
    ja: { label: '推し文字シール', shortLabel: '文字' },
    ko: { label: '레터링 스티커', shortLabel: '레터링' },
    en: { label: 'Text & Word Tags', shortLabel: 'Text' },
  },
};

export const LOCALIZED_ACCESSORY_GROUP_IDS = Object.keys(
  ACCESSORY_GROUP_CATALOG
) as AccessoryGroupId[];

export function getLocalizedAccessoryGroup(
  id: AccessoryGroupId,
  locale: Locale
): { label: string; shortLabel: string } {
  return ACCESSORY_GROUP_CATALOG[id][locale];
}

// ============================================================================
// 6. 全部 53 款配件名稱、短標與雙色通道名稱
// ============================================================================
const DUAL_BOW_LABELS: LocalizedRecord<{ primary: string; accent: string }> = {
  'zh-TW': { primary: '外層主色', accent: '內層輔色' },
  ja: { primary: '外側メイン', accent: '内側サブ' },
  ko: { primary: '바깥 리본', accent: '안쪽 리본' },
  en: { primary: 'Outer', accent: 'Inner' },
};

const DUAL_BROOCH_LABELS: LocalizedRecord<{ primary: string; accent: string }> = {
  'zh-TW': { primary: '寶石主色', accent: '花盤金屬框' },
  ja: { primary: 'ビジュー色', accent: '台座メタル' },
  ko: { primary: '보석 색상', accent: '금속 프레임' },
  en: { primary: 'Gem', accent: 'Frame' },
};

const DUAL_CROWN_LABELS: LocalizedRecord<{ primary: string; accent: string }> = {
  'zh-TW': { primary: '皇冠主體', accent: '鑲嵌寶石' },
  ja: { primary: '王冠本体', accent: '宝石色' },
  ko: { primary: '왕관 본체', accent: '장식 보석' },
  en: { primary: 'Crown', accent: 'Jewel' },
};

const ACCESSORY_CATALOG: Record<
  AccessoryTypeId,
  LocalizedRecord<LocalizedLabelPair>
> = {
  brush_pearl_chain: {
    'zh-TW': { name: '拉弧珍珠鍊', shortName: '珍珠鍊' },
    ja: { name: 'カーブパールチェーン', shortName: 'パール' },
    ko: { name: '커브 진주 체인', shortName: '진주줄' },
    en: { name: 'Curved Pearl Chain', shortName: 'Pearls' },
  },
  brush_metal_chain: {
    'zh-TW': { name: '拉弧金屬鍊', shortName: '金屬鍊' },
    ja: { name: 'カーブメタルチェーン', shortName: 'チェーン' },
    ko: { name: '커브 메탈 체인', shortName: '메탈줄' },
    en: { name: 'Curved Metal Chain', shortName: 'Chain' },
  },
  brush_lace_trim: {
    'zh-TW': { name: '單邊蕾絲條', shortName: '單邊蕾絲' },
    ja: { name: '片山レース', shortName: '片山レース' },
    ko: { name: '한쪽 레이스', shortName: '단면레이스' },
    en: { name: 'Single-Edge Lace', shortName: '1-Side Lace' },
  },
  brush_lace_double: {
    'zh-TW': { name: '雙邊蕾絲條', shortName: '雙邊蕾絲' },
    ja: { name: '両山レース', shortName: '両山レース' },
    ko: { name: '양쪽 레이스', shortName: '양면레이스' },
    en: { name: 'Double-Edge Lace', shortName: '2-Side Lace' },
  },
  brush_ribbon_pleat: {
    'zh-TW': { name: '拉弧褶皺帶', shortName: '褶皺帶' },
    ja: { name: 'カーブフリルリボン', shortName: 'フリル' },
    ko: { name: '커브 프릴 리본', shortName: '프릴띠' },
    en: { name: 'Curved Pleated Ribbon', shortName: 'Pleated' },
  },
  brush_ribbon_flat: {
    'zh-TW': { name: '拉弧平緞帶', shortName: '平緞帶' },
    ja: { name: 'カーブサテンリボン', shortName: 'サテン' },
    ko: { name: '커브 사틴 리본', shortName: '리본띠' },
    en: { name: 'Curved Flat Ribbon', shortName: 'Ribbon' },
  },
  bow: {
    'zh-TW': { name: '雙層有尾蝴蝶結', shortName: '有尾結' },
    ja: { name: 'タレ付き2重リボン', shortName: '大リボン' },
    ko: { name: '2단 더블 리본', shortName: '2단리본' },
    en: { name: 'Double Ribbon Bow', shortName: 'Big Bow' },
  },
  bow_tie: {
    'zh-TW': { name: '無尾領結', shortName: '領結' },
    ja: { name: 'タレなしリボン', shortName: 'リボン' },
    ko: { name: '보타이 리본', shortName: '보타이' },
    en: { name: 'Bow Tie', shortName: 'Bow Tie' },
  },
  ribbon_lace_up: {
    'zh-TW': { name: 'X形細帶', shortName: 'X形細帶' },
    ja: { name: '編み上げリボン', shortName: '編み上げ' },
    ko: { name: '레이스업 리본', shortName: '레이스업' },
    en: { name: 'Lace-Up Ribbon', shortName: 'Lace-Up' },
  },
  ribbon_lace_corner: {
    'zh-TW': { name: '三角蕾絲角飾', shortName: '角蕾絲' },
    ja: { name: '三角コーナーレース', shortName: '角レース' },
    ko: { name: '삼각 코너 레이스', shortName: '코너장식' },
    en: { name: 'Corner Lace', shortName: 'Corner' },
  },
  ribbon_rose: {
    'zh-TW': { name: '緞帶折玫瑰', shortName: '緞帶花' },
    ja: { name: '巻きバラリボン', shortName: '巻きバラ' },
    ko: { name: '리본 장미', shortName: '리본장미' },
    en: { name: 'Ribbon Rose', shortName: 'Rosette' },
  },
  pearl_corner: {
    'zh-TW': { name: '珍珠轉角鏈（舊版）', shortName: '轉角鏈' },
    ja: { name: '角パールチェーン（旧）', shortName: '角パール' },
    ko: { name: '코너 진주 체인(구)', shortName: '코너진주' },
    en: { name: 'Corner Pearl (Legacy)', shortName: 'Pearl Trim' },
  },
  pearl_dot: {
    'zh-TW': { name: '珍珠', shortName: '珍珠' },
    ja: { name: '半円パール', shortName: 'パール' },
    ko: { name: '반진주', shortName: '진주' },
    en: { name: 'Flatback Pearl', shortName: 'Pearl' },
  },
  rhinestone_gem: {
    'zh-TW': { name: '水鑽', shortName: '水鑽' },
    ja: { name: 'ラインストーン', shortName: 'ストーン' },
    ko: { name: '큐빅 스톤', shortName: '큐빅' },
    en: { name: 'Rhinestone', shortName: 'Gem' },
  },
  bijou_brooch: {
    'zh-TW': { name: '寶石花盤扣', shortName: '寶石扣' },
    ja: { name: 'センターパーツ', shortName: 'ビジュー' },
    ko: { name: '보석 센터 파츠', shortName: '센터파츠' },
    en: { name: 'Center Gem', shortName: 'Cameo' },
  },
  cream_heart: {
    'zh-TW': { name: '立體愛心', shortName: '立體心' },
    ja: { name: 'ぷっくりハート', shortName: 'ハート' },
    ko: { name: '입체 하트', shortName: '하트' },
    en: { name: 'Puffy Heart', shortName: 'Heart' },
  },
  cream_star: {
    'zh-TW': { name: '立體星星', shortName: '立體星' },
    ja: { name: 'ぷっくり星', shortName: '星' },
    ko: { name: '입체 별', shortName: '별' },
    en: { name: 'Puffy Star', shortName: 'Star' },
  },
  cream_crown: {
    'zh-TW': { name: '閃亮皇冠', shortName: '皇冠' },
    ja: { name: 'ミニ王冠', shortName: '王冠' },
    ko: { name: '미니 왕관', shortName: '왕관' },
    en: { name: 'Sparkle Crown', shortName: 'Crown' },
  },
  wing_angel: {
    'zh-TW': { name: '天使翅膀', shortName: '天使翅' },
    ja: { name: '天使の羽', shortName: '天使羽' },
    ko: { name: '천사 날개', shortName: '천사날개' },
    en: { name: 'Angel Wing', shortName: 'Angel' },
  },
  wing_devil: {
    'zh-TW': { name: '惡魔翅膀', shortName: '惡魔翅' },
    ja: { name: '悪魔の羽', shortName: '悪魔羽' },
    ko: { name: '악마 날개', shortName: '악마날개' },
    en: { name: 'Devil Wing', shortName: 'Devil' },
  },
  headwear_cat_ears: {
    'zh-TW': { name: '貓耳頭飾', shortName: '貓耳' },
    ja: { name: '猫耳', shortName: '猫耳' },
    ko: { name: '고양이 귀', shortName: '고양이귀' },
    en: { name: 'Cat Ears', shortName: 'Cat Ears' },
  },
  headwear_bunny_ears: {
    'zh-TW': { name: '兔耳頭飾', shortName: '兔耳' },
    ja: { name: 'うさ耳', shortName: 'うさ耳' },
    ko: { name: '토끼 귀', shortName: '토끼귀' },
    en: { name: 'Bunny Ears', shortName: 'Bunny' },
  },
  headwear_dog_ears: {
    'zh-TW': { name: '狗耳頭飾', shortName: '狗耳' },
    ja: { name: 'たれ耳（いぬ）', shortName: '犬耳' },
    ko: { name: '강아지 귀', shortName: '강아지귀' },
    en: { name: 'Puppy Ears', shortName: 'Puppy' },
  },
  headwear_fox_ears: {
    'zh-TW': { name: '狐狸耳頭飾', shortName: '狐狸耳' },
    ja: { name: 'きつね耳', shortName: '狐耳' },
    ko: { name: '여우 귀', shortName: '여우귀' },
    en: { name: 'Fox Ears', shortName: 'Fox Ears' },
  },
  headwear_angel_halo: {
    'zh-TW': { name: '天使光圈', shortName: '天使環' },
    ja: { name: '天使の輪', shortName: '天使の輪' },
    ko: { name: '천사 링', shortName: '천사링' },
    en: { name: 'Angel Halo', shortName: 'Halo' },
  },
  headwear_devil_horns: {
    'zh-TW': { name: '惡魔角', shortName: '惡魔角' },
    ja: { name: 'デビル角', shortName: '悪魔角' },
    ko: { name: '악마 뿔', shortName: '악마뿔' },
    en: { name: 'Devil Horns', shortName: 'Horns' },
  },
  fruit_strawberry: {
    'zh-TW': { name: '草莓', shortName: '草莓' },
    ja: { name: 'いちご', shortName: 'いちご' },
    ko: { name: '딸기', shortName: '딸기' },
    en: { name: 'Strawberry', shortName: 'Berry' },
  },
  fruit_cherry: {
    'zh-TW': { name: '櫻桃', shortName: '櫻桃' },
    ja: { name: 'さくらんぼ', shortName: 'チェリー' },
    ko: { name: '체리', shortName: '체리' },
    en: { name: 'Cherry', shortName: 'Cherry' },
  },
  fruit_lemon: {
    'zh-TW': { name: '檸檬片', shortName: '檸檬' },
    ja: { name: 'レモンスライス', shortName: 'レモン' },
    ko: { name: '레몬 슬라이스', shortName: '레몬' },
    en: { name: 'Lemon Slice', shortName: 'Lemon' },
  },
  sweet_gummy_bear: {
    'zh-TW': { name: '軟糖小熊', shortName: '軟糖熊' },
    ja: { name: 'くまグミ', shortName: 'くまグミ' },
    ko: { name: '곰돌이 젤리', shortName: '곰젤리' },
    en: { name: 'Gummy Bear', shortName: 'Gummy' },
  },
  sweet_candy: {
    'zh-TW': { name: '糖果', shortName: '糖果' },
    ja: { name: 'キャンディ', shortName: 'キャンディ' },
    ko: { name: '캔디', shortName: '캔디' },
    en: { name: 'Wrapped Candy', shortName: 'Candy' },
  },
  sweet_lollipop: {
    'zh-TW': { name: '棒棒糖', shortName: '棒棒糖' },
    ja: { name: 'ペロペロキャンディ', shortName: 'ロリポップ' },
    ko: { name: '롤리팝', shortName: '롤리팝' },
    en: { name: 'Lollipop', shortName: 'Lollipop' },
  },
  sweet_macaron: {
    'zh-TW': { name: '馬卡龍', shortName: '馬卡龍' },
    ja: { name: 'マカロン', shortName: 'マカロン' },
    ko: { name: '마카롱', shortName: '마카롱' },
    en: { name: 'Macaron', shortName: 'Macaron' },
  },
  flower_daisy: {
    'zh-TW': { name: '小花', shortName: '小花' },
    ja: { name: 'お花', shortName: '小花' },
    ko: { name: '데이지 꽃', shortName: '데이지' },
    en: { name: 'Daisy Flower', shortName: 'Daisy' },
  },
  flower_rose: {
    'zh-TW': { name: '玫瑰花', shortName: '玫瑰' },
    ja: { name: 'ローズ', shortName: 'バラ' },
    ko: { name: '장미꽃', shortName: '장미' },
    en: { name: 'Rose', shortName: 'Rose' },
  },
  shell_scallop: {
    'zh-TW': { name: '扇貝', shortName: '扇貝' },
    ja: { name: 'シェルパーツ', shortName: '貝殻' },
    ko: { name: '조개껍데기', shortName: '조개' },
    en: { name: 'Scallop Shell', shortName: 'Shell' },
  },
  shell_conch: {
    'zh-TW': { name: '海螺', shortName: '海螺' },
    ja: { name: '巻貝', shortName: '巻貝' },
    ko: { name: '소라 껍데기', shortName: '소라' },
    en: { name: 'Conch Shell', shortName: 'Conch' },
  },
  clear_bubble: {
    'zh-TW': { name: '透明泡泡', shortName: '泡泡' },
    ja: { name: 'シャボン玉', shortName: 'シャボン' },
    ko: { name: '투명 버블', shortName: '버블' },
    en: { name: 'Clear Bubble', shortName: 'Bubble' },
  },
  clear_bubble_single: {
    'zh-TW': { name: '單顆泡泡', shortName: '圓泡泡' },
    ja: { name: '丸シャボン玉', shortName: '丸シャボン' },
    ko: { name: '원형 버블', shortName: '둥근방울' },
    en: { name: 'Single Bubble', shortName: 'Dot Bubble' },
  },
  clear_ice_cube: {
    'zh-TW': { name: '透明冰塊', shortName: '冰塊' },
    ja: { name: 'アイスキューブ', shortName: '氷' },
    ko: { name: '투명 얼음', shortName: '얼음' },
    en: { name: 'Ice Cube', shortName: 'Ice' },
  },
  clear_water_drop: {
    'zh-TW': { name: '透明水滴', shortName: '水滴' },
    ja: { name: 'クリアしずく', shortName: 'しずく' },
    ko: { name: '투명 물방울', shortName: '물방울' },
    en: { name: 'Water Drop', shortName: 'Drop' },
  },
  charm_cross: {
    'zh-TW': { name: '哥德十字架', shortName: '十字架' },
    ja: { name: 'ゴシッククロス', shortName: '十字架' },
    ko: { name: '고딕 십자가', shortName: '십자가' },
    en: { name: 'Gothic Cross', shortName: 'Cross' },
  },
  charm_heart_lock: {
    'zh-TW': { name: '愛心鎖頭', shortName: '愛心鎖' },
    ja: { name: 'ハート南京錠', shortName: 'ハート錠' },
    ko: { name: '하트 자물쇠', shortName: '자물쇠' },
    en: { name: 'Heart Padlock', shortName: 'Lock' },
  },
  charm_safety_pin: {
    'zh-TW': { name: '金屬別針', shortName: '別針' },
    ja: { name: '安全ピン', shortName: '安全ピン' },
    ko: { name: '옷핀 참', shortName: '옷핀' },
    en: { name: 'Safety Pin', shortName: 'Pin' },
  },
  charm_button: {
    'zh-TW': { name: '可愛鈕扣', shortName: '鈕扣' },
    ja: { name: 'ミニボタン', shortName: 'ボタン' },
    ko: { name: '미니 단추', shortName: '단추' },
    en: { name: 'Mini Button', shortName: 'Button' },
  },
  sticker_sparkle: {
    'zh-TW': { name: '星芒貼紙', shortName: '星芒' },
    ja: { name: 'キラキラシール', shortName: 'キラキラ' },
    ko: { name: '반짝이 스티커', shortName: '반짝이' },
    en: { name: 'Sparkle Sticker', shortName: 'Sparkle' },
  },
  sticker_butterfly: {
    'zh-TW': { name: '精緻蝴蝶', shortName: '蝴蝶' },
    ja: { name: 'バタフライ', shortName: '蝶々' },
    ko: { name: '나비 스티커', shortName: '나비' },
    en: { name: 'Butterfly', shortName: 'Butterfly' },
  },
  sticker_letter_tag: {
    'zh-TW': { name: '應援短字標', shortName: '短字標' },
    ja: { name: '推し文字タグ', shortName: '文字タグ' },
    ko: { name: '레터링 태그', shortName: '태그' },
    en: { name: 'Word Tag', shortName: 'Tag' },
  },
  sticker_doodle_heart: {
    'zh-TW': { name: '塗鴉愛心', shortName: '塗鴉心' },
    ja: { name: '手描きハート', shortName: '手描き♡' },
    ko: { name: '낙서 하트', shortName: '낙서하트' },
    en: { name: 'Doodle Heart', shortName: 'Doodle' },
  },
  sticker_music_single: {
    'zh-TW': { name: '單八分音符', shortName: '單音符' },
    ja: { name: '8分音符（♪）', shortName: '音符♪' },
    ko: { name: '8분음표 (♪)', shortName: '음표♪' },
    en: { name: 'Single Eighth Note', shortName: 'Note ♪' },
  },
  sticker_music_note: {
    'zh-TW': { name: '雙八分音符', shortName: '雙音符' },
    ja: { name: '連8分音符（♫）', shortName: '音符♫' },
    ko: { name: '연결 음표 (♫)', shortName: '음표♫' },
    en: { name: 'Double Eighth Note', shortName: 'Notes ♫' },
  },
  sticker_washi_tape: {
    'zh-TW': { name: '紙膠帶', shortName: '紙膠帶' },
    ja: { name: 'マスキングテープ', shortName: 'マステ' },
    ko: { name: '마스킹 테이프', shortName: '마테' },
    en: { name: 'Washi Tape', shortName: 'Washi' },
  },
  sticker_word_cute: {
    'zh-TW': { name: '短字貼 CUTE', shortName: 'CUTE貼' },
    ja: { name: '文字シール CUTE', shortName: 'CUTE' },
    ko: { name: '레터링 CUTE', shortName: 'CUTE' },
    en: { name: 'CUTE Sticker', shortName: 'CUTE' },
  },
  sticker_word_angel: {
    'zh-TW': { name: '短字貼 ANGEL', shortName: 'ANGEL貼' },
    ja: { name: '文字シール ANGEL', shortName: 'ANGEL' },
    ko: { name: '레터링 ANGEL', shortName: 'ANGEL' },
    en: { name: 'ANGEL Sticker', shortName: 'ANGEL' },
  },
  sticker_custom_text: {
    'zh-TW': { name: '自訂文字貼紙', shortName: '自訂字' },
    ja: { name: 'カスタム文字シール', shortName: '文字入力' },
    ko: { name: '커스텀 레터링', shortName: '글자입력' },
    en: { name: 'Custom Text', shortName: 'Text' },
  },
  custom_image: {
    'zh-TW': { name: '自定義配件', shortName: '自訂圖' },
    ja: { name: 'カスタムパーツ', shortName: 'カスタム' },
    ko: { name: '커스텀 파츠', shortName: '커스텀' },
    en: { name: 'Custom Charm', shortName: 'Custom' },
  },
};

export const LOCALIZED_ACCESSORY_IDS = Object.keys(
  ACCESSORY_CATALOG
) as AccessoryTypeId[];

const DUAL_TEXT_LABELS: LocalizedRecord<{ primary: string; accent: string }> = {
  'zh-TW': { primary: '字色', accent: '描邊色' },
  ja: { primary: '文字色', accent: 'ふち色' },
  ko: { primary: '글자색', accent: '테두리' },
  en: { primary: 'Text', accent: 'Outline' },
};

export function getLocalizedAccessory(
  typeId: AccessoryTypeId,
  locale: Locale
): LocalizedAccessoryEntry {
  const base = ACCESSORY_CATALOG[typeId]?.[locale] ?? {
    name: String(typeId),
    shortName: String(typeId),
  };
  if (typeId === 'bow') {
    return { ...base, dualColor: DUAL_BOW_LABELS[locale] };
  }
  if (typeId === 'bijou_brooch') {
    return { ...base, dualColor: DUAL_BROOCH_LABELS[locale] };
  }
  if (typeId === 'cream_crown') {
    return { ...base, dualColor: DUAL_CROWN_LABELS[locale] };
  }
  if (typeId === 'sticker_custom_text') {
    return { ...base, dualColor: DUAL_TEXT_LABELS[locale] };
  }
  return base;
}

/** 依語系格式化畫板上單一配件實例的顯示名稱（保留 #1 / #2 編號與自訂上傳檔名） */
export function getLocalizedDecorItemLabel(
  item: DecorItemInstance,
  locale: Locale
): string {
  if (item.typeId === 'custom_image') {
    return item.label;
  }
  const suffixMatch = item.label.match(/\s*(#\d+)$/);
  const suffix = suffixMatch ? ` ${suffixMatch[1]}` : '';
  return `${getLocalizedAccessory(item.typeId, locale).name}${suffix}`;
}

// ============================================================================
// 7. 固定底層邊框分區名稱
// ============================================================================
export function getLocalizedBorderSegmentLabel(
  segmentId: string,
  locale: Locale,
  ribbonConfig?: RibbonBorderConfig
): string {
  const isFabric = ribbonConfig?.ribbonLayers === 'fabric';
  const isDual = (ribbonConfig?.ribbonLayers ?? 1) === 2;
  const isInnerLace = ribbonConfig?.innerTrim === 'lace';

  const map: Record<string, LocalizedRecord<string>> = {
    ribbon_lace_skirt: {
      'zh-TW': '底層大蕾絲裙邊',
      ja: '土台ワイドレース',
      ko: '바깥 와이드 레이스 프릴',
      en: 'Outer Lace Ruffle',
    },
    ribbon_outer: isFabric
      ? {
          'zh-TW': '平布套邊框',
          ja: '布カバー枠',
          ko: '패브릭 프레임',
          en: 'Flat Fabric Frame',
        }
      : isDual
        ? {
            'zh-TW': '外層緞帶裙邊',
            ja: '外側フリルリボン',
            ko: '바깥층 프릴 리본',
            en: 'Outer Pleated Ribbon',
          }
        : {
            'zh-TW': '外側粗緞帶裙邊',
            ja: '幅広フリルリボン',
            ko: '와이드 프릴 리본',
            en: 'Wide Pleated Ribbon',
          },
    ribbon_mid: {
      'zh-TW': '內層緞帶裙邊',
      ja: '内側重ねフリルリボン',
      ko: '안쪽 레이어드 리본',
      en: 'Inner Pleated Ribbon',
    },
    ribbon_inner: isInnerLace
      ? {
          'zh-TW': '內側細蕾絲滾邊',
          ja: '内枠細レース',
          ko: '안쪽 얇은 레이스',
          en: 'Inner Narrow Lace Trim',
        }
      : {
          'zh-TW': '內側細緞帶滾邊',
          ja: '内枠細サテンリボン',
          ko: '안쪽 얇은 리본 마감',
          en: 'Inner Narrow Satin Trim',
        },
    cream_odd: {
      'zh-TW': '荷葉擠花 A 區',
      ja: 'フリルホイップ A',
      ko: '프릴 크림 A',
      en: 'Cream Piping A',
    },
    cream_even: {
      'zh-TW': '荷葉擠花 B 區',
      ja: 'フリルホイップ B',
      ko: '프릴 크림 B',
      en: 'Cream Piping B',
    },
    rhinestone_base: {
      'zh-TW': '細鑽金屬底框',
      ja: 'ラインストーン枠',
      ko: '슬림 큐빅 프레임',
      en: 'Rhinestone Chain Frame',
    },
    rhinestone_gems: {
      'zh-TW': '閃耀爪鑽亮片',
      ja: '爪付きストーン',
      ko: '반짝이 큐빅',
      en: 'Sparkle Rhinestones',
    },
  };

  return map[segmentId]?.[locale] ?? segmentId;
}

// ============================================================================
// 8. 5 套 OKLCH 應援配色風格名稱與簡介
// ============================================================================
const PALETTE_STYLE_CATALOG: Record<
  PaletteStyleId,
  LocalizedRecord<LocalizedPaletteStyleEntry>
> = {
  idol_stage: {
    'zh-TW': {
      name: '王道舞台風',
      shortName: '王道舞台',
      tagline: '高辨識度應援主色 × 暖白／深藍重心 × 香檳金點綴',
    },
    ja: {
      name: '王道アイドル風',
      shortName: '王道',
      tagline: '華やかメンカラ × アイボリー/ネイビー × シャンパンゴールド',
    },
    ko: {
      name: '정석 아이돌 무대',
      shortName: '정석 무대',
      tagline: '선명한 최애색 × 크림 화이트/네이비 × 샴페인 골드',
    },
    en: {
      name: 'Idol Classic',
      shortName: 'Idol Stage',
      tagline: 'Vivid signature hue × warm white or navy × champagne gold',
    },
  },
  morandi_soft: {
    'zh-TW': {
      name: '日系溫柔莫蘭迪',
      shortName: '溫柔莫蘭迪',
      tagline: '降飽和粉霧主色 × 奶油米白 × 深階同色系緞帶點綴',
    },
    ja: {
      name: 'くすみパステル風',
      shortName: 'くすみ系',
      tagline: '優しいくすみ推し色 × クリーム白 × 深み同系色リボン',
    },
    ko: {
      name: '소프트 뮤트 파스텔',
      shortName: '뮤트 톤',
      tagline: '차분한 뮤트 톤 × 크림 아이보리 × 딥 톤온톤 포인트',
    },
    en: {
      name: 'Soft Dusty Pastel',
      shortName: 'Dusty',
      tagline: 'Muted pastel hue × creamy ivory × deeper tonal ribbon',
    },
  },
  dark_academy: {
    'zh-TW': {
      name: '暗黑學院風',
      shortName: '暗黑學院',
      tagline: '質感炭黑基底 × 高對比應援配色 × 純白蕾絲／冷銀點綴',
    },
    ja: {
      name: 'ゴシック・地雷系',
      shortName: '地雷・ゴス',
      tagline: '漆黒ベース × 高コントラスト推し色 × 白レース／シルバー',
    },
    ko: {
      name: '다크 고딕 아카데미아',
      shortName: '다크 고딕',
      tagline: '차콜 블랙 베이스 × 선명한 대비색 × 화이트 레이스/실버',
    },
    en: {
      name: 'Dark Gothic',
      shortName: 'Dark Gothic',
      tagline: 'Charcoal black base × bold contrast accent × white lace & silver',
    },
  },
  y2k_sweet_cool: {
    'zh-TW': {
      name: '甜酷撞色 Y2K',
      shortName: '甜酷 Y2K',
      tagline: '高能量應援主色 × 分裂互補撞色 × 液態銀黑金屬',
    },
    ja: {
      name: '甘辛Y2Kポップ',
      shortName: '甘辛 Y2K',
      tagline: '鮮やか推し色 × 反対色アクセント × メタリック銀・黒',
    },
    ko: {
      name: '키치 Y2K 팝',
      shortName: '키치 Y2K',
      tagline: '비비드 메인색 × 강렬한 보색 포인트 × 메탈 실버/블랙',
    },
    en: {
      name: 'Y2K Cyber Pop',
      shortName: 'Y2K Pop',
      tagline: 'High-energy hue × bold contrast pop × liquid silver & black',
    },
  },
  macaron_duo: {
    'zh-TW': {
      name: '馬卡龍糖果雙色',
      shortName: '馬卡龍雙色',
      tagline: '夢幻糖果主色 × 鄰近柔和跳色雙搭 × 糖霜珍珠點綴',
    },
    ja: {
      name: 'ゆめかわマカロン',
      shortName: 'マカロン',
      tagline: 'ゆめかわ推し色 × 隣り合うパステル2色 × パール白',
    },
    ko: {
      name: '마카롱 투톤 캔디',
      shortName: '마카롱',
      tagline: '달콤 파스텔 메인 × 부드러운 파스텔 투톤 × 슈가 화이트',
    },
    en: {
      name: 'Macaron Pastel Duo',
      shortName: 'Macaron',
      tagline: 'Dreamy candy hue × matching pastel pair × pearl white',
    },
  },
};

export function getLocalizedPaletteStyle(
  id: PaletteStyleId,
  locale: Locale
): LocalizedPaletteStyleEntry {
  return PALETTE_STYLE_CATALOG[id][locale];
}

// ============================================================================
// 9. 靈感配色庫 5 大分類
// ============================================================================
const CURATED_MOOD_CATALOG: Record<CuratedPaletteMood, LocalizedRecord<string>> = {
  sweet: {
    'zh-TW': '甜美粉嫩',
    ja: '甘めガーリー',
    ko: '스윗 파스텔',
    en: 'Sweet Pastel',
  },
  fresh: {
    'zh-TW': '清爽氣泡',
    ja: '爽やかソーダ',
    ko: '청량 소다',
    en: 'Fresh & Fizzy',
  },
  dreamy: {
    'zh-TW': '夢幻星空',
    ja: 'ゆめかわ星空',
    ko: '몽환 별빛',
    en: 'Starry Dream',
  },
  cool: {
    'zh-TW': '酷帥暗黑',
    ja: 'クール・地雷',
    ko: '시크 다크',
    en: 'Cool & Dark',
  },
  vintage: {
    'zh-TW': '復古奶茶',
    ja: 'レトロラテ',
    ko: '빈티지 라떼',
    en: 'Vintage Latte',
  },
};

export function getLocalizedCuratedMood(
  mood: CuratedPaletteMood,
  locale: Locale
): string {
  return CURATED_MOOD_CATALOG[mood][locale];
}

// ============================================================================
// 10. 31 個 CIEDE2000 手作材料基準色名
// ============================================================================
const MATERIAL_ANCHOR_NAMES: Record<string, LocalizedRecord<string>> = {
  'red-idol': { 'zh-TW': '應援正紅', ja: 'トゥルーレッド', ko: '트루 레드', en: 'True Red' },
  'red-wine': { 'zh-TW': '酒紅絲絨', ja: 'ワインレッド', ko: '와인 벨벳', en: 'Wine Red' },
  'red-rose': { 'zh-TW': '乾燥玫瑰紅', ja: 'くすみローズ', ko: '말린 장미', en: 'Dusty Rose' },
  'pink-sakura': { 'zh-TW': '櫻花粉', ja: '桜ピンク', ko: '벚꽃 핑크', en: 'Sakura Pink' },
  'pink-mist': { 'zh-TW': '霧面粉煙', ja: 'ミルキーピンク', ko: '미스트 핑크', en: 'Misty Pink' },
  'pink-magenta': { 'zh-TW': '甜心桃紅', ja: 'ベリーピンク', ko: '핫 마젠타', en: 'Berry Magenta' },
  'pink-dusty': { 'zh-TW': '莫蘭迪灰粉', ja: 'ダスティピンク', ko: '더스티 핑크', en: 'Dusty Mauve' },
  'coral-peach': { 'zh-TW': '蜜桃珊瑚粉', ja: 'ピーチコーラル', ko: '피치 코랄', en: 'Peach Coral' },
  'orange-apricot': { 'zh-TW': '杏桃奶橘', ja: 'アプリコット', ko: '살구 크림', en: 'Apricot Cream' },
  'orange-vivid': { 'zh-TW': '活力橘', ja: 'ビタミンオレンジ', ko: '비비드 오렌지', en: 'Vivid Orange' },
  'yellow-butter': { 'zh-TW': '奶油鵝黃', ja: 'クリームイエロー', ko: '버터 옐로우', en: 'Butter Yellow' },
  'gold-champagne': { 'zh-TW': '香檳金', ja: 'シャンパンゴールド', ko: '샴페인 골드', en: 'Champagne Gold' },
  'yellow-sun': { 'zh-TW': '應援亮黃', ja: 'サンイエロー', ko: '선샤인 옐로우', en: 'Sunny Yellow' },
  'green-mint': { 'zh-TW': '薄荷蘇打綠', ja: 'ミントグリーン', ko: '민트 소다', en: 'Mint Green' },
  'green-sage': { 'zh-TW': '莫蘭迪鼠尾草綠', ja: 'セージグリーン', ko: '세이지 그린', en: 'Sage Green' },
  'green-emerald': { 'zh-TW': '翡翠森林綠', ja: 'エメラルド', ko: '에메랄드 그린', en: 'Emerald Green' },
  'blue-baby': { 'zh-TW': '寶寶天藍', ja: 'ベビーブルー', ko: '베이비 블루', en: 'Baby Blue' },
  'blue-haze': { 'zh-TW': '霧霾灰藍', ja: 'くすみブルー', ko: '헤이즈 블루', en: 'Dusty Blue' },
  'blue-idol': { 'zh-TW': '晴空應援藍', ja: 'スカイブルー', ko: '스카이 블루', en: 'Sky Blue' },
  'navy-royal': { 'zh-TW': '寶石皇室藍', ja: 'ロイヤルブルー', ko: '로열 블루', en: 'Royal Blue' },
  'navy-deep': { 'zh-TW': '深海軍藍', ja: 'ディープネイビー', ko: '딥 네이비', en: 'Deep Navy' },
  'purple-lavender': { 'zh-TW': '薰衣草粉紫', ja: 'ラベンダー', ko: '라벤더', en: 'Lavender' },
  'purple-taro': { 'zh-TW': '霧面芋泥紫', ja: 'くすみパープル', ko: '타로 밀크', en: 'Dusty Lilac' },
  'purple-stage': { 'zh-TW': '星夜亮紫', ja: 'スターパープル', ko: '스타 퍼플', en: 'Vivid Purple' },
  'brown-oat': { 'zh-TW': '燕麥奶茶', ja: 'ミルクティー', ko: '오트 밀크티', en: 'Oat Beige' },
  'brown-cocoa': { 'zh-TW': '深可可摩卡', ja: 'モカブラウン', ko: '다크 모카', en: 'Dark Cocoa' },
  'white-pure': { 'zh-TW': '純白蕾絲', ja: 'ピュアホワイト', ko: '퓨어 화이트', en: 'Pure White' },
  'white-cream': { 'zh-TW': '奶油米白', ja: 'アイボリー', ko: '크림 아이보리', en: 'Cream Ivory' },
  'gray-silver': { 'zh-TW': '質感亮銀', ja: 'シルバーグレー', ko: '실버 그레이', en: 'Bright Silver' },
  'gray-smoke': { 'zh-TW': '霧面煙灰', ja: 'スモークグレー', ko: '스모크 그레이', en: 'Smoke Gray' },
  'black-charcoal': { 'zh-TW': '暗夜炭黑', ja: 'チャコールブラック', ko: '차콜 블랙', en: 'Charcoal Black' },
};

export function getLocalizedMaterialAnchorName(
  anchorId: string,
  locale: Locale,
  fallback?: string
): string {
  return MATERIAL_ANCHOR_NAMES[anchorId]?.[locale] ?? fallback ?? anchorId;
}

// ============================================================================
// 11. 常用 6 色（金、銀、玫瑰金、漆黑、純白、蕾絲米白）
// ============================================================================
const COMMON_SWATCH_CATALOG: Record<string, LocalizedRecord<LocalizedLabelPair>> = {
  '#D4AF37': {
    'zh-TW': { name: '香檳金', shortName: '金' },
    ja: { name: 'ゴールド', shortName: '金' },
    ko: { name: '골드', shortName: '골드' },
    en: { name: 'Gold', shortName: 'Gold' },
  },
  '#C8D0D8': {
    'zh-TW': { name: '冷調銀', shortName: '銀' },
    ja: { name: 'シルバー', shortName: '銀' },
    ko: { name: '실버', shortName: '실버' },
    en: { name: 'Silver', shortName: 'Silver' },
  },
  '#E0A29A': {
    'zh-TW': { name: '玫瑰金', shortName: '玫金' },
    ja: { name: 'ローズゴールド', shortName: 'ローズ' },
    ko: { name: '로즈골드', shortName: '로즈' },
    en: { name: 'Rose Gold', shortName: 'Rose' },
  },
  '#1F1D24': {
    'zh-TW': { name: '漆黑', shortName: '黑' },
    ja: { name: 'ブラック', shortName: '黒' },
    ko: { name: '블랙', shortName: '블랙' },
    en: { name: 'Black', shortName: 'Black' },
  },
  '#FFFFFF': {
    'zh-TW': { name: '純白（漫畫原色）', shortName: '白' },
    ja: { name: '純白（線画色）', shortName: '白' },
    ko: { name: '화이트 (기본)', shortName: '화이트' },
    en: { name: 'White (Default)', shortName: 'White' },
  },
  '#FAF1E4': {
    'zh-TW': { name: '蕾絲色（奶油米白）', shortName: '蕾絲白' },
    ja: { name: 'レース色（生成り）', shortName: '生成り' },
    ko: { name: '레이스 크림', shortName: '크림' },
    en: { name: 'Lace Cream', shortName: 'Cream' },
  },
};

export function getLocalizedCommonSwatch(
  hex: string,
  locale: Locale
): LocalizedLabelPair {
  const entry = COMMON_SWATCH_CATALOG[hex.toUpperCase()];
  if (entry) return entry[locale];
  return { name: hex, shortName: hex };
}
