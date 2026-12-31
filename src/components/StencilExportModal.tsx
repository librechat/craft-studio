'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  Loader2,
  PlayCircle,
  Printer,
  Ruler,
  ShieldCheck,
  ShoppingBag,
  Smartphone,
  Wrench,
  X,
} from 'lucide-react';
import { useI18n } from '@/i18n/I18nProvider';
import { trackEvent } from '@/lib/analytics';
import { resolveCarrierGeometry } from '@/lib/carrierGeometry';
import {
  buildTutorialSearchUrl,
  getEssentialCraftTools,
  resolveCraftShoppingList,
} from '@/lib/craftGuide';
import {
  IBON_CLOUD_PRINT_URL,
  triggerFileDownload,
  type StencilColorMode,
  type StencilExportResult,
} from '@/lib/stencilExport';
import type {
  CardDesignState,
  CarrierId,
  CustomOverlayState,
  TemplateStyleId,
} from '@/types/canvas';

interface StencilExportModalProps {
  isOpen: boolean;
  isRendering: boolean;
  renderError: string | null;
  result: StencilExportResult | null;
  colorMode: StencilColorMode;
  includePhotoInRef: boolean;
  design: CardDesignState;
  customOverlay?: CustomOverlayState | null;
  templateId: TemplateStyleId;
  carrierId?: CarrierId;
  onChangeColorMode: (mode: StencilColorMode) => void;
  onToggleIncludePhotoInRef: (include: boolean) => void;
  onRetryRender: () => void;
  onClose: () => void;
}

export function StencilExportModal({
  isOpen,
  isRendering,
  renderError,
  result,
  colorMode,
  includePhotoInRef,
  design,
  customOverlay = null,
  templateId,
  carrierId,
  onChangeColorMode,
  onToggleIncludePhotoInRef,
  onRetryRender,
  onClose,
}: StencilExportModalProps) {
  const { locale, messages, format } = useI18n();
  const sm = messages.stencilModal;
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [materialsOpen, setMaterialsOpen] = useState<boolean>(false);
  const carrier = resolveCarrierGeometry(carrierId);
  const innerMmLabel = `${carrier.physicalInnerMm.width} × ${carrier.physicalInnerMm.height} mm`;
  const innerMmCompact = `${carrier.physicalInnerMm.width}×${carrier.physicalInnerMm.height}mm`;

  const shoppingMaterials = useMemo(
    () => resolveCraftShoppingList(design, customOverlay, locale),
    [customOverlay, design, locale]
  );
  const essentialTools = useMemo(() => getEssentialCraftTools(locale), [locale]);
  const tutorialLink = useMemo(
    () => buildTutorialSearchUrl(design, locale),
    [design, locale]
  );

  useEffect(() => {
    if (!isOpen) {
      setStatusMessage(null);
      setMaterialsOpen(false);
      return;
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleDownloadPdf = () => {
    if (!result) return;
    triggerFileDownload(result.pdfBlob, result.pdfFileName);
    trackEvent({
      name: 'export_stencil',
      params: { templateStyle: templateId, colorMode, method: 'pdf' },
    });
    setStatusMessage(sm.statusPdfDownloaded);
  };

  const handleDownloadAndOpenIbon = () => {
    if (!result) return;
    triggerFileDownload(result.pdfBlob, result.pdfFileName);
    window.open(IBON_CLOUD_PRINT_URL, '_blank', 'noopener,noreferrer');
    trackEvent({
      name: 'export_stencil',
      params: { templateStyle: templateId, colorMode, method: 'ibon_pdf' },
    });
    setStatusMessage(sm.statusIbonOpened);
  };

  const handleDownloadPng = () => {
    if (!result) return;
    triggerFileDownload(result.pngBlob, result.pngFileName);
    trackEvent({
      name: 'export_stencil',
      params: { templateStyle: templateId, colorMode, method: 'png' },
    });
    setStatusMessage(sm.statusPngDownloaded);
  };

  const handleDirectPrint = () => {
    if (!result) return;
    const pngUrl = URL.createObjectURL(result.pngBlob);
    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    document.body.appendChild(iframe);

    const doc = iframe.contentDocument;
    if (!doc || !iframe.contentWindow) {
      URL.revokeObjectURL(pngUrl);
      document.body.removeChild(iframe);
      setStatusMessage(sm.statusPrintPopupBlocked);
      return;
    }

    doc.open();
    doc.write(`<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <title>${format(sm.dialogAria, { code: carrier.code })}</title>
    <style>
      @page { size: A4 portrait; margin: 0; }
      html, body { margin: 0; padding: 0; width: 210mm; height: 297mm; background: #fff; }
      img { display: block; width: 210mm; height: 297mm; object-fit: contain; }
    </style>
  </head>
  <body>
    <img id="stencil" src="${pngUrl}" alt="1:1 B8 Stencil" />
  </body>
</html>`);
    doc.close();

    const imgEl = doc.getElementById('stencil') as HTMLImageElement | null;
    const doPrint = () => {
      try {
        iframe.contentWindow?.focus();
        iframe.contentWindow?.print();
        trackEvent({
          name: 'export_stencil',
          params: { templateStyle: templateId, colorMode, method: 'print' },
        });
      } finally {
        window.setTimeout(() => {
          URL.revokeObjectURL(pngUrl);
          if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
        }, 3000);
      }
    };

    if (imgEl && !imgEl.complete) {
      imgEl.onload = doPrint;
      imgEl.onerror = () => {
        URL.revokeObjectURL(pngUrl);
        if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
      };
    } else {
      doPrint();
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={format(sm.dialogAria, { code: carrier.code })}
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
            <h2 className="flex items-center gap-1.5 text-base font-bold text-zinc-900">
              <Ruler className="h-4.5 w-4.5 shrink-0 text-indigo-600" />
              {format(sm.title, { innerMm: innerMmLabel })}
            </h2>
            <p className="text-[11px] text-zinc-500">{sm.subtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={sm.closeAria}
            className="cursor-pointer rounded-full p-1.5 text-zinc-500 transition hover:bg-zinc-100 hover:text-zinc-900"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* 主內容區 */}
        <div className="grid flex-1 grid-cols-1 gap-5 overflow-y-auto p-4 sm:p-6 md:grid-cols-[minmax(0,1fr)_360px]">
          {/* 左側：A4 1:1 底紙即時預覽 */}
          <div className="flex flex-col items-center gap-3">
            <div className="relative flex w-full max-w-[360px] items-center justify-center overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm">
              {isRendering ? (
                <div className="flex aspect-[210/297] w-full flex-col items-center justify-center gap-2 text-zinc-500">
                  <Loader2 className="h-7 w-7 animate-spin text-indigo-600" />
                  <p className="text-xs font-medium">{sm.renderingText}</p>
                </div>
              ) : renderError ? (
                <div className="flex aspect-[210/297] w-full flex-col items-center justify-center gap-3 p-6 text-center">
                  <p className="text-xs font-medium text-red-600">{renderError}</p>
                  <button
                    type="button"
                    onClick={onRetryRender}
                    className="cursor-pointer rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
                  >
                    {sm.retryBtn}
                  </button>
                </div>
              ) : result ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={result.previewDataUrl}
                  alt={format(sm.previewImgAlt, { code: carrier.code })}
                  className="block h-auto w-full select-auto"
                />
              ) : null}
            </div>

            <div className="flex w-full max-w-[360px] items-start gap-2 rounded-xl border border-emerald-200/80 bg-emerald-50/70 px-3 py-2 text-[11px] leading-relaxed text-emerald-900">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              <span>
                <strong>
                  {includePhotoInRef ? sm.privacyCardTitle : sm.privacyHiddenBadge}：
                </strong>
                {includePhotoInRef ? sm.privacyShownSub : sm.privacyHiddenSub}
              </span>
            </div>
          </div>

          {/* 右側：模式切換、列印匯出與（僅繁中）7-11 ibon 一鍵導流 */}
          <div className="flex flex-col gap-3 rounded-2xl border border-[#efe2dd] bg-white p-4 shadow-2xs">
            {/* 黑白省墨 vs 彩色雙用切換 */}
            <div>
              <p className="mb-1.5 text-xs font-bold text-zinc-800">
                {sm.printModeLabel}
              </p>
              <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-zinc-100 p-1 text-xs">
                <button
                  type="button"
                  disabled={isRendering}
                  onClick={() => onChangeColorMode('color_faint')}
                  className={`cursor-pointer rounded-lg py-1.5 font-bold transition ${
                    colorMode === 'color_faint'
                      ? 'bg-white text-rose-600 shadow-2xs'
                      : 'text-zinc-500 hover:text-zinc-800'
                  }`}
                >
                  {sm.modeColorTitle}
                </button>
                <button
                  type="button"
                  disabled={isRendering}
                  onClick={() => onChangeColorMode('grayscale')}
                  className={`cursor-pointer rounded-lg py-1.5 font-bold transition ${
                    colorMode === 'grayscale'
                      ? 'bg-white text-zinc-900 shadow-2xs'
                      : 'text-zinc-500 hover:text-zinc-800'
                  }`}
                >
                  {sm.modeGrayTitle}
                </button>
              </div>

              {/* 左側對照圖是否印出小卡照片切換 */}
              <button
                type="button"
                disabled={isRendering}
                onClick={() => onToggleIncludePhotoInRef(!includePhotoInRef)}
                className={`mt-2 flex w-full cursor-pointer items-center justify-between rounded-xl border px-3 py-2 text-xs font-semibold transition disabled:opacity-50 ${
                  includePhotoInRef
                    ? 'border-zinc-200 bg-zinc-50 text-zinc-700 hover:border-zinc-300'
                    : 'border-emerald-300 bg-emerald-50/70 text-emerald-800'
                }`}
              >
                <span className="inline-flex items-center gap-1.5">
                  {includePhotoInRef ? (
                    <Eye className="h-3.5 w-3.5 text-rose-500" />
                  ) : (
                    <EyeOff className="h-3.5 w-3.5 text-emerald-600" />
                  )}
                  {includePhotoInRef ? sm.privacyShownTitle : sm.privacyHiddenTitle}
                </span>
                <span className="rounded-md bg-white px-2 py-0.5 text-[10px] font-bold shadow-2xs ring-1 ring-black/8">
                  {includePhotoInRef ? 'ON' : 'OFF'}
                </span>
              </button>
            </div>

            {/* 主要輸出按鈕群 */}
            <div className="flex flex-col gap-2 border-t border-zinc-100 pt-3">
              {/* 1. 推薦：下載 A4 PDF */}
              <button
                type="button"
                disabled={!result || isRendering}
                onClick={handleDownloadPdf}
                className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-45"
              >
                <FileText className="h-4 w-4" />
                {sm.downloadPdfBtn}
              </button>

              {/* 2. 台灣 7-11 ibon 一鍵導流（僅繁中介面顯示，日／韓／英不顯示避免混淆） */}
              {locale === 'zh-TW' && (
                <button
                  type="button"
                  disabled={!result || isRendering}
                  onClick={handleDownloadAndOpenIbon}
                  className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#007B43] px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#006637] disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <span>{sm.ibonBtn}</span>
                  <ExternalLink className="h-4 w-4" />
                </button>
              )}

              {/* 3. 次要按鈕：PNG 圖檔下載 + 直接列印 */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={!result || isRendering}
                  onClick={handleDownloadPng}
                  className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50/60 px-3 py-2 text-xs font-bold text-indigo-800 transition hover:border-indigo-300 hover:bg-indigo-100/70 disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <Download className="h-3.5 w-3.5" />
                  {sm.downloadPngBtn}
                </button>
                <button
                  type="button"
                  disabled={!result || isRendering}
                  onClick={handleDirectPrint}
                  className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs font-semibold text-zinc-700 transition hover:border-zinc-300 hover:bg-zinc-100 disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <Printer className="h-3.5 w-3.5" />
                  {sm.directPrintBtn}
                </button>
              </div>
            </div>

            {statusMessage && (
              <p
                role="status"
                className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-[11px] leading-relaxed font-medium text-emerald-800"
              >
                {statusMessage}
              </p>
            )}

            {/* 1:1 列印不走樣教學卡（依語系自動切換台灣 ibon 或通用 A4 100% 指南） */}
            <div className="rounded-xl border border-amber-200/80 bg-amber-50/70 p-3 text-[11px] leading-relaxed text-amber-950">
              <p className="mb-1 font-bold text-amber-900">{sm.printTipTitle}</p>
              <ol className="list-decimal space-y-1 pl-4 text-amber-900/90">
                <li>{sm.printTipStep1}</li>
                <li>{sm.printTipStep2}</li>
                <li>{format(sm.printTipStep3, { innerMmCompact })}</li>
              </ol>
            </div>

            <p className="flex items-start gap-1.5 text-[10px] leading-relaxed text-zinc-400">
              <Smartphone className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>{sm.mobileBrowserTip}</span>
            </p>

            {/* M11 動手做捷徑：「找材料」與「看教學」並排置於整個面板最底部 */}
            <div className="mt-auto border-t border-zinc-100 pt-3">
              <p className="mb-1.5 text-xs font-bold text-zinc-800">
                {sm.craftShortcutHeading}
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  aria-expanded={materialsOpen}
                  onClick={() => setMaterialsOpen((prev) => !prev)}
                  className={`inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition ${
                    materialsOpen
                      ? 'border-rose-300 bg-rose-50 text-rose-700 shadow-2xs'
                      : 'border-rose-200/90 bg-white text-rose-700 hover:border-rose-300 hover:bg-rose-50/70'
                  }`}
                >
                  <ShoppingBag className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{sm.findMaterialsBtn}</span>
                  {materialsOpen ? (
                    <ChevronUp className="h-3.5 w-3.5 shrink-0 opacity-75" />
                  ) : (
                    <ChevronDown className="h-3.5 w-3.5 shrink-0 opacity-75" />
                  )}
                </button>

                <a
                  href={tutorialLink.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  title={format(sm.watchTutorialTitle, { query: tutorialLink.query })}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-indigo-200/90 bg-white px-3 py-2 text-xs font-bold text-indigo-700 transition hover:border-indigo-300 hover:bg-indigo-50/70"
                >
                  <PlayCircle className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{sm.watchTutorialBtn}</span>
                  <ExternalLink className="h-3 w-3 shrink-0 opacity-70" />
                </a>
              </div>

              {materialsOpen && (
                <div className="mt-2.5 rounded-xl border border-rose-200/80 bg-rose-50/35 p-2.5">
                  <div className="max-h-56 space-y-2.5 overflow-y-auto pr-0.5">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-[11px] font-bold text-zinc-800">
                          {format(sm.materialsDesignHeading, {
                            count: shoppingMaterials.length,
                          })}
                        </p>
                      </div>
                      <p className="mt-0.5 text-[10.5px] leading-snug text-zinc-500">
                        {sm.affiliateDisclosure}
                      </p>

                      <ul className="mt-1.5 space-y-1.5">
                        {shoppingMaterials.map((item) => (
                          <li
                            key={item.id}
                            className="flex items-center justify-between gap-2 rounded-lg border border-rose-100/90 bg-white px-2 py-1.5"
                          >
                            <div className="flex min-w-0 items-center gap-1.5">
                              <span
                                aria-hidden="true"
                                className="h-3 w-3 shrink-0 rounded-full border border-black/15"
                                style={{
                                  backgroundColor: item.suggestedHex ?? '#E4E4E7',
                                }}
                              />
                              <div className="min-w-0">
                                <p className="truncate text-[11px] font-semibold text-zinc-800">
                                  {item.itemName}
                                </p>
                                <p className="truncate text-[10px] text-zinc-500">
                                  {item.quantityHint}
                                </p>
                              </div>
                            </div>
                            {item.shop && (
                              <a
                                href={item.shop.affiliateUrl}
                                target="_blank"
                                rel="sponsored noopener noreferrer"
                                onClick={() =>
                                  trackEvent({
                                    name: 'click_affiliate_link',
                                    params: {
                                      shopId: item.shop!.id,
                                      category: item.category,
                                      templateStyle: templateId,
                                    },
                                  })
                                }
                                className="inline-flex shrink-0 items-center gap-0.5 rounded-md border border-rose-200 bg-rose-50 px-2 py-1 text-[10.5px] font-bold whitespace-nowrap text-rose-700 transition hover:bg-rose-100"
                              >
                                <span>{sm.shopLinkBtn}</span>
                                <ExternalLink className="h-2.5 w-2.5" />
                              </a>
                            )}
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="border-t border-rose-200/70 pt-2">
                      <p className="mb-1.5 flex items-center gap-1 text-[11px] font-bold text-zinc-800">
                        <Wrench className="h-3 w-3 text-rose-500" />
                        <span>{sm.materialsToolsHeading}</span>
                      </p>
                      <ul className="space-y-1.5">
                        {essentialTools.map((tool) => (
                          <li
                            key={tool.id}
                            className="flex items-center justify-between gap-2 rounded-lg border border-zinc-200/80 bg-white px-2 py-1.5"
                          >
                            <div className="min-w-0">
                              <p className="truncate text-[11px] font-semibold text-zinc-800">
                                {tool.name}
                              </p>
                              <p className="truncate text-[10px] text-zinc-500">
                                {tool.hint}
                              </p>
                            </div>
                            <a
                              href={tool.shop.affiliateUrl}
                              target="_blank"
                              rel="sponsored noopener noreferrer"
                              onClick={() =>
                                trackEvent({
                                  name: 'click_affiliate_link',
                                  params: {
                                    shopId: tool.shop.id,
                                    category: tool.category,
                                    templateStyle: templateId,
                                  },
                                })
                              }
                              className="inline-flex shrink-0 items-center gap-0.5 rounded-md border border-zinc-200 bg-zinc-50 px-2 py-1 text-[10.5px] font-bold whitespace-nowrap text-zinc-700 transition hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700"
                            >
                              <span>{sm.shopLinkBtn}</span>
                              <ExternalLink className="h-2.5 w-2.5" />
                            </a>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
