import { expect, test } from '@playwright/test';
import {
  attachErrorCollector,
  ribbonBorderControls,
  visibleOf,
  waitForStudioReady,
} from './helpers';

test.describe('復原／反復原操作歷史（M8.6，上限 10 步與手勢合併）', () => {
  test('支援 10 步上限、分支覆寫清空 Redo、重置排版可復原、快捷鍵與連續拖曳合併為單步', async ({
    page,
  }) => {
    const errors = attachErrorCollector(page);
    await page.goto('/');
    await waitForStudioReady(page);

    const undoBtn = page.getByRole('button', { name: '復原上一步' });
    const redoBtn = page.getByRole('button', { name: '反復原下一步' });
    const decorSvg = page.locator('svg[aria-label="B8 硬卡套裝飾圖層"]');

    await expect(undoBtn).toBeDisabled();
    await expect(redoBtn).toBeDisabled();

    // 1. 執行 12 次獨立切換（開關底層大蕾絲 12 次）→ 確認嚴格鎖定最多 10 步
    const ribbonBox = ribbonBorderControls(page);
    const openLaceBtn = ribbonBox.getByRole('button', { name: '開啟', exact: true });
    const closeLaceBtn = ribbonBox.getByRole('button', { name: '無', exact: true }).first();

    for (let i = 0; i < 6; i += 1) {
      await openLaceBtn.click();
      await closeLaceBtn.click();
    }

    await expect(undoBtn).toBeEnabled();
    await expect(undoBtn).toHaveAttribute('title', /可復原 10 步/);

    // 連按 10 次復原後停用 Undo，且 Redo 顯示可反復原 10 步
    for (let i = 0; i < 10; i += 1) {
      await undoBtn.click();
    }
    await expect(undoBtn).toBeDisabled();
    await expect(redoBtn).toBeEnabled();
    await expect(redoBtn).toHaveAttribute('title', /可反復原 10 步/);

    // 2. 反復原 2 步後改做新操作 → Redo 堆疊必須立刻清空
    await redoBtn.click();
    await redoBtn.click();
    await expect(redoBtn).toBeEnabled();
    await ribbonBox.getByRole('button', { name: '雙層', exact: true }).click();
    await expect(redoBtn).toBeDisabled();

    // 3. 誤按「重置排版」→ 按 1 次 Ctrl+Z 立即還原雙層邊框與完整狀態；按 Ctrl+Y 可重做
    await expect(decorSvg.locator('g[data-border-segment="ribbon_mid"]')).toHaveCount(1);
    await visibleOf(page.getByRole('button', { name: '重置排版' })).click();
    await expect(decorSvg.locator('g[data-border-segment="ribbon_mid"]')).toHaveCount(0);

    await page.keyboard.press('Control+z');
    await expect(decorSvg.locator('g[data-border-segment="ribbon_mid"]')).toHaveCount(1);

    await page.keyboard.press('Control+y');
    await expect(decorSvg.locator('g[data-border-segment="ribbon_mid"]')).toHaveCount(0);

    // 4. 連續拖移手勢合併測試：長距離分 8 段拖拉右下無尾領結（無重疊物件），按 1 次 Undo 即一次回到原位
    const bowTieGroup = decorSvg.locator('g[data-decor-item="bow_tie-1"]');
    const beforeTransform = await bowTieGroup.getAttribute('transform');
    const bowTieBox = await bowTieGroup.boundingBox();
    expect(bowTieBox).not.toBeNull();

    const startX = bowTieBox!.x + bowTieBox!.width / 2;
    const startY = bowTieBox!.y + bowTieBox!.height / 2;
    await page.mouse.move(startX, startY);
    await page.mouse.down();
    await page.mouse.move(startX - 45, startY - 30, { steps: 8 });
    await page.mouse.up();

    const movedTransform = await bowTieGroup.getAttribute('transform');
    expect(movedTransform).not.toBe(beforeTransform);

    await undoBtn.click();
    await expect(bowTieGroup).toHaveAttribute('transform', beforeTransform!);

    // 5. 在單件換色 Hex 文字輸入框打字時按 Ctrl+Z，不可誤觸畫布 Undo
    const undoTitleBefore = await undoBtn.getAttribute('title');
    const hexInput = visibleOf(
      page.getByRole('textbox', { name: '手動輸入此部件 Hex 色碼' })
    );
    await hexInput.click();
    await page.keyboard.press('Control+z');
    await expect(undoBtn).toHaveAttribute('title', undoTitleBefore!);

    expect(errors).toEqual([]);
  });
});
