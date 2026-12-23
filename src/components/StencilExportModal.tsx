'use client';

import { useEffect, useState } from 'react';
import {
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  Loader2,
  Printer,
  Ruler,
  ShieldCheck,
  Smartphone,
  X,
} from 'lucide-react';
import { trackEvent } from '@/lib/analytics';
import {
  IBON_CLOUD_PRINT_URL,
  triggerFileDownload,
  type StencilColorMode,
  type StencilExportResult,
} from '@/lib/stencilExport';
import type { TemplateStyleId } from '@/types/canvas';

interface StencilExportModalProps {
  isOpen: boolean;
  isRendering: boolean;
  renderError: string | null;
  result: StencilExportResult | null;
  colorMode: StencilColorMode;
  includePhotoInRef: boolean;
  templateId: TemplateStyleId;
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
  templateId,
  onChangeColorMode,
  onToggleIncludePhotoInRef,
  onRetryRender,
  onClose,
}: StencilExportModalProps) {
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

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

  const handleDownloadPdf = () => {
    if (!result) return;
    triggerFileDownload(result.pdfBlob, result.pdfFileName);
    trackEvent({
      name: 'export_stencil',
      params: { templateStyle: templateId, colorMode, method: 'pdf' },
    });
    setStatusMessage(
      `已下載 1:1 實體 A4 PDF（${result.pdfFileName}），列印時請選「實際大小 100%」切勿縮放。`
    );
  };

  const handleDownloadAndOpenIbon = () => {
    if (!result) return;
    triggerFileDownload(result.pdfBlob, result.pdfFileName);
    window.open(IBON_CLOUD_PRINT_URL, '_blank', 'noopener,noreferrer');
    trackEvent({
      name: 'export_stencil',
      params: { templateStyle: templateId, colorMode, method: 'ibon_pdf' },
    });
    setStatusMessage(
      `已自動下載 A4 PDF（${result.pdfFileName}）並開啟 7-11 ibon 雲端列印頁！上傳該 PDF 即可取得取件編號，門市印出請選「A4 · 原尺寸（不縮放）」。`
    );
  };

  const handleDownloadPng = () => {
    if (!result) return;
    triggerFileDownload(result.pngBlob, result.pngFileName);
    trackEvent({
      name: 'export_stencil',
      params: { templateStyle: templateId, colorMode, method: 'png' },
    });
    setStatusMessage(
      '已下載 A4 300 DPI PNG 描圖底紙！（註：若至超商列印，優先建議使用上方 A4 PDF 以確保 1:1 尺寸精準。）'
    );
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
      setStatusMessage('瀏覽器封鎖了直接列印視窗，請改用「下載列印用 PDF」後列印。');
      return;
    }

    doc.open();
    doc.write(`<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <title>B8 硬卡套 1:1 實體描圖輔助底紙</title>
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
      aria-label="匯出 1:1 實體尺寸 B8 描圖輔助底紙"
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
              <Ruler className="h-4.5 w-4.5 text-indigo-600" />
              A4 一紙雙用：1:1 施工對照＋描圖底紙（69 × 98 mm）
            </h2>
            <p className="text-[11px] text-zinc-500">
              左邊保留當 1:1 完整成品對照，右邊剪下塞進空硬卡套照著貼 · 附 5 cm 校準尺規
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

        {/* 主內容區 */}
        <div className="grid flex-1 grid-cols-1 gap-5 overflow-y-auto p-4 sm:p-6 md:grid-cols-[minmax(0,1fr)_360px]">
          {/* 左側：A4 1:1 底紙即時預覽 */}
          <div className="flex flex-col items-center gap-3">
            <div className="relative flex w-full max-w-[360px] items-center justify-center overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm">
              {isRendering ? (
                <div className="flex aspect-[210/297] w-full flex-col items-center justify-center gap-2 text-zinc-500">
                  <Loader2 className="h-7 w-7 animate-spin text-indigo-600" />
                  <p className="text-xs font-medium">正在產生 A4 300 DPI 1:1 底紙...</p>
                </div>
              ) : renderError ? (
                <div className="flex aspect-[210/297] w-full flex-col items-center justify-center gap-3 p-6 text-center">
                  <p className="text-xs font-medium text-red-600">{renderError}</p>
                  <button
                    type="button"
                    onClick={onRetryRender}
                    className="cursor-pointer rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
                  >
                    重新產生
                  </button>
                </div>
              ) : result ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={result.previewDataUrl}
                  alt="A4 1:1 B8 實體描圖輔助底紙預覽"
                  className="block h-auto w-full select-auto"
                />
              ) : null}
            </div>

            <div className="flex w-full max-w-[360px] items-start gap-2 rounded-xl border border-emerald-200/80 bg-emerald-50/70 px-3 py-2 text-[11px] leading-relaxed text-emerald-900">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              <span>
                {includePhotoInRef ? (
                  <>
                    <strong>超商列印隱私提示：</strong>目前左側對照圖含小卡預覽；若要上傳 ibon 雲端列印不想附小卡照，可在右側一鍵切換「隱藏小卡照片」。
                  </>
                ) : (
                  <>
                    <strong>已開啟隱私保護：</strong>整張 A4 底紙<strong>不含您的偶像小卡照片</strong>，只印 1:1 卡套對照與描圖定位線，上傳 ibon 完全安心！
                  </>
                )}
              </span>
            </div>
          </div>

          {/* 右側：模式切換、列印匯出與 7-11 ibon 一鍵導流 */}
          <div className="flex flex-col gap-3 rounded-2xl border border-[#efe2dd] bg-white p-4 shadow-2xs">
            {/* 黑白省墨 vs 彩色雙用切換 */}
            <div>
              <p className="mb-1.5 text-xs font-bold text-zinc-800">
                列印色彩與對照設定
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
                  彩色雙用版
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
                  黑白省墨（ibon 3 元）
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
                  左側對照圖顯示小卡照片
                </span>
                <span className="rounded-md bg-white px-2 py-0.5 text-[10px] font-bold shadow-2xs ring-1 ring-black/8">
                  {includePhotoInRef ? '顯示中' : '已隱藏'}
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
                下載 A4 列印用 PDF（推薦 1:1）
              </button>

              {/* 2. 7-11 ibon 一鍵導流（下載 PDF＋開啟 ibon 雲端列印上傳頁） */}
              <button
                type="button"
                disabled={!result || isRendering}
                onClick={handleDownloadAndOpenIbon}
                className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#007B43] px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#006637] disabled:cursor-not-allowed disabled:opacity-45"
              >
                <span>下載 PDF 並前往 7-11 ibon 雲端列印</span>
                <ExternalLink className="h-4 w-4" />
              </button>

              {/* 3. 次要按鈕：PNG 下載 + 直接列印 */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={!result || isRendering}
                  onClick={handleDownloadPng}
                  className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs font-semibold text-zinc-700 transition hover:border-zinc-300 hover:bg-zinc-100 disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <Download className="h-3.5 w-3.5" />
                  下載 PNG 圖檔
                </button>
                <button
                  type="button"
                  disabled={!result || isRendering}
                  onClick={handleDirectPrint}
                  className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs font-semibold text-zinc-700 transition hover:border-zinc-300 hover:bg-zinc-100 disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <Printer className="h-3.5 w-3.5" />
                  本機直接列印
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

            {/* 超商 ibon 列印 1:1 不走樣教學卡 */}
            <div className="rounded-xl border border-amber-200/80 bg-amber-50/70 p-3 text-[11px] leading-relaxed text-amber-950">
              <p className="mb-1 font-bold text-amber-900">
                7-11 ibon 印出精準 1:1 小撇步
              </p>
              <ol className="list-decimal space-y-1 pl-4 text-amber-900/90">
                <li>
                  點上方綠色按鈕會先下載 <strong>A4 PDF</strong> 並開啟{' '}
                  <span className="font-mono">print.ibon.com.tw</span>，將 PDF 上傳即可拿取件碼。
                </li>
                <li>
                  到門市 ibon 機台列印時選擇 <strong>A4、原尺寸／實際大小（勿勾選自動符合紙張）</strong>。
                </li>
                <li>
                  印出後先拿直尺量左上角校準尺規確認 <strong>= 5.0 cm</strong>，沿粗虛線剪下 <strong>69×98mm</strong> 塞進空硬卡套即可照著貼！
                </li>
              </ol>
            </div>

            <p className="mt-auto flex items-start gap-1.5 text-[10px] leading-relaxed text-zinc-400">
              <Smartphone className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>
                LINE／IG 內建瀏覽器若無法下載檔案，建議點右上角「以預設瀏覽器開啟（Safari / Chrome）」再下載 PDF，或長按左側預覽圖儲存。
              </span>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
