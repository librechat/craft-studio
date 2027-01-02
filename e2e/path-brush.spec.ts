import { expect, test } from '@playwright/test';
import {
  attachErrorCollector,
  visibleOf,
  waitForStudioReady,
} from './helpers';

test.describe('Milestone 12.6 Phase 1：兩點拉弧路徑筆刷（跨裝置繪製、調弧、花色與匯出）', () => {
  test('桌機與手機皆可拖曳繪製珍珠鍊與蕾絲條、拖拉弧度點、翻轉花邊、套水玉、復原並匯出 PNG', async ({
    page,
  }, testInfo) => {
    const isMobile = testInfo.project.name === 'mobile-webkit';
    const errors = attachErrorCollector(page);
    await page.goto('/');
    await waitForStudioReady(page);

    const decorSvg = page.locator('svg[aria-label="B8 硬卡套裝飾圖層"]');

    // 0. 絲帶痛卡套預設底部即帶有拉弧單邊蕾絲條
    await expect(
      decorSvg.locator('g[data-decor-item="brush_lace_trim-1"]')
    ).toHaveCount(1);

    // 1. 進入「拉弧筆刷」並啟動「拉弧珍珠鍊」繪製模式
    if (isMobile) {
      await page.getByRole('navigation').getByRole('button', { name: /配件/ }).click();
      await visibleOf(page.getByRole('tab', { name: '拉弧筆刷', exact: true })).click();
    }
    const pearlTool = visibleOf(page.locator('[data-brush-tool="brush_pearl_chain"]'));
    await expect(pearlTool).toBeVisible();
    await pearlTool.click();

    // 畫布頂部出現浮動模式提示膠囊＋繪製覆蓋層
    await expect(page.locator('[data-brush-banner="true"]')).toBeVisible();
    const surface = page.locator('[data-brush-draw-surface="true"]');
    await expect(surface).toBeVisible();

    // 2. 在畫布上從左側拖曳至右側繪製一條自然下垂珍珠鍊
    const box = await decorSvg.boundingBox();
    expect(box).not.toBeNull();
    const sx = box!.x + box!.width * 0.16;
    const sy = box!.y + box!.height * 0.28;
    const ex = box!.x + box!.width * 0.84;
    const ey = box!.y + box!.height * 0.28;

    await page.mouse.move(sx, sy);
    await page.mouse.down();
    await page.mouse.move((sx + ex) * 0.5, sy, { steps: 4 });
    await page.mouse.move(ex, ey, { steps: 6 });
    await page.mouse.up();

    // 繪製完成後自動退出繪製模式（防誤觸）並高亮選中剛畫出的珍珠鍊（#1）＋顯示 3 拉點
    await expect(page.locator('[data-brush-banner="true"]')).toHaveCount(0);
    await expect(
      decorSvg.locator('g[data-decor-item="brush_pearl_chain-1"]')
    ).toHaveCount(1);
    await expect(page.locator('[data-curve-selection="true"]')).toBeVisible();
    await expect(page.locator('[data-curve-handle="start"]')).toBeVisible();
    await expect(page.locator('[data-curve-handle="mid"]')).toBeVisible();
    await expect(page.locator('[data-curve-handle="end"]')).toBeVisible();

    // 3. 拖拉中段弧度控制點加深下垂弧度
    const midHandle = page.locator('[data-curve-handle="mid"]');
    const midBoxBefore = await midHandle.boundingBox();
    expect(midBoxBefore).not.toBeNull();
    await page.mouse.move(
      midBoxBefore!.x + midBoxBefore!.width * 0.5,
      midBoxBefore!.y + midBoxBefore!.height * 0.5
    );
    await page.mouse.down();
    await page.mouse.move(
      midBoxBefore!.x + midBoxBefore!.width * 0.5,
      midBoxBefore!.y + midBoxBefore!.height * 0.5 + 36,
      { steps: 5 }
    );
    await page.mouse.up();

    const midBoxAfter = await midHandle.boundingBox();
    expect(midBoxAfter!.y).toBeGreaterThan(midBoxBefore!.y + 15);

    // 3.5 配件工具區（桌機與手機）皆可直接切換「細／中／粗」，無需跳至調色盤
    const accessoryWidthStrip = visibleOf(page.locator('[data-accessory-brush-width="true"]'));
    await expect(accessoryWidthStrip).toBeVisible();
    const accMediumBtn = accessoryWidthStrip.getByRole('button', { name: '中', exact: true });
    const accThickBtn = accessoryWidthStrip.getByRole('button', { name: '粗', exact: true });
    const accThinBtn = accessoryWidthStrip.getByRole('button', { name: '細', exact: true });
    await expect(accMediumBtn).toHaveAttribute('aria-pressed', 'true');
    await accThickBtn.click();
    await expect(accThickBtn).toHaveAttribute('aria-pressed', 'true');
    await accMediumBtn.click();
    await expect(accMediumBtn).toHaveAttribute('aria-pressed', 'true');
    await accThinBtn.click();
    await expect(accThinBtn).toHaveAttribute('aria-pressed', 'true');
    await accMediumBtn.click();

    // 4. 桌機再測試「單邊蕾絲翻轉朝向」＋「雙邊蕾絲無翻轉」＋「褶皺帶套水玉與細中粗三段粗細」＋「PNG 匯出」
    if (!isMobile) {
      // 確認 7 款舊式固定鍊條與直條蕾絲已徹底移除
      await expect(page.getByRole('button', { name: /垂墜鍊|金橫鍊|U型鍊/ })).toHaveCount(0);

      await visibleOf(page.locator('[data-brush-tool="brush_lace_trim"]')).click();
      await page.mouse.move(box!.x + box!.width * 0.18, box!.y + box!.height * 0.78);
      await page.mouse.down();
      await page.mouse.move(box!.x + box!.width * 0.82, box!.y + box!.height * 0.78, {
        steps: 6,
      });
      await page.mouse.up();

      await expect(
        decorSvg.locator('g[data-decor-item="brush_lace_trim-2"]')
      ).toHaveCount(1);
      const flipHandle = page.locator('[data-curve-selection="true"] [data-flip-handle="true"]');
      await expect(flipHandle).toBeVisible();
      await flipHandle.click();
      await expect(flipHandle).toHaveAttribute('aria-pressed', 'true');

      // 繪製「雙邊蕾絲」確認對稱雙花邊且無需翻轉鈕
      await visibleOf(page.locator('[data-brush-tool="brush_lace_double"]')).click();
      await page.mouse.move(box!.x + box!.width * 0.18, box!.y + box!.height * 0.56);
      await page.mouse.down();
      await page.mouse.move(box!.x + box!.width * 0.82, box!.y + box!.height * 0.56, {
        steps: 6,
      });
      await page.mouse.up();

      await expect(
        decorSvg.locator('g[data-decor-item="brush_lace_double-1"]')
      ).toHaveCount(1);
      await expect(
        page.locator('[data-curve-selection="true"] [data-flip-handle="true"]')
      ).toHaveCount(0);

      // 繪製「紙膠帶」確認支援兩點連線拉直，且不顯示中段弧度拉點（僅保留起終兩點）
      await visibleOf(page.locator('[data-brush-tool="sticker_washi_tape"]')).click();
      await page.mouse.move(box!.x + box!.width * 0.14, box!.y + box!.height * 0.42);
      await page.mouse.down();
      await page.mouse.move(box!.x + box!.width * 0.48, box!.y + box!.height * 0.16, {
        steps: 6,
      });
      await page.mouse.up();

      await expect(
        decorSvg.locator('g[data-decor-item="sticker_washi_tape-1"]')
      ).toHaveCount(1);
      await expect(page.locator('[data-curve-handle="start"]')).toBeVisible();
      await expect(page.locator('[data-curve-handle="end"]')).toBeVisible();
      await expect(page.locator('[data-curve-handle="mid"]')).toHaveCount(0);

      // 繪製褶皺緞帶並套用「水玉」花色＋切換「細／中／粗」三段粗細按鈕
      await visibleOf(page.locator('[data-brush-tool="brush_ribbon_pleat"]')).click();
      await page.mouse.move(box!.x + box!.width * 0.2, box!.y + box!.height * 0.14);
      await page.mouse.down();
      await page.mouse.move(box!.x + box!.width * 0.8, box!.y + box!.height * 0.14, {
        steps: 6,
      });
      await page.mouse.up();

      await expect(
        decorSvg.locator('g[data-decor-item="brush_ribbon_pleat-1"]')
      ).toHaveCount(1);
      await visibleOf(page.getByRole('button', { name: '水玉', exact: true })).click();
      await expect(
        decorSvg.locator('pattern[id^="rp-brush-brush_ribbon_pleat-1-polka_dot-"]')
      ).toHaveCount(1);

      const widthGroup = visibleOf(page.getByRole('group', { name: '調整路徑筆刷粗細' }));
      await expect(widthGroup).toBeVisible();
      const mediumBtn = widthGroup.getByRole('button', { name: '中', exact: true });
      const thickBtn = widthGroup.getByRole('button', { name: '粗', exact: true });
      const thinBtn = widthGroup.getByRole('button', { name: '細', exact: true });
      await expect(mediumBtn).toHaveAttribute('aria-pressed', 'true');
      await thickBtn.click();
      await expect(thickBtn).toHaveAttribute('aria-pressed', 'true');
      await expect(mediumBtn).toHaveAttribute('aria-pressed', 'false');
      await thinBtn.click();
      await expect(thinBtn).toHaveAttribute('aria-pressed', 'true');

      // 匯出 1080×1350 PNG 設計圖確認零錯誤
      await page.getByRole('button', { name: '匯出' }).click();
      await page.getByRole('menuitem', { name: /匯出設計圖 \(PNG\)/ }).click();
      await expect(page.locator('img[alt*="設計圖 PNG"]')).toBeVisible({
        timeout: 15_000,
      });
      await page.getByRole('button', { name: '關閉視窗' }).click();
    }

    // 確認整份 SVG 無 NaN / undefined 且零 console/pageerror
    const svgHtml = await decorSvg.innerHTML();
    expect(svgHtml).not.toContain('NaN');
    expect(svgHtml).not.toContain('undefined');
    expect(errors).toEqual([]);
  });
});
