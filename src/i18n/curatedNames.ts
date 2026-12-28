import type { Locale } from './types';

export interface CuratedLocalizedText {
  name: string;
  tagline: string;
}

type NonZhLocale = Exclude<Locale, 'zh-TW'>;

/**
 * 120 組靈感配色庫（src/data/curatedPalettes.json）之日／韓／英完整在地化標題與色調簡介。
 * 繁中直接沿用 curatedPalettes.json 原始標題；所有 120 組 ID 皆由單元測試驗證零缺漏。
 */
export const CURATED_PALETTE_I18N: Record<
  string,
  Record<NonZhLocale, CuratedLocalizedText>
> = {
  // === sweet (24) ===
  'sw-red-1': {
    ja: { name: 'いちご飴レース', tagline: '真っ赤ないちご × ミルク白 × シャンパンゴールド' },
    ko: { name: '딸기 탕후루', tagline: '트루 레드 × 밀크 화이트 × 샴페인 골드' },
    en: { name: 'Strawberry Tanghulu', tagline: 'Candy red × milky white lace × champagne gold' },
  },
  'sw-red-2': {
    ja: { name: '木苺マドレーヌ', tagline: '甘酸っぱい赤 × アーモンド白 × 淡ピンク' },
    ko: { name: '라즈베리 마들렌', tagline: '라즈베리 레드 × 아몬드 크림 × 베이비 핑크' },
    en: { name: 'Raspberry Madeleine', tagline: 'Sweet berry red × almond cream × soft pink' },
  },
  'sw-pink-1': {
    ja: { name: 'いちごミルクホイップ', tagline: '甘い苺ピンク × ミルク白 × ベリー差し色' },
    ko: { name: '딸기우유 버블', tagline: '딸기 핑크 × 밀크 화이트 × 베리 포인트' },
    en: { name: 'Strawberry Milk Foam', tagline: 'Sweet strawberry × milk white × berry accent' },
  },
  'sw-pink-2': {
    ja: { name: '綿あめピンク＆水色', tagline: '桜ピンク × ソーダ水色 × ベリーピンク' },
    ko: { name: '솜사탕 핑크블루', tagline: '벚꽃 핑크 × 소다 스카이 × 베리 포인트' },
    en: { name: 'Cotton Candy Sky', tagline: 'Sakura pink × pastel sky blue × berry trim' },
  },
  'sw-orange-1': {
    ja: { name: '白桃シュークリーム', tagline: 'ピーチオレンジ × アイボリー × コーラル赤' },
    ko: { name: '복숭아 슈크림', tagline: '피치 오렌지 × 아이보리 × 코랄 레드' },
    en: { name: 'Peach Cream Puff', tagline: 'Bright peach × ivory cream × coral red' },
  },
  'sw-orange-2': {
    ja: { name: 'あんずジャムパイ', tagline: '優しい杏色 × クリーム黄 × コーラル差し色' },
    ko: { name: '살구잼 파이', tagline: '소프트 살구 × 크림 옐로우 × 피치 코랄' },
    en: { name: 'Apricot Jam Pie', tagline: 'Soft apricot × buttery cream × caramel coral' },
  },
  'sw-yellow-1': {
    ja: { name: 'バニラレモンプリン', tagline: 'たまご黄 × 桜ピンク × キャラメル茶' },
    ko: { name: '바닐라 레몬 푸딩', tagline: '버터 옐로우 × 벚꽃 핑크 × 캐러멜 브라운' },
    en: { name: 'Vanilla Lemon Pudding', tagline: 'Pastel yellow × sakura cream × caramel cocoa' },
  },
  'sw-yellow-2': {
    ja: { name: 'はちみつシフォン', tagline: '蜂蜜イエロー × 生クリーム白 × 苺ピンク' },
    ko: { name: '허니 시폰 케이크', tagline: '허니 옐로우 × 생크림 화이트 × 딸기 핑크' },
    en: { name: 'Honey Chiffon Cake', tagline: 'Warm honey yellow × whipped white × berry pink' },
  },
  'sw-green-1': {
    ja: { name: 'ピスタチオマカロン', tagline: 'ピスタチオ緑 × ローズ白 × ベリーピンク' },
    ko: { name: '피스타치오 마카롱', tagline: '피스타치오 × 로즈 크림 × 베리 핑크' },
    en: { name: 'Pistachio Macaron', tagline: 'Pastel pistachio × rose cream × berry pink' },
  },
  'sw-green-2': {
    ja: { name: 'マスカットタルト', tagline: '青りんご緑 × バニラ白 × ピーチピンク' },
    ko: { name: '청포도 크림 타르트', tagline: '그린 애플 × 바닐라 크림 × 피치 핑크' },
    en: { name: 'Muscat Cream Tart', tagline: 'Soft apple green × vanilla cream × peach pink' },
  },
  'sw-mint-1': {
    ja: { name: 'ミントピーチホイップ', tagline: 'ミントグリーン × ピーチピンク × クリーム白' },
    ko: { name: '민트 피치 크림', tagline: '민트 그린 × 피치 핑크 × 크림 화이트' },
    en: { name: 'Mint Peach Frost', tagline: 'Misty mint × soft peach pink × creamy pearl' },
  },
  'sw-mint-2': {
    ja: { name: 'ミントミルクキャンディ', tagline: 'アイスミント × ミルクピンク × チェリー赤' },
    ko: { name: '민트 밀크 캔디', tagline: '아이스 민트 × 밀크 핑크 × 체리 레드' },
    en: { name: 'Mint Milkshake', tagline: 'Icy mint × blush milk white × cherry red' },
  },
  'sw-sky-1': {
    ja: { name: 'ベビーブルーホイップ', tagline: 'ベビー水色 × 綿あめピンク × 純白パール' },
    ko: { name: '베이비 블루 크림', tagline: '베이비 블루 × 솜사탕 핑크 × 퓨어 화이트' },
    en: { name: 'Baby Blue Cream', tagline: 'Baby sky blue × cotton candy pink × pure pearl' },
  },
  'sw-sky-2': {
    ja: { name: 'ブルーベリーヨーグルト', tagline: 'ヨーグルト水色 × 生クリーム × 杏ピーチ' },
    ko: { name: '블루베리 요거트', tagline: '요거트 블루 × 크림 화이트 × 살구 피치' },
    en: { name: 'Blueberry Yogurt', tagline: 'Sweet yogurt blue × fresh cream × soft apricot' },
  },
  'sw-royal-1': {
    ja: { name: 'スクール青ピンクリボン', tagline: 'ロイヤルブルー × 甘いピンク × パール白' },
    ko: { name: '스쿨 핑크블루 리본', tagline: '로열 블루 × 스위트 핑크 × 진주 화이트' },
    en: { name: 'Preppy Blue & Pink', tagline: 'Royal ribbon blue × sweet pink × pearl lace' },
  },
  'sw-royal-2': {
    ja: { name: '夜空いちごパイ', tagline: '濃インディゴ × いちごミルク × 星屑金' },
    ko: { name: '밤하늘 딸기 파이', tagline: '딥 인디고 × 딸기우유 × 웜 골드' },
    en: { name: 'Starry Berry Pie', tagline: 'Deep indigo × strawberry milk × warm gold' },
  },
  'sw-purple-1': {
    ja: { name: 'タロミルク大福', tagline: '優しい藤紫 × ミルク白 × ベリー紫' },
    ko: { name: '타로 밀크 모찌', tagline: '타로 라벤더 × 밀크 화이트 × 베리 퍼플' },
    en: { name: 'Taro Milk Mochi', tagline: 'Soft taro lavender × milky white × berry purple' },
  },
  'sw-purple-2': {
    ja: { name: 'ライラック桃キャンディ', tagline: 'ライラック紫 × ピーチピンク × パール白' },
    ko: { name: '라일락 피치 캔디', tagline: '라일락 퍼플 × 피치 코랄 × 크림 화이트' },
    en: { name: 'Lilac Peach Drop', tagline: 'Dreamy lilac × peach pink × creamy pearl' },
  },
  'sw-magenta-1': {
    ja: { name: 'ベリー×ソーダ', tagline: 'チェリーピンク × 綿あめ水色 × 純白ダイヤ' },
    ko: { name: '베리 소다 투톤', tagline: '체리 핑크 × 솜사탕 블루 × 퓨어 화이트' },
    en: { name: 'Berry Soda Duo', tagline: 'Cherry rose × baby sky blue × pure white' },
  },
  'sw-magenta-2': {
    ja: { name: 'バレエローズレース', tagline: 'くすみベリー × クリームレース × ピンクゴールド' },
    ko: { name: '발레 벨벳 로즈', tagline: '뮤트 로즈 × 크림 레이스 × 샴페인 핑크' },
    en: { name: 'Ballet Velvet Rose', tagline: 'Soft berry rose × cream lace × blush pink' },
  },
  'sw-brown-1': {
    ja: { name: '苺チョコロール', tagline: 'ミルクココア × 苺ピンク × クリーム白' },
    ko: { name: '딸기 초코 롤', tagline: '밀크 코코아 × 딸기 크림 × 크림 화이트' },
    en: { name: 'Choco Berry Roll', tagline: 'Milk cocoa × strawberry cream × warm ivory' },
  },
  'sw-brown-2': {
    ja: { name: 'キャラメルシェイク', tagline: 'キャラメル茶 × バニラ白 × 桃ピンク' },
    ko: { name: '캐러멜 푸딩 쉐이크', tagline: '캐러멜 브라운 × 바닐라 화이트 × 피치 핑크' },
    en: { name: 'Caramel Pudding', tagline: 'Caramel brown × vanilla foam × blush pink' },
  },
  'sw-mono-1': {
    ja: { name: '白うさぎレース', tagline: '砂糖菓子白 × 桜淡ピンク × シャンパンゴールド' },
    ko: { name: '하얀 토끼 레이스', tagline: '슈가 화이트 × 벚꽃 핑크 × 샴페인 골드' },
    en: { name: 'White Bunny Lace', tagline: 'Frosting white × sakura pink × pale gold' },
  },
  'sw-mono-2': {
    ja: { name: 'シルバーピンクの蝶', tagline: 'パールシルバー × 苺ミルク × 純白レース' },
    ko: { name: '진주 실버 핑크', tagline: '실버 그레이 × 딸기 핑크 × 퓨어 화이트' },
    en: { name: 'Pearl Silver Pink', tagline: 'Soft pearl silver × berry milk × pure white lace' },
  },

  // === fresh (24) ===
  'fr-red-1': {
    ja: { name: 'すいかソーダ', tagline: '爽やかスイカ赤 × 氷ミント × 炭酸白' },
    ko: { name: '수박 스파클링', tagline: '수박 레드 × 아이스 민트 × 탄산 화이트' },
    en: { name: 'Watermelon Soda', tagline: 'Crisp watermelon × icy mint × fizzy white' },
  },
  'fr-red-2': {
    ja: { name: 'ルビーアイスティー', tagline: 'グレープフルーツ赤 × アイスホワイト × スカイブルー' },
    ko: { name: '자몽 아이스티', tagline: '자몽 레드 × 레몬 아이스 × 스카이 블루' },
    en: { name: 'Ruby Iced Tea', tagline: 'Grapefruit red × ice white × sky blue pop' },
  },
  'fr-pink-1': {
    ja: { name: '白桃スパークリング', tagline: '透けピーチ × アイスソーダ × パールホワイト' },
    ko: { name: '복숭아 스파클링', tagline: '투명 피치 × 소다 블루 × 화이트 버블' },
    en: { name: 'Sparkling Peach', tagline: 'Sheer peach pink × icy blue × fizzy white' },
  },
  'fr-pink-2': {
    ja: { name: 'ピンクグレープフルーツ', tagline: '元気ピンク × 若葉グリーン × 氷白' },
    ko: { name: '핑크 자몽 소다', tagline: '핑크 자몽 × 프레시 라임 × 아이스 화이트' },
    en: { name: 'Pink Grapefruit', tagline: 'Bright pink × fresh leaf green × frost white' },
  },
  'fr-orange-1': {
    ja: { name: 'ソルティオレンジソーダ', tagline: 'ビタミンオレンジ × ソルティブルー × 波ホワイト' },
    ko: { name: '오렌지 씨솔트', tagline: '비비드 오렌지 × 씨솔트 블루 × 딥 오션' },
    en: { name: 'Sea-Salt Orange', tagline: 'Zesty orange × sea-salt ice × ocean blue' },
  },
  'fr-orange-2': {
    ja: { name: '夏みかんサイダー', tagline: 'みかん橙 × ライム白 × ミント緑' },
    ko: { name: '여름 감귤 사이다', tagline: '만다린 오렌지 × 라임 화이트 × 민트 그린' },
    en: { name: 'Summer Citrus Pop', tagline: 'Bright tangerine × lime white × mint green' },
  },
  'fr-yellow-1': {
    ja: { name: '塩レモンソーダ', tagline: '鮮やかレモン × 淡い水色 × 深海ネイビー' },
    ko: { name: '레몬 씨솔트 소다', tagline: '레몬 옐로우 × 아쿠아 블루 × 딥 네이비' },
    en: { name: 'Sea-Salt Lemon', tagline: 'Bright lemon × sea-salt blue × deep marine' },
  },
  'fr-yellow-2': {
    ja: { name: 'パインフラッペ', tagline: '太陽パイン黄 × ミント氷白 × ターコイズ' },
    ko: { name: '파인애플 슬러시', tagline: '파인 옐로우 × 민트 아이스 × 아쿠아 민트' },
    en: { name: 'Pineapple Slush', tagline: 'Sunny pineapple × mint frost × aqua pop' },
  },
  'fr-green-1': {
    ja: { name: '白ぶどうフラッペ', tagline: 'マスカット緑 × ミルク氷白 × 森グリーン' },
    ko: { name: '청포도 스무디', tagline: '청포도 그린 × 아이스 밀크 × 포레스트 그린' },
    en: { name: 'Green Grape Slush', tagline: 'Fresh grape green × frosted milk × forest trim' },
  },
  'fr-green-2': {
    ja: { name: '青りんごサイダー', tagline: '爽やか青りんご × 氷水色 × レモン黄' },
    ko: { name: '청사과 사이다', tagline: '그린 애플 × 아이스 블루 × 레몬 옐로우' },
    en: { name: 'Green Apple Soda', tagline: 'Crisp apple green × glacier blue × lemon pop' },
  },
  'fr-mint-1': {
    ja: { name: 'ミントスパークリング', tagline: 'ミント緑 × 氷ミルク白 × スカイブルー' },
    ko: { name: '민트 스파클링', tagline: '민트 그린 × 아이스 화이트 × 스카이 블루' },
    en: { name: 'Mint Fizz Soda', tagline: 'Mint green × icy milk white × sky blue' },
  },
  'fr-mint-2': {
    ja: { name: '氷の湖ターコイズ', tagline: 'クリアターコイズ × スノー白 × コーラル' },
    ko: { name: '아이스 레이크 민트', tagline: '에메랄드 틸 × 스노우 화이트 × 코랄 포인트' },
    en: { name: 'Glacier Lake Teal', tagline: 'Clear lake teal × snow white × coral accent' },
  },
  'fr-sky-1': {
    ja: { name: '青空クリーム雲', tagline: '晴天ブルー × 雲ホワイト × シャンパンゴールド' },
    ko: { name: '맑은 하늘 구름', tagline: '스카이 블루 × 클라우드 화이트 × 샴페인 골드' },
    en: { name: 'Blue Sky Clouds', tagline: 'Clear sky blue × cloud white × champagne gold' },
  },
  'fr-sky-2': {
    ja: { name: 'ラムネ氷ブルー', tagline: '氷河シアン × 炭酸ミント × 爽やか青' },
    ko: { name: '라무네 아이스 블루', tagline: '글래시어 블루 × 탄산 민트 × 코발트 블루' },
    en: { name: 'Ramune Ice Blue', tagline: 'Crystal cyan × fizzy mint × cobalt pop' },
  },
  'fr-royal-1': {
    ja: { name: '地中海ウェーブ青', tagline: 'オーシャン青 × 波純白 × レモン黄' },
    ko: { name: '지중해 오션 블루', tagline: '오션 블루 × 웨이브 화이트 × 레몬 옐로우' },
    en: { name: 'Mediterranean Wave', tagline: 'Ocean royal blue × foam white × sunny lemon' },
  },
  'fr-royal-2': {
    ja: { name: '夏夜セーラー', tagline: 'マリン紺 × 氷ソーダ青 × 純白レース' },
    ko: { name: '여름밤 세일러', tagline: '세일러 네이비 × 아이스 소다 × 퓨어 화이트' },
    en: { name: 'Summer Sailor Bow', tagline: 'Sailor navy × icy aqua × pure white lace' },
  },
  'fr-purple-1': {
    ja: { name: 'ブルーベリーフィズ', tagline: 'クリアブルー紫 × ミントアイス × アクアグリーン' },
    ko: { name: '블루베리 소다', tagline: '라일락 블루 × 아이스 화이트 × 아쿠아 민트' },
    en: { name: 'Blueberry Ice Fizz', tagline: 'Sheer periwinkle × ice white × aqua mint' },
  },
  'fr-purple-2': {
    ja: { name: 'あじさい雨粒', tagline: '紫陽花パープル × 空水色 × 若葉緑' },
    ko: { name: '수국 빗방울', tagline: '수국 퍼플 × 스카이 블루 × 리프 그린' },
    en: { name: 'Hydrangea Rain', tagline: 'Rainy hydrangea × sky blue × fresh leaf' },
  },
  'fr-magenta-1': {
    ja: { name: 'ドラゴンフルーツアイス', tagline: '鮮烈マゼンタ × ライム氷白 × ミント青' },
    ko: { name: '드래곤프루트 에이드', tagline: '드래곤 핑크 × 라임 화이트 × 네온 민트' },
    en: { name: 'Dragonfruit Cooler', tagline: 'Vibrant magenta × lime ice × electric mint' },
  },
  'fr-magenta-2': {
    ja: { name: 'ハイビスカスレモンティー', tagline: '鮮やかベリー × 淡レモン黄 × 氷白' },
    ko: { name: '히비스커스 레몬티', tagline: '히비스커스 × 소프트 레몬 × 아이스 화이트' },
    en: { name: 'Hibiscus Lemon Tea', tagline: 'Bright hibiscus × pale lemon × frost white' },
  },
  'fr-brown-1': {
    ja: { name: 'アイスミントラテ', tagline: 'オーツ茶 × 涼やかミント × 氷白' },
    ko: { name: '아이스 민트 라떼', tagline: '오트 브라운 × 쿨 민트 × 아이스 밀크' },
    en: { name: 'Iced Mint Latte', tagline: 'Light oat brown × cool mint × frosted milk' },
  },
  'fr-brown-2': {
    ja: { name: '塩キャラメルソーダ', tagline: 'キャラメルブラウン × ソルティブルー × ホワイトフォーム' },
    ko: { name: '씨솔트 캐러멜 소다', tagline: '캐러멜 브라운 × 씨솔트 블루 × 화이트 폼' },
    en: { name: 'Salted Caramel Fizz', tagline: 'Biscuit caramel × sea-salt blue × white foam' },
  },
  'fr-mono-1': {
    ja: { name: 'クリスタルスノー', tagline: '透け雪白 × 氷河水色 × クール灰' },
    ko: { name: '아이스 스노우', tagline: '스노우 화이트 × 글래시어 블루 × 실버 그레이' },
    en: { name: 'Crystal Snowflake', tagline: 'Sheer snow white × glacier blue × cool slate' },
  },
  'fr-mono-2': {
    ja: { name: 'シルバーソーダ', tagline: 'クールシルバー × ミントグリーン × 純白パール' },
    ko: { name: '실버 소다 버블', tagline: '실버 미스트 × 민트 그린 × 퓨어 화이트' },
    en: { name: 'Silver Soda Fizz', tagline: 'Crisp silver mist × soda mint × pure pearl' },
  },

  // === dreamy (24) ===
  'dr-red-1': {
    ja: { name: '銀河ルビー', tagline: 'ロマンチックレッド × 淡ラベンダー × 星屑ゴールド' },
    ko: { name: '은하수 루비', tagline: '로맨틱 루비 × 라벤더 미스트 × 스타 골드' },
    en: { name: 'Starlight Ruby', tagline: 'Romantic ruby × twilight lavender × stardust gold' },
  },
  'dr-red-2': {
    ja: { name: '童話の赤りんご', tagline: '幻想レッド × 夜空ネイビー × 月光金' },
    ko: { name: '동화 속 빨간 사과', tagline: '판타지 레드 × 은하수 네이비 × 문라이트 골드' },
    en: { name: 'Fairytale Apple', tagline: 'Dreamy crimson × galaxy navy × moonlight gold' },
  },
  'dr-pink-1': {
    ja: { name: '夕焼けオーロラ', tagline: 'サンセットピンク × 夕暮れ紫 × ウォームゴールド' },
    ko: { name: '노을빛 오로라', tagline: '선셋 코랄 × 트와일라잇 퍼플 × 웜 골드' },
    en: { name: 'Sunset Aurora', tagline: 'Sunset coral pink × dusk lilac × warm gold' },
  },
  'dr-pink-2': {
    ja: { name: 'オーロラ桜雲', tagline: '雲桜ピンク × 星月ホワイト × すみれ紫' },
    ko: { name: '오로라 벚꽃 구름', tagline: '벚꽃 클라우드 × 문 화이트 × 바이올렛' },
    en: { name: 'Aurora Sakura Cloud', tagline: 'Sakura cloud pink × starlight white × violet gem' },
  },
  'dr-orange-1': {
    ja: { name: '魔法の黄昏空', tagline: '夕焼けピーチ × ラベンダー × 星空インディゴ' },
    ko: { name: '마법의 황혼 노을', tagline: '선셋 피치 × 라벤더 × 스타 인디고' },
    en: { name: 'Magic Twilight', tagline: 'Sunset peach × dusk lavender × starry indigo' },
  },
  'dr-orange-2': {
    ja: { name: '星屑サンゴ海', tagline: '夢コーラル × 氷水色 × 星屑ゴールド' },
    ko: { name: '스타더스트 코랄', tagline: '드림 코랄 × 아이스 블루 × 스타 골드' },
    en: { name: 'Stardust Coral Sea', tagline: 'Dreamy coral × icy sky blue × starlight gold' },
  },
  'dr-yellow-1': {
    ja: { name: '月光の王子さま', tagline: '月光イエロー × 真夜中ネイビー × 銀河白' },
    ko: { name: '달빛 어린왕자', tagline: '문라이트 옐로우 × 미드나잇 블루 × 갤럭시 화이트' },
    en: { name: 'Moonlight Prince', tagline: 'Moonlight yellow × midnight blue × galaxy white' },
  },
  'dr-yellow-2': {
    ja: { name: '妖精のゴールドダスト', tagline: '淡いクリーム金 × 幻想ラベンダー × パールホワイト' },
    ko: { name: '요정의 금빛 별가루', tagline: '크림 골드 × 라벤더 미스트 × 웜 화이트' },
    en: { name: 'Golden Pixie Dust', tagline: 'Soft cream gold × misty purple × warm pearl' },
  },
  'dr-green-1': {
    ja: { name: '妖精の森ホタル', tagline: '森ミスト緑 × ライラック紫 × 蛍ゴールド' },
    ko: { name: '요정의 숲 반딧불', tagline: '포레스트 민트 × 라일락 × 반딧불 골드' },
    en: { name: 'Forest Fireflies', tagline: 'Misty forest green × starry lilac × firefly gold' },
  },
  'dr-green-2': {
    ja: { name: 'エメラルドオーロラ', tagline: 'オーロラエメラルド × 夜空ネイビー × シルバー白' },
    ko: { name: '에메랄드 오로라 나이트', tagline: '오로라 에메랄드 × 딥 네이비 × 갤럭시 실버' },
    en: { name: 'Emerald Aurora', tagline: 'Aurora emerald × deep starry blue × silver white' },
  },
  'dr-mint-1': {
    ja: { name: '人魚姫のパールシェル', tagline: 'アクアミント × シェルパープル × パール白' },
    ko: { name: '인어공주 진주조개', tagline: '아쿠아 민트 × 쉘 라벤더 × 진주 화이트' },
    en: { name: 'Mermaid Pearl', tagline: 'Lagoon aqua × seashell lilac × pearl cream' },
  },
  'dr-mint-2': {
    ja: { name: '秘境の幻想湖畔', tagline: '秘境ブルー緑 × 霧ラベンダー × シャンパンゴールド' },
    ko: { name: '신비한 요정 호수', tagline: '레이크 틸 × 미스트 퍼플 × 샴페인 골드' },
    en: { name: 'Enchanted Lagoon', tagline: 'Misty lagoon teal × moon lilac × champagne gold' },
  },
  'dr-sky-1': {
    ja: { name: 'オーロララベンダー', tagline: '氷河ブルー × オーロラパープル × 星インディゴ' },
    ko: { name: '오로라 라벤더 미스트', tagline: '글래시어 블루 × 오로라 퍼플 × 스타 인디고' },
    en: { name: 'Aurora Violet Mist', tagline: 'Glacier mist blue × aurora violet × star indigo' },
  },
  'dr-sky-2': {
    ja: { name: '天空の雲海', tagline: '雲海ブルー × 夕焼けピンク × 星光ゴールド' },
    ko: { name: '천공의 구름바다', tagline: '클라우드 블루 × 선셋 핑크 × 스타 골드' },
    en: { name: 'Sky Castle Clouds', tagline: 'Dreamy cloud blue × sunset rose × star gold' },
  },
  'dr-royal-1': {
    ja: { name: 'ロイヤル星空青', tagline: '深い宝石青 × 星光白 × 輝きゴールド' },
    ko: { name: '로열 밤하늘 블루', tagline: '딥 로열 블루 × 스타 화이트 × 샴페인 골드' },
    en: { name: 'Royal Starry Sky', tagline: 'Deep sapphire × cool starlight × bright gold' },
  },
  'dr-royal-2': {
    ja: { name: 'ギャラクシーナイト', tagline: 'コズミックブルー × 霧ラベンダー × 月光ゴールド' },
    ko: { name: '은하수 블루 퍼플', tagline: '딥 갤럭시 블루 × 라벤더 × 문 골드' },
    en: { name: 'Galaxy Indigo Night', tagline: 'Cosmic navy × misty lavender × moon gold' },
  },
  'dr-purple-1': {
    ja: { name: 'ラベンダー雲海', tagline: '霧ラベンダー × パール白 × 濃ライラック' },
    ko: { name: '라벤더 구름바다', tagline: '미스트 라벤더 × 진주 화이트 × 딥 라일락' },
    en: { name: 'Lavender Cloud Sea', tagline: 'Misty lavender × pearl white × deep lilac' },
  },
  'dr-purple-2': {
    ja: { name: 'ユニコーンキャンディ', tagline: 'ライラック紫 × ピーチマカロン × 星ゴールド' },
    ko: { name: '유니콘 투톤 캔디', tagline: '라일락 × 피치 마카롱 × 스타 골드' },
    en: { name: 'Unicorn Pastel Duo', tagline: 'Pastel lilac × peach macaron × star gold' },
  },
  'dr-magenta-1': {
    ja: { name: '幻想オーキッド星雲', tagline: 'オーキッド紫紅 × 星水色 × 星屑金' },
    ko: { name: '오키드 성운 판타지', tagline: '오키드 마젠타 × 스타 블루 × 스타 골드' },
    en: { name: 'Orchid Nebula', tagline: 'Dreamy orchid × moonlight blue × stardust gold' },
  },
  'dr-magenta-2': {
    ja: { name: '黄昏バイオレット', tagline: '黄昏ベリー紫 × 霧ピンク × 月光クリーム' },
    ko: { name: '트와일라잇 바이올렛', tagline: '트와일라잇 퍼플 × 미스트 핑크 × 문 크림' },
    en: { name: 'Twilight Violet', tagline: 'Dusk berry violet × misty pink × moon cream' },
  },
  'dr-brown-1': {
    ja: { name: '星夜ココア童話', tagline: '胡桃ブラウン × 霧ラベンダー × クリーム金' },
    ko: { name: '별밤 코코아 동화', tagline: '월넛 브라운 × 라벤더 × 스타 크림 골드' },
    en: { name: 'Starry Cocoa Tale', tagline: 'Warm walnut × misty lavender × starry cream' },
  },
  'dr-brown-2': {
    ja: { name: '月光キャラメル星砂', tagline: '星砂キャメル × 氷水色 × 星光ゴールド' },
    ko: { name: '달빛 캐러멜 별모래', tagline: '스타 샌드 브라운 × 아이스 블루 × 스타 골드' },
    en: { name: 'Moonlit Star Sand', tagline: 'Soft camel sand × icy mist blue × warm gold' },
  },
  'dr-mono-1': {
    ja: { name: '星屑パール白', tagline: 'オーロラ白 × 紫星雲 × シャンパン金' },
    ko: { name: '스타더스트 진주', tagline: '오로라 화이트 × 라벤더 미스트 × 샴페인 골드' },
    en: { name: 'Stardust Pearl', tagline: 'Iridescent white × violet nebula × champagne gold' },
  },
  'dr-mono-2': {
    ja: { name: '月の女神シルバー', tagline: '月光シルバー × 真夜中青 × 氷白ダイヤ' },
    ko: { name: '달의 여신 실버', tagline: '문라이트 실버 × 미드나잇 블루 × 퓨어 화이트' },
    en: { name: 'Lunar Silver Mist', tagline: 'Moonlight silver × midnight blue × ice diamond' },
  },

  // === cool (24) ===
  'cl-red-1': {
    ja: { name: '真夜中ベルベット薔薇', tagline: '漆黒ベルベット × 真紅の薔薇 × 純白レース' },
    ko: { name: '다크 벨벳 로즈', tagline: '차콜 블랙 × 벨벳 레드 × 퓨어 레이스' },
    en: { name: 'Midnight Blood Rose', tagline: 'Charcoal velvet × crimson rose × pure white lace' },
  },
  'cl-red-2': {
    ja: { name: 'ゴシック真紅', tagline: 'クリムゾンレッド × 漆黒オニキス × メタルシルバー' },
    ko: { name: '고딕 크림슨 펑크', tagline: '크림슨 레드 × 옵시디언 블랙 × 리퀴드 실버' },
    en: { name: 'Gothic Crimson', tagline: 'Blazing crimson × obsidian black × liquid silver' },
  },
  'cl-pink-1': {
    ja: { name: '甘辛黒ピンク地雷', tagline: '漆黒ベース × 量産・地雷ピンク × シルバーチェーン' },
    ko: { name: '블랙 핫핑크 펑크', tagline: '차콜 블랙 × 핫 핑크 × 실버 체인' },
    en: { name: 'Black & Hot Pink', tagline: 'Charcoal black × hot neon pink × bright silver' },
  },
  'cl-pink-2': {
    ja: { name: '夜桜ベルベット', tagline: 'ダークワイン × 夜桜ピンク × ローズゴールド' },
    ko: { name: '밤벚꽃 다크 벨벳', tagline: '다크 와인 × 벚꽃 핑크 × 로즈 골드' },
    en: { name: 'Night Sakura Velvet', tagline: 'Deep burgundy × sakura pink × rose gold' },
  },
  'cl-orange-1': {
    ja: { name: 'ハロウィンネオン橙', tagline: '漆黒ベース × ネオンオレンジ × シルバー白' },
    ko: { name: '할로윈 네온 오렌지', tagline: '옵시디언 블랙 × 네온 오렌지 × 실버 화이트' },
    en: { name: 'Neon Flame Black', tagline: 'Obsidian black × neon flame orange × silver' },
  },
  'cl-orange-2': {
    ja: { name: 'サイバー紫橙夜', tagline: '真夜中パープル × ネオン橙 × アンバー金' },
    ko: { name: '사이버 퍼플 오렌지', tagline: '미드나잇 퍼플 × 네온 오렌지 × 앰버 골드' },
    en: { name: 'Cyber Dusk Violet', tagline: 'Midnight purple × neon orange × amber gold' },
  },
  'cl-yellow-1': {
    ja: { name: '黒金ライトニング', tagline: '漆黒ベース × エレクトリック黄 × フラッシュ白' },
    ko: { name: '블랙 골드 라이트닝', tagline: '옵시디언 블랙 × 일렉트릭 옐로우 × 화이트' },
    en: { name: 'Black Gold Voltage', tagline: 'Jet obsidian × electric lemon × crisp white' },
  },
  'cl-yellow-2': {
    ja: { name: 'ダークゴールド紋章', tagline: 'ベルベット黒 × 王室ゴールド × アイボリー' },
    ko: { name: '다크 골드 엠블럼', tagline: '벨벳 블랙 × 로열 골드 × 아이보리' },
    en: { name: 'Dark Royal Crest', tagline: 'Velvet black × royal gold × ivory trim' },
  },
  'cl-green-1': {
    ja: { name: 'サイバーライム黒', tagline: 'メカブラック × ネオンライム × メタルシルバー' },
    ko: { name: '사이버 네온 라임', tagline: '메카 블랙 × 네온 라임 × 리퀴드 실버' },
    en: { name: 'Cyber Acid Lime', tagline: 'Mecha black × neon lime × liquid silver' },
  },
  'cl-green-2': {
    ja: { name: '深緑エメラルド寮', tagline: 'ダークグリーン黒 × エメラルド × メタルシルバー' },
    ko: { name: '다크 에메랄드 고딕', tagline: '딥 포레스트 블랙 × 에메랄드 × 실버' },
    en: { name: 'Dark Emerald House', tagline: 'Deep emerald black × jewel green × silver' },
  },
  'cl-mint-1': {
    ja: { name: 'サイバー黒ミント', tagline: 'メカブラック × ネオンミント × ネオンピンク' },
    ko: { name: '사이버 블랙 민트', tagline: '메카 블랙 × 일렉트릭 민트 × 네온 핑크' },
    en: { name: 'Cyber Mint Pulse', tagline: 'Mecha black × electric mint × neon rose' },
  },
  'cl-mint-2': {
    ja: { name: 'サイバーアイスシアン', tagline: 'ダークシアン黒 × ネオンシアン × ホワイト銀' },
    ko: { name: '사이버 네온 시안', tagline: '딥 다크 틸 × 네온 시안 × 화이트 메탈' },
    en: { name: 'Cyber Ice Cyan', tagline: 'Dark teal black × neon cyan × crisp white' },
  },
  'cl-sky-1': {
    ja: { name: 'アイスブルーブレード', tagline: '漆黒オニキス × ネオンアイス青 × 銀白' },
    ko: { name: '아이스 블루 블레이드', tagline: '옵시디언 블랙 × 일렉트릭 블루 × 실버' },
    en: { name: 'Ice Blue Blade', tagline: 'Obsidian black × electric ice blue × silver' },
  },
  'cl-sky-2': {
    ja: { name: 'Y2Kシルバーブルー', tagline: 'スペースブルー × ネオンスカイ × シルバー枠' },
    ko: { name: 'Y2K 실버 블루', tagline: '스페이스 네이비 × 네온 스카이 × 실버' },
    en: { name: 'Y2K Cyber Silver', tagline: 'Space slate blue × neon sky × cool silver' },
  },
  'cl-royal-1': {
    ja: { name: 'エレクトリック・クライン', tagline: '深海ブラック × クラインブルー × 銀ダイヤ' },
    ko: { name: '일렉트릭 클라인 블루', tagline: '딥 나이트 블루 × 클라인 블루 × 실버' },
    en: { name: 'Stage Klein Blue', tagline: 'Deep night blue × electric Klein blue × bright silver' },
  },
  'cl-royal-2': {
    ja: { name: '真夜中ジャズ紺', tagline: '濃インク紺 × コバルトブルー × シャンパンゴールド' },
    ko: { name: '미드나잇 재즈 인디고', tagline: '딥 네이비 × 일렉트릭 코발트 × 빈티지 골드' },
    en: { name: 'Midnight Jazz Blue', tagline: 'Ink navy × electric cobalt × vintage gold' },
  },
  'cl-purple-1': {
    ja: { name: '真夜中アメジスト魔女', tagline: 'ナイトパープル黒 × 魔法パープル × アンティーク金' },
    ko: { name: '다크 아메시스트 위치', tagline: '나이트 퍼플 블랙 × 매직 퍼플 × 앤틱 골드' },
    en: { name: 'Amethyst Witch', tagline: 'Midnight plum × potion violet × antique gold' },
  },
  'cl-purple-2': {
    ja: { name: '夕紫ゴシック寮', tagline: 'ダークスレート紫 × くすみプラム × アンティークアイボリー' },
    ko: { name: '고딕 플럼 아카데미아', tagline: '다크 슬레이트 × 뮤트 플럼 × 앤틱 아이보리' },
    en: { name: 'Gothic Plum Hall', tagline: 'Dark slate violet × dusty plum × antique ivory' },
  },
  'cl-magenta-1': {
    ja: { name: 'Y2K甘辛ネオン', tagline: '鮮烈マゼンタ × ネオンシアン × 漆黒ベース' },
    ko: { name: 'Y2K 하이틴 핫핑크', tagline: '핫 마젠타 × 네온 시안 × 차콜 블랙' },
    en: { name: 'Y2K Hyper Pop', tagline: 'Hot magenta × electric cyan × charcoal black' },
  },
  'cl-magenta-2': {
    ja: { name: 'ネオンナイトマゼンタ', tagline: 'ダークパープル × 鮮烈マゼンタ × ネオンゴールド' },
    ko: { name: '네온 나이트 마젠타', tagline: '다크 네온 퍼플 × 핫 마젠타 × 일렉트릭 골드' },
    en: { name: 'Neon Night Berry', tagline: 'Dark neon purple × glowing magenta × gold pop' },
  },
  'cl-brown-1': {
    ja: { name: 'ビターチョコ＆ブロンズ', tagline: '極深ビター茶 × キャラメル銅 × クリーム白' },
    ko: { name: '다크초코 브론즈 재즈', tagline: '다크 초코 × 캐러멜 브론즈 × 크림 화이트' },
    en: { name: 'Dark Choco Jazz', tagline: 'Espresso brown × caramel bronze × cream ivory' },
  },
  'cl-brown-2': {
    ja: { name: 'スモークレザー', tagline: '濃焙煎ブラウン × 琥珀レザー × 銀灰メタル' },
    ko: { name: '스모크 레더 브라운', tagline: '다크 로스트 × 빈티지 앰버 × 실버 메탈' },
    en: { name: 'Smoked Leather', tagline: 'Dark roasted brown × amber leather × silver' },
  },
  'cl-mono-1': {
    ja: { name: '月光モノトーン銀', tagline: '漆黒オニキス × クール銀灰 × 星純白' },
    ko: { name: '문라이트 실버 블랙', tagline: '옵시디언 블랙 × 쿨 실버 × 퓨어 화이트' },
    en: { name: 'Moonlight Minimal', tagline: 'Obsidian black × liquid silver × crisp white' },
  },
  'cl-mono-2': {
    ja: { name: 'パンク白黒チェッカー', tagline: '漆黒ベース × 純白レース × メタル銀' },
    ko: { name: '펑크 블랙앤화이트', tagline: '차콜 블랙 × 퓨어 화이트 × 실버 메탈' },
    en: { name: 'Punk Monochrome', tagline: 'Jet charcoal × pure white lace × steel silver' },
  },

  // === vintage (24) ===
  'vt-red-1': {
    ja: { name: 'ボルドーベルベット', tagline: 'レトロボルドー × ウォームアプリコット × アンティーク真鍮' },
    ko: { name: '보르도 벨벳 레드', tagline: '빈티지 보르도 × 웜 아이보리 × 앤틱 브라스' },
    en: { name: 'Bordeaux Velvet', tagline: 'Vintage bordeaux × warm cashmere × antique brass' },
  },
  'vt-red-2': {
    ja: { name: 'フレンチレンガポスター', tagline: 'レトロレンガ × 古紙クリーム × くるみブラウン' },
    ko: { name: '프렌치 브릭 포스터', tagline: '빈티지 브릭 레드 × 빈티지 페이퍼 × 월넛' },
    en: { name: 'Vintage Brick Poster', tagline: 'Vintage brick red × aged paper × dark walnut' },
  },
  'vt-pink-1': {
    ja: { name: 'スモークドライローズ', tagline: 'ドライローズ × レース生成り × ブロンズ茶' },
    ko: { name: '드라이 스모크 로즈', tagline: '말린 장미 × 레이스 베이지 × 다크 브론즈' },
    en: { name: 'Smoky Dried Rose', tagline: 'Vintage dried rose × ecru lace × dark bronze' },
  },
  'vt-pink-2': {
    ja: { name: 'レトロ薔薇レター', tagline: 'くすみ薔薇 × 羊皮紙クリーム × 胡桃茶' },
    ko: { name: '빈티지 로즈 레터', tagline: '더스티 로즈 × 양피지 크림 × 웜 월넛' },
    en: { name: 'Vintage Rose Letter', tagline: 'Dusty rose mist × parchment white × warm walnut' },
  },
  'vt-orange-1': {
    ja: { name: 'テラコッタ陶器', tagline: '地中海テラコッタ × 暖生成り × 霧青磁' },
    ko: { name: '테라코타 빈티지', tagline: '지중해 테라코타 × 웜 크림 × 빈티지 블루' },
    en: { name: 'Sunlit Terracotta', tagline: 'Warm terracotta × vintage ivory × muted slate' },
  },
  'vt-orange-2': {
    ja: { name: '琥珀ハニーワッフル', tagline: 'ウォームアンバー × クリーム白 × ビター茶' },
    ko: { name: '앰버 허니 와플', tagline: '웜 앰버 × 크림 아이보리 × 다크 초코' },
    en: { name: 'Amber Honey Waffle', tagline: 'Warm amber × creamy ivory × espresso cocoa' },
  },
  'vt-yellow-1': {
    ja: { name: 'フレンチマスタード', tagline: 'レトロマスタード × 羊皮紙白 × オリーブグリーン' },
    ko: { name: '프렌치 머스터드', tagline: '빈티지 머스터드 × 양피지 크림 × 올리브 그린' },
    en: { name: 'Mustard Oil Painting', tagline: 'Vintage mustard × parchment white × olive green' },
  },
  'vt-yellow-2': {
    ja: { name: 'アンティーク懐中時計', tagline: 'アンティークゴールド × レース生成り × コーヒーブラウン' },
    ko: { name: '앤틱 회중시계 골드', tagline: '앤틱 샴페인 × 크림 레이스 × 커피 브라운' },
    en: { name: 'Antique Pocket Watch', tagline: 'Aged champagne gold × ecru lace × roasted coffee' },
  },
  'vt-green-1': {
    ja: { name: '宇治抹茶ミルク', tagline: '優しい抹茶緑 × オーツ白 × 濃ココア' },
    ko: { name: '말차 오트 라떼', tagline: '소프트 말차 × 오트 밀크 × 다크 코코아' },
    en: { name: 'Uji Matcha Latte', tagline: 'Soft matcha × oat milk white × dark cocoa' },
  },
  'vt-green-2': {
    ja: { name: '英国クラシカルグリーン', tagline: 'ディープグリーン × 羊皮紙白 × アンティーク真鍮' },
    ko: { name: '브리티시 포레스트', tagline: '빈티지 딥그린 × 양피지 크림 × 앤틱 브라스' },
    en: { name: 'British Heritage Green', tagline: 'Vintage pine green × parchment × antique brass' },
  },
  'vt-mint-1': {
    ja: { name: '青磁ティータイム', tagline: 'レトロ青磁灰 × 和紙生成り × 胡桃茶' },
    ko: { name: '청자 티타임', tagline: '빈티지 청자 × 한지 아이보리 × 월넛 브라운' },
    en: { name: 'Celadon Tea Set', tagline: 'Antique celadon × rice-paper ecru × walnut' },
  },
  'vt-mint-2': {
    ja: { name: 'ヴェネチアングリーン', tagline: 'くすみピーコック × レトロクリーム × アンティーク銅' },
    ko: { name: '베니스 빈티지 민트', tagline: '스모키 피콕 × 빈티지 크림 × 앤틱 골드' },
    en: { name: 'Venetian Vintage Teal', tagline: 'Smoky peacock × aged cream × antique bronze' },
  },
  'vt-sky-1': {
    ja: { name: '昭和くすみ青ポスター', tagline: 'くすみスモーク青 × 古書クリーム × レンガ茶' },
    ko: { name: '레트로 헤이즈 블루', tagline: '뮤트 헤이즈 블루 × 올드 페이퍼 × 브릭 캐러멜' },
    en: { name: 'Retro Haze Poster', tagline: 'Dusty slate blue × aged book page × warm brick' },
  },
  'vt-sky-2': {
    ja: { name: 'クラシカル染付青', tagline: '穏やか青磁ブルー × アイボリー × 真鍮ゴールド' },
    ko: { name: '클래식 도자기 블루', tagline: '차분한 세라믹 블루 × 아이보리 × 브라스 골드' },
    en: { name: 'Porcelain Glaze Blue', tagline: 'Soft ceramic blue × ivory cream × brass gold' },
  },
  'vt-royal-1': {
    ja: { name: 'アンティークネイビー書斎', tagline: 'くすみインディゴ × 羊皮紙白 × アンティーク銅' },
    ko: { name: '앤틱 네이비 서재', tagline: '빈티지 인디고 × 양피지 크림 × 앤틱 골드' },
    en: { name: 'Antique Navy Study', tagline: 'Muted indigo × parchment white × antique bronze' },
  },
  'vt-royal-2': {
    ja: { name: 'インディゴデニム＆珈琲', tagline: 'ウォッシュデニム × ローストオーツ × レザーブラウン' },
    ko: { name: '딥 데님 커피', tagline: '워싱 인디고 × 오트 크림 × 레더 브라운' },
    en: { name: 'Indigo Denim Roast', tagline: 'Washed indigo × toasted oat × leather brown' },
  },
  'vt-purple-1': {
    ja: { name: 'スモークライラックティー', tagline: 'くすみ藤灰 × クリーム白 × プラムブラウン' },
    ko: { name: '스모크 라일락 티', tagline: '더스티 라일락 × 크림 화이트 × 플럼 브라운' },
    en: { name: 'Smoky Lilac Tea', tagline: 'Vintage mauve × cream parchment × plum brown' },
  },
  'vt-purple-2': {
    ja: { name: 'クラシカルアイリス', tagline: 'くすみアイリス × 生成りレース × アンティーク金' },
    ko: { name: '클래식 아이리스 벨벳', tagline: '뮤트 아이리스 × 크림 레이스 × 앤틱 골드' },
    en: { name: 'Classic Iris Velvet', tagline: 'Muted iris purple × ecru lace × antique gold' },
  },
  'vt-magenta-1': {
    ja: { name: 'いちじくワインソース', tagline: 'レトロプラム紅 × オーツ白 × キャラメル銅' },
    ko: { name: '무화과 와인 잼', tagline: '빈티지 무화과 × 오트 크림 × 캐러멜 브론즈' },
    en: { name: 'Fig Wine Compote', tagline: 'Vintage fig berry × oat cream × caramel bronze' },
  },
  'vt-magenta-2': {
    ja: { name: 'くすみピンク古典油絵', tagline: 'スモークモーブ × 和紙生成り × マホガニー' },
    ko: { name: '모브 클래식 유화', tagline: '스모크 모브 × 웜 아이보리 × 마호가니' },
    en: { name: 'Mauve Oil Painting', tagline: 'Smoky mauve rose × warm ecru × deep mahogany' },
  },
  'vt-brown-1': {
    ja: { name: 'キャラメル紅茶ラテ', tagline: 'ローストミルクティー × フォーム白 × 濃キャラメル' },
    ko: { name: '캐러멜 얼그레이 라떼', tagline: '밀크티 베이지 × 아이보리 폼 × 딥 캐러멜' },
    en: { name: 'Caramel Earl Grey', tagline: 'Roasted milk tea × ivory foam × deep caramel' },
  },
  'vt-brown-2': {
    ja: { name: 'ココア生ロール', tagline: '濃厚モカココア × 生クリーム白 × シャンパンゴールド' },
    ko: { name: '코코아 생크림 롤', tagline: '리치 모카 × 생크림 화이트 × 샴페인 골드' },
    en: { name: 'Cocoa Cream Roll', tagline: 'Rich mocha cocoa × fresh cream × champagne gold' },
  },
  'vt-mono-1': {
    ja: { name: 'オーツリネンレース', tagline: 'レトロ麻ベージュ × レース白 × 胡桃濃茶' },
    ko: { name: '오트 린넨 레이스', tagline: '빈티지 린넨 × 크림 레이스 × 월넛 브라운' },
    en: { name: 'Oat Linen Lace', tagline: 'Vintage warm linen × cream lace × walnut brown' },
  },
  'vt-mono-2': {
    ja: { name: 'ヴィンテージフィルム', tagline: '銀グレージュ × アイボリー × アンティーク銅' },
    ko: { name: '올드 필름 그레이지', tagline: '빈티지 실버 그레이 × 아이보리 × 앤틱 골드' },
    en: { name: 'Vintage Film Silver', tagline: 'Warm film greige × ivory ecru × antique bronze' },
  },
};

export function getLocalizedCuratedPaletteText(
  id: string,
  locale: Locale,
  fallbackZh: CuratedLocalizedText
): CuratedLocalizedText {
  if (locale === 'zh-TW') return fallbackZh;
  return CURATED_PALETTE_I18N[id]?.[locale] ?? fallbackZh;
}
