import { describe, expect, it } from 'vitest';
import { createTemplateDesign } from '@/data/templates';
import { SUPPORTED_LOCALES } from '@/i18n';
import {
  buildCraftActionSteps,
  buildTutorialSearchUrl,
  getEssentialCraftTools,
  getEssentialToolsPrintLine,
  resolveCraftShoppingList,
} from './craftGuide';

const HANZI_RE = /[\u4e00-\u9fff]/;
const KANA_RE = /[\u3040-\u30ff]/;
const HANGUL_RE = /[\uac00-\ud7af]/;
const TAIWAN_ONLY_TERMS_RE =
  /硬卡套|應援|貼紙|色票|小卡|咕卡|本機|透明片|超商|滑桿|復原|反復原|偏色|緞帶|蕾絲|點綴|請選擇|自訂|重設|歸位|匯出|儲存|下載/;

describe('craftGuide (M11 找材料清單、新手必備道具、動態開工步驟與抗死鏈教學搜尋)', () => {
  it('四語系皆能為目前設計解析含對應賣場網址的材料清單與 4 項必備道具', () => {
    const design = createTemplateDesign('ribbon_ita');

    for (const locale of SUPPORTED_LOCALES) {
      const materials = resolveCraftShoppingList(design, null, locale);
      expect(materials.length).toBeGreaterThanOrEqual(4);
      for (const item of materials) {
        expect(item.shop, `${locale}:${item.id} shop`).toBeDefined();
        expect(item.shop?.locale).toBe(locale);
        expect(item.shop?.affiliateUrl).toMatch(/^https:\/\//);
      }

      const tools = getEssentialCraftTools(locale);
      expect(tools).toHaveLength(4);
      for (const tool of tools) {
        expect(tool.shop.locale).toBe(locale);
        expect(tool.shop.affiliateUrl).toMatch(/^https:\/\//);
      }

      expect(getEssentialToolsPrintLine(locale).length).toBeGreaterThan(10);
    }

    // 驗證繁中對應台灣蝦皮、日文 Amazon JP、韓文 Coupang、英文 Amazon
    expect(resolveCraftShoppingList(design, null, 'zh-TW')[0].shop?.platform).toBe('shopee');
    expect(resolveCraftShoppingList(design, null, 'ja')[0].shop?.platform).toBe('amazon_jp');
    expect(resolveCraftShoppingList(design, null, 'ko')[0].shop?.platform).toBe('coupang');
    expect(resolveCraftShoppingList(design, null, 'en')[0].shop?.platform).toBe('amazon');
  });

  it('開工步驟會依三層絲帶邊框、韓系風格與透明片動態調整，且四語零洩漏', () => {
    const richRibbon = createTemplateDesign('ribbon_ita');
    richRibbon.ribbonBorderConfig = {
      outerLace: true,
      ribbonLayers: 2,
      innerTrim: 'lace',
    };
    const korean = createTemplateDesign('korean_guka');

    const zhRichSteps = buildCraftActionSteps(richRibbon, null, 'zh-TW');
    expect(zhRichSteps).toHaveLength(4);
    expect(zhRichSteps[1]).toContain('底層大蕾絲');
    expect(zhRichSteps[1]).toContain('雙層');
    expect(zhRichSteps[1]).toContain('細蕾絲');

    const zhKoreanSteps = buildCraftActionSteps(korean, null, 'zh-TW');
    expect(zhKoreanSteps).toHaveLength(4);
    expect(zhKoreanSteps[1]).toContain('細鑽');

    for (const locale of SUPPORTED_LOCALES) {
      const steps = buildCraftActionSteps(richRibbon, null, locale);
      expect(steps).toHaveLength(4);
      const tools = getEssentialCraftTools(locale);
      const tutorial = buildTutorialSearchUrl(richRibbon, locale);
      const texts = [
        ...steps,
        getEssentialToolsPrintLine(locale),
        tutorial.query,
        ...tools.flatMap((t) => [t.name, t.hint, t.shop.shopName]),
      ];

      for (const text of texts) {
        if (locale === 'en') {
          expect(text, `en leak: ${text}`).not.toMatch(HANZI_RE);
          expect(text, `en leak: ${text}`).not.toMatch(KANA_RE);
          expect(text, `en leak: ${text}`).not.toMatch(HANGUL_RE);
        } else if (locale === 'ko') {
          expect(text, `ko leak: ${text}`).not.toMatch(HANZI_RE);
          expect(text, `ko leak: ${text}`).not.toMatch(KANA_RE);
        } else if (locale === 'ja') {
          expect(text, `ja leak: ${text}`).not.toMatch(HANGUL_RE);
          expect(text, `ja leak: ${text}`).not.toMatch(TAIWAN_ONLY_TERMS_RE);
        }
      }
    }
  });

  it('動態教學影片連結指向合法 YouTube 搜尋頁並隨卡套結構變化', () => {
    const simpleRibbon = createTemplateDesign('ribbon_ita');
    simpleRibbon.ribbonBorderConfig = {
      outerLace: false,
      ribbonLayers: 1,
      innerTrim: 'satin',
    };
    const laceRibbon = createTemplateDesign('ribbon_ita');
    laceRibbon.ribbonBorderConfig = {
      outerLace: true,
      ribbonLayers: 2,
      innerTrim: 'lace',
    };

    const tSimple = buildTutorialSearchUrl(simpleRibbon, 'zh-TW');
    const tLace = buildTutorialSearchUrl(laceRibbon, 'zh-TW');
    expect(tSimple.url).toMatch(/^https:\/\/www\.youtube\.com\/results\?search_query=/);
    expect(tLace.url).toMatch(/^https:\/\/www\.youtube\.com\/results\?search_query=/);
    expect(tLace.query).toContain('蕾絲');
    expect(tSimple.query).not.toContain('蕾絲');
  });
});
