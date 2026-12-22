'use client';

import { Layers, Lock, RotateCcw, Wand2 } from 'lucide-react';
import { TEMPLATE_DEFINITIONS, TEMPLATE_LIST } from '@/data/templates';
import type {
  BorderSegmentState,
  SelectedTarget,
  TemplateStyleId,
} from '@/types/canvas';

interface TemplateSwitcherProps {
  activeTemplateId: TemplateStyleId;
  borderSegments: BorderSegmentState[];
  selectedTarget: SelectedTarget;
  onSelectTemplate: (templateId: TemplateStyleId) => void;
  onSelectBorderSegment: (segmentId: string) => void;
  onToggleCreamGlueMode: (mode: 'single' | 'dual') => void;
  onAutoColorTemplate: () => void;
  onResetLayout: () => void;
  isReExtracting?: boolean;
}

export function TemplateSwitcher({
  activeTemplateId,
  borderSegments,
  selectedTarget,
  onSelectTemplate,
  onSelectBorderSegment,
  onToggleCreamGlueMode,
  onAutoColorTemplate,
  onResetLayout,
  isReExtracting = false,
}: TemplateSwitcherProps) {
  const activeDef = TEMPLATE_DEFINITIONS[activeTemplateId];

  const isCreamDual =
    activeTemplateId === 'cream_glue' &&
    borderSegments.length >= 2 &&
    borderSegments[0].color.toUpperCase() !== borderSegments[1].color.toUpperCase();

  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-[#f0e4e0] bg-white p-4 shadow-2xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <Layers className="h-4 w-4 text-rose-500" />
          <h2 className="text-sm font-bold text-zinc-900">卡套構圖風格</h2>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={isReExtracting}
            onClick={onAutoColorTemplate}
            title="先依目前小卡可視範圍重新抓色，再套用到目前排版（保留位置與數量）"
            className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-zinc-200 bg-zinc-50 px-2 py-1 text-[11px] font-semibold text-zinc-700 transition hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Wand2 className="h-3 w-3" />
            主色重配
          </button>
          <button
            type="button"
            onClick={onResetLayout}
            title="將目前風格的配件位置、大小、角度與數量恢復為初始預設"
            className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-zinc-200 bg-white px-2 py-1 text-[11px] font-semibold text-zinc-600 transition hover:border-zinc-300 hover:bg-zinc-100 hover:text-zinc-900"
          >
            <RotateCcw className="h-3 w-3" />
            重置排版
          </button>
        </div>
      </div>

      {/* 3 套主流構圖切換按鈕 */}
      <div className="grid grid-cols-3 gap-1.5 lg:grid-cols-1">
        {TEMPLATE_LIST.map((tpl) => {
          const isActive = tpl.id === activeTemplateId;
          return (
            <button
              key={tpl.id}
              type="button"
              onClick={() => onSelectTemplate(tpl.id)}
              aria-pressed={isActive}
              className={`flex cursor-pointer flex-col rounded-xl border px-2.5 py-2 text-left transition ${
                isActive
                  ? 'border-rose-500 bg-rose-50/70 ring-1 ring-rose-300'
                  : 'border-zinc-200 bg-white hover:border-zinc-300 hover:bg-zinc-50'
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span
                  className={`text-[10px] font-bold ${
                    isActive ? 'text-rose-600' : 'text-zinc-400'
                  }`}
                >
                  {tpl.badge}
                </span>
                {isActive && (
                  <span className="h-1.5 w-1.5 rounded-full bg-rose-500" />
                )}
              </div>
              <span className="mt-0.5 text-xs font-bold text-zinc-900">
                {tpl.shortName}
              </span>
              <span className="mt-1 hidden text-[11px] leading-snug text-zinc-500 lg:block">
                {tpl.description}
              </span>
            </button>
          );
        })}
      </div>

      {/* 底層邊框分區（固定不可移動，可分別點擊高亮換色） */}
      <div className="border-t border-zinc-100 pt-3">
        <div className="mb-2 flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-zinc-700">
            <Lock className="h-3.5 w-3.5 text-zinc-400" />
            底層邊框（分區換色）
          </span>
          <span className="text-[10px] text-zinc-400">固定不移動</span>
        </div>

        <div className="grid grid-cols-2 gap-2">
          {borderSegments.map((seg) => {
            const isSelected =
              selectedTarget?.kind === 'border_segment' &&
              selectedTarget.segmentId === seg.id;
            return (
              <button
                key={seg.id}
                type="button"
                onClick={() => onSelectBorderSegment(seg.id)}
                aria-pressed={isSelected}
                className={`flex cursor-pointer items-center gap-2 rounded-xl border px-2.5 py-2 text-left transition ${
                  isSelected
                    ? 'border-rose-500 bg-rose-50/70 ring-2 ring-rose-300/80'
                    : 'border-zinc-200 bg-zinc-50/60 hover:border-zinc-300 hover:bg-white'
                }`}
              >
                <span
                  className="h-5 w-5 shrink-0 rounded-full border border-black/15 shadow-2xs"
                  style={{ backgroundColor: seg.color }}
                />
                <div className="min-w-0">
                  <p className="truncate text-[11px] font-semibold text-zinc-800">
                    {seg.label}
                  </p>
                  <p className="font-mono text-[10px] text-zinc-500">{seg.color}</p>
                </div>
              </button>
            );
          })}
        </div>

        {/* 風格 B 奶油膠專屬：快速切換單色／雙色交錯擠花 */}
        {activeDef.supportsDualBorderToggle && (
          <div className="mt-2.5 flex items-center gap-1.5 rounded-xl bg-zinc-100/80 p-1 text-[11px]">
            <button
              type="button"
              onClick={() => onToggleCreamGlueMode('single')}
              className={`flex-1 cursor-pointer rounded-lg py-1 font-semibold transition ${
                !isCreamDual
                  ? 'bg-white text-zinc-900 shadow-2xs'
                  : 'text-zinc-500 hover:text-zinc-800'
              }`}
            >
              單色擠花
            </button>
            <button
              type="button"
              onClick={() => onToggleCreamGlueMode('dual')}
              className={`flex-1 cursor-pointer rounded-lg py-1 font-semibold transition ${
                isCreamDual
                  ? 'bg-white text-rose-600 shadow-2xs'
                  : 'text-zinc-500 hover:text-zinc-800'
              }`}
            >
              雙色交錯
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
