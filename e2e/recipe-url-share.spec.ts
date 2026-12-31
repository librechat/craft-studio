import { expect, test } from '@playwright/test';
import {
  attachErrorCollector,
  clickBowWingOnCanvas,
  clickCanvasBorderSegment,
  ribbonBorderControls,
  visibleOf,
  waitForStudioReady,
} from './helpers';

test.describe('URL 配方分享與跨環境還原（M7 + M8.7）', () => {
  test('分享開關切換正常，新視窗開啟 ?r=v1_... 完整還原三層邊框、花色與內建透明片，損毀網址安全降級', async ({
    browser,
    page,
  }) => {
    const errors = attachErrorCollector(page);
    await page.goto('/');
    await waitForStudioReady(page);

    // 1. 建立非預設三層絲帶邊框＋多花色＋內建透明片配方
    const ribbonBox = ribbonBorderControls(page);
    await ribbonBox.getByRole('button', { name: '開啟', exact: true }).click();
    await ribbonBox.getByRole('button', { name: '雙層', exact: true }).click();
    await ribbonBox.getByRole('button', { name: '細蕾絲', exact: true }).click();

    await clickCanvasBorderSegment(page, 'ribbon_outer');
    await visibleOf(page.getByRole('button', { name: '學院格', exact: true })).click();

    await clickCanvasBorderSegment(page, 'ribbon_mid');
    await visibleOf(page.getByRole('button', { name: '微透雪紡', exact: true })).click();

    await clickBowWingOnCanvas(page, 'bow-1');
    await visibleOf(page.getByRole('button', { name: '棋盤格', exact: true })).click();

    await visibleOf(page.getByRole('button', { name: /拍立得白邊/ })).click();

    // 2. 開啟「分享到社群」彈窗，測試帶入配方網址開關（關閉時須同步隱藏配方連結與複製鈕）
    await page.getByRole('button', { name: '匯出' }).click();
    await page.getByRole('menuitem', { name: /分享到社群/ }).click();

    const dialog = page.getByRole('dialog', { name: '匯出設計圖與社群分享' });
    await expect(dialog).toBeVisible();

    const recipeSwitch = dialog.getByRole('switch', {
      name: '切換分享內文是否帶入同款配方網址',
    });
    await expect(recipeSwitch).toHaveAttribute('aria-checked', 'true');
    const copyRecipeBtn = dialog.getByRole('button', { name: /複製配方連結/ });
    await expect(copyRecipeBtn).toBeVisible();

    // 擷取顯示中的專屬配方網址
    const sharedUrl = (
      await dialog.locator('span.font-mono', { hasText: '?r=v1_' }).innerText()
    ).trim();
    expect(sharedUrl).toContain('?r=v1_');

    // 關閉開關後，配方網址與複製鈕均不應顯示
    await recipeSwitch.click();
    await expect(recipeSwitch).toHaveAttribute('aria-checked', 'false');
    await expect(copyRecipeBtn).toHaveCount(0);

    // 3. 在全新乾淨瀏覽器環境（無快取）開啟配方網址，驗證 100% 還原
    const freshContext = await browser.newContext({
      viewport: { width: 1280, height: 860 },
      locale: 'zh-TW',
    });
    try {
      const guestPage = await freshContext.newPage();
      const guestErrors = attachErrorCollector(guestPage);
      await guestPage.goto(sharedUrl);
      await waitForStudioReady(guestPage);

      await expect(
        guestPage.getByText('已套用分享連結中的 B8 硬卡套配方！')
      ).toBeVisible();

      const guestSvg = guestPage.locator('svg[aria-label="B8 硬卡套裝飾圖層"]');
      await expect(
        guestSvg.locator('g[data-border-segment="ribbon_lace_skirt"]')
      ).toHaveCount(1);
      await expect(
        guestSvg.locator('g[data-border-segment="ribbon_outer"]')
      ).toHaveCount(1);
      await expect(
        guestSvg.locator('g[data-border-segment="ribbon_mid"]')
      ).toHaveCount(1);
      await expect(
        guestSvg.locator('g[data-border-segment="ribbon_inner"]')
      ).toHaveCount(1);
      await expect(
        guestSvg.locator('pattern[id^="rp-border-ribbon_outer-plaid-"]')
      ).toHaveCount(1);
      await expect(
        guestSvg.locator('pattern[id^="rp-border-ribbon_mid-sheer_organdy-"]')
      ).toHaveCount(1);
      await expect(
        guestSvg.locator('pattern[id^="rp-bow-1-p-gingham-"]')
      ).toHaveCount(1);
      await expect(guestPage.locator('img[alt="卡套內自定義透明片"]')).toBeVisible();

      // 4. 損毀參數防呆：開啟無效 ?r=v1_broken 應安全降級且不崩潰
      await guestPage.goto('/?r=v1_broken_invalid_payload');
      await waitForStudioReady(guestPage);
      await expect(guestPage.getByText(/分享配方連結不完整/)).toBeVisible();
      await expect(guestSvg).toBeVisible();

      expect(guestErrors).toEqual([]);
    } finally {
      await freshContext.close();
    }

    expect(errors).toEqual([]);
  });
});
