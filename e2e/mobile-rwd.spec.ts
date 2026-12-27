import { expect, test } from '@playwright/test';
import {
  attachErrorCollector,
  clickBowWingOnCanvas,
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

    // 2. 驗證底部固定 4 分頁順序：邊框 > 配件 > 調色盤 > 透明片
    const mobileNav = page.getByRole('navigation', { name: '手機版工作區工具分頁' });
    await expect(mobileNav).toBeVisible();
    const tabLabels = await mobileNav.getByRole('button').allInnerTexts();
    expect(tabLabels.map((s) => s.replace(/\d+/g, '').trim())).toEqual([
      '邊框',
      '配件',
      '調色盤',
      '透明片',
    ]);

    // 3. 驗證工具抽屜收合與展開，並確保收合時畫板高度明顯放大
    const stageCard = page.locator('svg[aria-label="B8 硬卡套裝飾圖層"]');
    const beforeBox = await stageCard.boundingBox();
    expect(beforeBox).not.toBeNull();

    await page.getByRole('button', { name: '收合工具' }).click();
    await expect(page.getByRole('button', { name: '展開工具' })).toBeVisible();
    const collapsedBox = await stageCard.boundingBox();
    expect(collapsedBox).not.toBeNull();
    expect(collapsedBox!.height).toBeGreaterThan(beforeBox!.height);

    await page.getByRole('button', { name: '展開工具' }).click();
    await expect(page.getByRole('button', { name: '收合工具' })).toBeVisible();

    // 4. 來源區分連動（重點）：
    //    (A) 切到「配件」分頁後，從「畫板使用中」點擊配件圖示 → 畫板高亮，但底部工具維持停留在「配件」不跳走
    const accessoriesTab = mobileNav.getByRole('button', { name: /配件/ });
    const paletteTab = mobileNav.getByRole('button', { name: /調色盤/ });
    await accessoriesTab.click();
    await expect(accessoriesTab).toHaveAttribute('aria-pressed', 'true');

    await visibleOf(
      page.getByRole('button', { name: /有尾結/ })
    ).click();
    await expect(accessoriesTab).toHaveAttribute('aria-pressed', 'true');
    await expect(paletteTab).toHaveAttribute('aria-pressed', 'false');

    //    (B) 反過來「直接點擊畫板上的配件（蝴蝶結結耳）」→ 底部工具立即自動切換至「調色盤 → 單件換色」
    await clickBowWingOnCanvas(page, 'bow-1');
    await expect(paletteTab).toHaveAttribute('aria-pressed', 'true');
    await expect(visibleOf(page.getByText('正在上色：雙層有尾蝴蝶結 #1'))).toBeVisible();

    // 5. 調色盤單件換色內不可再出現獨立「底層邊框分區」清單
    await expect(visibleOf(page.getByText('底層邊框分區（點選目標）'))).toHaveCount(0);

    // 6. 切換至「透明片」分頁並啟用內建星幻閃膜
    await mobileNav.getByRole('button', { name: /透明片/ }).click();
    await visibleOf(page.getByRole('button', { name: /星幻閃膜/ })).click();
    await expect(page.locator('img[alt="卡套內自定義透明片"]')).toBeVisible();

    expect(errors).toEqual([]);
  });
});
