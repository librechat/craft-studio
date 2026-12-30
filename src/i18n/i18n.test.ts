import { describe, expect, it } from 'vitest';
import { ACCESSORY_GROUPS, ACCESSORY_REGISTRY } from '@/data/accessories';
import { MATERIAL_COLOR_ANCHORS } from '@/data/colorFamilies';
import curatedPalettesRaw from '@/data/curatedPalettes.json';
import { CURATED_MOOD_LABELS } from '@/data/curatedPalettes';
import { BUILTIN_OVERLAY_PRESETS } from '@/data/overlayPresets';
import { createTemplateDesign } from '@/data/templates';
import {
  appendLocaleToUrl,
  CURATED_PALETTE_I18N,
  detectInitialLocale,
  extractLocaleFromSearch,
  formatMessage,
  getCanvasFontSans,
  getLocalizedAccessory,
  getLocalizedAccessoryGroup,
  getLocalizedBorderSegmentLabel,
  getLocalizedCarrierName,
  getLocalizedCommonSwatch,
  getLocalizedCuratedMood,
  getLocalizedCuratedPaletteText,
  getLocalizedMaterialAnchorName,
  getLocalizedOverlayPreset,
  getLocalizedPaletteStyle,
  getLocalizedRibbonPattern,
  getLocalizedTemplate,
  getMessages,
  MESSAGES_BY_LOCALE,
  parseLocaleTag,
  SUPPORTED_LOCALES,
} from '@/i18n';
import {
  ABOUT_PAGE_CONTENT,
  PRIVACY_PAGE_CONTENT,
} from '@/i18n/infoPages';
import {
  classifyMaterialColor,
  generateSupportPaletteList,
  PALETTE_STYLE_ORDER,
} from '@/lib/colorEngine';
import { resolveMaterialSummary } from '@/lib/materialResolver';
import { buildRecipeShareUrl } from '@/lib/recipeShare';
import { RIBBON_PATTERN_LIST } from '@/lib/ribbonPatterns';
import { buildSocialShareText } from '@/lib/shareHelpers';
import type { AccessoryTypeId, TemplateStyleId } from '@/types/canvas';

describe('i18n locale parsing & detection (Milestone 9)', () => {
  it('標準化各種語系縮寫與 BCP-47 標籤', () => {
    expect(parseLocaleTag('zh-TW')).toBe('zh-TW');
    expect(parseLocaleTag('zh-Hant-TW')).toBe('zh-TW');
    expect(parseLocaleTag('zh_HK')).toBe('zh-TW');
    expect(parseLocaleTag('ja')).toBe('ja');
    expect(parseLocaleTag('ja-JP')).toBe('ja');
    expect(parseLocaleTag('jp')).toBe('ja');
    expect(parseLocaleTag('ko')).toBe('ko');
    expect(parseLocaleTag('ko-KR')).toBe('ko');
    expect(parseLocaleTag('kr')).toBe('ko');
    expect(parseLocaleTag('en')).toBe('en');
    expect(parseLocaleTag('en-US')).toBe('en');
    expect(parseLocaleTag('fr-FR')).toBeNull();
    expect(parseLocaleTag('')).toBeNull();
    expect(parseLocaleTag(null)).toBeNull();
  });

  it('偵測優先序嚴格遵守 ?lang= > localStorage > navigator.languages > 非 CJK 預設 en', () => {
    expect(
      detectInitialLocale({
        search: '?lang=ja',
        stored: 'ko',
        navigatorLanguages: ['zh-TW'],
      })
    ).toBe('ja');

    expect(
      detectInitialLocale({
        search: '',
        stored: 'ko',
        navigatorLanguages: ['ja-JP'],
      })
    ).toBe('ko');

    expect(
      detectInitialLocale({
        search: '',
        stored: null,
        navigatorLanguages: ['ja-JP', 'en-US'],
      })
    ).toBe('ja');

    expect(
      detectInitialLocale({
        search: '',
        stored: null,
        navigatorLanguages: ['ko-KR'],
      })
    ).toBe('ko');

    expect(
      detectInitialLocale({
        search: '',
        stored: null,
        navigatorLanguages: ['zh-TW'],
      })
    ).toBe('zh-TW');

    // 法文／西班牙文等非 CJK 瀏覽器自動退回英文，方便全球 X 推廣
    expect(
      detectInitialLocale({
        search: '',
        stored: null,
        navigatorLanguages: ['fr-FR', 'de-DE'],
      })
    ).toBe('en');
  });

  it('URL 參數解析與附加保持 ?r= 參數完整', () => {
    expect(extractLocaleFromSearch('?r=v1_abc&lang=ko')).toBe('ko');
    expect(
      appendLocaleToUrl('https://librechat.github.io/craft-studio/?r=v1_abc', 'ja')
    ).toBe('https://librechat.github.io/craft-studio/?r=v1_abc&lang=ja');
    expect(
      appendLocaleToUrl(
        'https://librechat.github.io/craft-studio/?r=v1_abc&lang=ja',
        'zh-TW'
      )
    ).toBe('https://librechat.github.io/craft-studio/?r=v1_abc&lang=zh-TW');
  });

  it('formatMessage 正確插值所有佔位符並支援 4 語 Canvas 字型堆疊', () => {
    expect(formatMessage('Hello {name}, {count} pcs', { name: 'B8', count: 3 })).toBe(
      'Hello B8, 3 pcs'
    );
    for (const loc of SUPPORTED_LOCALES) {
      expect(getCanvasFontSans(loc).length).toBeGreaterThan(10);
      expect(getMessages(loc).meta.pageTitle.length).toBeGreaterThan(5);
    }
  });
});

describe('i18n 4 語目錄與 120 組靈感庫完整覆蓋驗證', () => {
  it('120 組 curatedPalettes.json 每一組都具備 ja / ko / en 獨立譯名與標語', () => {
    const rawList = curatedPalettesRaw as Array<{
      id: string;
      name: string;
      tagline: string;
    }>;
    expect(rawList.length).toBe(120);

    for (const entry of rawList) {
      const tr = CURATED_PALETTE_I18N[entry.id];
      expect(tr, `missing curated translation for ${entry.id}`).toBeDefined();

      for (const loc of ['ja', 'ko', 'en'] as const) {
        const localized = getLocalizedCuratedPaletteText(entry.id, loc, {
          name: entry.name,
          tagline: entry.tagline,
        });
        expect(localized.name.trim().length, `${entry.id}:${loc} name`).toBeGreaterThan(0);
        expect(
          localized.tagline.trim().length,
          `${entry.id}:${loc} tagline`
        ).toBeGreaterThan(0);
        expect(localized.name).not.toBe(entry.name);
      }
    }
  });

  it('全部 53 種配件、7 大分類、3 套風格、6 花色、3 內建透明片、31 材料色錨點與 6 常用色皆完整涵蓋 4 語', () => {
    const accessoryIds = Object.keys(ACCESSORY_REGISTRY) as AccessoryTypeId[];
    expect(accessoryIds.length).toBeGreaterThanOrEqual(53);

    for (const loc of SUPPORTED_LOCALES) {
      for (const accId of accessoryIds) {
        const entry = getLocalizedAccessory(accId, loc);
        expect(entry.name.trim().length, `${accId}:${loc}`).toBeGreaterThan(0);
        expect(entry.shortName.trim().length, `${accId}:${loc} short`).toBeGreaterThan(0);
        if (ACCESSORY_REGISTRY[accId].dualColor) {
          expect(entry.dualColor?.primary.trim().length).toBeGreaterThan(0);
          expect(entry.dualColor?.accent.trim().length).toBeGreaterThan(0);
        }
      }

      for (const group of ACCESSORY_GROUPS) {
        const g = getLocalizedAccessoryGroup(group.id, loc);
        expect(g.label.trim().length).toBeGreaterThan(0);
        expect(g.shortLabel.trim().length).toBeGreaterThan(0);
      }

      for (const tplId of ['ribbon_ita', 'cream_glue', 'korean_guka'] as TemplateStyleId[]) {
        const t = getLocalizedTemplate(tplId, loc);
        expect(t.name.trim().length).toBeGreaterThan(0);
        expect(t.description.trim().length).toBeGreaterThan(0);
      }

      for (const pat of RIBBON_PATTERN_LIST) {
        const p = getLocalizedRibbonPattern(pat.id, loc);
        expect(p.name.trim().length).toBeGreaterThan(0);
      }

      for (const ov of Object.values(BUILTIN_OVERLAY_PRESETS)) {
        const o = getLocalizedOverlayPreset(ov.id, loc);
        expect(o.name.trim().length).toBeGreaterThan(0);
      }

      for (const styleId of PALETTE_STYLE_ORDER) {
        const s = getLocalizedPaletteStyle(styleId, loc);
        expect(s.name.trim().length).toBeGreaterThan(0);
      }

      for (const mood of CURATED_MOOD_LABELS) {
        expect(getLocalizedCuratedMood(mood.id, loc).trim().length).toBeGreaterThan(0);
      }

      for (const anchor of MATERIAL_COLOR_ANCHORS) {
        const name = getLocalizedMaterialAnchorName(anchor.id, loc);
        expect(name.trim().length).toBeGreaterThan(0);
        expect(name).not.toBe(anchor.id);
      }

      for (const hex of [
        '#D4AF37',
        '#C8D0D8',
        '#E0A29A',
        '#1F1D24',
        '#FFFFFF',
        '#FAF1E4',
      ]) {
        const sw = getLocalizedCommonSwatch(hex, loc);
        expect(sw.name).not.toBe(hex);
        expect(sw.shortName).not.toBe(hex);
      }
    }
  });

  it('社群分享文案、配方網址與材料清單隨語系正確在地化', () => {
    const design = createTemplateDesign('ribbon_ita');
    const palette = generateSupportPaletteList('#E87996')[0];

    const expectedHashtags: Record<(typeof SUPPORTED_LOCALES)[number], string> = {
      'zh-TW': '#推活',
      ja: '#硬質ケースデコ',
      ko: '#탑꾸',
      en: '#toploaderdeco',
    };

    for (const loc of SUPPORTED_LOCALES) {
      const shareUrl = buildRecipeShareUrl(
        'https://librechat.github.io/craft-studio/',
        {
          design,
          supportSeedHex: '#E87996',
          supportSeedSource: 'extracted',
          activePaletteStyleId: 'idol_stage',
        },
        loc
      );
      if (loc === 'zh-TW') {
        expect(shareUrl).not.toContain('lang=');
      } else {
        expect(shareUrl).toContain(`lang=${loc}`);
      }

      const caption = buildSocialShareText({
        templateId: 'ribbon_ita',
        palette,
        decorCount: design.decorItems.length,
        locale: loc,
        recipeUrl: shareUrl,
        includeRecipeUrl: true,
      });
      expect(caption).toContain(expectedHashtags[loc]);
      expect(caption).toContain(shareUrl);

      const materials = resolveMaterialSummary(design, null, loc);
      expect(materials.length).toBeGreaterThan(2);
      expect(classifyMaterialColor('#E87996', loc).name.length).toBeGreaterThan(0);
    }

    // 確認英文與韓文材料清單無跨語系字元或日文全形中點（・）殘留（含花色前綴情境）
    const patternedDesign = createTemplateDesign('ribbon_ita');
    patternedDesign.borderSegments = patternedDesign.borderSegments.map((seg) =>
      seg.id === 'ribbon_outer' ? { ...seg, pattern: 'plaid' } : seg
    );
    const enMaterials = resolveMaterialSummary(patternedDesign, null, 'en');
    for (const item of enMaterials) {
      expect(item.itemName).not.toMatch(/[\u4e00-\u9fff\u3040-\u30ff\uac00-\ud7af]/);
      expect(item.quantityHint).not.toMatch(/[\u4e00-\u9fff\u3040-\u30ff\uac00-\ud7af]/);
      if (item.suggestedColorName) {
        expect(item.suggestedColorName).not.toMatch(/[\u4e00-\u9fff\u3040-\u30ff\uac00-\ud7af]/);
      }
    }
    const koMaterials = resolveMaterialSummary(patternedDesign, null, 'ko');
    for (const item of koMaterials) {
      expect(item.itemName).not.toContain('・');
      expect(item.itemName).not.toMatch(/[\u4e00-\u9fff\u3040-\u30ff]/);
    }

    // 驗證四語緞帶採購單位已在地化（台灣碼 / 日本 1m / 韓國 1마 / 歐美 yd）
    const getOuterQty = (loc: (typeof SUPPORTED_LOCALES)[number]) =>
      resolveMaterialSummary(design, null, loc).find(
        (m) => m.id === 'mat-border-ribbon-outer'
      )?.quantityHint ?? '';
    expect(getOuterQty('zh-TW')).toContain('碼');
    expect(getOuterQty('ja')).toContain('1m');
    expect(getOuterQty('ko')).toContain('1마');
    expect(getOuterQty('en')).toContain('yd');
  });
});

function flattenLeaves(
  obj: Record<string, unknown>,
  prefix = ''
): Array<[string, string]> {
  const out: Array<[string, string]> = [];
  for (const [k, v] of Object.entries(obj)) {
    const path = prefix ? `${prefix}.${k}` : k;
    if (typeof v === 'string') {
      out.push([path, v]);
    } else if (v && typeof v === 'object') {
      out.push(...flattenLeaves(v as Record<string, unknown>, path));
    }
  }
  return out;
}

function extractPlaceholders(str: string): string[] {
  const matches = str.match(/\{(\w+)\}/g) ?? [];
  return Array.from(new Set(matches)).sort();
}

describe('i18n 語系洩漏防呆與 {placeholder} 一致性驗證（M9 細修）', () => {
  const HANZI_RE = /[\u4e00-\u9fff]/;
  const KANA_RE = /[\u3040-\u30ff]/;
  const HANGUL_RE = /[\uac00-\ud7af]/;
  const TAIWAN_ONLY_TERMS_RE =
    /硬卡套|應援|貼紙|色票|小卡|咕卡|本機|透明片|超商|滑桿|復原|反復原|偏色|緞帶|蕾絲|點綴|請選擇|自訂|重設|歸位|匯出|儲存|下載|香檳|閃膜|落書心|珠鎖|金鎖|自由色|内蔵|試着|星河|星際|電音|夜幕|極光|緋紅|暖陽|泡白珠|学院柄|レース条/;

  it('所有 UI 字典鍵值與 {placeholder} 佔位符於四語間 100% 同步無遺漏', () => {
    const baseEntries = flattenLeaves(
      MESSAGES_BY_LOCALE['zh-TW'] as unknown as Record<string, unknown>
    );
    const baseMap = new Map(baseEntries);
    expect(baseEntries.length).toBeGreaterThan(200);

    for (const loc of ['ja', 'ko', 'en'] as const) {
      const targetEntries = flattenLeaves(
        MESSAGES_BY_LOCALE[loc] as unknown as Record<string, unknown>
      );
      const targetMap = new Map(targetEntries);
      expect(targetEntries.length, `${loc} leaf count`).toBe(baseEntries.length);

      for (const [key, zhVal] of baseMap) {
        const val = targetMap.get(key);
        expect(val, `missing key ${key} in ${loc}`).toBeDefined();
        expect(val!.trim().length, `empty key ${key} in ${loc}`).toBeGreaterThan(0);

        const zhPh = extractPlaceholders(zhVal);
        const locPh = extractPlaceholders(val!);
        expect(locPh, `placeholder mismatch at ${loc}:${key}`).toEqual(zhPh);
      }
    }
  });

  it('英／韓／日全量字典、目錄與 120 組靈感庫皆無跨語系字元洩漏或繁中殘留', () => {
    const collectAllStringsForLocale = (
      loc: 'ja' | 'ko' | 'en'
    ): Array<[string, string]> => {
      const items: Array<[string, string]> = [];

      // 1. UI Messages
      for (const [k, v] of flattenLeaves(
        MESSAGES_BY_LOCALE[loc] as unknown as Record<string, unknown>
      )) {
        items.push([`messages.${k}`, v]);
      }

      // 2. Carrier & Templates
      items.push(['carrier.b8', getLocalizedCarrierName('b8_toploader', loc)]);
      for (const tplId of ['ribbon_ita', 'cream_glue', 'korean_guka'] as TemplateStyleId[]) {
        const t = getLocalizedTemplate(tplId, loc);
        items.push(
          [`template.${tplId}.name`, t.name],
          [`template.${tplId}.shortName`, t.shortName],
          [`template.${tplId}.badge`, t.badge],
          [`template.${tplId}.description`, t.description]
        );
      }

      // 3. Ribbon patterns, overlays, groups, accessories
      for (const pat of RIBBON_PATTERN_LIST) {
        const p = getLocalizedRibbonPattern(pat.id, loc);
        items.push(
          [`pattern.${pat.id}.name`, p.name],
          [`pattern.${pat.id}.shortName`, p.shortName],
          [`pattern.${pat.id}.description`, p.description]
        );
      }
      for (const ov of Object.values(BUILTIN_OVERLAY_PRESETS)) {
        const o = getLocalizedOverlayPreset(ov.id, loc);
        items.push(
          [`overlay.${ov.id}.name`, o.name],
          [`overlay.${ov.id}.shortName`, o.shortName],
          [`overlay.${ov.id}.description`, o.description]
        );
      }
      for (const grp of ACCESSORY_GROUPS) {
        const g = getLocalizedAccessoryGroup(grp.id, loc);
        items.push(
          [`group.${grp.id}.label`, g.label],
          [`group.${grp.id}.shortLabel`, g.shortLabel]
        );
      }
      for (const accId of Object.keys(ACCESSORY_REGISTRY) as AccessoryTypeId[]) {
        const a = getLocalizedAccessory(accId, loc);
        items.push(
          [`accessory.${accId}.name`, a.name],
          [`accessory.${accId}.shortName`, a.shortName]
        );
        if (a.dualColor) {
          items.push(
            [`accessory.${accId}.dual.primary`, a.dualColor.primary],
            [`accessory.${accId}.dual.accent`, a.dualColor.accent]
          );
        }
      }

      // 4. Border segments
      for (const segId of [
        'ribbon_lace_skirt',
        'ribbon_outer',
        'ribbon_mid',
        'ribbon_inner',
        'cream_odd',
        'cream_even',
        'rhinestone_base',
        'rhinestone_gems',
      ]) {
        items.push([`border.${segId}`, getLocalizedBorderSegmentLabel(segId, loc)]);
      }

      // 5. Palette styles, moods, 31 material anchors, 6 common swatches
      for (const styleId of PALETTE_STYLE_ORDER) {
        const s = getLocalizedPaletteStyle(styleId, loc);
        items.push(
          [`style.${styleId}.name`, s.name],
          [`style.${styleId}.shortName`, s.shortName],
          [`style.${styleId}.tagline`, s.tagline]
        );
      }
      for (const mood of CURATED_MOOD_LABELS) {
        items.push([`mood.${mood.id}`, getLocalizedCuratedMood(mood.id, loc)]);
      }
      for (const anchor of MATERIAL_COLOR_ANCHORS) {
        items.push([
          `anchor.${anchor.id}`,
          getLocalizedMaterialAnchorName(anchor.id, loc),
        ]);
      }
      for (const hex of [
        '#D4AF37',
        '#C8D0D8',
        '#E0A29A',
        '#1F1D24',
        '#FFFFFF',
        '#FAF1E4',
      ]) {
        const sw = getLocalizedCommonSwatch(hex, loc);
        items.push([`common.${hex}.name`, sw.name], [`common.${hex}.short`, sw.shortName]);
      }

      // 6. 120 Curated palettes
      for (const [id, entry] of Object.entries(CURATED_PALETTE_I18N)) {
        items.push(
          [`curated.${id}.name`, entry[loc].name],
          [`curated.${id}.tagline`, entry[loc].tagline]
        );
      }

      // 7. About & Privacy pages (M10)
      const about = ABOUT_PAGE_CONTENT[loc];
      items.push(
        ['about.pageTitle', about.pageTitle],
        ['about.title', about.title],
        ['about.lead', about.lead],
        ['about.ctaLabel', about.ctaLabel],
        ['about.stepsHeading', about.stepsHeading],
        ['about.faqHeading', about.faqHeading]
      );
      about.steps.forEach((s, i) => {
        items.push([`about.steps[${i}].title`, s.title], [`about.steps[${i}].body`, s.body]);
      });
      about.faqs.forEach((f, i) => {
        items.push([`about.faqs[${i}].q`, f.q], [`about.faqs[${i}].a`, f.a]);
        f.bullets?.forEach((b, bi) =>
          items.push([`about.faqs[${i}].bullets[${bi}]`, b])
        );
      });

      const privacy = PRIVACY_PAGE_CONTENT[loc];
      items.push(
        ['privacy.pageTitle', privacy.pageTitle],
        ['privacy.title', privacy.title],
        ['privacy.updatedLabel', privacy.updatedLabel],
        ['privacy.summaryCallout', privacy.summaryCallout]
      );
      privacy.sections.forEach((sec) => {
        items.push([`privacy.${sec.id}.title`, sec.title]);
        sec.paragraphs.forEach((p, i) => items.push([`privacy.${sec.id}.p[${i}]`, p]));
        sec.bullets?.forEach((b, i) => items.push([`privacy.${sec.id}.b[${i}]`, b]));
        sec.links?.forEach((l, i) => items.push([`privacy.${sec.id}.l[${i}]`, l.label]));
      });

      return items;
    };

    const violations: string[] = [];

    for (const [key, val] of collectAllStringsForLocale('en')) {
      if (HANZI_RE.test(val) || KANA_RE.test(val) || HANGUL_RE.test(val)) {
        violations.push(`[en] ${key}: "${val}"`);
      }
    }
    for (const [key, val] of collectAllStringsForLocale('ko')) {
      if (HANZI_RE.test(val) || KANA_RE.test(val)) {
        violations.push(`[ko] ${key}: "${val}"`);
      }
    }
    for (const [key, val] of collectAllStringsForLocale('ja')) {
      if (HANGUL_RE.test(val) || TAIWAN_ONLY_TERMS_RE.test(val)) {
        violations.push(`[ja] ${key}: "${val}"`);
      }
    }

    expect(violations, violations.join('\n')).toEqual([]);
  });

  it('使用指南與隱私權政策不含過深工程術語（OKLCH / CIEDE2000 / IndexedDB / localStorage）', () => {
    const FORBIDDEN_JARGON = /OKLCH|CIEDE2000|IndexedDB|localStorage|createObjectURL|File API|Canvas 2D/i;
    for (const loc of SUPPORTED_LOCALES) {
      const aboutText = JSON.stringify(ABOUT_PAGE_CONTENT[loc]);
      const privacyText = JSON.stringify(PRIVACY_PAGE_CONTENT[loc]);
      expect(aboutText, `jargon in about:${loc}`).not.toMatch(FORBIDDEN_JARGON);
      expect(privacyText, `jargon in privacy:${loc}`).not.toMatch(FORBIDDEN_JARGON);
    }
  });
});
