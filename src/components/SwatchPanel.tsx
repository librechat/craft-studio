'use client';

import { useRef, useState, type ChangeEvent, type KeyboardEvent } from 'react';
import {
  Check,
  Copy,
  History,
  Paintbrush,
  Palette,
  Pipette,
  RefreshCw,
} from 'lucide-react';
import { getContrastingTextHex, hexToRgb } from '@/lib/colorExtractor';
import type { ExtractedSwatch } from '@/types/color';

const CRAFT_NEUTRAL_SWATCHES = [
  { name: '純白', hex: '#FFFFFF' },
  { name: '奶油白', hex: '#FFF5EB' },
  { name: '香檳金', hex: '#ECC978' },
  { name: '銀灰', hex: '#D4D4D8' },
  { name: '炭黑', hex: '#26232B' },
] as const;

interface SwatchPanelProps {
  swatches: ExtractedSwatch[];
  selectedSwatchId: string | null;
  activeColorHex: string;
  selectedTargetLabel: string | null;
  recentCustomColors: string[];
  extractorName: string;
  isExtracting: boolean;
  isPhotoCropDirty: boolean;
  onReExtractColors: () => void;
  onSelectSwatch: (swatch: ExtractedSwatch) => void;
  onSelectPresetNeutral: (hex: string) => void;
  onCustomColorPreview: (hex: string) => void;
  onCommitCustomColor: (hex: string) => void;
  onSelectRecentCustomColor: (hex: string) => void;
}

export function SwatchPanel({
  swatches,
  selectedSwatchId,
  activeColorHex,
  selectedTargetLabel,
  recentCustomColors,
  extractorName,
  isExtracting,
  isPhotoCropDirty,
  onReExtractColors,
  onSelectSwatch,
  onSelectPresetNeutral,
  onCustomColorPreview,
  onCommitCustomColor,
  onSelectRecentCustomColor,
}: SwatchPanelProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [hexDraft, setHexDraft] = useState<string>(activeColorHex);
  const [prevActiveHex, setPrevActiveHex] = useState<string>(activeColorHex);
  const customDirtyRef = useRef<boolean>(false);

  if (activeColorHex !== prevActiveHex) {
    setPrevActiveHex(activeColorHex);
    setHexDraft(activeColorHex);
  }

  const handleCopyHex = async (id: string, hex: string) => {
    try {
      await navigator.clipboard.writeText(hex);
      setCopiedId(id);
      window.setTimeout(() => {
        setCopiedId((current) => (current === id ? null : current));
      }, 1400);
    } catch {
      // 部分受限環境不允許 clipboard API，略過不報錯
    }
  };

  const handleColorPickerChange = (event: ChangeEvent<HTMLInputElement>) => {
    const nextHex = event.target.value.toUpperCase();
    customDirtyRef.current = true;
    setHexDraft(nextHex);
    onCustomColorPreview(nextHex);
  };

  const handleColorPickerBlur = () => {
    if (customDirtyRef.current && hexToRgb(hexDraft)) {
      customDirtyRef.current = false;
      onCommitCustomColor(hexDraft.toUpperCase());
    }
  };

  const handleHexInput = (event: ChangeEvent<HTMLInputElement>) => {
    const raw = event.target.value.toUpperCase();
    const prefixed = raw.startsWith('#') ? raw : `#${raw}`;
    setHexDraft(prefixed);
    if (hexToRgb(prefixed)) {
      customDirtyRef.current = true;
      onCustomColorPreview(prefixed);
    }
  };

  const handleHexKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter' && hexToRgb(hexDraft)) {
      customDirtyRef.current = false;
      onCommitCustomColor(hexDraft.toUpperCase());
    }
  };

  const handleHexBlur = () => {
    if (hexToRgb(hexDraft)) {
      if (customDirtyRef.current) {
        customDirtyRef.current = false;
        onCommitCustomColor(hexDraft.toUpperCase());
      }
    } else {
      setHexDraft(activeColorHex);
    }
  };

  const handleApplyCustomClick = () => {
    const targetHex = hexToRgb(hexDraft) ? hexDraft.toUpperCase() : activeColorHex;
    customDirtyRef.current = false;
    onCommitCustomColor(targetHex);
  };

  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-[#f0e4e0] bg-white p-4 shadow-2xs">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <Palette className="h-4 w-4 text-rose-500" />
          <h2
            className="text-sm font-bold text-zinc-900"
            title={`取色引擎：${extractorName}`}
          >
            本機提取主色票
          </h2>
        </div>
        <button
          type="button"
          disabled={isExtracting}
          onClick={onReExtractColors}
          title="依目前小卡的可視範圍重新提取 3 個主要色票"
          className={`inline-flex cursor-pointer items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${
            isPhotoCropDirty
              ? 'border-rose-300 bg-rose-50 text-rose-700 hover:bg-rose-100'
              : 'border-zinc-200 bg-zinc-50 text-zinc-700 hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700'
          }`}
        >
          <RefreshCw className={`h-3 w-3 ${isExtracting ? 'animate-spin' : ''}`} />
          重新抓色
        </button>
      </div>

      {/* 點擊部件換色的即時提示條 */}
      {selectedTargetLabel ? (
        <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-800">
          <Paintbrush className="h-3.5 w-3.5 shrink-0 text-rose-500" />
          <span>
            點下方任一色票，立即為「<strong>{selectedTargetLabel}</strong>」換色
          </span>
        </div>
      ) : (
        <p className="text-xs leading-relaxed text-zinc-500">
          先點擊畫布上的邊框或配件高亮選取，再點下方色票即可即時換色。
        </p>
      )}

      {/* 3 個主要色票卡片 */}
      {isExtracting ? (
        <div className="grid grid-cols-3 gap-2 lg:grid-cols-1">
          {[1, 2, 3].map((idx) => (
            <div
              key={idx}
              className="h-20 animate-pulse rounded-xl bg-zinc-100 lg:h-[62px]"
            />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-3 gap-2 lg:grid-cols-1">
          {swatches.map((swatch, index) => {
            const isSelected = selectedSwatchId === swatch.id;
            const contrastText = getContrastingTextHex(swatch.hex);
            const pct = Math.max(1, Math.round(swatch.weight * 100));

            return (
              <div
                key={swatch.id}
                onClick={() => onSelectSwatch(swatch)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectSwatch(swatch);
                  }
                }}
                role="button"
                tabIndex={0}
                aria-pressed={isSelected}
                className={`group relative flex cursor-pointer flex-col overflow-hidden rounded-xl border text-left transition lg:flex-row lg:items-center ${
                  isSelected
                    ? 'border-rose-500 bg-rose-50/40 ring-2 ring-rose-300/80'
                    : 'border-zinc-200/90 bg-white hover:border-zinc-300 hover:bg-zinc-50/60'
                }`}
              >
                {/* 色塊區域 */}
                <div
                  className="flex h-12 w-full shrink-0 items-center justify-between px-2.5 py-1.5 lg:h-[60px] lg:w-20 lg:flex-col lg:items-start lg:justify-between"
                  style={{ backgroundColor: swatch.hex, color: contrastText }}
                >
                  <span className="text-[11px] font-bold tracking-wide opacity-90">
                    {swatch.label ?? `主色 ${index + 1}`}
                  </span>
                  {isSelected && (
                    <span
                      className="inline-flex h-5 w-5 items-center justify-center rounded-full"
                      style={{
                        backgroundColor:
                          contrastText === '#FAFAFA'
                            ? 'rgba(255,255,255,0.24)'
                            : 'rgba(24,24,27,0.14)',
                      }}
                    >
                      <Check className="h-3.5 w-3.5" />
                    </span>
                  )}
                </div>

                {/* 色碼與佔比資訊 */}
                <div className="flex flex-1 items-center justify-between gap-1 px-2.5 py-1.5 lg:px-3">
                  <div className="min-w-0">
                    <p className="font-mono text-xs font-bold tracking-tight text-zinc-900">
                      {swatch.hex}
                    </p>
                    <p className="text-[10px] text-zinc-500">佔比約 {pct}%</p>
                  </div>

                  <button
                    type="button"
                    onClick={(event) => {
                      event.stopPropagation();
                      void handleCopyHex(swatch.id, swatch.hex);
                    }}
                    title={`複製色碼 ${swatch.hex}`}
                    className="hidden cursor-pointer items-center gap-1 rounded-lg border border-zinc-200 bg-white px-2 py-1 text-[11px] font-medium text-zinc-600 transition hover:border-zinc-300 hover:text-zinc-900 sm:inline-flex"
                  >
                    {copiedId === swatch.id ? (
                      <>
                        <Check className="h-3 w-3 text-emerald-600" />
                        已複製
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" />
                        複製
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* 常用手作輔料中性色快捷點 */}
      <div className="border-t border-zinc-100 pt-2.5">
        <p className="mb-1.5 text-[11px] font-semibold text-zinc-500">
          常用手作輔料色（點選套用）
        </p>
        <div className="flex items-center gap-2">
          {CRAFT_NEUTRAL_SWATCHES.map((neutral) => {
            const isActive = activeColorHex.toUpperCase() === neutral.hex;
            return (
              <button
                key={neutral.hex}
                type="button"
                title={`${neutral.name} (${neutral.hex})`}
                aria-label={`套用${neutral.name} ${neutral.hex}`}
                onClick={() => onSelectPresetNeutral(neutral.hex)}
                className={`h-7 w-7 cursor-pointer rounded-full border transition hover:scale-105 ${
                  isActive
                    ? 'border-rose-500 ring-2 ring-rose-300'
                    : 'border-zinc-300'
                }`}
                style={{ backgroundColor: neutral.hex }}
              />
            );
          })}
        </div>
      </div>

      {/* 自訂色盤／Hex 微調區 */}
      <div className="border-t border-zinc-100 pt-2.5">
        <div className="mb-1.5 flex items-center justify-between text-xs">
          <span className="inline-flex items-center gap-1 font-semibold text-zinc-700">
            <Pipette className="h-3.5 w-3.5 text-zinc-500" />
            自訂色盤／Hex 微調
          </span>
          {selectedSwatchId === null && (
            <span className="rounded bg-zinc-100 px-1.5 py-0.5 text-[10px] font-medium text-zinc-600">
              自訂色
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <label className="relative h-9 w-10 shrink-0 cursor-pointer overflow-hidden rounded-lg border border-zinc-300 shadow-2xs">
            <input
              type="color"
              value={activeColorHex}
              onChange={handleColorPickerChange}
              onBlur={handleColorPickerBlur}
              aria-label="選擇自訂應援色"
              className="absolute -inset-2 h-14 w-16 cursor-pointer border-0 bg-transparent p-0"
            />
          </label>
          <input
            type="text"
            value={hexDraft}
            onChange={handleHexInput}
            onKeyDown={handleHexKeyDown}
            onBlur={handleHexBlur}
            maxLength={7}
            spellCheck={false}
            aria-label="手動輸入 Hex 色碼"
            placeholder="#E87996"
            className="h-9 min-w-0 flex-1 rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 font-mono text-xs font-semibold tracking-wider text-zinc-900 uppercase transition focus:border-rose-400 focus:bg-white focus:outline-none"
          />
          <button
            type="button"
            disabled={!selectedTargetLabel}
            onClick={handleApplyCustomClick}
            title={
              selectedTargetLabel
                ? `確定套用至「${selectedTargetLabel}」並記錄`
                : '請先點選畫布上的部件'
            }
            className="h-9 shrink-0 cursor-pointer rounded-lg bg-zinc-900 px-2.5 text-xs font-semibold text-white transition hover:bg-zinc-700 disabled:cursor-not-allowed disabled:bg-zinc-200 disabled:text-zinc-400"
          >
            套用
          </button>
        </div>

        {/* 最近 5 個確定套用到部件上的自訂色 */}
        <div className="mt-2.5">
          <div className="mb-1.5 flex items-center justify-between">
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-zinc-500">
              <History className="h-3 w-3" />
              最近套用的自訂色（最多 5 個）
            </span>
            {recentCustomColors.length > 0 && (
              <span className="font-mono text-[10px] text-zinc-400">
                {recentCustomColors.length}/5
              </span>
            )}
          </div>

          {recentCustomColors.length > 0 ? (
            <div className="flex flex-wrap items-center gap-2">
              {recentCustomColors.map((hex) => {
                const isActive = activeColorHex.toUpperCase() === hex.toUpperCase();
                return (
                  <button
                    key={hex}
                    type="button"
                    title={`套用最近自訂色 ${hex}`}
                    aria-label={`套用最近自訂色 ${hex}`}
                    onClick={() => onSelectRecentCustomColor(hex)}
                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border py-0.5 pr-2 pl-1 transition ${
                      isActive
                        ? 'border-rose-500 bg-rose-50 ring-1 ring-rose-300'
                        : 'border-zinc-200 bg-zinc-50/70 hover:border-zinc-300 hover:bg-white'
                    }`}
                  >
                    <span
                      className="h-4 w-4 rounded-full border border-black/15"
                      style={{ backgroundColor: hex }}
                    />
                    <span className="font-mono text-[10px] font-semibold text-zinc-700">
                      {hex}
                    </span>
                  </button>
                );
              })}
            </div>
          ) : (
            <p className="text-[11px] text-zinc-400">
              選取部件後透過自訂色盤套色，系統會自動記錄於此方便重複使用。
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
