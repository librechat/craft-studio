'use client';

import { useRef, type ChangeEvent } from 'react';
import { ImagePlus, RotateCcw, ShieldCheck, ZoomIn } from 'lucide-react';
import { clampPhotoZoom, DEFAULT_PHOTO_TRANSFORM } from '@/lib/carrierGeometry';
import type { PhotoTransform } from '@/types/canvas';

interface CardUploaderProps {
  source: 'demo' | 'file';
  fileName?: string;
  errorMessage: string | null;
  photoTransform: PhotoTransform;
  onSelectFile: (file: File) => void;
  onResetToDemo: () => void;
  onPhotoZoomChange: (zoom: number) => void;
  onResetPhotoTransform: () => void;
}

export function CardUploader({
  source,
  fileName,
  errorMessage,
  photoTransform,
  onSelectFile,
  onResetToDemo,
  onPhotoZoomChange,
  onResetPhotoTransform,
}: CardUploaderProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);

  const isPhotoModified =
    photoTransform.zoom > 1.005 ||
    Math.abs(photoTransform.offsetX) > 0.5 ||
    Math.abs(photoTransform.offsetY) > 0.5;

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      onSelectFile(file);
    }
    event.target.value = '';
  };

  return (
    <div className="flex flex-col gap-2 rounded-2xl border border-[#f0e4e0] bg-white px-3.5 py-3 shadow-2xs">
      {/* 標題與目前狀態（精簡單行） */}
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-xs font-bold text-zinc-900">上傳偶像小卡</h2>
        {source === 'file' ? (
          <div className="flex min-w-0 items-center gap-1.5">
            <span
              className="max-w-[110px] truncate text-[10px] font-medium text-zinc-500"
              title={fileName}
            >
              {fileName ?? '本機照片'}
            </span>
            <button
              type="button"
              onClick={onResetToDemo}
              title="切回預設示範小卡"
              className="inline-flex shrink-0 cursor-pointer items-center gap-0.5 rounded-md bg-zinc-100 px-1.5 py-0.5 text-[10px] font-semibold text-zinc-600 transition hover:bg-zinc-200 hover:text-zinc-900"
            >
              <RotateCcw className="h-2.5 w-2.5" />
              示範圖
            </button>
          </div>
        ) : (
          <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-700 ring-1 ring-amber-200/80">
            免上傳示範中
          </span>
        )}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        onChange={handleFileChange}
        className="sr-only"
        aria-label="選擇本機小卡照片"
      />

      {/* 精簡上傳按鈕 */}
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        className="group flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-rose-500 px-3 py-2 text-xs font-semibold text-white shadow-2xs transition hover:bg-rose-600 active:scale-[0.99]"
      >
        <ImagePlus className="h-3.5 w-3.5 transition-transform group-hover:scale-105" />
        {source === 'file' ? '更換本機小卡照片' : '上傳本機小卡照片'}
      </button>

      {/* 單行小卡縮放與置中重設 */}
      <div className="flex items-center gap-2 rounded-xl bg-zinc-50 px-2.5 py-1.5">
        <ZoomIn className="h-3.5 w-3.5 shrink-0 text-zinc-400" />
        <input
          type="range"
          min={DEFAULT_PHOTO_TRANSFORM.zoom}
          max={3}
          step={0.05}
          value={photoTransform.zoom}
          onChange={(e) =>
            onPhotoZoomChange(clampPhotoZoom(Number.parseFloat(e.target.value)))
          }
          aria-label="縮放上傳的小卡照片"
          className="h-1.5 min-w-0 flex-1 cursor-pointer accent-rose-500"
        />
        <span className="w-8 shrink-0 text-right font-mono text-[10px] font-semibold text-zinc-600">
          {Math.round(photoTransform.zoom * 100)}%
        </span>
        <button
          type="button"
          disabled={!isPhotoModified}
          onClick={onResetPhotoTransform}
          title="重設照片縮放與置中位置"
          className="inline-flex shrink-0 cursor-pointer items-center gap-0.5 rounded-md border border-zinc-200 bg-white px-1.5 py-0.5 text-[10px] font-medium text-zinc-600 transition hover:bg-zinc-100 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <RotateCcw className="h-2.5 w-2.5" />
          置中
        </button>
      </div>

      {errorMessage && (
        <p
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-[11px] font-medium text-red-700"
        >
          {errorMessage}
        </p>
      )}

      {/* 單行精簡隱私保證 */}
      <p className="flex items-center gap-1 text-[10px] text-emerald-700">
        <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
        <span>照片全程僅於本機瀏覽器運算，絕不上傳伺服器</span>
      </p>
    </div>
  );
}
