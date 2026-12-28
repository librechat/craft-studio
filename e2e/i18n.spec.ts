import { expect, test } from '@playwright/test';
import { attachErrorCollector, visibleOf } from './helpers';

async function waitForAnyStudioReady(page: import('@playwright/test').Page) {
  await page.locator('svg[data-border-segment], g[data-border-segment]').first().waitFor({
    state: 'visible',
    timeout: 15_000,
  });
  await page
    .locator('.animate-pulse')
    .first()
    .waitFor({ state: 'hidden', timeout: 10_000 })
    .catch(() => {});
}

test.describe('Milestone 9 多語言支援（繁中 / 日本語 / 한국어 / English）', () => {
  test('支援 ?lang=ja|ko|en 推廣直連、零水平溢位，且非繁中語系自動隱藏 7-11 ibon', async ({
    page,
  }) => {
    const errors = attachErrorCollector(page);

    const cases = [
      {
        lang: 'ja',
        htmlLang: 'ja',
        exportBtn: '保存・共有',
        stencilMenu: /1:1 実寸台紙/,
        stencilPdfBtn: /印刷用 A4 PDF/,
        closeBtn: '閉じる',
      },
      {
        lang: 'ko',
        htmlLang: 'ko',
        exportBtn: '내보내기',
        stencilMenu: /1:1 실물 가이드/,
        stencilPdfBtn: /인쇄용 A4 PDF/,
        closeBtn: '창 닫기',
      },
      {
        lang: 'en',
        htmlLang: 'en',
        exportBtn: 'Export',
        stencilMenu: /1:1 Print Guide/,
        stencilPdfBtn: /Download A4 PDF/,
        closeBtn: 'Close modal',
      },
    ] as const;

    for (const c of cases) {
      await page.goto(`/?lang=${c.lang}`);
      await waitForAnyStudioReady(page);

      await expect(page.locator('html')).toHaveAttribute('lang', c.htmlLang);
      await expect(page.getByRole('button', { name: c.exportBtn })).toBeVisible();

      // 無論桌機或 390px 手機都不得有水平溢位
      const hasOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth + 1
      );
      expect(hasOverflow, `horizontal overflow in ${c.lang}`).toBe(false);

      // 開啟 1:1 底紙彈窗：確認顯示在地化 PDF 下載鈕且隱藏台灣限定 7-11 ibon 鈕
      await page.getByRole('button', { name: c.exportBtn }).click();
      await page.getByRole('menuitem', { name: c.stencilMenu }).click();
      const dialog = page.getByRole('dialog');
      await expect(dialog).toBeVisible();
      await expect(dialog.getByRole('button', { name: c.stencilPdfBtn })).toBeVisible();
      await expect(dialog.getByRole('button', { name: /ibon/i })).toHaveCount(0);
      await dialog.getByRole('button', { name: c.closeBtn }).click();
      await expect(dialog).toHaveCount(0);
    }

    expect(errors).toEqual([]);
  });

  test('頂欄語系選單可切換並於重整後保留，且社群分享帶入對應語系 hashtag 與 &lang= 配方連結', async ({
    page,
  }) => {
    const errors = attachErrorCollector(page);
    await page.goto('/');
    await waitForAnyStudioReady(page);

    // 繁中下開啟 1:1 底紙應看得到 7-11 ibon 按鈕
    await page.getByRole('button', { name: '匯出' }).click();
    await page.getByRole('menuitem', { name: /1:1 描圖底紙/ }).click();
    const zhStencilDialog = page.getByRole('dialog');
    await expect(zhStencilDialog.getByRole('button', { name: /7-11 ibon/ })).toBeVisible();
    await zhStencilDialog.getByRole('button', { name: '關閉視窗' }).click();

    // 透過頂欄語系切換器切至「日本語」
    await page.getByRole('button', { name: '切換介面語言' }).click();
    await page.getByRole('menuitemradio', { name: '日本語' }).click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'ja');
    await expect(page.getByRole('button', { name: '保存・共有' })).toBeVisible();

    // 重新整理後應從 localStorage 記住日本語
    await page.reload();
    await waitForAnyStudioReady(page);
    await expect(page.locator('html')).toHaveAttribute('lang', 'ja');
    await expect(page.getByRole('button', { name: '保存・共有' })).toBeVisible();

    // 開啟分享彈窗，確認日文 hashtag（#硬質ケースデコ）與配方連結含 &lang=ja
    await page.getByRole('button', { name: '保存・共有' }).click();
    await page.getByRole('menuitem', { name: /SNSでシェア/ }).click();
    const shareDialog = page.getByRole('dialog');
    await expect(shareDialog).toBeVisible();
    const caption = await shareDialog.locator('textarea').inputValue();
    expect(caption).toContain('#硬質ケースデコ');
    expect(caption).toContain('lang=ja');
    await shareDialog.getByRole('button', { name: '閉じる' }).click();

    // 再切至 English 確認單件換色／靈感庫等文案同步切換
    await page.getByRole('button', { name: '表示言語を切り替え' }).click();
    await page.getByRole('menuitemradio', { name: 'English' }).click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(visibleOf(page.getByRole('button', { name: 'Export' }))).toBeVisible();

    expect(errors).toEqual([]);
  });

  test('英文瀏覽器初次造訪無 ?lang= 時自動偵測進入 English 介面', async ({
    browser,
  }) => {
    const context = await browser.newContext({
      locale: 'en-US',
      viewport: { width: 1280, height: 860 },
    });
    try {
      const enPage = await context.newPage();
      const errors = attachErrorCollector(enPage);
      await enPage.goto('/');
      await waitForAnyStudioReady(enPage);

      await expect(enPage.locator('html')).toHaveAttribute('lang', 'en');
      await expect(enPage.getByRole('button', { name: 'Export' })).toBeVisible();
      await expect(enPage.getByRole('button', { name: 'Upload Card' })).toBeVisible();
      expect(errors).toEqual([]);
    } finally {
      await context.close();
    }
  });
});
