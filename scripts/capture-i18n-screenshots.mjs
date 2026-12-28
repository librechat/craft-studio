/**
 * Playwright 四語（zh-TW / ja / ko / en）× 雙視窗（桌機 1280×860 ＋ 手機 iPhone 13 390×844）視覺截圖快檢腳本。
 * 執行前請確認已執行過 `npm run build`（會直接讀取 ./out 靜態輸出）。
 * 輸出目錄：test-results/i18n-preview/（已列入 .gitignore，不污染版控）。
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { chromium, devices, webkit } from '@playwright/test';

const PORT = 3105;
const BASE_URL = `http://127.0.0.1:${PORT}`;
const OUT_SCREENSHOT_DIR = path.resolve(process.cwd(), 'test-results/i18n-preview');
const LOCALES = ['zh-TW', 'ja', 'ko', 'en'];

if (!fs.existsSync(path.resolve(process.cwd(), 'out/index.html'))) {
  console.error('[i18n:screenshots] 找不到 ./out/index.html，請先執行 npm run build');
  process.exit(1);
}

fs.mkdirSync(OUT_SCREENSHOT_DIR, { recursive: true });

function startStaticServer() {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, ['e2e/staticServer.mjs'], {
      env: { ...process.env, PW_STATIC_PORT: String(PORT) },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    child.stdout.on('data', (buf) => {
      if (buf.toString().includes('Serving')) {
        resolve(child);
      }
    });
    child.stderr.on('data', (buf) => {
      process.stderr.write(buf);
    });
    child.on('error', reject);
  });
}

const HTML_LANG_MAP = {
  'zh-TW': 'zh-Hant',
  ja: 'ja',
  ko: 'ko',
  en: 'en',
};

async function waitForReady(page, loc) {
  await page.locator('g[data-border-segment]').first().waitFor({
    state: 'visible',
    timeout: 15_000,
  });
  const expectedLang = HTML_LANG_MAP[loc];
  await page.waitForFunction(
    (lang) => document.documentElement.lang === lang,
    expectedLang,
    { timeout: 10_000 }
  );
  await page
    .locator('.animate-pulse')
    .first()
    .waitFor({ state: 'hidden', timeout: 10_000 })
    .catch(() => {});
  await page.waitForTimeout(200);
}

async function inspectLayout(page) {
  return page.evaluate(() => {
    const header = document.querySelector('header');
    const headerRect = header ? header.getBoundingClientRect() : null;
    return {
      htmlLang: document.documentElement.lang,
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
      hasOverflow: document.documentElement.scrollWidth > window.innerWidth + 1,
      headerHeight: headerRect ? Math.round(headerRect.height) : 0,
    };
  });
}

const server = await startStaticServer();
const summary = [];

try {
  // 1. 桌機 Chromium（1280×860）
  const desktopBrowser = await chromium.launch();
  try {
    for (const loc of LOCALES) {
      const context = await desktopBrowser.newContext({
        viewport: { width: 1280, height: 860 },
        locale: loc,
      });
      const page = await context.newPage();
      await page.goto(`${BASE_URL}/?lang=${loc}`);
      await waitForReady(page, loc);
      const metrics = await inspectLayout(page);
      const file = path.join(OUT_SCREENSHOT_DIR, `desktop-${loc}.png`);
      await page.screenshot({ path: file, fullPage: false });
      summary.push({ device: 'desktop-1280', locale: loc, ...metrics, file: path.relative(process.cwd(), file) });
      await context.close();
    }
  } finally {
    await desktopBrowser.close();
  }

  // 2. 手機 WebKit（iPhone 13 390×844）
  const mobileBrowser = await webkit.launch();
  try {
    for (const loc of LOCALES) {
      const context = await mobileBrowser.newContext({
        ...devices['iPhone 13'],
        locale: loc,
      });
      const page = await context.newPage();
      await page.goto(`${BASE_URL}/?lang=${loc}`);
      await waitForReady(page, loc);
      const metrics = await inspectLayout(page);
      const file = path.join(OUT_SCREENSHOT_DIR, `mobile-${loc}.png`);
      await page.screenshot({ path: file, fullPage: false });
      summary.push({ device: 'mobile-390', locale: loc, ...metrics, file: path.relative(process.cwd(), file) });
      await context.close();
    }
  } finally {
    await mobileBrowser.close();
  }
} finally {
  server.kill();
}

console.table(summary);
const overflowed = summary.filter((s) => s.hasOverflow);
if (overflowed.length > 0) {
  console.error('[i18n:screenshots] 偵測到水平溢位：', overflowed);
  process.exit(1);
}
console.log(`[i18n:screenshots] 已完成 8 張四語截圖輸出至 ${path.relative(process.cwd(), OUT_SCREENSHOT_DIR)}`);
