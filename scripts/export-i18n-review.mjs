/**
 * 自動從 src/i18n/ 匯出四語（繁中 / 日本語 / 한국어 / English）完整對照審校表至 docs/I18N_REVIEW_TABLE.md。
 * 執行指令：npm run i18n:review
 * 特色：零外部相依（Node 24 原生 TypeScript 支援）、每次改動字典後重跑即可保持最新，方便交由異模型／DeepL／母語玩家審校。
 */
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const ROOT = process.cwd();
const toUrl = (rel) => pathToFileURL(path.resolve(ROOT, rel)).href;

const [
  { ZH_TW_MESSAGES },
  { JA_MESSAGES },
  { KO_MESSAGES },
  { EN_MESSAGES },
  catalog,
  { CURATED_PALETTE_I18N },
  { MATERIAL_COLOR_ANCHORS },
] = await Promise.all([
  import(toUrl('src/i18n/messages/zh-TW.ts')),
  import(toUrl('src/i18n/messages/ja.ts')),
  import(toUrl('src/i18n/messages/ko.ts')),
  import(toUrl('src/i18n/messages/en.ts')),
  import(toUrl('src/i18n/catalog.ts')),
  import(toUrl('src/i18n/curatedNames.ts')),
  import(toUrl('src/data/colorFamilies.ts')),
]);

const curatedPalettesRaw = JSON.parse(
  fs.readFileSync(path.resolve(ROOT, 'src/data/curatedPalettes.json'), 'utf8')
);

const LOCALES = ['zh-TW', 'ja', 'ko', 'en'];
const MESSAGES = {
  'zh-TW': ZH_TW_MESSAGES,
  ja: JA_MESSAGES,
  ko: KO_MESSAGES,
  en: EN_MESSAGES,
};

function esc(val) {
  return String(val ?? '')
    .replace(/\|/g, '\\|')
    .replace(/\r?\n/g, '<br>');
}

function mdTable(headers, rows) {
  const head = `| ${headers.map(esc).join(' | ')} |`;
  const sep = `| ${headers.map(() => ':---').join(' | ')} |`;
  const body = rows.map((r) => `| ${r.map(esc).join(' | ')} |`).join('\n');
  return `${head}\n${sep}\n${body}`;
}

const SECTION_TITLES = {
  meta: '站點標題、品牌與隱私承諾（meta）',
  header: '統一頂欄與匯出選單（header）',
  banners: '提示與還原通知條（banners）',
  mobile: '手機版抽屜與分頁（mobile）',
  stage: 'B8 畫布互動與操作把手（stage）',
  inspector: '風格、三層邊框與配件庫（inspector）',
  palette: 'OKLCH 配色與單件換色面板（palette）',
  overlay: '卡套內透明片面板（overlay）',
  exportModal: 'PNG 施工圖匯出與社群分享彈窗（exportModal）',
  stencilModal: 'A4 1:1 描圖輔助底紙彈窗與圖面文字（stencilModal）',
  share: '社群分享預填文案與 Hashtags（share）',
  materials: '材料清單與在地化採購單位（materials）',
  errors: '錯誤防呆提示（errors）',
  footer: '頁尾、關於與隱私導覽（footer）',
};

const lines = [];
lines.push('# 推活 B8 硬卡套試妝工作室 — 四語文案對照審校表（M9）');
lines.push('');
lines.push(
  '> 本檔案由 `npm run i18n:review`（`scripts/export-i18n-review.mjs`）直接自 `src/i18n/` 自動生成，供繁中開發者檢視、交付異模型（Claude / GPT / DeepL）交叉盲審，或交由日／韓／英母語推活玩家校對使用。'
);
lines.push('');

// 1. 異模型盲審 Prompt
lines.push('## 0. 一鍵交叉盲審 Prompt 範本（直接複製給其他 AI 模型審校）');
lines.push('');
lines.push('將下方段落與欲審校的表格一起貼給另一個 AI（例如 Claude / ChatGPT / DeepL Write），即可快速抓出非母語翻譯腔或圈內不用詞：');
lines.push('');
lines.push('```text');
lines.push(
  '你是熟悉推活／偶像周邊 DIY 文化（日本：推し活・硬質ケースデコ・トレカデコ；韓國：덕질・탑꾸・포카꾸미기；歐美：K-pop toploader deco / photocard deco）的在地母語編輯。'
);
lines.push(
  '以下是一個「B8 硬卡套線上試妝與配色工具」的四語對照表。請只針對【日本語 / 한국어 / English（請自選欲審語系）】逐行檢查：'
);
lines.push('1. 是否有像機器翻譯／翻譯腔、母語玩家不會這樣說的詞？');
lines.push('2. 手作與推活圈專用術語（如緞帶裙邊、寶石花盤扣、荷葉擠花、透明片、1:1底紙）是否符合當地圈內慣用語？');
lines.push('3. 是否有長度過長容易在手機 390px 按鈕爆版的詞？');
lines.push('4. 僅列出「建議修改的 Key、目前文案、建議改法、原因」，沒問題的請略過，並務必保留 {變數} 佔位符原樣。');
lines.push('```');
lines.push('');

// 2. 推活圈四語核心詞彙表
lines.push('## 1. 推活圈四語核心術語詞彙表（Glossary）');
lines.push('');
lines.push(
  mdTable(
    ['概念說明', '繁中（台灣）', '日本語（推し活）', '한국어（덕질/탑꾸）', 'English (K-pop / DIY)'],
    [
      ['B8 硬卡套載體', 'B8 硬卡套', 'B8 硬質ケース', 'B8 탑로더', 'B8 Toploader'],
      ['卡套裝飾文化', '推活 / 咕卡 / 痛卡套', '推し活 / 硬質ケースデコ / トレカデコ', '덕질 / 탑꾸 / 포카꾸미기', 'Toploader Deco / Polco / Photocard Deco'],
      ['偶像代表色', '應援主色 / 本命色', '推し色 / メンカラ', '최애색 / 응원색', 'Bias Color / Member Color'],
      ['絲帶痛卡套', '絲帶痛卡套風', 'フリルリボン風', '리본 탑꾸 스타일', 'Ruffle Ribbon Deco'],
      ['奶油膠浮雕', '奶油膠浮雕風（荷葉花嘴）', 'ホイップデコ風（フリル口金）', '데코덴 크림 스타일（프릴 깍지）', 'Decoden Cream (Ruffle Tip)'],
      ['韓系貼紙咕卡', '韓系貼紙咕卡風', '韓国風シールデコ', '키치 스티커 탑꾸', 'K-Style Sticker Deco (Polco)'],
      ['寶石中心配件', '寶石花盤扣', 'センターパーツ（ビジュー）', '보석 센터파츠', 'Center Gem / Cameo'],
      ['卡套內透明片', '卡套內透明片（拍立得／閃膜）', 'クリアシート（チェキ風枠／ホログラムシート）', '내부 투명 필름（폴라로이드／홀로그램）', 'Clear Overlay / Holo Sleeve'],
      ['緞帶採購單位', '碼（1 碼 = 36 吋 ≈ 91cm）', '10cm 単位 / 1m', '1마（碼） / 1m', 'Yard (yd) / cm'],
      ['1:1 列印底紙', '1:1 描圖輔助底紙（支援 7-11 ibon）', '1:1 実寸配置ガイド台紙（ネップリ・100%原寸）', '1:1 실물 배치 가이드（실제 크기 100%）', '1:1 Printable Placement Guide (Actual Size 100%)'],
    ]
  )
);
lines.push('');

// 3. Section A: UI Messages
lines.push('## 2. 介面與輸出文案四語對照表（`src/i18n/messages/*.ts`）');
lines.push('');
for (const [sectionKey, zhSection] of Object.entries(ZH_TW_MESSAGES)) {
  lines.push(`### 2.${Object.keys(ZH_TW_MESSAGES).indexOf(sectionKey) + 1} ${SECTION_TITLES[sectionKey] ?? sectionKey}`);
  lines.push('');
  const rows = Object.keys(zhSection).map((leafKey) => [
    `\`${sectionKey}.${leafKey}\``,
    MESSAGES['zh-TW'][sectionKey][leafKey],
    MESSAGES.ja[sectionKey][leafKey],
    MESSAGES.ko[sectionKey][leafKey],
    MESSAGES.en[sectionKey][leafKey],
  ]);
  lines.push(mdTable(['Key', '繁中 (zh-TW)', '日本語 (ja)', '한국어 (ko)', 'English (en)'], rows));
  lines.push('');
}

// 4. Section B: Catalog
lines.push('## 3. 風格、花色、透明片、配件與色系目錄（`src/i18n/catalog.ts`）');
lines.push('');

lines.push('### 3.1 卡套風格套版（3 套）');
lines.push('');
lines.push(
  mdTable(
    ['Template ID', '繁中', '日本語', '한국어', 'English'],
    ['ribbon_ita', 'cream_glue', 'korean_guka'].map((id) => [
      `\`${id}\``,
      ...LOCALES.map((loc) => {
        const t = catalog.getLocalizedTemplate(id, loc);
        return `**${t.name}**（${t.shortName}）<br>${t.description}`;
      }),
    ])
  )
);
lines.push('');

lines.push('### 3.2 緞帶花色／紋理（6 款）');
lines.push('');
lines.push(
  mdTable(
    ['Pattern ID', '繁中（全名／短標）', '日本語', '한국어', 'English'],
    ['solid', 'gold_edge', 'plaid', 'gingham', 'stripe', 'sheer_organdy'].map((id) => [
      `\`${id}\``,
      ...LOCALES.map((loc) => {
        const p = catalog.getLocalizedRibbonPattern(id, loc);
        return `${p.name} / \`${p.shortName}\``;
      }),
    ])
  )
);
lines.push('');

lines.push('### 3.3 內建透明片（3 款）');
lines.push('');
lines.push(
  mdTable(
    ['Preset ID', '繁中', '日本語', '한국어', 'English'],
    ['polaroid_frame', 'lace_window', 'holo_sparkle'].map((id) => [
      `\`${id}\``,
      ...LOCALES.map((loc) => {
        const o = catalog.getLocalizedOverlayPreset(id, loc);
        return `**${o.name}**（${o.shortName}）<br>${o.description}`;
      }),
    ])
  )
);
lines.push('');

lines.push('### 3.4 配件庫 7 大分類');
lines.push('');
lines.push(
  mdTable(
    ['Group ID', '繁中（全名／膠囊短標）', '日本語', '한국어', 'English'],
    catalog.LOCALIZED_ACCESSORY_GROUP_IDS.map((id) => [
      `\`${id}\``,
      ...LOCALES.map((loc) => {
        const g = catalog.getLocalizedAccessoryGroup(id, loc);
        return `${g.label} / \`${g.shortLabel}\``;
      }),
    ])
  )
);
lines.push('');

lines.push(`### 3.5 全部 ${catalog.LOCALIZED_ACCESSORY_IDS.length} 款配件（含雙色通道名稱）`);
lines.push('');
lines.push(
  mdTable(
    ['Accessory ID', '繁中', '日本語', '한국어', 'English'],
    catalog.LOCALIZED_ACCESSORY_IDS.map((id) => [
      `\`${id}\``,
      ...LOCALES.map((loc) => {
        const a = catalog.getLocalizedAccessory(id, loc);
        const dual = a.dualColor
          ? `<br>*(${a.dualColor.primary} / ${a.dualColor.accent})*`
          : '';
        return `${a.name} / \`${a.shortName}\`${dual}`;
      }),
    ])
  )
);
lines.push('');

lines.push('### 3.6 5 套 OKLCH 應援配色風格 ＋ 5 大靈感分類');
lines.push('');
lines.push(
  mdTable(
    ['Style / Mood ID', '繁中', '日本語', '한국어', 'English'],
    [
      ...['idol_stage', 'morandi_soft', 'dark_academy', 'y2k_sweet_cool', 'macaron_duo'].map(
        (id) => [
          `\`style:${id}\``,
          ...LOCALES.map((loc) => {
            const s = catalog.getLocalizedPaletteStyle(id, loc);
            return `**${s.name}**（${s.shortName}）<br>${s.tagline}`;
          }),
        ]
      ),
      ...['sweet', 'fresh', 'dreamy', 'cool', 'vintage'].map((mood) => [
        `\`mood:${mood}\``,
        ...LOCALES.map((loc) => catalog.getLocalizedCuratedMood(mood, loc)),
      ]),
    ]
  )
);
lines.push('');

lines.push('### 3.7 31 組 CIEDE2000 材料基準色名 ＋ 6 款常用色');
lines.push('');
lines.push(
  mdTable(
    ['Color ID / Hex', '繁中', '日本語', '한국어', 'English'],
    [
      ...MATERIAL_COLOR_ANCHORS.map((a) => [
        `\`${a.id}\` (${a.hex})`,
        ...LOCALES.map((loc) => catalog.getLocalizedMaterialAnchorName(a.id, loc)),
      ]),
      ...['#D4AF37', '#C8D0D8', '#E0A29A', '#1F1D24', '#FFFFFF', '#FAF1E4'].map((hex) => [
        `\`common:${hex}\``,
        ...LOCALES.map((loc) => {
          const sw = catalog.getLocalizedCommonSwatch(hex, loc);
          return `${sw.name} / \`${sw.shortName}\``;
        }),
      ]),
    ]
  )
);
lines.push('');

// 5. Section C: 120 Curated Palettes
lines.push(`## 4. 靈感配色庫完整四語對照表（共 ${curatedPalettesRaw.length} 組）`);
lines.push('');
lines.push('<details>');
lines.push(`<summary>點此展開全部 ${curatedPalettesRaw.length} 組靈感配色庫四語對照表</summary>`);
lines.push('');
lines.push(
  mdTable(
    ['ID / Mood', '繁中 (zh-TW)', '日本語 (ja)', '한국어 (ko)', 'English (en)'],
    curatedPalettesRaw.map((entry) => {
      const tr = CURATED_PALETTE_I18N[entry.id];
      return [
        `\`${entry.id}\` (${entry.mood})`,
        `**${entry.name}**<br>${entry.tagline}`,
        `**${tr.ja.name}**<br>${tr.ja.tagline}`,
        `**${tr.ko.name}**<br>${tr.ko.tagline}`,
        `**${tr.en.name}**<br>${tr.en.tagline}`,
      ];
    })
  )
);
lines.push('');
lines.push('</details>');
lines.push('');

const outPath = path.resolve(ROOT, 'docs/I18N_REVIEW_TABLE.md');
fs.writeFileSync(outPath, lines.join('\n'), 'utf8');
console.log(
  `[i18n:review] 已生成 ${path.relative(ROOT, outPath)}（UI ${Object.values(ZH_TW_MESSAGES).reduce((n, s) => n + Object.keys(s).length, 0)} 項、配件 ${catalog.LOCALIZED_ACCESSORY_IDS.length} 項、色名 ${MATERIAL_COLOR_ANCHORS.length} 項、靈感庫 ${curatedPalettesRaw.length} 組）`
);
