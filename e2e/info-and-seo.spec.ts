import { expect, test } from '@playwright/test';
import { attachErrorCollector } from './helpers';

test.describe('Milestone 10 關於指南、隱私權政策、SEO 與靜態資產驗證', () => {
  test('可從工作室前往 /about/ 與 /privacy/，四語切換正常、零溢位且可返回工作室', async ({
    page,
    isMobile,
  }) => {
    const errors = attachErrorCollector(page);
    const adRequests: string[] = [];
    page.on('request', (req) => {
      if (req.url().includes('googlesyndication.com')) {
        adRequests.push(req.url());
      }
    });

    await page.goto('/');
    await page.locator('svg[data-border-segment], g[data-border-segment]').first().waitFor({
      state: 'visible',
      timeout: 15_000,
    });

    // 桌機從頁尾點擊「關於與使用指南」；手機從頂欄「匯出」選單底部點擊進入
    if (isMobile) {
      await page.getByRole('button', { name: '匯出' }).click();
      await page.getByRole('menuitem', { name: '關於與使用指南' }).click();
    } else {
      await page.getByRole('link', { name: '關於與使用指南' }).click();
    }

    await expect(page).toHaveURL(/\/about\/?$/);
    await expect(page.getByRole('heading', { level: 1 })).toContainText('MiruDeck');
    await expect(page).toHaveTitle(/關於與使用指南｜MiruDeck/);

    // 驗證 /about/ 零水平溢位
    const aboutOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1
    );
    expect(aboutOverflow).toBe(false);

    // 切換至 English 並確認文案與標題同步切換
    await page.getByRole('button', { name: '切換介面語言' }).click();
    await page.getByRole('menuitemradio', { name: 'English' }).click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('About MiruDeck');
    await expect(page).toHaveTitle(/About & Craft Guide｜MiruDeck/);

    // 前往 /privacy/（保留 English 語系）
    await page.getByRole('link', { name: 'Privacy Policy' }).click();
    await expect(page).toHaveURL(/\/privacy\/?$/);
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Privacy Policy');
    await expect(page.locator('a[href="https://adssettings.google.com/"]')).toBeVisible();

    const privacyOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1
    );
    expect(privacyOverflow).toBe(false);

    // 切至日本語確認隱私頁完整在地化
    await page.getByRole('button', { name: 'Switch language' }).click();
    await page.getByRole('menuitemradio', { name: '日本語' }).click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'ja');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('プライバシーポリシー');

    // 點擊頂欄「デコスタジオに戻る」返回工作室首頁
    await page.getByRole('link', { name: 'デコスタジオに戻る' }).first().click();
    await expect(page).toHaveURL(/\/$/);
    await page.locator('svg[data-border-segment], g[data-border-segment]').first().waitFor({
      state: 'visible',
      timeout: 15_000,
    });

    // 未設定 NEXT_PUBLIC_ADSENSE_CLIENT 時絕不可送出任何外部廣告請求，也不得渲染空廣告容器
    expect(adRequests).toEqual([]);
    await expect(page.locator('[data-adsense-placement]')).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test('靜態輸出之 robots.txt、sitemap.xml、og-cover.png 與 OG Meta 皆正確可存取', async ({
    request,
    page,
  }) => {
    const robotsRes = await request.get('/robots.txt');
    expect(robotsRes.status()).toBe(200);
    const robotsText = await robotsRes.text();
    expect(robotsText).toContain('User-Agent: *');
    expect(robotsText).toContain('Sitemap:');

    const sitemapRes = await request.get('/sitemap.xml');
    expect(sitemapRes.status()).toBe(200);
    const sitemapXml = await sitemapRes.text();
    expect(sitemapXml).toContain('/about/');
    expect(sitemapXml).toContain('/privacy/');

    const ogRes = await request.get('/og-cover.png');
    expect(ogRes.status()).toBe(200);
    const ogBuf = await ogRes.body();
    expect(ogBuf.byteLength).toBeGreaterThan(10_000);

    await page.goto('/');
    const ogImage = await page.locator('meta[property="og:image"]').getAttribute('content');
    expect(ogImage).toMatch(/\/og-cover\.png$/);
    const twitterCard = await page.locator('meta[name="twitter:card"]').getAttribute('content');
    expect(twitterCard).toBe('summary_large_image');
  });
});
