'use client';

import { useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ChevronDown,
  ChevronUp,
  Lock,
  Move,
  Plus,
  RotateCcw,
  Shapes,
  Wand2,
} from 'lucide-react';
import { ACCESSORY_LIST, ACCESSORY_REGISTRY } from '@/data/accessories';
import { TEMPLATE_DEFINITIONS, TEMPLATE_LIST } from '@/data/templates';
import type {
  AccessoryDefinition,
  AccessoryTypeId,
  BorderSegmentState,
  DecorItemInstance,
  SelectedTarget,
  TemplateStyleId,
} from '@/types/canvas';

interface LayerInspectorProps {
  templateId: TemplateStyleId;
  borderSegments: BorderSegmentState[];
  decorItems: DecorItemInstance[];
  selectedTarget: SelectedTarget;
  isReExtracting?: boolean;
  onSelectTemplate: (templateId: TemplateStyleId) => void;
  onAutoColorTemplate: () => void;
  onResetLayout: () => void;
  onCycleSelectAccessoryType: (typeId: AccessoryTypeId) => void;
  onAddAccessory: (typeId: AccessoryTypeId) => void;
  onNudgeDecorItem: (instanceId: string, dx: number, dy: number) => void;
}

export function LayerInspector({
  templateId,
  borderSegments,
  decorItems,
  selectedTarget,
  isReExtracting = false,
  onSelectTemplate,
  onAutoColorTemplate,
  onResetLayout,
  onCycleSelectAccessoryType,
  onAddAccessory,
  onNudgeDecorItem,
}: LayerInspectorProps) {
  const [showAllAccessories, setShowAllAccessories] = useState(false);

  const selectedBorder =
    selectedTarget?.kind === 'border_segment'
      ? borderSegments.find((s) => s.id === selectedTarget.segmentId) ?? null
      : null;

  const selectedItem =
    selectedTarget?.kind === 'decor_item'
      ? decorItems.find((i) => i.instanceId === selectedTarget.instanceId) ?? null
      : null;

  const featuredIds = TEMPLATE_DEFINITIONS[templateId].featuredAccessories;
  const featuredDefs = featuredIds.map((id) => ACCESSORY_REGISTRY[id]);
  const otherDefs = ACCESSORY_LIST.filter((def) => !featuredIds.includes(def.typeId));

  const renderAccessoryRow = (def: AccessoryDefinition) => {
    const matches = decorItems.filter((item) => item.typeId === def.typeId);
    const count = matches.length;
    const isFull = count >= def.maxCount;
    const activeIndex = selectedItem
      ? matches.findIndex((i) => i.instanceId === selectedItem.instanceId)
      : -1;
    const isActiveType = activeIndex !== -1;

    return (
      <div
        key={def.typeId}
        className={`flex items-center justify-between gap-2 rounded-xl border px-2.5 py-1.5 transition ${
          isActiveType
            ? 'border-rose-400 bg-rose-50/70 ring-1 ring-rose-200'
            : 'border-zinc-200/80 bg-zinc-50/40 hover:border-zinc-300 hover:bg-white'
        }`}
      >
        {/* 點選配件項目：高亮畫板上的該配件（多個時依序輪替高亮） */}
        <button
          type="button"
          disabled={count === 0}
          onClick={() => onCycleSelectAccessoryType(def.typeId)}
          title={
            count === 0
              ? '畫板上尚未放置此配件，請按右側「新增」'
              : count > 1
                ? `點擊依序輪替高亮畫板上的 ${def.name}（共 ${count} 個）`
                : `點擊高亮畫板上的 ${def.name}`
          }
          className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 text-left disabled:cursor-default"
        >
          <span
            className="h-3.5 w-3.5 shrink-0 rounded-full border border-black/15"
            style={{
              backgroundColor:
                (isActiveType ? selectedItem?.color : matches[0]?.color) ?? '#E4E4E7',
            }}
          />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <span
                className={`truncate text-xs font-semibold ${
                  count > 0 ? 'text-zinc-800' : 'text-zinc-400'
                }`}
              >
                {def.name}
              </span>
              <span
                className={`shrink-0 rounded-full px-1.5 py-0.5 font-mono text-[10px] font-bold ${
                  count > 0
                    ? isActiveType
                      ? 'bg-rose-500 text-white'
                      : 'bg-zinc-200/80 text-zinc-700'
                    : 'bg-zinc-100 text-zinc-400'
                }`}
              >
                {count}
              </span>
            </div>
            {isActiveType && count > 1 && (
              <p className="text-[10px] font-medium text-rose-600">
                高亮中：第 {activeIndex + 1} / {count} 個（再點切換下一個）
              </p>
            )}
          </div>
        </button>

        {/* 單一新增按鈕 */}
        <button
          type="button"
          disabled={isFull}
          onClick={() => onAddAccessory(def.typeId)}
          aria-label={`新增一個${def.name}`}
          className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-zinc-200 bg-white px-2 py-1 text-[11px] font-semibold text-zinc-700 transition hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Plus className="h-3 w-3" />
          {isFull ? '已滿' : '新增'}
        </button>
      </div>
    );
  };

  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-[#f0e4e0] bg-white p-4 shadow-2xs">
      {/* 標題列＋主色重配／重置排版 */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <Shapes className="h-4 w-4 text-rose-500" />
          <h2 className="text-sm font-bold text-zinc-900">卡套風格與配件</h2>
        </div>
        <div className="flex items-center gap-1">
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

      {/* 3 套主流構圖風格切換（置於小配件上方） */}
      <div className="grid grid-cols-3 gap-1.5">
        {TEMPLATE_LIST.map((tpl) => {
          const isActive = tpl.id === templateId;
          return (
            <button
              key={tpl.id}
              type="button"
              onClick={() => onSelectTemplate(tpl.id)}
              aria-pressed={isActive}
              title={tpl.description}
              className={`flex cursor-pointer flex-col rounded-xl border px-2 py-2 text-left transition ${
                isActive
                  ? 'border-rose-500 bg-rose-50/70 ring-1 ring-rose-300'
                  : 'border-zinc-200 bg-zinc-50/40 hover:border-zinc-300 hover:bg-white'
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
              <span className="mt-0.5 truncate text-[11px] font-bold text-zinc-900">
                {tpl.shortName}
              </span>
            </button>
          );
        })}
      </div>

      {/* 目前選取部件狀態與輕量微調 */}
      {selectedBorder ? (
        <div className="rounded-xl border border-rose-200 bg-rose-50/60 p-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span
                className="h-4.5 w-4.5 rounded-full border border-black/15"
                style={{ backgroundColor: selectedBorder.color }}
              />
              <span className="text-xs font-bold text-zinc-900">
                {selectedBorder.label}
              </span>
            </div>
            <span className="inline-flex items-center gap-1 rounded-md bg-white/90 px-2 py-0.5 text-[10px] font-semibold text-zinc-600">
              <Lock className="h-3 w-3" />
              固定邊框
            </span>
          </div>
          <p className="mt-1.5 text-[11px] leading-snug text-zinc-600">
            此為底層固定邊框，請於右側「應援配色與色票」點選任一色塊即可換色。
          </p>
        </div>
      ) : selectedItem ? (
        <div className="rounded-xl border border-rose-200 bg-rose-50/50 p-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2">
              <span
                className="h-4.5 w-4.5 shrink-0 rounded-full border border-black/15"
                style={{ backgroundColor: selectedItem.color }}
              />
              <span className="truncate text-xs font-bold text-zinc-900">
                {selectedItem.label}
              </span>
            </div>
            <span className="shrink-0 font-mono text-[10px] text-zinc-500">
              {Math.round(selectedItem.scale * 100)}% · {selectedItem.rotation}°
            </span>
          </div>

          <p className="mt-1 flex items-center gap-1 text-[10px] leading-snug text-rose-700">
            <Move className="h-3 w-3 shrink-0" />
            高亮框上可直接縮放／旋轉、左上複製、右上刪除
          </p>

          <div className="mt-2 flex items-center justify-between rounded-lg border border-zinc-200/80 bg-white px-2 py-1 text-[11px]">
            <span className="font-medium text-zinc-500">位置微調</span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => onNudgeDecorItem(selectedItem.instanceId, -6, 0)}
                aria-label="向左微調"
                className="cursor-pointer rounded border border-zinc-200 p-1 text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900"
              >
                <ArrowLeft className="h-3 w-3" />
              </button>
              <button
                type="button"
                onClick={() => onNudgeDecorItem(selectedItem.instanceId, 0, -6)}
                aria-label="向上微調"
                className="cursor-pointer rounded border border-zinc-200 p-1 text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900"
              >
                <ArrowUp className="h-3 w-3" />
              </button>
              <button
                type="button"
                onClick={() => onNudgeDecorItem(selectedItem.instanceId, 0, 6)}
                aria-label="向下微調"
                className="cursor-pointer rounded border border-zinc-200 p-1 text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900"
              >
                <ArrowDown className="h-3 w-3" />
              </button>
              <button
                type="button"
                onClick={() => onNudgeDecorItem(selectedItem.instanceId, 6, 0)}
                aria-label="向右微調"
                className="cursor-pointer rounded border border-zinc-200 p-1 text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900"
              >
                <ArrowRight className="h-3 w-3" />
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* 本風格主打配件列表 */}
      <div className="border-t border-zinc-100 pt-2.5">
        <div className="mb-2 flex items-center justify-between text-xs">
          <span className="font-semibold text-zinc-700">
            畫板小配件（點選輪替高亮）
          </span>
          <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-[10px] font-semibold text-zinc-600">
            共 {decorItems.length} 件
          </span>
        </div>

        <div className="flex flex-col gap-1.5">
          {featuredDefs.map(renderAccessoryRow)}
        </div>

        {/* 跨風格模組化配件庫 */}
        <button
          type="button"
          onClick={() => setShowAllAccessories((prev) => !prev)}
          className="mt-2 flex w-full cursor-pointer items-center justify-between rounded-lg px-2 py-1.5 text-[11px] font-semibold text-zinc-500 transition hover:bg-zinc-100 hover:text-zinc-800"
        >
          <span>混搭其他風格配件（共 {otherDefs.length} 款）</span>
          {showAllAccessories ? (
            <ChevronUp className="h-3.5 w-3.5" />
          ) : (
            <ChevronDown className="h-3.5 w-3.5" />
          )}
        </button>

        {showAllAccessories && (
          <div className="mt-1.5 flex flex-col gap-1.5">
            {otherDefs.map(renderAccessoryRow)}
          </div>
        )}
      </div>
    </div>
  );
}
