import { describe, expect, it } from 'vitest';
import {
  DEFAULT_CUSTOM_STICKER_TEXT,
  escapeSvgXmlText,
  MAX_CUSTOM_TEXT_LENGTH,
  normalizeCustomTextFont,
  renderCustomTextStickerDecor,
  sanitizeCustomStickerText,
} from './customTextSticker';

describe('customTextSticker (Milestone 12.5 CP5 自訂短字貼紙清理、防注入與渲染)', () => {
  it('將輸入文字裁切至最多 12 字元、移除控制字元，空白時退回預設字樣', () => {
    expect(sanitizeCustomStickerText('')).toBe(DEFAULT_CUSTOM_STICKER_TEXT);
    expect(sanitizeCustomStickerText('   ')).toBe(DEFAULT_CUSTOM_STICKER_TEXT);
    expect(sanitizeCustomStickerText('', { allowEmpty: true })).toBe('');
    expect(sanitizeCustomStickerText('ABCDEFGHIJKLMNOP')).toBe('ABCDEFGHIJKL');
    expect(Array.from(sanitizeCustomStickerText('推し活大好き✨💖🎂123456')).length).toBe(
      MAX_CUSTOM_TEXT_LENGTH
    );
    expect(sanitizeCustomStickerText('HI\nTHERE\t!')).toBe('HI THERE !');
  });

  it('嚴格跳脫 SVG / XML 特殊字元防範注入', () => {
    const malicious = '<script>&"\'</script>';
    const escaped = escapeSvgXmlText(malicious);
    expect(escaped).not.toContain('<script>');
    expect(escaped).toContain('&lt;script&gt;&amp;&quot;&#39;&lt;/script&gt;');

    const svg = renderCustomTextStickerDecor({
      instanceId: 'txt-1',
      typeId: 'sticker_custom_text',
      label: '自訂短字 #1',
      x: 190,
      y: 450,
      scale: 1,
      rotation: 0,
      color: '#E87996',
      accentColor: '#FFFFFF',
      customText: '<A&B>',
      textFontStyle: 'block',
    });
    expect(svg).toContain('&lt;A&amp;B&gt;');
    expect(svg).not.toContain('<A&B>');
    expect(svg).toContain('#E87996');
    expect(svg).toContain('#FFFFFF');
  });

  it('支援圓體／黑體／明體，舊版手寫與未知字體代碼安全降級為 rounded', () => {
    expect(normalizeCustomTextFont('block')).toBe('block');
    expect(normalizeCustomTextFont('serif')).toBe('serif');
    expect(normalizeCustomTextFont('handwritten')).toBe('rounded');
    expect(normalizeCustomTextFont('unknown_font')).toBe('rounded');
  });
});
