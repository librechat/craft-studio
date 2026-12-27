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

    // 2. 上傳本機小卡 PNG → 確認顯示「本機小卡」與「示範圖」切換鈕
    await photoInput.setInputFiles({
      name: 'idol-card.png',
      mimeType: 'image/png',
      buffer: createDemoPhotocardPng(),
    });
    await expect(page.getByText('本機小卡', { exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: '示範圖' })).toBeVisible();

    // 3. 上傳自定義去背 PNG 配件 → 自動放到畫板（保留原透明度）並可加入配件列
    const customStickerInput = page
      .locator('input[aria-label="上傳自定義透明去背配件圖"]')
      .first();
    await customStickerInput.setInputFiles({
      name: 'oshi-badge.png',
      mimeType: 'image/png',
      buffer: createTransparentStickerPng(),
    });
    await expect(visibleOf(page.getByText('正在上色：oshi-badge #1'))).toBeVisible();
    await expect(visibleOf(page.getByText('目前為原圖色彩'))).toBeVisible();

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
    await expect(page.getByText('本機小卡', { exact: true })).toBeVisible();
    await expect(page.locator('img[alt="卡套內自定義透明片"]')).toBeVisible();
    await expect(
      page.locator('svg[aria-label="自定義上傳裝飾配件圖層"] image')
    ).toHaveCount(1);

    // 6. 點擊「恢復預設」清空所有本機暫存 → 再次重整確認維持全新預設
    await page.getByRole('button', { name: '恢復預設' }).click();
    await expect(page.getByText('示範小卡', { exact: true })).toBeVisible();
    await expect(page.locator('img[alt="卡套內自定義透明片"]')).toHaveCount(0);

    await page.waitForTimeout(450);
    await page.reload();
    await waitForStudioReady(page);
    await expect(page.getByText('示範小卡', { exact: true })).toBeVisible();
    await expect(page.locator('img[alt="卡套內自定義透明片"]')).toHaveCount(0);

    // 強制隱私斷言：整個流程絕無任何圖片外傳封包
    expect(externalOrUploadRequests).toEqual([]);
    expect(errors).toEqual([]);
  });
});
