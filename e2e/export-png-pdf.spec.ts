import fs from 'node:fs/promises';
import { expect, test } from '@playwright/test';
import {
  attachErrorCollector,
  clickCanvasBorderSegment,
  ribbonBorderControls,
  visibleOf,
  waitForStudioReady,
} from './helpers';

test.describe('PNG 施工圖與 1:1 A4 描圖輔助底紙匯出（Chromium ＋ Mobile WebKit）', () => {
  test('套用三層邊框與緞帶花色後可完整匯出非空白 1080×1350 PNG 施工圖與有效 A4 PDF 底紙', async ({
    page,
    isMobile,
  }) => {
    const errors = attachErrorCollector(page);
    await page.goto('/');
    await waitForStudioReady(page);

    // 1. 先切為三層絲帶邊框＋學院格花色，實測含 SVG <defs><pattern> 之跨引擎 Canvas 匯出相容性
    const ribbonBox = ribbonBorderControls(page);
    await ribbonBox.getByRole('button', { name: '開啟', exact: true }).click();
    await ribbonBox.getByRole('button', { name: '雙層', exact: true }).click();

    await clickCanvasBorderSegment(page, 'ribbon_outer');
    if (isMobile) {
      await page
        .locator('[data-quick-swatch-bar="true"]')
        .getByRole('button', { name: /前往完整調色盤/ })
        .click();
    }
    await visibleOf(page.getByRole('button', { name: '學院格', exact: true })).click();

    // 2. 匯出 M4 PNG 施工圖（1080×1350）
    await page.getByRole('button', { name: '匯出' }).click();
    await page.getByRole('menuitem', { name: /匯出施工圖 \(PNG\)/ }).click();

    const pngDialog = page.getByRole('dialog', { name: '匯出施工圖與社群分享' });
    await expect(pngDialog).toBeVisible();

    const pngPreview = pngDialog.locator('img[alt="B8 硬卡套試妝施工圖 PNG"]');
    await expect(pngPreview).toBeVisible({ timeout: 20_000 });

    // 驗證合成尺寸精準為 1080×1350 且畫面確實有豐富色彩（絕非空白／全白破圖）
    const pngMetrics = await pngPreview.evaluate((imgEl) => {
      const img = imgEl as HTMLImageElement;
      const canvas = document.createElement('canvas');
      canvas.width = 64;
      canvas.height = 80;
      const ctx = canvas.getContext('2d');
      if (!ctx) return { w: img.naturalWidth, h: img.naturalHeight, nonWhite: 0 };
      ctx.drawImage(img, 0, 0, 64, 80);
      const { data } = ctx.getImageData(0, 0, 64, 80);
      let nonWhite = 0;
      for (let i = 0; i < data.length; i += 4) {
        if (data[i] < 245 || data[i + 1] < 245 || data[i + 2] < 245) {
          nonWhite += 1;
        }
      }
      return { w: img.naturalWidth, h: img.naturalHeight, nonWhite };
    });
    expect(pngMetrics.w).toBe(1080);
    expect(pngMetrics.h).toBe(1350);
    expect(pngMetrics.nonWhite).toBeGreaterThan(500);

    // 驗證點擊下載按鈕產出合法 PNG 檔案（PNG 檔頭 89 50 4E 47）
    const [pngDownload] = await Promise.all([
      page.waitForEvent('download'),
      pngDialog.getByRole('button', { name: '下載 PNG 施工圖' }).click(),
    ]);
    expect(pngDownload.suggestedFilename()).toMatch(/\.png$/i);
    const pngPath = await pngDownload.path();
    expect(pngPath).toBeTruthy();
    const pngBytes = await fs.readFile(pngPath!);
    expect(pngBytes.length).toBeGreaterThan(20_000);
    expect(pngBytes.subarray(0, 4).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47]))).toBe(
      true
    );

    await pngDialog.getByRole('button', { name: '關閉視窗' }).click();
    await expect(pngDialog).toHaveCount(0);

    // 3. 匯出 M5 A4 1:1 描圖輔助底紙：測試「隱藏小卡隱私模式」＋「黑白省墨」＋下載合法 A4 PDF
    await page.getByRole('button', { name: '匯出' }).click();
    await page.getByRole('menuitem', { name: /1:1 描圖底紙 \(A4\)/ }).click();

    const stencilDialog = page.getByRole('dialog', {
      name: '匯出 1:1 實體尺寸 B8 描圖輔助底紙',
    });
    await expect(stencilDialog).toBeVisible();
    const stencilPreview = stencilDialog.locator(
      'img[alt="A4 1:1 B8 實體描圖輔助底紙預覽"]'
    );
    await expect(stencilPreview).toBeVisible({ timeout: 20_000 });

    // 切換「隱藏小卡照片」並切換為「黑白省墨」
    await stencilDialog
      .getByRole('button', { name: /左側對照圖顯示小卡照片/ })
      .click();
    await expect(stencilDialog.getByText('已開啟隱私保護：')).toBeVisible();
    await expect(stencilPreview).toBeVisible({ timeout: 20_000 });

    await stencilDialog.getByRole('button', { name: /黑白省墨/ }).click();
    await expect(stencilPreview).toBeVisible({ timeout: 20_000 });

    const [pdfDownload] = await Promise.all([
      page.waitForEvent('download'),
      stencilDialog.getByRole('button', { name: /下載 A4 列印用 PDF/ }).click(),
    ]);
    expect(pdfDownload.suggestedFilename()).toMatch(/\.pdf$/i);
    const pdfPath = await pdfDownload.path();
    expect(pdfPath).toBeTruthy();
    const pdfBytes = await fs.readFile(pdfPath!);
    expect(pdfBytes.length).toBeGreaterThan(10_000);
    expect(pdfBytes.subarray(0, 8).toString('ascii')).toBe('%PDF-1.4');

    expect(errors).toEqual([]);
  });
});
