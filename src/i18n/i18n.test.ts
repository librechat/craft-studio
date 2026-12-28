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
  getLocalizedCommonSwatch,
  getLocalizedCuratedMood,
  getLocalizedCuratedPaletteText,
  getLocalizedMaterialAnchorName,
  getLocalizedOverlayPreset,
  getLocalizedPaletteStyle,
  getLocalizedRibbonPattern,
  getLocalizedTemplate,
  getMessages,
  parseLocaleTag,
  SUPPORTED_LOCALES,
} from '@/i18n';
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

    // 確認英文材料清單不含中文殘留
    const enMaterials = resolveMaterialSummary(design, null, 'en');
    for (const item of enMaterials) {
      expect(item.itemName).not.toMatch(/[\u4e00-\u9fff]/);
      expect(item.quantityHint).not.toMatch(/[\u4e00-\u9fff]/);
      if (item.suggestedColorName) {
        expect(item.suggestedColorName).not.toMatch(/[\u4e00-\u9fff]/);
      }
    }
  });
});
