import { describe, expect, it } from 'vitest';
import {
  formatWatermarkHost,
  isLocalDevHostname,
  normalizeSiteUrl,
  resolvePublicSiteUrl,
  resolveWatermarkHost,
} from './siteOrigin';

describe('siteOrigin (動態跟隨部署網域)', () => {
  it('正確辨識本機開發與公開網域主機名', () => {
    expect(isLocalDevHostname('localhost')).toBe(true);
    expect(isLocalDevHostname('127.0.0.1')).toBe(true);
    expect(isLocalDevHostname('::1')).toBe(true);
    expect(isLocalDevHostname('dev.localhost')).toBe(true);
    expect(isLocalDevHostname('hakoloom.pages.dev')).toBe(false);
    expect(isLocalDevHostname('hakoloom.com')).toBe(false);
    expect(isLocalDevHostname('librechat.github.io')).toBe(false);
  });

  it('在 Cloudflare Pages、自訂網域與 GitHub Pages 下皆自動跟隨當前網址與浮水印', () => {
    const cfLoc = {
      protocol: 'https:',
      origin: 'https://hakoloom.pages.dev',
      hostname: 'hakoloom.pages.dev',
      pathname: '/',
    };
    expect(resolvePublicSiteUrl(cfLoc)).toBe('https://hakoloom.pages.dev/');
    expect(resolveWatermarkHost(cfLoc)).toBe('hakoloom.pages.dev');

    const customSubpathLoc = {
      protocol: 'https:',
      origin: 'https://hakoloom.com',
      hostname: 'hakoloom.com',
      pathname: '/toploader',
    };
    expect(resolvePublicSiteUrl(customSubpathLoc)).toBe(
      'https://hakoloom.com/toploader/'
    );
    expect(resolveWatermarkHost(customSubpathLoc)).toBe('hakoloom.com/toploader');

    const ghPagesLoc = {
      protocol: 'https:',
      origin: 'https://librechat.github.io',
      hostname: 'librechat.github.io',
      pathname: '/craft-studio/',
    };
    expect(resolvePublicSiteUrl(ghPagesLoc)).toBe(
      'https://librechat.github.io/craft-studio/'
    );
    expect(resolveWatermarkHost(ghPagesLoc)).toBe('librechat.github.io/craft-studio');
  });

  it('本機開發與無 window 環境不洩漏 localhost，並支援 NEXT_PUBLIC_SITE_URL 覆寫', () => {
    const localLoc = {
      protocol: 'http:',
      origin: 'http://localhost:3000',
      hostname: 'localhost',
      pathname: '/',
    };
    expect(resolvePublicSiteUrl(localLoc, '')).toBe(
      'https://librechat.github.io/craft-studio/'
    );
    expect(resolveWatermarkHost(localLoc, '')).toBe(
      'librechat.github.io/craft-studio'
    );

    expect(resolvePublicSiteUrl(localLoc, 'https://custom.example.com')).toBe(
      'https://custom.example.com/'
    );
    expect(resolveWatermarkHost(localLoc, 'https://custom.example.com')).toBe(
      'custom.example.com'
    );
    expect(resolvePublicSiteUrl(null, 'https://custom.example.com/studio')).toBe(
      'https://custom.example.com/studio/'
    );
  });

  it('正規化工具安全去除 query 與 hash 並格式化浮水印', () => {
    expect(normalizeSiteUrl('https://miruloom.com/?r=v1_abc#top')).toBe(
      'https://miruloom.com/'
    );
    expect(formatWatermarkHost('https://miruloom.com/')).toBe('miruloom.com');
  });
});
