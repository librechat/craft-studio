import { expect, test } from '@playwright/test';
import { attachErrorCollector, createDemoPhotocardPng, visibleOf } from './helpers';

test.describe('Milestone 10 漸進增強資訊彈窗、獨立指南與隱私頁、上傳自動切調色盤與 SEO 驗證', () => {
  test('頂欄 ? 與頁尾連結於站內彈出 Panel（不離開畫布且保留復原歷史），並支援「獨立頁面開啟」與四語切換', async ({
    page,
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

    // 先做一次編輯操作建立 1 步復原歷史（驗證點開 Panel 不會重置復原堆疊）
    await visibleOf(page.getByRole('button', { name: '開啟', exact: true })).click();
    const undoBtn = page.getByRole('button', { name: '復原上一步' });
    await expect(undoBtn).toBeEnabled();

    // 1. 點擊頂欄「?」按鈕 → 彈出「簡易使用說明」Panel（四大步驟＋FAQ）
    const guideBtn = page.getByRole('button', { name: '開啟簡易使用說明' });
    await expect(guideBtn).toBeVisible();
    await guideBtn.click();

    const guideDialog = page.getByRole('dialog', { name: '簡易使用說明' });
    await expect(guideDialog).toBeVisible();
    await expect(guideDialog.getByText('1. 上傳小卡')).toBeVisible();
    await expect(guideDialog.getByText('2. 挑選配色')).toBeVisible();
    await expect(guideDialog.getByText('3. 選擇邊框與配件')).toBeVisible();
    await expect(guideDialog.getByText('4. 匯出與分享')).toBeVisible();
    await expect(guideDialog.getByText('常見問題（FAQ）')).toBeVisible();
    await expect(guideDialog.locator('a[href="/about/"]')).toBeVisible();
    await guideDialog.getByRole('button', { name: '關閉使用說明' }).click();
    await expect(guideDialog).toHaveCount(0);

    // 2. 左鍵點擊主頁頁尾「隱私權政策」→ 漸進增強站內彈出隱私權 Panel（不離開 / 且保留復原歷史！）
    await visibleOf(page.locator('footer a[href="/privacy/"]')).click();
    await expect(page).toHaveURL(/\/$/);
    const privacyDialog = page.getByRole('dialog', { name: '隱私權政策' });
    await expect(privacyDialog).toBeVisible();
    await expect(privacyDialog.locator('strong', { hasText: '完全不包含' })).toBeVisible();
    await expect(
      privacyDialog.locator('a[href="https://adssettings.google.com/"]')
    ).toBeVisible();
    await expect(privacyDialog.locator('a[href="/privacy/"]')).toBeVisible();
    // 政策防呆：彈窗內絕不得出現任何廣告容器
    await expect(privacyDialog.locator('[data-adsense-placement]')).toHaveCount(0);
    await privacyDialog.getByRole('button', { name: '關閉隱私權政策' }).click();
    await expect(privacyDialog).toHaveCount(0);

    // 確認關閉 Panel 後仍在主頁且 1 步復原歷史完好保留
    await expect(undoBtn).toBeEnabled();

    // 3. 分享彈窗內也明確顯示「不包含」小卡照片之粗體簡易說明
    await page.getByRole('button', { name: '匯出' }).click();
    await page.getByRole('menuitem', { name: /分享到社群/ }).click();
    const shareDialog = page.getByRole('dialog');
    await expect(shareDialog).toBeVisible();
    await expect(shareDialog.locator('strong', { hasText: '不包含' })).toBeVisible();
    await shareDialog.getByRole('button', { name: '關閉視窗' }).click();
    await expect(shareDialog).toHaveCount(0);

    // 4. 點擊頁尾「關於與使用指南」彈出 Panel → 再點「獨立頁面開啟」進入真實 /about/ 靜態頁
    await visibleOf(page.locator('footer a[href="/about/"]')).click();
    const aboutDialog = page.getByRole('dialog', { name: '簡易使用說明' });
    await expect(aboutDialog).toBeVisible();
    await aboutDialog.getByRole('link', { name: '獨立頁面開啟' }).click();

    await expect(page).toHaveURL(/\/about\/?$/);
    await expect(page.getByRole('heading', { level: 1 })).toContainText('MiruDeck');
    await expect(page).toHaveTitle(/關於與使用指南｜MiruDeck/);

    const aboutOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1
    );
    expect(aboutOverflow).toBe(false);

    // 切換至 English 並確認文案與標題同步切換
    await page.getByRole('button', { name: '切換介面語言' }).click();
    await page.getByRole('menuitemradio', { name: 'English' }).click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('About MiruDeck');
    await expect(page).toHaveTitle(/About & Guide｜MiruDeck/);

    // 前往獨立 /privacy/ 頁（保留 English 語系），驗證粗體 "never included" 與官方廣告退出連結
    await page.getByRole('link', { name: 'Privacy Policy' }).click();
    await expect(page).toHaveURL(/\/privacy\/?$/);
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Privacy Policy');
    await expect(page.locator('strong', { hasText: 'never included' })).toBeVisible();
    await expect(page.locator('a[href="https://adssettings.google.com/"]')).toBeVisible();

    const privacyOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1
    );
    expect(privacyOverflow).toBe(false);

    // 切至日本語確認隱私頁粗體「一切含まれません」與返回工作室
    await page.getByRole('button', { name: 'Switch language' }).click();
    await page.getByRole('menuitemradio', { name: '日本語' }).click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'ja');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('プライバシーポリシー');
    await expect(page.locator('strong', { hasText: '一切含まれません' })).toBeVisible();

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

  test('上傳本機小卡後，手機自動切換至「調色盤」、桌機切回「整卡應援配方」', async ({
    page,
    isMobile,
  }) => {
    const errors = attachErrorCollector(page);
    await page.goto('/');
    await page.locator('svg[data-border-segment], g[data-border-segment]').first().waitFor({
      state: 'visible',
      timeout: 15_000,
    });

    if (isMobile) {
      const mobileNav = page.getByRole('navigation', { name: '手機版工作區工具分頁' });
      const borderTab = mobileNav.getByRole('button', { name: /邊框/ });
      const paletteTab = mobileNav.getByRole('button', { name: /調色盤/ });
      await expect(borderTab).toHaveAttribute('aria-pressed', 'true');

      // 上傳小卡後應自動切至「調色盤」讓使用者選色
      const photoInput = page.locator('input[aria-label="選擇本機偶像小卡照片"]');
      await photoInput.setInputFiles({
        name: 'idol-card.png',
        mimeType: 'image/png',
        buffer: createDemoPhotocardPng(),
      });
      await expect(paletteTab).toHaveAttribute('aria-pressed', 'true');
    } else {
      // 桌機先切至「單件換色」，上傳小卡後應自動切回「整卡應援配方」
      const partTab = visibleOf(page.getByRole('tab', { name: '單件換色' }));
      const globalTab = visibleOf(page.getByRole('tab', { name: '整卡應援配方' }));
      await partTab.click();
      await expect(partTab).toHaveAttribute('aria-selected', 'true');

      const photoInput = page.locator('input[aria-label="選擇本機偶像小卡照片"]');
      await photoInput.setInputFiles({
        name: 'idol-card.png',
        mimeType: 'image/png',
        buffer: createDemoPhotocardPng(),
      });
      await expect(globalTab).toHaveAttribute('aria-selected', 'true');
    }

    expect(errors).toEqual([]);
  });

  test('四語頂欄與頁尾在桌機寬版與 390px 手機皆單行不換行、零溢位', async ({
    page,
  }) => {
    const errors = attachErrorCollector(page);
    const locales = [
      { lang: 'zh-TW', guideAria: '開啟簡易使用說明', guideTitle: '簡易使用說明' },
      { lang: 'ja', guideAria: 'かんたん使い方ガイドを開く', guideTitle: 'かんたん使い方ガイド' },
      { lang: 'ko', guideAria: '간단 사용 가이드 열기', guideTitle: '간단 사용 가이드' },
      { lang: 'en', guideAria: 'Open quick guide', guideTitle: 'Quick Guide' },
    ] as const;

    for (const item of locales) {
      await page.goto(`/?lang=${item.lang}`);
      await page.locator('svg[data-border-segment], g[data-border-segment]').first().waitFor({
        state: 'visible',
        timeout: 15_000,
      });

      const layoutMetrics = await page.evaluate(() => {
        const header = document.querySelector('header');
        const h1 = header?.querySelector('h1');
        const buttons = Array.from(header?.querySelectorAll('button') ?? []);
        const vw = window.innerWidth;
        const headerRect = header?.getBoundingClientRect();
        const h1Rect = h1?.getBoundingClientRect();
        const visibleFooters = Array.from(document.querySelectorAll('footer')).filter(
          (f) => f.getBoundingClientRect().height > 0
        );
        const footerRect = visibleFooters[0]?.getBoundingClientRect();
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
          visibleFooterCount: visibleFooters.length,
          footerHeight: footerRect?.height ?? 0,
        };
      });

      expect(layoutMetrics.overflowX, `${item.lang} overflowX`).toBe(false);
      expect(layoutMetrics.headerOverflowRight, `${item.lang} headerOverflowRight`).toBe(false);
      expect(layoutMetrics.anyButtonClipped, `${item.lang} anyButtonClipped`).toBe(false);
      expect(layoutMetrics.h1Truncated, `${item.lang} h1Truncated`).toBe(false);
      expect(layoutMetrics.h1VisibleWidth, `${item.lang} h1VisibleWidth`).toBeGreaterThan(36);
      expect(layoutMetrics.headerHeight, `${item.lang} headerHeight`).toBeLessThanOrEqual(72);
      expect(layoutMetrics.visibleFooterCount, `${item.lang} visibleFooterCount`).toBe(1);
      expect(layoutMetrics.footerHeight, `${item.lang} footerHeight`).toBeLessThanOrEqual(48);

      // 驗證 ? 按鈕可順利彈出簡易說明
      await page.getByRole('button', { name: item.guideAria }).click();
      await expect(page.getByRole('dialog', { name: item.guideTitle })).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(page.getByRole('dialog', { name: item.guideTitle })).toHaveCount(0);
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
