import { expect, test } from '@playwright/test';
import {
  attachErrorCollector,
  clickBowWingOnCanvas,
  clickCanvasBorderSegment,
  visibleOf,
  waitForStudioReady,
} from './helpers';

test.describe('手機／窄版 RWD 一屏雙區工作台（M8.5）', () => {
  test('無水平溢位、底部 4 分頁順序正確、支援收合工具與區分「配件庫 vs 畫板」點選連動', async ({
    page,
  }) => {
    const errors = attachErrorCollector(page);
    await page.goto('/');
    await waitForStudioReady(page);

    // 1. 驗證無水平捲軸溢位，且畫板上方不再顯示跳動的選取公告條
    const hasHorizontalOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1
    );
    expect(hasHorizontalOverflow).toBe(false);
    await expect(page.getByText(/已選取「/)).toHaveCount(0);

    // 2. 驗證底部固定 4 分頁順序：邊框 > 配件 > 透明片 > 調色盤
    const mobileNav = page.getByRole('navigation', { name: '手機版工作區工具分頁' });
    await expect(mobileNav).toBeVisible();
    const tabLabels = await mobileNav.getByRole('button').allInnerTexts();
    expect(tabLabels.map((s) => s.replace(/\d+/g, '').trim())).toEqual([
      '邊框',
      '配件',
      '透明片',
      '調色盤',
    ]);

    // 2.5 開啟「底層大蕾絲」→ 自動選中該邊框分區並浮現情境快選色條（不跳離邊框分頁）
    await visibleOf(page.getByRole('button', { name: '開啟', exact: true })).click();
    const borderQuickBar = page.locator('[data-quick-swatch-bar="true"]');
    await expect(borderQuickBar).toBeVisible();
    await expect(borderQuickBar).toContainText('底層大蕾絲裙邊');
    await expect(borderQuickBar.locator('[data-quick-group="recipe"] button')).toHaveCount(3);
    // 關閉回原狀，不影響後續測試
    await visibleOf(page.getByRole('button', { name: '無', exact: true }).first()).click();
    await expect(borderQuickBar).toHaveCount(0);

    // 3. 驗證三段式工具抽屜高度（收合 0% ↔ 標準 35% ↔ 加高瀏覽 62%），且收合時畫板高度明顯放大
    const drawer = page.locator('[data-drawer-height]');
    const stageCard = page.locator('svg[aria-label="B8 硬卡套裝飾圖層"]');
    await expect(drawer).toHaveAttribute('data-drawer-height', 'standard');
    const beforeBox = await stageCard.boundingBox();
    const standardDrawerBox = await drawer.boundingBox();
    expect(beforeBox).not.toBeNull();
    expect(standardDrawerBox).not.toBeNull();

    await page.getByRole('button', { name: '收合工具' }).click();
    await expect(drawer).toHaveAttribute('data-drawer-height', 'collapsed');
    await expect(page.getByRole('button', { name: '展開工具' })).toBeVisible();
    const collapsedBox = await stageCard.boundingBox();
    expect(collapsedBox).not.toBeNull();
    expect(collapsedBox!.height).toBeGreaterThan(beforeBox!.height);

    await page.getByRole('button', { name: '展開工具' }).click();
    await expect(drawer).toHaveAttribute('data-drawer-height', 'standard');

    // 加高至 62% 瀏覽模式
    await page.getByRole('button', { name: '加高' }).click();
    await expect(drawer).toHaveAttribute('data-drawer-height', 'tall');
    const tallDrawerBox = await drawer.boundingBox();
    expect(tallDrawerBox).not.toBeNull();
    expect(tallDrawerBox!.height).toBeGreaterThan(standardDrawerBox!.height + 80);

    // 4. 來源區分連動 ＋ 橫向分類膠囊 ＋ 加高模式點選配件自動縮回 35%：
    //    (A) 切到「配件」分頁：顯示橫向分類膠囊，點「使用中」配件輪替高亮但不跳去調色盤
    const accessoriesTab = mobileNav.getByRole('button', { name: /配件/ });
    const paletteTab = mobileNav.getByRole('button', { name: /調色盤/ });
    await accessoriesTab.click();
    await expect(accessoriesTab).toHaveAttribute('aria-pressed', 'true');

    const pillList = page.getByRole('tablist', { name: '手機配件分類' });
    await expect(pillList).toBeVisible();
    // 驗證橫向分類膠囊支援按鈕捲動（桌機窄版滑鼠也能順利捲動）
    const scrollRightBtn = page.getByRole('button', { name: '向右捲動分類' });
    await expect(scrollRightBtn).toBeVisible();
    await scrollRightBtn.click();
    await expect
      .poll(() => pillList.evaluate((el) => el.scrollLeft))
      .toBeGreaterThan(0);
    await page.getByRole('button', { name: '向左捲動分類' }).click();

    await visibleOf(page.getByRole('button', { name: /有尾結/ })).click();
    await expect(accessoriesTab).toHaveAttribute('aria-pressed', 'true');
    await expect(paletteTab).toHaveAttribute('aria-pressed', 'false');

    //    (B) 切換橫向分類膠囊「緞帶鍊條」並新增一顆配件 → 自動從「加高 62%」縮回「標準 35%」看畫布
    await pillList.getByRole('tab', { name: /緞帶鍊條/ }).click();
    await visibleOf(page.getByRole('button', { name: '緞帶花', exact: true })).click();
    await expect(drawer).toHaveAttribute('data-drawer-height', 'standard');

    //    (C) 直接點擊畫板上的「配件（蝴蝶結）」→ 停留在配件頁並浮現情境快選色條（預設含 3 配方色 ＋ 金／銀／玫金金屬色）
    await clickBowWingOnCanvas(page, 'bow-1');
    await expect(accessoriesTab).toHaveAttribute('aria-pressed', 'true');
    await expect(paletteTab).toHaveAttribute('aria-pressed', 'false');

    const quickBar = page.locator('[data-quick-swatch-bar="true"]');
    await expect(quickBar).toBeVisible();
    await expect(quickBar.locator('[data-quick-group="recipe"] button')).toHaveCount(3);
    // 預設應直接顯示金、銀、玫瑰金三款金屬色
    await expect(quickBar.locator('[data-quick-group="extra"] button')).toHaveCount(3);

    // 點擊情境快選色條的「更多」→ 進入「調色盤 → 單件換色（雙區色點＋單排花色）」
    await quickBar.getByRole('button', { name: /前往完整調色盤/ }).click();
    await expect(paletteTab).toHaveAttribute('aria-pressed', 'true');
    await expect(visibleOf(page.getByText('正在上色：雙層有尾蝴蝶結 #1'))).toBeVisible();
    await expect(visibleOf(page.getByRole('button', { name: '學院格', exact: true }))).toBeVisible();
    // 第一排拆為「應援配方」與「小卡主色」兩區（不再顯示圖色1等色點下標）
    await expect(visibleOf(page.getByText('應援配方', { exact: true }))).toBeVisible();
    await expect(visibleOf(page.getByText('小卡主色', { exact: true }))).toBeVisible();
    await expect(page.getByText('圖色1')).toHaveCount(0);

    // 展開最下方自訂顏色：左半色碼＋套用、右半顯示用過的自訂色
    await visibleOf(page.getByRole('button', { name: '自訂色', exact: true })).click();
    const hexInput = visibleOf(page.getByRole('textbox', { name: '手動輸入此部件 Hex 色碼' }));
    await hexInput.fill('#11AA99');
    await visibleOf(page.getByRole('button', { name: '套用', exact: true })).click();
    const recentRegion = visibleOf(page.getByLabel('最近使用的自訂色'));
    await expect(
      recentRegion.getByRole('button', { name: '套用最近自訂色 #11AA99' })
    ).toBeVisible();

    // 切回「配件」分頁 → 驗證 #11AA99 加入快捷色條且原本 3 款金屬色仍完整保留（共 4 顆）
    await accessoriesTab.click();
    await expect(quickBar).toBeVisible();
    await expect(quickBar.locator('[data-quick-group="extra"] button')).toHaveCount(4);
    await expect(
      quickBar.locator('[data-quick-group="extra"] button[title*="#11AA99"]')
    ).toBeVisible();

    //    (D) 反過來直接點擊畫板上的「邊框」→ 保留自動跳轉「調色盤 → 單件換色」
    await clickCanvasBorderSegment(page, 'ribbon_outer');
    await expect(paletteTab).toHaveAttribute('aria-pressed', 'true');
    await expect(visibleOf(page.getByRole('button', { name: '學院格', exact: true }))).toBeVisible();

    // 5. 調色盤「整卡應援配方」拆為「主色與 5 風格」與「靈感配色庫」子頁籤；且無多餘底層邊框清單
    await expect(visibleOf(page.getByText('底層邊框分區（點選目標）'))).toHaveCount(0);
    await visibleOf(page.getByRole('tab', { name: '整卡應援配方' })).click();
    await visibleOf(page.getByRole('button', { name: '靈感配色庫' })).click();
    await expect(visibleOf(page.getByRole('button', { name: /甜美粉嫩/ }))).toBeVisible();

    // 6. 切換至「透明片」分頁並啟用內建星幻閃膜
    await mobileNav.getByRole('button', { name: /透明片/ }).click();
    await visibleOf(page.getByRole('button', { name: /星幻閃膜/ })).click();
    await expect(page.locator('img[alt="卡套內自定義透明片"]')).toBeVisible();

    expect(errors).toEqual([]);
  });
});
