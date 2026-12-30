import { expect, test } from '@playwright/test';
import { attachErrorCollector } from './helpers';

test.describe('Milestone 10 關於指南、隱私權政策、SEO 與靜態資產驗證', () => {
  test('可透過頂欄 ? 按鈕前往 /about/ 與 /privacy/，四語切換正常、零溢位且可返回工作室', async ({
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

    // 桌機與手機皆可直接點擊頂欄「?」按鈕開啟「使用指南／隱私權政策」選單
    const infoBtn = page.getByRole('button', { name: '使用指南與網站資訊' });
    await expect(infoBtn).toBeVisible();
    await infoBtn.click();

    const infoMenu = page.getByRole('menu', { name: '網站資訊' });
    await expect(infoMenu).toBeVisible();

    // 驗證 ? 下拉選單完全落在可視視窗範圍內（不超出左／右邊界）
    const menuBox = await infoMenu.boundingBox();
    const viewportWidth = await page.evaluate(() => window.innerWidth);
    expect(menuBox).not.toBeNull();
    expect(menuBox!.x).toBeGreaterThanOrEqual(0);
    expect(menuBox!.x + menuBox!.width).toBeLessThanOrEqual(viewportWidth + 1);

    // 桌機版同時確認頁面底部頁尾連結存在
    if (!isMobile) {
      await expect(page.locator('footer a[href="/about/"]')).toBeVisible();
      await expect(page.locator('footer a[href="/privacy/"]')).toBeVisible();
    }

    await infoMenu.getByRole('menuitem', { name: /關於與使用指南/ }).click();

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

  test('頂欄加上 ? 按鈕後，四語在桌機寬版與 390px 手機皆單行不換行、零溢位且選單不裁切', async ({
    page,
  }) => {
    const errors = attachErrorCollector(page);
    const locales = [
      { lang: 'zh-TW', infoAria: '使用指南與網站資訊', menuAria: '網站資訊' },
      { lang: 'ja', infoAria: '使い方・サイト案内を開く', menuAria: 'サイト案内' },
      { lang: 'ko', infoAria: '사용 가이드 및 사이트 안내', menuAria: '사이트 안내' },
      { lang: 'en', infoAria: 'Guide & site info', menuAria: 'Site Info' },
    ] as const;

    for (const item of locales) {
      await page.goto(`/?lang=${item.lang}`);
      await page.locator('svg[data-border-segment], g[data-border-segment]').first().waitFor({
        state: 'visible',
        timeout: 15_000,
      });

      const headerMetrics = await page.evaluate(() => {
        const header = document.querySelector('header');
        const h1 = header?.querySelector('h1');
        const buttons = Array.from(header?.querySelectorAll('button') ?? []);
        const vw = window.innerWidth;
        const headerRect = header?.getBoundingClientRect();
        const h1Rect = h1?.getBoundingClientRect();
        return {
          overflowX: document.documentElement.scrollWidth > vw + 1,
          headerHeight: headerRect?.height ?? 0,
          headerOverflowRight: (headerRect?.right ?? 0) > vw + 1,
          h1Truncated: h1 ? h1.scrollWidth > h1.clientWidth + 2 : false,
          h1VisibleWidth: h1Rect?.width ?? 0,
          anyButtonClipped: buttons.some((btn) => {
            const r = btn.getBoundingClientRect();
            return r.width > 0 && (r.left < -1 || r.right > vw + 1);
          }),
        };
      });

      expect(headerMetrics.overflowX, `${item.lang} overflowX`).toBe(false);
      expect(headerMetrics.headerOverflowRight, `${item.lang} headerOverflowRight`).toBe(false);
      expect(headerMetrics.anyButtonClipped, `${item.lang} anyButtonClipped`).toBe(false);
      expect(headerMetrics.h1Truncated, `${item.lang} h1Truncated`).toBe(false);
      expect(headerMetrics.h1VisibleWidth, `${item.lang} h1VisibleWidth`).toBeGreaterThan(36);
      expect(headerMetrics.headerHeight, `${item.lang} headerHeight`).toBeLessThanOrEqual(72);

      // 點開 ? 選單檢查不超出左右視窗邊界
      const infoBtn = page.getByRole('button', { name: item.infoAria });
      await infoBtn.click();
      const menu = page.getByRole('menu', { name: item.menuAria });
      await expect(menu).toBeVisible();
      const menuBox = await menu.boundingBox();
      const vw = await page.evaluate(() => window.innerWidth);
      expect(menuBox, `${item.lang} menuBox`).not.toBeNull();
      expect(menuBox!.x, `${item.lang} menu left`).toBeGreaterThanOrEqual(0);
      expect(menuBox!.x + menuBox!.width, `${item.lang} menu right`).toBeLessThanOrEqual(vw + 1);
      await page.keyboard.press('Escape');
      await expect(menu).toHaveCount(0);
    }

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
