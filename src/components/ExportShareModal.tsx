'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Check,
  Copy,
  Download,
  ExternalLink,
  Link2,
  Loader2,
  Share2,
  Smartphone,
  X,
} from 'lucide-react';
import { trackEvent } from '@/lib/analytics';
import type { ExportBlueprintResult } from '@/lib/exportCard';
import type { NonShareableCustomSummary } from '@/lib/recipeShare';
import {
  buildPlatformShareUrl,
  buildSocialShareText,
  canSharePngFile,
  SOCIAL_PLATFORMS,
  triggerPngDownload,
  tryCopyPngToClipboard,
} from '@/lib/shareHelpers';
import type { SocialPlatform } from '@/types/affiliate';
import type { TemplateStyleId } from '@/types/canvas';
import type { ColorPalette } from '@/types/color';

interface ExportShareModalProps {
  isOpen: boolean;
  initialFocus: 'export' | 'share';
  isRendering: boolean;
  renderError: string | null;
  result: ExportBlueprintResult | null;
  templateId: TemplateStyleId;
  activePalette: ColorPalette;
  decorCount: number;
  /** Milestone 7：可一鍵還原同款排版的純前端配方分享網址 (?r=v1_...) */
  recipeShareUrl: string;
  /** Milestone 7：標示畫板是否含有無法編入網址的自定義上傳圖檔 */
  nonShareableSummary: NonShareableCustomSummary;
  /** Milestone 11 預留：分享內文附加之採購清單短網址 */
  affiliateLinksText?: string;
  onClose: () => void;
  onRetryRender: () => void;
}

export function ExportShareModal({
  isOpen,
  initialFocus,
  isRendering,
  renderError,
  result,
  templateId,
  activePalette,
  decorCount,
  recipeShareUrl,
  nonShareableSummary,
  affiliateLinksText,
  onClose,
  onRetryRender,
}: ExportShareModalProps) {
  const [includeRecipeUrl, setIncludeRecipeUrl] = useState<boolean>(true);
  const [copiedRecipeUrl, setCopiedRecipeUrl] = useState<boolean>(false);

  const defaultShareText = useMemo(
    () =>
      buildSocialShareText({
        templateId,
        palette: activePalette,
        decorCount,
        recipeUrl: recipeShareUrl,
        includeRecipeUrl,
        affiliateLinksText,
      }),
    [
      activePalette,
      affiliateLinksText,
      decorCount,
      includeRecipeUrl,
      recipeShareUrl,
      templateId,
    ]
  );

  const [shareText, setShareText] = useState<string>(defaultShareText);
  const [prevDefaultText, setPrevDefaultText] = useState<string>(defaultShareText);
  const [copiedText, setCopiedText] = useState<boolean>(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  if (defaultShareText !== prevDefaultText) {
    setPrevDefaultText(defaultShareText);
    setShareText(defaultShareText);
  }

  const supportsNativeFileShare = useMemo(() => {
    if (!result) return false;
    return canSharePngFile(result.blob, result.fileName);
  }, [result]);

  useEffect(() => {
    if (!isOpen) {
      setStatusMessage(null);
      return;
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleDownloadPng = () => {
    if (!result) return;
    triggerPngDownload(result.blob, result.fileName);
    trackEvent({
      name: 'export_png',
      params: {
        paletteStyle: activePalette.styleId,
        templateStyle: templateId,
        method: 'download',
      },
    });
    setStatusMessage('已開始下載 PNG 施工圖！若手機內建瀏覽器未彈出下載，請直接長按上方圖片儲存。');
  };

  const handleNativeShare = async () => {
    if (!result) return;
    try {
      const file = new File([result.blob], result.fileName, { type: 'image/png' });
      await navigator.share({
        title: '我的推活 B8 硬卡套施工圖',
        text: shareText,
        files: [file],
      });
      trackEvent({
        name: 'export_png',
        params: {
          paletteStyle: activePalette.styleId,
          templateStyle: templateId,
          method: 'web_share',
        },
      });
      setStatusMessage('已開啟系統原生分享選單！');
    } catch (err: unknown) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
      setStatusMessage('系統分享未完成，請直接點擊下載或長按圖片儲存。');
    }
  };

  const handleCopyCaption = async () => {
    try {
      await navigator.clipboard.writeText(shareText);
      setCopiedText(true);
      window.setTimeout(() => setCopiedText(false), 1600);
    } catch {
      setStatusMessage('無法自動複製，請手動全選上方文字框複製。');
    }
  };

  const handleCopyRecipeUrl = async () => {
    try {
      await navigator.clipboard.writeText(recipeShareUrl);
      setCopiedRecipeUrl(true);
      window.setTimeout(() => setCopiedRecipeUrl(false), 1800);
      trackEvent({
        name: 'share_recipe_link',
        params: {
          templateStyle: templateId,
          decorCount,
          source: 'share_modal',
        },
      });
      setStatusMessage(
        nonShareableSummary.hasAny
          ? '已複製配方連結！提醒：本機上傳的自定義配件／透明片不會隨連結分享。'
          : '已複製同款配方連結！朋友點開即可還原你的排版與配色並換上自己的小卡。'
      );
    } catch {
      setStatusMessage('瀏覽器限制自動複製，請開啟「分享內文帶入配方網址」後從文字框手動複製。');
    }
  };

  const handlePlatformShare = async (platform: SocialPlatform) => {
    if (!result) return;

    trackEvent({
      name: 'share_social',
      params: {
        platform,
        templateStyle: templateId,
        includeRecipeUrl,
      },
    });

    // Instagram：手機端優先透過系統原生帶圖分享（可直達 IG 限動／貼文），桌面端下載圖＋複製內文＋開啟 IG
    if (platform === 'instagram') {
      try {
        await navigator.clipboard.writeText(shareText);
      } catch {
        // ignore
      }

      if (supportsNativeFileShare) {
        try {
          const file = new File([result.blob], result.fileName, { type: 'image/png' });
          await navigator.share({
            title: '推活 B8 硬卡套施工圖',
            text: shareText,
            files: [file],
          });
          setStatusMessage('已複製推活貼文並開啟系統分享（可直接選擇 Instagram 發佈）！');
          return;
        } catch (err: unknown) {
          if (err instanceof DOMException && err.name === 'AbortError') return;
        }
      }

      triggerPngDownload(result.blob, result.fileName);
      window.open(buildPlatformShareUrl('instagram', shareText), '_blank', 'noopener,noreferrer');
      setStatusMessage(
        '已下載 PNG 施工圖、複製分享內文並開啟 Instagram，貼上即可發文！'
      );
      return;
    }

    // X / Threads / LINE：先準備圖片（桌機優先複製進剪貼簿可直接 Ctrl+V，否則自動下載），再跳轉帶入內文的官方分享頁
    const copiedImage = await tryCopyPngToClipboard(result.blob);
    if (!copiedImage) {
      triggerPngDownload(result.blob, result.fileName);
    }

    const shareUrl = buildPlatformShareUrl(platform, shareText);
    window.open(shareUrl, '_blank', 'noopener,noreferrer');

    const platformLabel =
      SOCIAL_PLATFORMS.find((p) => p.id === platform)?.label ?? platform;

    setStatusMessage(
      copiedImage
        ? `已開啟 ${platformLabel} 分享頁並自動帶入內文，同時已將 PNG 施工圖複製到剪貼簿（可直接貼上附圖）！`
        : `已下載 PNG 施工圖並開啟 ${platformLabel} 分享頁（已自動帶入內文），點選附圖即可發佈！`
    );
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="匯出施工圖與社群分享"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/60 p-3 backdrop-blur-xs sm:p-5"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[92dvh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-[#f0e4e0] bg-[#fdf8f6] shadow-2xl"
      >
        {/* Modal 頂部列 */}
        <div className="flex items-center justify-between gap-3 border-b border-[#efe2dd] bg-white px-5 py-3.5">
          <div>
            <h2 className="text-base font-bold text-zinc-900">
              {initialFocus === 'share'
                ? '分享施工圖到社群（X / Threads / IG / LINE）'
                : 'B8 硬卡套施工圖匯出（1080×1350 PNG）'}
            </h2>
            <p className="text-[11px] text-zinc-500">
              純瀏覽器本機 Canvas 2D 合成 · 含試妝成品、60:30:10 色票與精簡材料清單
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="關閉視窗"
            className="cursor-pointer rounded-full p-1.5 text-zinc-500 transition hover:bg-zinc-100 hover:text-zinc-900"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Modal 內容主體 */}
        <div className="grid flex-1 grid-cols-1 gap-5 overflow-y-auto p-4 sm:p-6 md:grid-cols-[minmax(0,1fr)_360px]">
          {/* 左側：合成完成的 1080×1350 PNG 施工圖預覽 + 下載與長按防呆 */}
          <div className="flex flex-col items-center gap-3">
            <div className="relative flex w-full max-w-[380px] items-center justify-center overflow-hidden rounded-2xl border border-[#eadbd6] bg-white shadow-sm">
              {isRendering ? (
                <div className="flex aspect-[4/5] w-full flex-col items-center justify-center gap-2 text-zinc-500">
                  <Loader2 className="h-7 w-7 animate-spin text-rose-500" />
                  <p className="text-xs font-medium">正在本機合成高畫質施工圖...</p>
                </div>
              ) : renderError ? (
                <div className="flex aspect-[4/5] w-full flex-col items-center justify-center gap-3 p-6 text-center">
                  <p className="text-xs font-medium text-red-600">{renderError}</p>
                  <button
                    type="button"
                    onClick={onRetryRender}
                    className="cursor-pointer rounded-xl bg-rose-500 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-600"
                  >
                    重新合成
                  </button>
                </div>
              ) : result ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={result.dataUrl}
                  alt="B8 硬卡套試妝施工圖 PNG"
                  className="block h-auto w-full select-auto"
                />
              ) : null}
            </div>

            {/* 下載與系統帶圖分享按鈕列 */}
            {result && !isRendering && (
              <>
                <div className="flex w-full max-w-[380px] flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleDownloadPng}
                    className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-rose-500 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-rose-600"
                  >
                    <Download className="h-4 w-4" />
                    下載 PNG 施工圖
                  </button>

                  {supportsNativeFileShare && (
                    <button
                      type="button"
                      onClick={() => void handleNativeShare()}
                      className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-zinc-900 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-zinc-700"
                    >
                      <Share2 className="h-4 w-4" />
                      系統帶圖分享
                    </button>
                  )}
                </div>

                <div className="flex w-full max-w-[380px] items-start gap-2 rounded-xl border border-amber-200/80 bg-amber-50/70 px-3 py-2 text-[11px] leading-relaxed text-amber-900">
                  <Smartphone className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                  <span>
                    <strong>iOS Safari／LINE／IG 內建瀏覽器提示：</strong>
                    若點下載鈕無反應，請直接<strong>長按上方施工圖 → 儲存影像</strong>即可完整存進手機相簿。
                  </span>
                </div>
              </>
            )}
          </div>

          {/* 右側：社群分享頁（自動帶入簡短推活內文 + X / Threads / IG / LINE 按鈕） */}
          <div className="flex flex-col gap-3 rounded-2xl border border-[#efe2dd] bg-white p-4 shadow-2xs">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <Share2 className="h-4 w-4 text-rose-500" />
                <h3 className="text-sm font-bold text-zinc-900">分享到社群</h3>
              </div>
              <button
                type="button"
                onClick={() => void handleCopyCaption()}
                className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-1 text-[11px] font-semibold text-zinc-700 transition hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700"
              >
                {copiedText ? (
                  <>
                    <Check className="h-3 w-3 text-emerald-600" />
                    已複製內文
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3" />
                    複製內文
                  </>
                )}
              </button>
            </div>

            {/* Milestone 7：切換分享內文是否帶入專屬配方網址 ＋ 獨立複製配方連結鈕 */}
            <div className="flex flex-col gap-2 rounded-xl border border-zinc-200/80 bg-zinc-50/70 p-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="inline-flex items-center gap-1 text-xs font-bold text-zinc-800">
                    <Link2 className="h-3.5 w-3.5 text-rose-500" />
                    分享內文帶入同款配方網址
                  </p>
                  <p className="mt-0.5 text-[10px] leading-snug text-zinc-500">
                    {includeRecipeUrl
                      ? '開啟：附專屬配方網址，朋友點開可直接載入同款排版'
                      : '關閉：僅附網站首頁網址，不帶入目前卡套排版參數'}
                  </p>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={includeRecipeUrl}
                  aria-label="切換分享內文是否帶入同款配方網址"
                  onClick={() => setIncludeRecipeUrl((prev) => !prev)}
                  className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors ${
                    includeRecipeUrl ? 'bg-rose-500' : 'bg-zinc-300'
                  }`}
                >
                  <span
                    className={`inline-block h-4.5 w-4.5 rounded-full bg-white shadow-xs transition-transform ${
                      includeRecipeUrl ? 'translate-x-5.5' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>

              {includeRecipeUrl && (
                <>
                  <div className="flex items-center justify-between gap-2 border-t border-zinc-200/70 pt-2">
                    <span className="truncate font-mono text-[10px] text-zinc-500">
                      {recipeShareUrl}
                    </span>
                    <button
                      type="button"
                      onClick={() => void handleCopyRecipeUrl()}
                      className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-zinc-200 bg-white px-2 py-1 text-[10px] font-semibold text-zinc-700 transition hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700"
                    >
                      {copiedRecipeUrl ? (
                        <>
                          <Check className="h-3 w-3 text-emerald-600" />
                          已複製連結
                        </>
                      ) : (
                        <>
                          <Link2 className="h-3 w-3" />
                          複製配方連結
                        </>
                      )}
                    </button>
                  </div>

                  {nonShareableSummary.hasAny && (
                    <p className="flex items-start gap-1.5 rounded-lg bg-amber-50 px-2 py-1.5 text-[10px] leading-snug text-amber-800">
                      <AlertCircle className="mt-0.5 h-3 w-3 shrink-0 text-amber-600" />
                      <span>
                        配方連結僅保留內建邊框與配件；本機上傳的自定義配件／透明片不會隨連結分享。
                      </span>
                    </p>
                  )}
                </>
              )}
            </div>

            <textarea
              value={shareText}
              onChange={(e) => setShareText(e.target.value)}
              rows={5}
              aria-label="社群分享預填內文"
              className="w-full resize-none rounded-xl border border-zinc-200 bg-zinc-50/70 p-2.5 text-xs leading-relaxed text-zinc-800 focus:border-rose-400 focus:bg-white focus:outline-none"
            />

            {/* 4 大社群平台跳轉按鈕 */}
            <div className="grid grid-cols-2 gap-2">
              {SOCIAL_PLATFORMS.map((platform) => (
                <button
                  key={platform.id}
                  type="button"
                  disabled={!result || isRendering}
                  onClick={() => void handlePlatformShare(platform.id)}
                  style={{
                    backgroundColor: platform.brandBg,
                    color: platform.brandText,
                  }}
                  className="flex cursor-pointer flex-col items-start gap-0.5 rounded-xl px-3 py-2.5 text-left shadow-2xs transition hover:opacity-92 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <span className="flex w-full items-center justify-between text-xs font-bold">
                    <span>{platform.label}</span>
                    <ExternalLink className="h-3.5 w-3.5 opacity-80" />
                  </span>
                  <span className="text-[10px] opacity-80">{platform.shortNote}</span>
                </button>
              ))}
            </div>

            {statusMessage && (
              <p
                role="status"
                className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-[11px] leading-relaxed font-medium text-emerald-800"
              >
                {statusMessage}
              </p>
            )}

            <p className="mt-auto text-[10px] leading-relaxed text-zinc-400">
              小提醒：網頁跳轉 X / Threads / LINE 發文頁時會自動帶入上方文字，同時為你複製或下載 PNG 施工圖，直接貼上／附圖就能發佈！
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
