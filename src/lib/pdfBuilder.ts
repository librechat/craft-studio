/**
 * 零外部相依之純前端單頁 A4 PDF 1.4 產生器。
 * 直接將 300 DPI Canvas JPEG 位元組封裝為實體 210 × 297 mm（595.28 × 841.89 pt）之 A4 PDF，
 * 讓 7-11 ibon／全家 FamiPort／家用印表機列印時可精準維持 1:1 實體比例。
 */

export const A4_PT_WIDTH = 595.28;
export const A4_PT_HEIGHT = 841.89;

const encoder = new TextEncoder();

function encodeAscii(str: string): Uint8Array {
  return encoder.encode(str);
}

function concatUint8Arrays(chunks: Uint8Array[]): Uint8Array {
  const totalLength = chunks.reduce((sum, c) => sum + c.length, 0);
  const out = new Uint8Array(totalLength);
  let offset = 0;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.length;
  }
  return out;
}

/** 將 `data:image/jpeg;base64,...` 轉為原始 JPEG 位元組 */
export function jpegDataUrlToBytes(dataUrl: string): Uint8Array {
  const commaIdx = dataUrl.indexOf(',');
  if (commaIdx === -1) {
    throw new Error('無效的 JPEG Data URL 格式');
  }
  const base64 = dataUrl.slice(commaIdx + 1);
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

/**
 * 將單張 JPEG 圖片封裝成符合標準之單頁 A4 PDF 二進位檔（Uint8Array）。
 * @param jpegBytes 原始 JPEG 位元組（需為標準基線 DCT JPEG）
 * @param pixelWidth 圖片來源寬度（像素）
 * @param pixelHeight 圖片來源高度（像素）
 */
export function buildSinglePageA4PdfBytes(
  jpegBytes: Uint8Array,
  pixelWidth: number,
  pixelHeight: number
): Uint8Array {
  const safeW = Math.max(1, Math.round(pixelWidth));
  const safeH = Math.max(1, Math.round(pixelHeight));

  const chunks: Uint8Array[] = [];
  const offsets: number[] = [0]; // Object 0 保留
  let byteOffset = 0;

  const pushChunk = (chunk: Uint8Array) => {
    chunks.push(chunk);
    byteOffset += chunk.length;
  };

  // PDF 1.4 標頭（含二進位標記行確保上傳系統辨識為二進位 PDF）
  pushChunk(encodeAscii('%PDF-1.4\n'));
  pushChunk(new Uint8Array([0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a]));

  // Obj 1: Catalog
  offsets.push(byteOffset);
  pushChunk(encodeAscii('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n'));

  // Obj 2: Pages
  offsets.push(byteOffset);
  pushChunk(encodeAscii('2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n'));

  // Obj 3: Page (實體 A4: 210 × 297 mm = 595.28 × 841.89 pt)
  offsets.push(byteOffset);
  pushChunk(
    encodeAscii(
      `3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${A4_PT_WIDTH} ${A4_PT_HEIGHT}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>\nendobj\n`
    )
  );

  // Obj 4: JPEG Image XObject
  offsets.push(byteOffset);
  pushChunk(
    encodeAscii(
      `4 0 obj\n<< /Type /XObject /Subtype /Image /Width ${safeW} /Height ${safeH} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpegBytes.length} >>\nstream\n`
    )
  );
  pushChunk(jpegBytes);
  pushChunk(encodeAscii('\nendstream\nendobj\n'));

  // Obj 5: Page Content Stream（滿版鋪滿實體 A4 MediaBox，零縮放誤差）
  const contentStream = `q\n${A4_PT_WIDTH} 0 0 ${A4_PT_HEIGHT} 0 0 cm\n/Im0 Do\nQ\n`;
  const contentBytes = encodeAscii(contentStream);
  offsets.push(byteOffset);
  pushChunk(
    encodeAscii(`5 0 obj\n<< /Length ${contentBytes.length} >>\nstream\n`)
  );
  pushChunk(contentBytes);
  pushChunk(encodeAscii('endstream\nendobj\n'));

  // Cross-reference table
  const xrefStart = byteOffset;
  const xrefLines = [
    'xref\n',
    `0 ${offsets.length}\n`,
    '0000000000 65535 f \n',
    ...offsets
      .slice(1)
      .map((off) => `${String(off).padStart(10, '0')} 00000 n \n`),
  ];
  pushChunk(encodeAscii(xrefLines.join('')));

  // Trailer
  pushChunk(
    encodeAscii(
      `trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`
    )
  );

  return concatUint8Arrays(chunks);
}

/** 建立可供下載的 `application/pdf` Blob */
export function buildSinglePageA4PdfBlob(
  jpegBytes: Uint8Array,
  pixelWidth: number,
  pixelHeight: number
): Blob {
  const bytes = buildSinglePageA4PdfBytes(jpegBytes, pixelWidth, pixelHeight);
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return new Blob([copy.buffer], { type: 'application/pdf' });
}
