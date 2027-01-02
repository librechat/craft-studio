import { expect, test } from '@playwright/test';
import {
  attachErrorCollector,
  visibleOf,
  waitForStudioReady,
} from './helpers';

test.describe('Milestone 12.6 Phase 2：散點印章模式、桌機拖曳放置與 A4 防擁擠底紙', () => {
  test('桌機與手機皆可透過「散點印章」連續點放圓泡泡與小花、調尺寸與隨機傾角、退出復原，桌機並支援拖曳放置與匯出', async ({
    page,
  }, testInfo) => {
    const isMobile = testInfo.project.name === 'mobile-webkit';
    const errors = attachErrorCollector(page);
    await page.goto('/');
    await waitForStudioReady(page);

    const decorSvg = page.locator('svg[aria-label="B8 硬卡套裝飾圖層"]');

    // 1. 進入「散點印章」分類（桌機預設展開；手機透過底部導覽切至 配件 → 散點印章）
    if (isMobile) {
      await page.getByRole('navigation').getByRole('button', { name: /配件/ }).click();
      await visibleOf(page.getByRole('tab', { name: '散點印章', exact: true })).click();
    }

    // 確認 11 款散點印章（含單／雙八分音符與圓泡泡）與底部尺寸／隨機傾角設定列完整顯示
    const stampTools = page.locator('[data-stamp-tool]:visible');
    await expect(stampTools).toHaveCount(11);
    await expect(visibleOf(page.locator('[data-stamp-tool="sticker_music_single"]'))).toBeVisible();
    await expect(visibleOf(page.locator('[data-stamp-tool="sticker_music_note"]'))).toBeVisible();

    const stampSettings = visibleOf(page.locator('[data-stamp-settings="true"]'));
    await expect(stampSettings).toBeVisible();

    const sizeSmall = stampSettings.getByRole('button', { name: '小', exact: true });
    const sizeMedium = stampSettings.getByRole('button', { name: '中', exact: true });
    const sizeLarge = stampSettings.getByRole('button', { name: '大', exact: true });
    const angleBtn = stampSettings.getByRole('button', { name: /隨機傾角|固定傾角/ });

    await expect(sizeMedium).toHaveAttribute('aria-pressed', 'true');
    await expect(angleBtn).toHaveAttribute('aria-pressed', 'true');
    await expect(angleBtn).toContainText('隨機傾角');

    await sizeLarge.click();
    await expect(sizeLarge).toHaveAttribute('aria-pressed', 'true');
    await sizeSmall.click();
    await expect(sizeSmall).toHaveAttribute('aria-pressed', 'true');
    await sizeMedium.click();
    await expect(sizeMedium).toHaveAttribute('aria-pressed', 'true');

    // 取消隨機傾角時按鈕文字切換為「固定傾角」，再次點擊恢復「隨機傾角」
    await angleBtn.click();
    await expect(angleBtn).toHaveAttribute('aria-pressed', 'false');
    await expect(angleBtn).toContainText('固定傾角');
    await angleBtn.click();
    await expect(angleBtn).toHaveAttribute('aria-pressed', 'true');
    await expect(angleBtn).toContainText('隨機傾角');

    // 2. 點選「圓泡泡」進入連續印章點放模式
    const bubbleTool = visibleOf(page.locator('[data-stamp-tool="clear_bubble_single"]'));
    await bubbleTool.click();
    await expect(bubbleTool).toHaveAttribute('aria-pressed', 'true');

    const banner = page.locator('[data-stamp-banner="true"]');
    await expect(banner).toBeVisible();
    await expect(banner).toContainText('0/16');

    const surface = page.locator('[data-stamp-surface="true"]');
    await expect(surface).toBeVisible();

    const box = await decorSvg.boundingBox();
    expect(box).not.toBeNull();

    // 桌機移動滑鼠確認半透明即時落點預覽出現
    if (!isMobile) {
      await page.mouse.move(box!.x + box!.width * 0.28, box!.y + box!.height * 0.3);
      await expect(page.locator('[data-stamp-hover-preview="true"]')).toBeVisible();
    }

    // 3. 在畫布上連續點放 3 顆圓泡泡（維持在印章模式不跳出）
    const tapSpots = [
      { rx: 0.24, ry: 0.28 },
      { rx: 0.76, ry: 0.34 },
      { rx: 0.52, ry: 0.74 },
    ];
    for (const spot of tapSpots) {
      await page.mouse.click(box!.x + box!.width * spot.rx, box!.y + box!.height * spot.ry);
    }

    await expect(
      decorSvg.locator('g[data-decor-item^="clear_bubble_single-"]')
    ).toHaveCount(3);
    await expect(banner).toBeVisible();
    await expect(banner).toContainText('3/16');

    // 4. 點擊頂部膠囊「完成」退出印章模式
    await banner.getByRole('button', { name: '完成', exact: true }).click();
    await expect(banner).toHaveCount(0);

    // 5. 按一次「復原」僅移除第 3 顆泡泡，再按「反復原」恢復為 3 顆
    await page.getByRole('button', { name: '復原上一步' }).click();
    await expect(
      decorSvg.locator('g[data-decor-item^="clear_bubble_single-"]')
    ).toHaveCount(2);
    await page.getByRole('button', { name: '反復原下一步' }).click();
    await expect(
      decorSvg.locator('g[data-decor-item^="clear_bubble_single-"]')
    ).toHaveCount(3);

    // 6. 切換「單八分音符」印章點放 1 顆，並驗證工具列表離開「散點印章」時自動退出印章模式
    await visibleOf(page.locator('[data-stamp-tool="sticker_music_single"]')).click();
    await expect(banner).toBeVisible();
    await page.mouse.click(box!.x + box!.width * 0.22, box!.y + box!.height * 0.68);
    await expect(decorSvg.locator('g[data-decor-item="sticker_music_single-1"]')).toHaveCount(1);

    if (!isMobile) {
      // 桌機收合「散點印章」分類即自動取消印章點放模式
      await visibleOf(page.getByRole('button', { name: /散點印章/ })).click();
      await expect(banner).toHaveCount(0);
      // 重新展開以便後續狀態乾淨
      await visibleOf(page.getByRole('button', { name: /散點印章/ })).click();
    } else {
      // 手機切到其他分類膠囊（例如「蝴蝶結」）即自動取消印章點放模式
      await visibleOf(page.getByRole('tab', { name: '蝴蝶結', exact: true })).click();
      await expect(banner).toHaveCount(0);
    }

    // 7. 桌機驗證從配件庫直接拖曳大型配件放至畫布 ＋ 匯出 PNG 設計圖與 A4 1:1 描圖底紙（含 3 顆密集散點折疊）
    if (!isMobile) {
      // 確認「緞帶與蝴蝶結」分類內之「蕾絲角」可 HTML5 拖曳至畫布定位
      const cornerBtn = visibleOf(page.locator('[data-library-accessory="ribbon_lace_corner"]'));
      await expect(cornerBtn).toHaveAttribute('draggable', 'true');

      const dropClientX = Math.round(box!.x + box!.width * 0.78);
      const dropClientY = Math.round(box!.y + box!.height * 0.76);

      await page.evaluate(
        ({ dropX, dropY }) => {
          const stage = document.querySelector(
            'section[aria-label*="裝飾圖層"]'
          ) as HTMLElement | null;
          if (!stage) throw new Error('Stage section not found');
          const dt = new DataTransfer();
          dt.setData('application/x-mirudeck-accessory', 'ribbon_lace_corner');
          stage.dispatchEvent(
            new DragEvent('dragover', {
              bubbles: true,
              cancelable: true,
              clientX: dropX,
              clientY: dropY,
              dataTransfer: dt,
            })
          );
          stage.dispatchEvent(
            new DragEvent('drop', {
              bubbles: true,
              cancelable: true,
              clientX: dropX,
              clientY: dropY,
              dataTransfer: dt,
            })
          );
        },
        { dropX: dropClientX, dropY: dropClientY }
      );

      await expect(
        decorSvg.locator('g[data-decor-item="ribbon_lace_corner-1"]')
      ).toHaveCount(1);

      // 驗證 1080×1350 PNG 設計圖匯出零錯誤
      await page.getByRole('button', { name: '匯出' }).click();
      await page.getByRole('menuitem', { name: /匯出設計圖 \(PNG\)/ }).click();
      await expect(page.locator('img[alt*="設計圖 PNG"]')).toBeVisible({
        timeout: 15_000,
      });
      await page.getByRole('button', { name: '關閉視窗' }).click();

      // 驗證含 3 顆密集圓泡泡散點之 1:1 A4 描圖底紙生成與預覽零錯誤
      await page.getByRole('button', { name: '匯出' }).click();
      await page.getByRole('menuitem', { name: /1:1 描圖底紙/ }).click();
      await expect(page.locator('img[alt*="1:1"]')).toBeVisible({
        timeout: 15_000,
      });
      await page.getByRole('button', { name: '關閉視窗' }).click();
    }

    // 確認整份 SVG 無 NaN / undefined 且全流程零 console/pageerror
    const svgHtml = await decorSvg.innerHTML();
    expect(svgHtml).not.toContain('NaN');
    expect(svgHtml).not.toContain('undefined');
    expect(errors).toEqual([]);
  });
});
