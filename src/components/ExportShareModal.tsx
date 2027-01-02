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
  ShieldCheck,
  Smartphone,
  X,
} from 'lucide-react';
import { EmphasizedText } from '@/components/EmphasizedText';
import { getLocalizedCarrierName } from '@/i18n';
import { useI18n } from '@/i18n/I18nProvider';
import { trackEvent } from '@/lib/analytics';
import { resolveCarrierGeometry } from '@/lib/carrierGeometry';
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
import type { CarrierId, TemplateStyleId } from '@/types/canvas';
import type { ColorPalette } from '@/types/color';

interface ExportShareModalProps {
  isOpen: boolean;
  initialFocus: 'export' | 'share';
  isRendering: boolean;
  renderError: string | null;
  result: ExportBlueprintResult | null;
  templateId: TemplateStyleId;
  carrierId?: CarrierId;
  activePalette: ColorPalette;
  decorCount: number;
  /** Milestone 7：可一鍵還原同款排版的純前端配方分享網址 (?r=v1_...) */
  recipeShareUrl: string;
  /** 動態對外站點首頁網址（不帶配方時使用，自動跟隨目前部署網域） */
  siteUrl?: string;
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
  carrierId,
  activePalette,
  decorCount,
  recipeShareUrl,
  siteUrl,
  nonShareableSummary,
  affiliateLinksText,
  onClose,
  onRetryRender,
}: ExportShareModalProps) {
  const { locale, messages, format } = useI18n();
  const em = messages.exportModal;
  const carrier = resolveCarrierGeometry(carrierId);
  const carrierName = getLocalizedCarrierName(carrier.id, locale);
  const [includeRecipeUrl, setIncludeRecipeUrl] = useState<boolean>(true);
  const [copiedRecipeUrl, setCopiedRecipeUrl] = useState<boolean>(false);

  const defaultShareText = useMemo(
    () =>
      buildSocialShareText({
        templateId,
        carrierId: carrier.id,
        palette: activePalette,
        decorCount,
        locale,
        siteUrl,
        recipeUrl: recipeShareUrl,
        includeRecipeUrl,
        affiliateLinksText,
      }),
    [
      activePalette,
      affiliateLinksText,
      carrier.id,
      decorCount,
      includeRecipeUrl,
      locale,
      recipeShareUrl,
      siteUrl,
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
    setStatusMessage(em.statusDownloaded);
  };

  const handleNativeShare = async () => {
    if (!result) return;
    try {
      const file = new File([result.blob], result.fileName, { type: 'image/png' });
      await navigator.share({
        title: em.title,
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
      setStatusMessage(em.statusSharedWithImg);
    } catch (err: unknown) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
      setStatusMessage(em.iosLongPressTip);
    }
  };

  const handleCopyCaption = async () => {
    try {
      await navigator.clipboard.writeText(shareText);
      setCopiedText(true);
      window.setTimeout(() => setCopiedText(false), 1600);
    } catch {
      setStatusMessage(em.statusCopyFallback);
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
      setStatusMessage(em.statusRecipeCopied);
    } catch {
      setStatusMessage(em.statusCopyFallback);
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
            title: em.title,
            text: shareText,
            files: [file],
          });
          setStatusMessage(em.statusSharedWithImg);
          return;
        } catch (err: unknown) {
          if (err instanceof DOMException && err.name === 'AbortError') return;
        }
      }

      triggerPngDownload(result.blob, result.fileName);
      window.open(buildPlatformShareUrl('instagram', shareText), '_blank', 'noopener,noreferrer');
      setStatusMessage(em.statusIgDownloaded);
      return;
    }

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
        ? format(em.statusClipboardAndOpen, { platform: platformLabel })
        : format(em.statusDownloadedAndOpen, { platform: platformLabel })
    );
  };

  const platformNoteMap: Record<SocialPlatform, string> = {
    threads: em.platformThreadsNote,
    x: em.platformXNote,
    instagram: em.platformIgNote,
    line: em.platformLineNote,
  };

  const nonShareableDetail = [
    nonShareableSummary.customDecorCount > 0
      ? format(em.nonShareableDecor, { count: nonShareableSummary.customDecorCount })
      : null,
    nonShareableSummary.hasCustomOverlay ? em.nonShareableOverlay : null,
    nonShareableSummary.hasCustomFabricTexture ? em.nonShareableFabric : null,
  ]
    .filter(Boolean)
    .join(' / ');

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={em.dialogAria}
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
              {initialFocus === 'share' ? em.shareSectionTitle : em.title}
            </h2>
            <p className="text-[11px] text-zinc-500">{em.subtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={em.closeAria}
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
                  <p className="text-xs font-medium">{em.renderingText}</p>
                </div>
              ) : renderError ? (
                <div className="flex aspect-[4/5] w-full flex-col items-center justify-center gap-3 p-6 text-center">
                  <p className="text-xs font-medium text-red-600">{renderError}</p>
                  <button
                    type="button"
                    onClick={onRetryRender}
                    className="cursor-pointer rounded-xl bg-rose-500 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-600"
                  >
                    {em.retryBtn}
                  </button>
                </div>
              ) : result ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={result.dataUrl}
                  alt={format(em.previewImgAlt, { carrier: carrierName })}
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
                    {em.downloadPngBtn}
                  </button>

                  {supportsNativeFileShare && (
                    <button
                      type="button"
                      onClick={() => void handleNativeShare()}
                      className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-zinc-900 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-zinc-700"
                    >
                      <Share2 className="h-4 w-4" />
                      {em.systemShareBtn}
                    </button>
                  )}
                </div>

                <div className="flex w-full max-w-[380px] items-start gap-2 rounded-xl border border-amber-200/80 bg-amber-50/70 px-3 py-2 text-[11px] leading-relaxed text-amber-900">
                  <Smartphone className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                  <span>{em.iosLongPressTip}</span>
                </div>
              </>
            )}
          </div>

          {/* 右側：社群分享頁（自動帶入簡短推活內文 + X / Threads / IG / LINE 按鈕） */}
          <div className="flex flex-col gap-3 rounded-2xl border border-[#efe2dd] bg-white p-4 shadow-2xs">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <Share2 className="h-4 w-4 text-rose-500" />
                <h3 className="text-sm font-bold text-zinc-900">
                  {em.shareSectionTitle}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => void handleCopyCaption()}
                className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-1 text-[11px] font-semibold text-zinc-700 transition hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700"
              >
                {copiedText ? (
                  <>
                    <Check className="h-3 w-3 text-emerald-600" />
                    {em.copiedShort}
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3" />
                    {em.copyTextBtn}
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
                    {em.includeRecipeToggleLabel}
                  </p>
                  <p className="mt-0.5 text-[10px] leading-snug text-zinc-500">
                    {includeRecipeUrl
                      ? em.includeRecipeToggleOnSub
                      : em.includeRecipeToggleOffSub}
                  </p>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={includeRecipeUrl}
                  aria-label={em.includeRecipeSwitchAria}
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
                          {em.copiedShort}
                        </>
                      ) : (
                        <>
                          <Link2 className="h-3 w-3" />
                          {em.copyRecipeBtn}
                        </>
                      )}
                    </button>
                  </div>

                  <p className="flex items-start gap-1.5 rounded-lg bg-emerald-50/80 px-2 py-1.5 text-[10px] leading-snug text-emerald-900">
                    <ShieldCheck className="mt-0.5 h-3 w-3 shrink-0 text-emerald-600" />
                    <span>
                      <EmphasizedText
                        text={em.recipePrivacyNote}
                        strongClassName="font-bold text-emerald-950"
                      />
                    </span>
                  </p>

                  {nonShareableSummary.hasAny && (
                    <p className="flex items-start gap-1.5 rounded-lg bg-amber-50 px-2 py-1.5 text-[10px] leading-snug text-amber-800">
                      <AlertCircle className="mt-0.5 h-3 w-3 shrink-0 text-amber-600" />
                      <span>
                        {format(em.nonShareableWarning, { detail: nonShareableDetail })}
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
              aria-label={em.shareCopyLabel}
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
                  <span className="text-[10px] opacity-80">
                    {platformNoteMap[platform.id]}
                  </span>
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
              {em.privacyFooter}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
