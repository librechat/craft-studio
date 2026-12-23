import { describe, expect, it } from 'vitest';
import {
  A4_PT_HEIGHT,
  A4_PT_WIDTH,
  buildSinglePageA4PdfBytes,
  jpegDataUrlToBytes,
} from './pdfBuilder';

describe('pdfBuilder (pure zero-dependency A4 PDF 1.4)', () => {
  it('embeds raw JPEG bytes into a valid single-page A4 PDF with accurate xref offsets', () => {
    // 模擬極簡 JPEG 位元組標頭／尾碼
    const fakeJpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0xff, 0xd9]);
    const pdfBytes = buildSinglePageA4PdfBytes(fakeJpeg, 2480, 3508);
    const pdfText = new TextDecoder('latin1').decode(pdfBytes);

    expect(pdfText.startsWith('%PDF-1.4\n')).toBe(true);
    expect(pdfText).toContain(`/MediaBox [0 0 ${A4_PT_WIDTH} ${A4_PT_HEIGHT}]`);
    expect(pdfText).toContain('/Width 2480 /Height 3508');
    expect(pdfText).toContain(`/Filter /DCTDecode /Length ${fakeJpeg.length}`);
    expect(pdfText.trimEnd().endsWith('%%EOF')).toBe(true);

    // 驗證 xref 偏移位置確實指向各個 "N 0 obj"
    const xrefMatch = pdfText.match(/startxref\n(\d+)\n%%EOF/);
    expect(xrefMatch).not.toBeNull();
    const xrefPos = Number(xrefMatch![1]);
    expect(pdfText.slice(xrefPos, xrefPos + 4)).toBe('xref');

    const objLines = pdfText.slice(xrefPos).match(/(\d{10}) 00000 n /g) ?? [];
    expect(objLines).toHaveLength(5);
    objLines.forEach((entry, idx) => {
      const offset = Number(entry.slice(0, 10));
      expect(pdfText.slice(offset, offset + 7)).toBe(`${idx + 1} 0 obj`);
    });
  });

  it('decodes base64 JPEG data URLs cleanly', () => {
    const sample = 'data:image/jpeg;base64,/9j/2Q==';
    const bytes = jpegDataUrlToBytes(sample);
    expect(Array.from(bytes)).toEqual([0xff, 0xd8, 0xff, 0xd9]);
  });
});
