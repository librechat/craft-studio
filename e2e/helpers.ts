import zlib from 'node:zlib';
import type { Locator, Page } from '@playwright/test';

// ============================================================================
// 零二進位依賴的純 Node PNG 測試圖產生器（供小卡、去背配件、全版透明片上傳測試）
// ============================================================================

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) {
      c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i += 1) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

export function createTestPngBuffer(
  width: number,
  height: number,
  pixelAt: (x: number, y: number) => [number, number, number, number]
): Buffer {
  const rowSize = 1 + width * 4;
  const raw = Buffer.alloc(rowSize * height);
  for (let y = 0; y < height; y += 1) {
    const rowStart = y * rowSize;
    raw[rowStart] = 0; // filter: None
    for (let x = 0; x < width; x += 1) {
      const [r, g, b, a] = pixelAt(x, y);
      const offset = rowStart + 1 + x * 4;
      raw[offset] = r;
      raw[offset + 1] = g;
      raw[offset + 2] = b;
      raw[offset + 3] = a;
    }
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  return Buffer.concat([
    signature,
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', zlib.deflateSync(raw)),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

/** 產生直式人像風格測試小卡（柔白底＋中央鮮明藍紫主體＋金色焦點，便於測試取色與裁切） */
export function createDemoPhotocardPng(): Buffer {
  return createTestPngBuffer(180, 250, (x, y) => {
    const inBody = x > 45 && x < 135 && y > 60 && y < 220;
    const inAccent = x > 70 && x < 110 && y > 95 && y < 145;
    if (inAccent) return [242, 198, 72, 255]; // 金色點綴
    if (inBody) return [54, 114, 232, 255]; // 鮮明應援藍主色
    return [248, 245, 250, 255]; // 淺粉白背景
  });
}

/** 產生透明背景去背 PNG 配件（外圈完全透明 Alpha=0，中央實心圓形徽章） */
export function createTransparentStickerPng(): Buffer {
  return createTestPngBuffer(80, 80, (x, y) => {
    const dx = x - 40;
    const dy = y - 40;
    const dist = Math.hypot(dx, dy);
    if (dist <= 26) return [236, 72, 153, 255];
    return [0, 0, 0, 0];
  });
}

/** 產生透明背景全版透明片 PNG（四周細白框＋中央完全透明 Alpha=0） */
export function createTransparentOverlayPng(): Buffer {
  return createTestPngBuffer(120, 170, (x, y) => {
    const isFrame = x < 10 || x >= 110 || y < 10 || y >= 160;
    if (isFrame) return [255, 255, 255, 220];
    return [0, 0, 0, 0];
  });
}

// ============================================================================
// 共用頁面等待與瀏覽器雜訊監聽工具
// ============================================================================

/** 等待工作室完成初次載入、本機快取還原與示範小卡取色 */
export async function waitForStudioReady(page: Page): Promise<void> {
  await page.locator('svg[aria-label="B8 硬卡套裝飾圖層"]').waitFor({
    state: 'visible',
  });
  // 等初始提取主色票動畫（animate-pulse）結束，確保頁面已穩定進入可操作態
  await page
    .locator('.animate-pulse')
    .first()
    .waitFor({ state: 'hidden', timeout: 10_000 })
    .catch(() => {
      // 若取色已於檢查前完成則無需等待
    });
}

/** 掛載 console.error 與 pageerror 監聽器，測試結束後確認零執行期例外 */
export function attachErrorCollector(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (err) => {
    errors.push(`pageerror: ${err.message}`);
  });
  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      errors.push(`console.error: ${msg.text()}`);
    }
  });
  return errors;
}

/** 安全取得桌機或手機可見之元素（因桌機／手機各有一份響應式面板 DOM） */
export function visibleOf(locator: Locator): Locator {
  return locator.filter({ visible: true }).first();
}

/** 取得目前可見之「絲帶邊框三層結構」控制卡 */
export function ribbonBorderControls(page: Page): Locator {
  return visibleOf(
    page.locator('div.rounded-xl').filter({ hasText: '絲帶邊框三層結構' })
  );
}

/**
 * 點擊 B8 畫布上的固定底層邊框分區。
 * 因邊框為中空矩形環（中心位於小卡畫面內），直接點中空 <g> 幾何中心會落到內框底圖，
 * 故直接對該邊框 <g> 派發 click 事件以精準觸發畫布點擊邏輯。
 */
export async function clickCanvasBorderSegment(
  page: Page,
  segmentId: string
): Promise<void> {
  await page
    .locator(
      `svg[aria-label="B8 硬卡套裝飾圖層"] g[data-border-segment="${segmentId}"]`
    )
    .dispatchEvent('click');
}

/**
 * 點擊 B8 畫布上的雙層有尾蝴蝶結左側結耳（避開中央正上方疊放的寶石花盤扣）
 */
export async function clickBowWingOnCanvas(
  page: Page,
  instanceId: string = 'bow-1'
): Promise<void> {
  const bow = page.locator(
    `svg[aria-label="B8 硬卡套裝飾圖層"] g[data-decor-item="${instanceId}"]`
  );
  const box = await bow.boundingBox();
  if (!box) {
    throw new Error(`找不到畫布配件 ${instanceId}`);
  }
  await page.mouse.click(box.x + box.width * 0.16, box.y + box.height * 0.34);
}
