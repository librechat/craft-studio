'use client';

import { useRef, type ChangeEvent } from 'react';
import {
  ImagePlus,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  ZoomIn,
} from 'lucide-react';
import { clampPhotoZoom, DEFAULT_PHOTO_TRANSFORM } from '@/lib/b8Geometry';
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
    <div className="flex flex-col gap-3 rounded-2xl border border-[#f0e4e0] bg-white p-4 shadow-2xs">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-bold text-zinc-900">上傳偶像小卡</h2>
        <span
          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
            source === 'demo'
              ? 'bg-amber-50 text-amber-700 ring-1 ring-amber-200/80'
              : 'bg-rose-50 text-rose-600 ring-1 ring-rose-200/80'
          }`}
        >
          {source === 'demo' ? '免上傳示範中' : '已載入本機照'}
        </span>
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        onChange={handleFileChange}
        className="sr-only"
        aria-label="選擇本機小卡照片"
      />

      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        className="group flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-rose-500 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-rose-600 active:scale-[0.99]"
      >
        <ImagePlus className="h-4 w-4 transition-transform group-hover:scale-105" />
        {source === 'file' ? '更換本機小卡照片' : '上傳本機小卡照片'}
      </button>

      {source === 'file' && (
        <div className="flex items-center justify-between gap-2 rounded-xl bg-zinc-50 px-3 py-2 text-xs text-zinc-600">
          <span className="truncate font-medium" title={fileName}>
            {fileName ?? '已選取本機圖片'}
          </span>
          <button
            type="button"
            onClick={onResetToDemo}
            className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-lg px-2 py-1 font-medium text-zinc-600 transition hover:bg-zinc-200/70 hover:text-zinc-900"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            切回示範圖
          </button>
        </div>
      )}

      {/* 小卡照片縮放與置中重設（搭配畫布直接拖拉卡面移動） */}
      <div className="rounded-xl border border-zinc-200/80 bg-zinc-50/70 p-2.5">
        <div className="mb-1.5 flex items-center justify-between text-xs">
          <span className="inline-flex items-center gap-1 font-semibold text-zinc-700">
            <ZoomIn className="h-3.5 w-3.5 text-zinc-500" />
            照片縮放
          </span>
          <div className="flex items-center gap-2">
            <span className="font-mono text-[11px] font-semibold text-zinc-600">
              {Math.round(photoTransform.zoom * 100)}%
            </span>
            <button
              type="button"
              disabled={!isPhotoModified}
              onClick={onResetPhotoTransform}
              className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-zinc-200 bg-white px-1.5 py-0.5 text-[10px] font-medium text-zinc-600 transition hover:bg-zinc-100 disabled:cursor-not-allowed disabled:opacity-45"
            >
              <RotateCcw className="h-2.5 w-2.5" />
              置中重設
            </button>
          </div>
        </div>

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
          className="h-2 w-full cursor-pointer accent-rose-500"
        />
        <p className="mt-1 text-[10px] text-zinc-500">
          放大或傳非 69:98 照片時，可直接拖移卡面調整主角位置。
        </p>
      </div>

      {source === 'demo' && (
        <div className="flex items-start gap-2 rounded-xl bg-rose-50/60 px-3 py-2.5 text-xs leading-relaxed text-zinc-600">
          <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-500" />
          <span>
            手邊沒圖也沒關係！目前正以無版權示範小卡自動提取主色，點上方按鈕即可換成自己的本命小卡。
          </span>
        </div>
      )}

      {errorMessage && (
        <p
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700"
        >
          {errorMessage}
        </p>
      )}

      {/* 隱私與版權承諾區塊 */}
      <div className="flex items-start gap-2 rounded-xl border border-emerald-200/80 bg-emerald-50/70 px-3 py-2.5 text-[11px] leading-relaxed text-emerald-800">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
        <div>
          <p className="font-semibold text-emerald-900">100% 本機運算隱私保證</p>
          <p className="mt-0.5 text-emerald-700">
            小卡照片僅於您的瀏覽器記憶體內裁切與取色，絕不傳送至任何伺服器或留存雲端。
          </p>
        </div>
      </div>
    </div>
  );
}
