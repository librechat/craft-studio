import { expect, test } from '@playwright/test';
import {
  attachErrorCollector,
  createDemoPhotocardPng,
  createTransparentOverlayPng,
  createTransparentStickerPng,
  visibleOf,
  waitForStudioReady,
} from './helpers';

test.describe('本機上傳、隱私零外傳契約、自定義素材與 IndexedDB 重整還原', () => {
  test('上傳小卡／自訂配件／自訂透明片全程零外傳封包，重整自動還原且恢復預設可清空', async ({
    page,
  }) => {
    const errors = attachErrorCollector(page);
    const externalOrUploadRequests: string[] = [];

    page.on('request', (req) => {
      const url = req.url();
      const method = req.method();
      const isLocalAsset =
        url.startsWith('http://127.0.0.1:') ||
        url.startsWith('http://localhost:') ||
        url.startsWith('data:') ||
        url.startsWith('blob:');
      if (!isLocalAsset || (method !== 'GET' && method !== 'HEAD')) {
        externalOrUploadRequests.push(`${method} ${url}`);
      }
    });

    await page.goto('/');
    await waitForStudioReady(page);

    // 1. 非圖片檔防呆：上傳 .txt 顯示錯誤通知且不中斷工作區
    const photoInput = page.locator('input[aria-label="選擇本機偶像小卡照片"]');
    await photoInput.setInputFiles({
      name: 'not-an-image.txt',
      mimeType: 'text/plain',
      buffer: Buffer.from('hello craft studio'),
    });
    await expect(
      page.getByRole('alert').filter({ hasText: '請選擇圖片檔案' })
    ).toBeVisible();

    // 2. 上傳本機小卡 PNG → 確認頂欄「上傳小卡」切換為「更換小卡」，且畫布無多餘示範標籤或安全區按鈕
    await photoInput.setInputFiles({
      name: 'idol-card.png',
      mimeType: 'image/png',
      buffer: createDemoPhotocardPng(),
    });
    await expect(page.locator('header').getByRole('button', { name: /^(更換小卡|換圖)$/ })).toBeVisible();
    await expect(page.getByText('本機小卡', { exact: true })).toHaveCount(0);
    await expect(page.getByText(/臉部安全區/)).toHaveCount(0);

    // 3. 上傳自定義去背 PNG 配件 → 自動放到畫板（保留原透明度、無額外描邊，預設原圖色彩）
    const customStickerInput = page
      .locator('input[aria-label="上傳自定義透明去背配件圖"]')
      .first();
    await customStickerInput.setInputFiles({
      name: 'oshi-badge.png',
      mimeType: 'image/png',
      buffer: createTransparentStickerPng(),
    });
    await expect(visibleOf(page.getByText('正在上色：oshi-badge #1'))).toBeVisible();
    await expect(visibleOf(page.getByText('原圖色彩'))).toBeVisible();

    // 4. 上傳自定義全版透明片 PNG → 顯示於卡套內層且出現「底圖 / 透明片」切換
    const customOverlayInput = page
      .locator('input[aria-label="上傳自定義全版透明底圖"]')
      .first();
    await customOverlayInput.setInputFiles({
      name: 'lace-frame.png',
      mimeType: 'image/png',
      buffer: createTransparentOverlayPng(),
    });
    await expect(page.locator('img[alt="卡套內自定義透明片"]')).toBeVisible();
    await expect(
      page.getByRole('group', { name: '切換卡套內層控制目標' })
    ).toBeVisible();

    // 5. 等待防抖動 IndexedDB 寫入（260ms）後重整頁面，確認照片與自訂素材全數還原
    await page.waitForTimeout(550);
    await page.reload();
    await waitForStudioReady(page);

    await expect(page.getByText(/已自動還原你上次編輯/)).toBeVisible();
    await expect(page.locator('header').getByRole('button', { name: /^(更換小卡|換圖)$/ })).toBeVisible();
    await expect(page.locator('img[alt="卡套內自定義透明片"]')).toBeVisible();
    await expect(
      page.locator('svg[aria-label="B8 硬卡套裝飾圖層"] g[data-custom-decor="true"] image')
    ).toHaveCount(1);

    // 6. 點擊頂欄「重置全部內容」圖示 → 先彈出二次確認視窗（按取消不會清空，按確定重置才清空）
    await page.getByRole('button', { name: '重置全部內容' }).click();
    const resetDialog = page.getByRole('dialog', { name: '確定要重置全部內容？' });
    await expect(resetDialog).toBeVisible();
    await resetDialog.getByRole('button', { name: '取消' }).click();
    await expect(resetDialog).toHaveCount(0);
    await expect(page.locator('img[alt="卡套內自定義透明片"]')).toBeVisible();

    await page.getByRole('button', { name: '重置全部內容' }).click();
    await expect(resetDialog).toBeVisible();
    await resetDialog.getByRole('button', { name: '確定重置' }).click();
    await expect(page.locator('header').getByRole('button', { name: /^(上傳小卡|上傳)$/ })).toBeVisible();
    await expect(page.locator('img[alt="卡套內自定義透明片"]')).toHaveCount(0);

    await page.waitForTimeout(450);
    await page.reload();
    await waitForStudioReady(page);
    await expect(page.locator('header').getByRole('button', { name: /^(上傳小卡|上傳)$/ })).toBeVisible();
    await expect(page.locator('img[alt="卡套內自定義透明片"]')).toHaveCount(0);

    // 強制隱私斷言：整個流程絕無任何圖片外傳封包
    expect(externalOrUploadRequests).toEqual([]);
    expect(errors).toEqual([]);
  });
});
