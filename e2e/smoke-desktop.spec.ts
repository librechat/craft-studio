import { expect, test } from '@playwright/test';
import {
  attachErrorCollector,
  clickBowWingOnCanvas,
  clickCanvasBorderSegment,
  ribbonBorderControls,
  visibleOf,
  waitForStudioReady,
} from './helpers';

test.describe('桌機核心主線：免上傳試玩、三層絲帶邊框、6 款花色與 OKLCH 配方', () => {
  test('進站零報錯、隱藏奶油膠、可組合三層絲帶邊框並套用邊框與雙層蝴蝶結花色', async ({
    page,
  }) => {
    const errors = attachErrorCollector(page);
    await page.goto('/');
    await waitForStudioReady(page);

    // 1. 初始狀態確認：示範小卡載入、復原／反復原停用、僅顯示 2 種主流風格（暫時隱藏奶油膠）
    await expect(page.locator('img[alt="示範無版權小卡"]')).toBeVisible();
    await expect(page.getByRole('button', { name: '復原上一步' })).toBeDisabled();
    await expect(page.getByRole('button', { name: '反復原下一步' })).toBeDisabled();
    await expect(visibleOf(page.getByRole('button', { name: /絲帶痛卡套/ }))).toBeVisible();
    await expect(visibleOf(page.getByRole('button', { name: /韓系貼紙咕卡/ }))).toBeVisible();
    await expect(page.getByRole('button', { name: /奶油膠浮雕/ })).toHaveCount(0);

    // 2. 開啟完整三層絲帶邊框：底層大蕾絲開啟 ＋ 中層雙層緞帶 ＋ 內圈細緞帶
    const ribbonBox = ribbonBorderControls(page);
    await ribbonBox.getByRole('button', { name: '開啟', exact: true }).click();
    await ribbonBox.getByRole('button', { name: '雙層', exact: true }).click();

    const decorSvg = page.locator('svg[aria-label="B8 硬卡套裝飾圖層"]');
    await expect(decorSvg.locator('g[data-border-segment="ribbon_lace_skirt"]')).toHaveCount(1);
    await expect(decorSvg.locator('g[data-border-segment="ribbon_outer"]')).toHaveCount(1);
    await expect(decorSvg.locator('g[data-border-segment="ribbon_mid"]')).toHaveCount(1);
    await expect(decorSvg.locator('g[data-border-segment="ribbon_inner"]')).toHaveCount(1);

    // 3. 選取外層緞帶裙邊並套用「學院格」花色 → 驗證 SVG 產生唯一 pattern
    await clickCanvasBorderSegment(page, 'ribbon_outer');
    await expect(visibleOf(page.getByText('正在上色：外層緞帶裙邊'))).toBeVisible();
    await expect(visibleOf(page.getByText('緞帶花色／紋理'))).toBeVisible();
    await visibleOf(page.getByRole('button', { name: '學院格', exact: true })).click();
    await expect(
      decorSvg.locator('pattern[id^="rp-border-ribbon_outer-plaid-"]')
    ).toHaveCount(1);

    // 4. 選取底層大蕾絲（蕾絲材質）→ 不可顯示「緞帶花色／紋理」列
    await clickCanvasBorderSegment(page, 'ribbon_lace_skirt');
    await expect(visibleOf(page.getByText('正在上色：底層大蕾絲裙邊'))).toBeVisible();
    await expect(page.getByText('緞帶花色／紋理')).toHaveCount(0);

    // 5. 點擊雙層有尾蝴蝶結結耳 → 分別替「外層主色」選棋盤格、「內層輔色」選微透雪紡
    await clickBowWingOnCanvas(page, 'bow-1');
    await expect(visibleOf(page.getByText('正在上色：雙層有尾蝴蝶結 #1'))).toBeVisible();
    await visibleOf(page.getByRole('button', { name: '棋盤格', exact: true })).click();
    await visibleOf(page.getByRole('button', { name: /內層輔色/ })).click();
    await visibleOf(page.getByRole('button', { name: '微透雪紡', exact: true })).click();
    await expect(decorSvg.locator('pattern[id^="rp-bow-1-p-gingham-"]')).toHaveCount(1);
    await expect(
      decorSvg.locator('pattern[id^="rp-bow-1-a-sheer_organdy-"]')
    ).toHaveCount(1);

    // 6. 切換內圈滾邊為「無」與「細蕾絲」確認即時切換
    await ribbonBox.getByRole('button', { name: '無', exact: true }).nth(1).click();
    await expect(decorSvg.locator('g[data-border-segment="ribbon_inner"]')).toHaveCount(0);
    await ribbonBox.getByRole('button', { name: '細蕾絲', exact: true }).click();
    await expect(decorSvg.locator('g[data-border-segment="ribbon_inner"]')).toHaveCount(1);

    // 7. 切回全域「整卡應援配方」、套用 OKLCH 風格與展開靈感庫
    await visibleOf(page.getByRole('tab', { name: '整卡應援配方' })).click();
    await visibleOf(page.getByRole('button', { name: /甜酷 Y2K/ })).click();
    await visibleOf(page.getByRole('button', { name: /更多靈感配色/ })).click();
    await expect(visibleOf(page.getByRole('button', { name: /甜美粉嫩/ }))).toBeVisible();

    // 8. 切換至韓系貼紙咕卡風 → 三層絲帶控制列自動隱藏、細鑽底框正常渲染
    await visibleOf(page.getByRole('button', { name: /韓系貼紙咕卡/ })).click();
    await expect(page.getByText('絲帶邊框三層結構')).toHaveCount(0);
    await expect(decorSvg.locator('g[data-border-segment="rhinestone_base"]')).toHaveCount(1);

    // 確認整份 SVG 無 NaN / undefined 錯誤插值且零執行期 console/page 錯誤
    const svgHtml = await decorSvg.innerHTML();
    expect(svgHtml).not.toContain('NaN');
    expect(svgHtml).not.toContain('undefined');
    expect(errors).toEqual([]);
  });
});
