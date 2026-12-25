'use client';

import { useRef, type ChangeEvent } from 'react';
import { Check, Layers, Paintbrush, Sparkles, Trash2 } from 'lucide-react';
import { BUILTIN_OVERLAY_LIST } from '@/data/overlayPresets';
import { clampOverlayZoom } from '@/lib/b8Geometry';
import { clampOverlayOpacity } from '@/lib/imageTint';
import type {
  BuiltinOverlayPresetId,
  CustomOverlayState,
} from '@/types/canvas';

interface OverlayPanelProps {
  customOverlay: CustomOverlayState | null;
  isSelected?: boolean;
  /** 手機抽屜內可改為無外框樣式避免雙重邊框 */
  borderless?: boolean;
  onSelectBuiltinOverlay: (presetId: BuiltinOverlayPresetId) => void;
  onUploadCustomOverlay: (file: File) => void;
  onRemoveCustomOverlay: () => void;
  onChangeOverlayOpacity: (opacity: number) => void;
  onOverlayZoomChange: (zoom: number) => void;
  onResetOverlayTransform: () => void;
  /** 手機分頁快捷引導：直接切到調色盤為透明片偏色 */
  onOpenTintPalette?: () => void;
}

export function OverlayPanel({
  customOverlay,
  isSelected = false,
  borderless = false,
  onSelectBuiltinOverlay,
  onUploadCustomOverlay,
  onRemoveCustomOverlay,
  onChangeOverlayOpacity,
  onOverlayZoomChange,
  onResetOverlayTransform,
  onOpenTintPalette,
}: OverlayPanelProps) {
  const customOverlayInputRef = useRef<HTMLInputElement | null>(null);

  const handleOverlayFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) onUploadCustomOverlay(file);
    event.target.value = '';
  };

  return (
    <div
      className={
        borderless
          ? 'flex flex-col gap-2.5'
          : 'flex flex-col gap-2.5 rounded-2xl border border-[#f0e4e0] bg-white p-4 shadow-2xs'
      }
    >
      <div className="flex items-center justify-between text-xs">
        <span className="inline-flex items-center gap-1.5 font-bold text-zinc-900">
          <Layers className="h-3.5 w-3.5 text-indigo-500" />
          卡套內透明片
        </span>
        <span className="text-[10px] text-zinc-400">卡套內 · 底圖之上</span>
      </div>

      {/* 3 款免上傳內建透明片快速切換列 */}
      <div className="grid grid-cols-3 gap-1.5">
        {BUILTIN_OVERLAY_LIST.map((preset) => {
          const isActive = customOverlay?.presetId === preset.id;
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => onSelectBuiltinOverlay(preset.id)}
              aria-pressed={isActive}
              title={`${preset.name}：${preset.description}${isActive ? '（再點一次可卸除）' : ''}`}
              className={`relative flex cursor-pointer flex-col items-center gap-1 rounded-xl border px-1.5 py-2 transition ${
                isActive
                  ? 'border-indigo-500 bg-indigo-50/80 ring-1 ring-indigo-300'
                  : 'border-zinc-200 bg-zinc-50/50 hover:border-indigo-300 hover:bg-white'
              }`}
            >
              {isActive && (
                <span className="absolute top-1 right-1 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-indigo-600 text-white">
                  <Check className="h-2.5 w-2.5" />
                </span>
              )}
              <span
                className={`flex h-11 w-8 items-center justify-center overflow-hidden rounded border border-zinc-300/80 ${
                  preset.id === 'holo_sparkle'
                    ? 'bg-gradient-to-br from-rose-200/80 via-indigo-200/80 to-sky-200/80'
                    : 'bg-[repeating-conic-gradient(#e4e4e7_0%_25%,#fafafa_0%_50%)] bg-[length:6px_6px]'
                }`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={preset.dataUrl}
                  alt={preset.name}
                  className="h-full w-full object-cover"
                />
              </span>
              <span
                className={`truncate text-[10px] font-bold ${
                  isActive ? 'text-indigo-700' : 'text-zinc-700'
                }`}
              >
                {preset.shortName}
              </span>
            </button>
          );
        })}
      </div>

      <input
        ref={customOverlayInputRef}
        type="file"
        accept="image/*"
        onChange={handleOverlayFileChange}
        className="sr-only"
        aria-label="上傳自定義全版透明底圖"
      />

      <button
        type="button"
        onClick={() => customOverlayInputRef.current?.click()}
        className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-dashed border-indigo-300 bg-indigo-50/35 px-3 py-1.5 text-[11px] font-semibold text-indigo-700 transition hover:border-indigo-400 hover:bg-indigo-50"
      >
        <Layers className="h-3.5 w-3.5" />
        {customOverlay && !customOverlay.presetId
          ? '更換自定義透明片（PNG / SVG）'
          : '上傳自定義透明片（PNG / SVG）'}
      </button>

      {customOverlay && (
        <div
          className={`flex flex-col gap-2 rounded-xl border p-2.5 transition ${
            isSelected
              ? 'border-rose-400 bg-rose-50/50 ring-1 ring-rose-200'
              : 'border-indigo-200/80 bg-indigo-50/30'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2">
              <span className="flex h-8 w-6 shrink-0 items-center justify-center overflow-hidden rounded border border-zinc-200 bg-[repeating-conic-gradient(#f4f4f5_0%_25%,#ffffff_0%_50%)] bg-[length:8px_8px]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={customOverlay.objectUrl}
                  alt={customOverlay.fileName}
                  className="h-full w-full object-cover"
                />
              </span>
              <div className="min-w-0">
                <div className="flex items-center gap-1">
                  <span
                    className="truncate text-[11px] font-semibold text-zinc-800"
                    title={customOverlay.fileName}
                  >
                    {customOverlay.fileName}
                  </span>
                  <span className="inline-flex shrink-0 items-center gap-0.5 rounded bg-indigo-100 px-1 py-0.2 text-[9px] font-bold text-indigo-700">
                    {customOverlay.presetId ? (
                      <>
                        <Sparkles className="h-2.5 w-2.5" />
                        內建
                      </>
                    ) : (
                      '自訂'
                    )}
                  </span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={onRemoveCustomOverlay}
              aria-label="移除卡套內透明片"
              title="移除透明片"
              className="cursor-pointer rounded-md p-1 text-zinc-400 transition hover:bg-red-50 hover:text-red-600"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* 透明度滑桿（0%～100%） */}
          <div className="flex items-center gap-2 rounded-lg bg-white/90 px-2 py-1.5 text-[11px]">
            <span className="shrink-0 font-medium text-zinc-600">透明度</span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.02}
              value={customOverlay.opacity}
              onChange={(e) =>
                onChangeOverlayOpacity(
                  clampOverlayOpacity(Number.parseFloat(e.target.value))
                )
              }
              aria-label="調整全版透明片透明度"
              className="h-1.5 min-w-0 flex-1 cursor-pointer accent-indigo-600"
            />
            <span className="w-8 shrink-0 text-right font-mono text-[10px] font-bold text-zinc-700">
              {Math.round(customOverlay.opacity * 100)}%
            </span>
          </div>

          {/* 透明片縮放滑桿（50%～300%）＋ 歸位 */}
          <div className="flex items-center gap-2 rounded-lg bg-white/90 px-2 py-1.5 text-[11px]">
            <span className="shrink-0 font-medium text-zinc-600">縮放</span>
            <input
              type="range"
              min={0.5}
              max={3}
              step={0.05}
              value={customOverlay.transform.zoom}
              onChange={(e) =>
                onOverlayZoomChange(
                  clampOverlayZoom(Number.parseFloat(e.target.value))
                )
              }
              aria-label="調整全版透明片縮放比例"
              className="h-1.5 min-w-0 flex-1 cursor-pointer accent-indigo-600"
            />
            <span className="w-8 shrink-0 text-right font-mono text-[10px] font-bold text-zinc-700">
              {Math.round(customOverlay.transform.zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={onResetOverlayTransform}
              title="重設透明片位移與縮放"
              className="cursor-pointer rounded border border-zinc-200 bg-zinc-50 px-1.5 py-0.5 text-[10px] font-semibold text-zinc-600 transition hover:bg-zinc-200 hover:text-zinc-900"
            >
              歸位
            </button>
          </div>

          {/* 偏色狀態與快速切入調色盤 */}
          <div className="flex items-center justify-between gap-2 px-0.5 text-[10px] text-zinc-500">
            {onOpenTintPalette ? (
              <button
                type="button"
                onClick={onOpenTintPalette}
                className="inline-flex cursor-pointer items-center gap-1 font-semibold text-indigo-600 hover:text-indigo-800"
              >
                <Paintbrush className="h-3 w-3" />
                前往調色盤套用偏色 →
              </button>
            ) : (
              <span>切畫布「控制透明片」可拖移並直接於調色盤偏色</span>
            )}
            {customOverlay.tintColor && (
              <span className="inline-flex shrink-0 items-center gap-1 font-mono font-semibold text-zinc-700">
                <span
                  className="h-2.5 w-2.5 rounded-full border border-black/15"
                  style={{ backgroundColor: customOverlay.tintColor }}
                />
                {customOverlay.tintColor}
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
