import { expect, test } from '@playwright/test';
import {
  attachErrorCollector,
  clickBowWingOnCanvas,
  createTransparentStickerPng,
  visibleOf,
  waitForStudioReady,
} from './helpers';

test.describe('Milestone 12.5 創作手感、自訂配件套色、自訂文字、配方收藏與毛絨背景切換', () => {
  test('CP1/CP2/CP3/CP5/CP6/CP7：單把手、水平翻轉、置頂、自訂圖套色、自訂文字、雷射全息膜與角落背景色票彈窗同步匯出', async ({
    page,
  }, testInfo) => {
    test.skip(
      testInfo.project.name !== 'desktop-chromium',
      '完整桌機交互與匯出驗證（手機佈局由 mobile-rwd 覆蓋）'
    );

    const errors = attachErrorCollector(page);
    await page.goto('/');
    await waitForStudioReady(page);

    // 1. CP1 & CP2：選取 bow-1 → 確認無頂部旋轉柄，有單一右下角縮放旋轉把手與左下角翻轉把手
    await clickBowWingOnCanvas(page, 'bow-1');
    await expect(page.locator('[aria-label="拖拉旋轉配件"]')).toHaveCount(0);
    await expect(page.locator('[data-scale-rotate-handle="true"]')).toBeVisible();
    await expect(page.locator('[data-flip-handle="true"]')).toBeVisible();

    // 點擊左下角水平翻轉把手 → transform 包含負 X 縮放
    await page.locator('[data-flip-handle="true"]').click();
    await expect(
      page.locator('svg[aria-label="B8 硬卡套裝飾圖層"] g[data-decor-item="bow-1"]')
    ).toHaveAttribute('transform', /scale\(-/);

    // 點擊「置頂圖層」→ bow-1 移至統一圖層陣列最後一位
    await visibleOf(page.getByRole('button', { name: '置頂圖層' })).click();
    const lastDecorId = await page
      .locator('svg[aria-label="B8 硬卡套裝飾圖層"] g[data-decor-item]')
      .last()
      .getAttribute('data-decor-item');
    expect(lastDecorId).toBe('bow-1');

    // 2. CP3：上傳去背 PNG 配件 → 預設無額外描邊原圖，點常用色直接套用偏色濾鏡，按原色可還原
    const customInput = page
      .locator('input[aria-label="上傳自定義透明去背配件圖"]')
      .first();
    await customInput.setInputFiles({
      name: 'cat-badge.png',
      mimeType: 'image/png',
      buffer: createTransparentStickerPng(),
    });
    await expect(visibleOf(page.getByText('原圖色彩'))).toBeVisible();
    await visibleOf(page.getByRole('button', { name: /#D4AF37/ })).click();
    await expect(visibleOf(page.getByText('偏色 #D4AF37'))).toBeVisible();
    await expect(
      page.locator('svg[aria-label="B8 硬卡套裝飾圖層"] g[data-custom-decor="true"] image')
    ).toHaveAttribute('href', /^data:image\/png;base64,/);

    await visibleOf(page.getByRole('button', { name: '原色', exact: true })).click();
    await expect(visibleOf(page.getByText('原圖色彩'))).toBeVisible();

    // 3. CP5：從貼紙與應援文字新增自訂文字貼紙 → 編輯器直接於「貼紙與應援文字」展開、僅提供 圓體／黑體／明體 三款字型，且禁用水平翻轉
    await visibleOf(page.getByRole('button', { name: /貼紙與應援文字/ })).click();
    await visibleOf(page.getByRole('button', { name: '新增一個 自訂文字貼紙' })).click();
    await expect(page.locator('[data-flip-handle="true"]')).toHaveCount(0);
    await expect(page.getByRole('button', { name: '手寫', exact: true })).toHaveCount(0);

    const textInput = visibleOf(page.getByLabel('輸入自訂文字貼紙內容'));
    await textInput.fill('MIRU★');
    await visibleOf(page.getByRole('button', { name: '黑體', exact: true })).click();
    await expect(
      page.locator('svg[aria-label="B8 硬卡套裝飾圖層"] text').filter({ hasText: 'MIRU★' }).first()
    ).toBeVisible();

    // 4. CP6：點選新增的第 4 款內建透明片「雷射膜」
    await visibleOf(page.getByRole('button', { name: /雷射膜/ })).click();
    await expect(page.locator('img[alt="卡套內自定義透明片"]')).toBeVisible();

    // 5. CP7：點擊右上角圓形背景色票彈出選單 → 切至深藍毛絨 & 墨綠毛絨，同步驗證 PNG 匯出底色
    const bgTrigger = page.locator('button[data-canvas-bg-trigger="true"]');
    await expect(bgTrigger).toBeVisible();
    await bgTrigger.click();
    await expect(page.locator('button[data-canvas-bg="transparent"]')).toHaveCount(0);
    await page.locator('button[data-canvas-bg="navy_velvet"]').click();
    await expect(page.locator('section.craft-bg-navy-velvet')).toBeVisible();

    await page.getByRole('button', { name: '匯出' }).click();
    await page.getByRole('menuitem', { name: /匯出設計圖 \(PNG\)/ }).click();
    const pngImg = page.locator('img[alt*="設計圖 PNG"]');
    await expect(pngImg).toBeVisible({ timeout: 15_000 });
    const navyCorner = await pngImg.evaluate((el) => {
      const img = el as HTMLImageElement;
      const c = document.createElement('canvas');
      c.width = 4;
      c.height = 4;
      const ctx = c.getContext('2d')!;
      ctx.drawImage(img, 0, 0, 4, 4);
      const px = ctx.getImageData(0, 0, 1, 1).data;
      return { r: px[0], g: px[1], b: px[2], a: px[3] };
    });
    expect(navyCorner.b).toBeGreaterThan(navyCorner.r);
    expect(navyCorner.a).toBe(255);
    await page.getByRole('button', { name: '關閉視窗' }).click();

    // 切至墨綠毛絨背景 → 驗證匯出 PNG 角落為深祖母綠像素 (g > r)
    await bgTrigger.click();
    await page.locator('button[data-canvas-bg="forest_velvet"]').click();
    await expect(page.locator('section.craft-bg-forest-velvet')).toBeVisible();
    await page.getByRole('button', { name: '匯出' }).click();
    await page.getByRole('menuitem', { name: /匯出設計圖 \(PNG\)/ }).click();
    await expect(pngImg).toBeVisible({ timeout: 15_000 });
    const forestCorner = await pngImg.evaluate((el) => {
      const img = el as HTMLImageElement;
      const c = document.createElement('canvas');
      c.width = 4;
      c.height = 4;
      const ctx = c.getContext('2d')!;
      ctx.drawImage(img, 0, 0, 4, 4);
      const px = ctx.getImageData(0, 0, 1, 1).data;
      return { r: px[0], g: px[1], b: px[2], a: px[3] };
    });
    expect(forestCorner.g).toBeGreaterThan(forestCorner.r);
    expect(forestCorner.a).toBe(255);
    await page.getByRole('button', { name: '關閉視窗' }).click();

    expect(errors).toEqual([]);
  });

  test('CP4：本機「我的配方收藏」儲存、套用保留小卡、可復原且刪除乾淨', async ({
    page,
  }, testInfo) => {
    test.skip(testInfo.project.name !== 'desktop-chromium', '桌機配方收藏完整流程');

    const errors = attachErrorCollector(page);
    await page.goto('/');
    await waitForStudioReady(page);

    // 展開我的配方收藏（0/5）並收藏目前絲帶配方
    const savedToggle = visibleOf(page.getByRole('button', { name: /我的配方收藏/ }));
    await savedToggle.click();
    await expect(savedToggle).toContainText('0/5');

    const nameInput = visibleOf(page.getByLabel('輸入要收藏的配方名稱'));
    // 預設灰字提示應直接顯示目前配色風格名稱（懶得輸入也能預知存檔名）
    await expect(nameInput).toHaveAttribute('placeholder', /王道舞台/);
    await nameInput.fill('舞台粉金');
    await visibleOf(page.getByRole('button', { name: '儲存', exact: true })).click();
    await expect(savedToggle).toContainText('1/5');

    // 切換為韓系貼紙咕卡風格
    await visibleOf(page.getByRole('button', { name: /韓系貼紙咕卡/ })).click();
    await expect(
      visibleOf(page.getByRole('button', { name: /韓系貼紙咕卡/ }))
    ).toHaveAttribute('aria-pressed', 'true');

    // 點擊剛收藏的「舞台粉金」→ 切回絲帶痛卡套
    await visibleOf(page.getByRole('button', { name: /舞台粉金/ })).click();
    await expect(
      visibleOf(page.getByRole('button', { name: /絲帶痛卡套/ }))
    ).toHaveAttribute('aria-pressed', 'true');

    // 點復原 → 退回韓系貼紙咕卡（確認套用收藏已整合至 Undo）
    await page.getByRole('button', { name: '復原上一步' }).click();
    await expect(
      visibleOf(page.getByRole('button', { name: /韓系貼紙咕卡/ }))
    ).toHaveAttribute('aria-pressed', 'true');

    // 刪除收藏 → 回到 0/5
    await visibleOf(page.getByRole('button', { name: '刪除收藏配方 舞台粉金' })).click();
    await expect(savedToggle).toContainText('0/5');

    // 驗證自訂配方：各色格為獨立吸色管鈕（非雙層 input[type="color"]），點下方快選色票可直接填入選中格
    await visibleOf(page.getByRole('button', { name: /自訂配方/ })).click();
    await expect(
      visibleOf(page.getByRole('button', { name: '吸色管直接吸取 60% 顏色' }))
    ).toBeVisible();
    const quickStrip = visibleOf(page.locator('[data-custom-recipe-quick-strip="true"]'));
    await expect(quickStrip).toBeVisible();
    await quickStrip.getByRole('button', { name: /#D4AF37/ }).click();
    await expect(
      visibleOf(page.getByLabel('輸入自訂配方 60% Hex 色碼'))
    ).toHaveValue('#D4AF37');

    expect(errors).toEqual([]);
  });

  test('單件換色 6 款材質列（含水玉與自訂材質展開／收合）、緞帶與平布套共用自訂紋理與匯出 PNG', async ({
    page,
  }, testInfo) => {
    test.skip(
      testInfo.project.name !== 'desktop-chromium',
      '材質列、自訂紋理與匯出完整驗證'
    );

    const errors = attachErrorCollector(page);
    await page.goto('/');
    await waitForStudioReady(page);

    const decorSvg = page.locator('svg[aria-label="B8 硬卡套裝飾圖層"]');

    // 1. 開啟底層大蕾絲與內圈細蕾絲，邊框工具欄不應再出現自訂布套上傳介面
    await visibleOf(page.getByRole('button', { name: '開啟', exact: true })).click();
    await visibleOf(page.getByRole('button', { name: '細蕾絲', exact: true })).click();
    await expect(
      decorSvg.locator('g[data-border-segment="ribbon_lace_skirt"]')
    ).toBeVisible();
    await expect(
      decorSvg.locator('g[data-border-segment="ribbon_inner"]')
    ).toBeVisible();

    // 點選單層緞帶邊框 → 進入單件換色，檢查 6 款精簡材質列（無滾金線與條紋）
    await decorSvg
      .locator('g[data-border-segment="ribbon_outer"]')
      .click({ position: { x: 25, y: 120 }, force: true });

    for (const label of ['素色', '學院格', '棋盤格', '水玉', '雪紡', '自訂']) {
      await expect(
        visibleOf(page.getByRole('button', { name: label, exact: true }))
      ).toBeVisible();
    }
    await expect(page.getByRole('button', { name: '滾金線', exact: true })).toHaveCount(0);
    await expect(page.getByRole('button', { name: '條紋', exact: true })).toHaveCount(0);
    await expect(page.locator('[data-custom-texture-drawer="true"]')).toHaveCount(0);

    // 2. 點選「水玉」→ 褶皺緞帶套用水玉圓點花紋且不展開自訂上傳列
    await visibleOf(page.getByRole('button', { name: '水玉', exact: true })).click();
    await expect(
      decorSvg.locator('pattern[id^="rp-border-ribbon_outer-polka_dot-"]')
    ).toHaveCount(1);
    await expect(page.locator('[data-custom-texture-drawer="true"]')).toHaveCount(0);

    // 3. 點選「自訂」→ 向下展開上傳與縮放介面，上傳紋理直接套用於褶皺緞帶
    await visibleOf(page.getByRole('button', { name: '自訂', exact: true })).click();
    const drawer = visibleOf(page.locator('[data-custom-texture-drawer="true"]'));
    await expect(drawer).toBeVisible();

    const textureInput = drawer.locator('input[aria-label="上傳自訂材質紋理圖片"]');
    await textureInput.setInputFiles({
      name: 'tweed-swatch.png',
      mimeType: 'image/png',
      buffer: createTransparentStickerPng(),
    });

    await expect(
      decorSvg.locator('pattern[id^="rp-border-ribbon_outer-custom-"]')
    ).toHaveCount(1);
    const scaleSlider = visibleOf(page.getByLabel('調整自訂材質紋理大小'));
    await expect(scaleSlider).toBeVisible();
    await scaleSlider.fill('1.6');
    await expect(visibleOf(page.getByText('160%'))).toBeVisible();

    // 4. 切換中層為「布套」→ 自動保留自訂材質紋理並無縫套用於平布套邊框
    await visibleOf(page.getByRole('button', { name: '布套', exact: true })).click();
    await expect(
      decorSvg.locator('g[aria-label="選取固定邊框：平布套邊框"]')
    ).toBeVisible();
    await expect(
      decorSvg.locator('pattern[id^="rp-border-ribbon_outer-custom-"]')
    ).toHaveCount(1);

    // 5. 匯出 PNG 設計圖與分享隱私提示（提醒 1 張自訂材質紋理不寫入連結）
    await page.getByRole('button', { name: '匯出' }).click();
    await page.getByRole('menuitem', { name: /匯出設計圖 \(PNG\)/ }).click();
    await expect(page.locator('img[alt*="設計圖 PNG"]')).toBeVisible({
      timeout: 15_000,
    });
    await expect(page.getByText(/1 張自訂材質紋理/)).toBeVisible();
    await page.getByRole('button', { name: '關閉視窗' }).click();

    // 6. 移除自訂紋理 → 回到未上傳狀態；切換至「素色」→ 上傳列自動收合
    await visibleOf(page.getByRole('button', { name: '移除自訂材質紋理圖' })).click();
    await expect(
      decorSvg.locator('pattern[id^="rp-border-ribbon_outer-custom-"]')
    ).toHaveCount(0);
    await expect(
      visibleOf(page.getByRole('button', { name: '上傳材質紋理圖' }))
    ).toBeVisible();

    await visibleOf(page.getByRole('button', { name: '素色', exact: true })).click();
    await expect(page.locator('[data-custom-texture-drawer="true"]')).toHaveCount(0);

    expect(errors).toEqual([]);
  });
});
