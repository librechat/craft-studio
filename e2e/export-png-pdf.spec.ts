import fs from 'node:fs/promises';
import { expect, test } from '@playwright/test';
import {
  attachErrorCollector,
  clickCanvasBorderSegment,
  ribbonBorderControls,
  visibleOf,
  waitForStudioReady,
} from './helpers';

test.describe('精簡設計圖 PNG 與 1:1 A4 描圖底紙（含材料步驟、PNG 輸出與找材料／看教學）', () => {
  test('套用三層邊框與緞帶花色後可完整匯出 1080×1350 精簡設計圖、A4 PDF/PNG 底紙與找材料／看教學入口', async ({
    page,
  }) => {
    const errors = attachErrorCollector(page);
    await page.goto('/');
    await waitForStudioReady(page);

    // 1. 先切為三層絲帶邊框＋學院格花色，實測含 SVG <defs><pattern> 之跨引擎 Canvas 匯出相容性
    const ribbonBox = ribbonBorderControls(page);
    await ribbonBox.getByRole('button', { name: '開啟', exact: true }).click();
    await ribbonBox.getByRole('button', { name: '雙層', exact: true }).click();

    await clickCanvasBorderSegment(page, 'ribbon_outer');
    await visibleOf(page.getByRole('button', { name: '學院格', exact: true })).click();

    // 2. 匯出 M4 精簡設計圖 PNG（1080×1350）
    await page.getByRole('button', { name: '匯出' }).click();
    await page.getByRole('menuitem', { name: /匯出設計圖 \(PNG\)/ }).click();

    const pngDialog = page.getByRole('dialog', { name: '匯出設計圖與社群分享' });
    await expect(pngDialog).toBeVisible();

    const pngPreview = pngDialog.locator('img[alt="B8 硬卡套試妝設計圖 PNG"]');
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
      pngDialog.getByRole('button', { name: '下載 PNG 設計圖' }).click(),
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

    // 3. 匯出 M5 & M11 A4 1:1 描圖輔助底紙：驗證「找材料／看教學」並排入口、「隱藏小卡＋黑白省墨」與 PDF + PNG 雙下載
    await page.getByRole('button', { name: '匯出' }).click();
    await page.getByRole('menuitem', { name: /1:1 描圖底紙/ }).click();

    const stencilDialog = page.getByRole('dialog', {
      name: '匯出 1:1 實體尺寸 B8 描圖輔助底紙',
    });
    await expect(stencilDialog).toBeVisible();
    const stencilPreview = stencilDialog.locator(
      'img[alt="A4 1:1 B8 實體描圖輔助底紙預覽"]'
    );
    await expect(stencilPreview).toBeVisible({ timeout: 20_000 });

    // 驗證「找材料」與「看教學」並排顯示於整個面板最底部（全部列印指令與教學卡之下）
    const pdfBtn = stencilDialog.getByRole('button', { name: /下載 A4 列印用 PDF/ });
    const directPrintBtn = stencilDialog.getByRole('button', { name: '本機直接列印' });
    const findMaterialsBtn = stencilDialog.getByRole('button', { name: '找材料' });
    const tutorialLink = stencilDialog.getByRole('link', { name: '看教學' });
    await findMaterialsBtn.scrollIntoViewIfNeeded();
    await expect(findMaterialsBtn).toBeVisible();
    await expect(tutorialLink).toBeVisible();
    const [pdfBox, printBox, matBox, tutBox] = await Promise.all([
      pdfBtn.boundingBox(),
      directPrintBtn.boundingBox(),
      findMaterialsBtn.boundingBox(),
      tutorialLink.boundingBox(),
    ]);
    expect(pdfBox && printBox && matBox && tutBox).toBeTruthy();
    expect(Math.abs(matBox!.y - tutBox!.y)).toBeLessThan(6);
    expect(tutBox!.x).toBeGreaterThan(matBox!.x);
    expect(matBox!.y).toBeGreaterThan(pdfBox!.y);
    expect(matBox!.y).toBeGreaterThan(printBox!.y);

    const tutorialHref = await tutorialLink.getAttribute('href');
    expect(tutorialHref).toMatch(/^https:\/\/www\.youtube\.com\/results\?search_query=/);

    // 展開「找材料」，驗證動態材料清單（含底層大蕾絲與學院格）、新手必備道具、低調揭露與 sponsored 外連
    await findMaterialsBtn.click();
    await expect(findMaterialsBtn).toHaveAttribute('aria-expanded', 'true');
    await expect(stencilDialog.getByText(/部分為合作賣場連結/)).toBeVisible();
    await expect(stencilDialog.getByText(/底層寬版大蕾絲裙邊/)).toBeVisible();
    await expect(stencilDialog.getByText(/新手必備手作道具/)).toBeVisible();
    const shopLinks = stencilDialog.locator('a[rel*="sponsored"]');
    expect(await shopLinks.count()).toBeGreaterThanOrEqual(5);
    await findMaterialsBtn.click();
    await expect(findMaterialsBtn).toHaveAttribute('aria-expanded', 'false');

    // 切換「隱藏小卡照片」並切換為「黑白省墨」
    await stencilDialog
      .getByRole('button', { name: /左側對照圖顯示小卡照片/ })
      .click();
    await expect(stencilDialog.getByText('已開啟隱私保護：')).toBeVisible();
    await expect(stencilPreview).toBeVisible({ timeout: 20_000 });

    await stencilDialog.getByRole('button', { name: /黑白省墨/ }).click();
    await expect(stencilPreview).toBeVisible({ timeout: 20_000 });

    // 驗證 A4 PDF 下載（%PDF-1.4）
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

    // 驗證描圖底紙彈窗亦支援 A4 PNG 下載（89 50 4E 47）
    const [stencilPngDownload] = await Promise.all([
      page.waitForEvent('download'),
      stencilDialog.getByRole('button', { name: /下載 A4 PNG/ }).click(),
    ]);
    expect(stencilPngDownload.suggestedFilename()).toMatch(/\.png$/i);
    const stencilPngPath = await stencilPngDownload.path();
    expect(stencilPngPath).toBeTruthy();
    const stencilPngBytes = await fs.readFile(stencilPngPath!);
    expect(stencilPngBytes.length).toBeGreaterThan(20_000);
    expect(
      stencilPngBytes.subarray(0, 4).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47]))
    ).toBe(true);

    expect(errors).toEqual([]);
  });
});
