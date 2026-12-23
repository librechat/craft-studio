'use client';

import { useRef, useState, type ChangeEvent } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ChevronDown,
  ChevronUp,
  ImagePlus,
  Layers,
  Lock,
  Move,
  Plus,
  RotateCcw,
  Shapes,
  Trash2,
  Wand2,
} from 'lucide-react';
import { ACCESSORY_LIST, ACCESSORY_REGISTRY } from '@/data/accessories';
import { TEMPLATE_DEFINITIONS, TEMPLATE_LIST } from '@/data/templates';
import { clampOverlayZoom } from '@/lib/b8Geometry';
import { clampOverlayOpacity } from '@/lib/imageTint';
import type {
  AccessoryDefinition,
  AccessoryTypeId,
  BorderSegmentState,
  CustomAccessoryAsset,
  CustomOverlayState,
  DecorItemInstance,
  SelectedTarget,
  TemplateStyleId,
} from '@/types/canvas';

interface LayerInspectorProps {
  templateId: TemplateStyleId;
  borderSegments: BorderSegmentState[];
  decorItems: DecorItemInstance[];
  customAssets: CustomAccessoryAsset[];
  customOverlay: CustomOverlayState | null;
  selectedTarget: SelectedTarget;
  isReExtracting?: boolean;
  onSelectTemplate: (templateId: TemplateStyleId) => void;
  onAutoColorTemplate: () => void;
  onResetLayout: () => void;
  onCycleSelectAccessoryType: (typeId: AccessoryTypeId) => void;
  onAddAccessory: (typeId: AccessoryTypeId) => void;
  onNudgeDecorItem: (instanceId: string, dx: number, dy: number) => void;
  // Milestone 6：自定義配件上傳 & 自定義全版透明片
  onUploadCustomAccessory: (file: File) => void;
  onAddCustomAccessoryInstance: (assetId: string) => void;
  onCycleSelectCustomAsset: (assetId: string) => void;
  onDeleteCustomAsset: (assetId: string) => void;
  onUploadCustomOverlay: (file: File) => void;
  onRemoveCustomOverlay: () => void;
  onChangeOverlayOpacity: (opacity: number) => void;
  onOverlayZoomChange: (zoom: number) => void;
  onResetOverlayTransform: () => void;
}

export function LayerInspector({
  templateId,
  borderSegments,
  decorItems,
  customAssets,
  customOverlay,
  selectedTarget,
  isReExtracting = false,
  onSelectTemplate,
  onAutoColorTemplate,
  onResetLayout,
  onCycleSelectAccessoryType,
  onAddAccessory,
  onNudgeDecorItem,
  onUploadCustomAccessory,
  onAddCustomAccessoryInstance,
  onCycleSelectCustomAsset,
  onDeleteCustomAsset,
  onUploadCustomOverlay,
  onRemoveCustomOverlay,
  onChangeOverlayOpacity,
  onOverlayZoomChange,
  onResetOverlayTransform,
}: LayerInspectorProps) {
  const [showAllAccessories, setShowAllAccessories] = useState(false);
  const customAccessoryInputRef = useRef<HTMLInputElement | null>(null);
  const customOverlayInputRef = useRef<HTMLInputElement | null>(null);

  const selectedBorder =
    selectedTarget?.kind === 'border_segment'
      ? borderSegments.find((s) => s.id === selectedTarget.segmentId) ?? null
      : null;

  const selectedItem =
    selectedTarget?.kind === 'decor_item'
      ? decorItems.find((i) => i.instanceId === selectedTarget.instanceId) ?? null
      : null;

  const isOverlaySelected = selectedTarget?.kind === 'custom_overlay';

  const featuredIds = TEMPLATE_DEFINITIONS[templateId].featuredAccessories;
  const usedTypeIds = new Set(decorItems.map((item) => item.typeId));
  // 畫板小配件：包含目前風格主打配件＋「更多配件」中已被選用（數量 > 0）自動上移的配件
  const featuredDefs = featuredIds.map((id) => ACCESSORY_REGISTRY[id]);
  const promotedMoreDefs = ACCESSORY_LIST.filter(
    (def) => !featuredIds.includes(def.typeId) && usedTypeIds.has(def.typeId)
  );
  const activeBoardDefs = [...featuredDefs, ...promotedMoreDefs];
  // 更多配件：僅保留尚未放上畫板（數量為 0）的其他款式
  const moreDefs = ACCESSORY_LIST.filter(
    (def) => !featuredIds.includes(def.typeId) && !usedTypeIds.has(def.typeId)
  );

  const handleAccessoryFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) onUploadCustomAccessory(file);
    event.target.value = '';
  };

  const handleOverlayFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) onUploadCustomOverlay(file);
    event.target.value = '';
  };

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
            此為底層固定邊框，請於右側「單件換色」點選任一色塊即可換色。
          </p>
        </div>
      ) : selectedItem ? (
        <div className="rounded-xl border border-rose-200 bg-rose-50/50 p-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2">
              <span
                className="h-4.5 w-4.5 shrink-0 rounded-full border border-black/15"
                style={{
                  backgroundColor:
                    selectedItem.typeId === 'custom_image' && !selectedItem.tintEnabled
                      ? '#E4E4E7'
                      : selectedItem.color,
                }}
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
            {selectedItem.typeId === 'custom_image'
              ? '可拖拉縮放／旋轉；右側「單件換色」可疊加偏色濾鏡'
              : '高亮框上可直接縮放／旋轉、左上複製、右上刪除'}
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
          {activeBoardDefs.map(renderAccessoryRow)}
        </div>

        {/* 更多配件（未使用的其他款式；一旦新增數量 > 0 即自動上移至畫板小配件） */}
        {moreDefs.length > 0 && (
          <>
            <button
              type="button"
              onClick={() => setShowAllAccessories((prev) => !prev)}
              className="mt-2 flex w-full cursor-pointer items-center justify-between rounded-lg px-2 py-1.5 text-[11px] font-semibold text-zinc-500 transition hover:bg-zinc-100 hover:text-zinc-800"
            >
              <span>更多配件（共 {moreDefs.length} 款）</span>
              {showAllAccessories ? (
                <ChevronUp className="h-3.5 w-3.5" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" />
              )}
            </button>

            {showAllAccessories && (
              <div className="mt-1.5 flex flex-col gap-1.5">
                {moreDefs.map(renderAccessoryRow)}
              </div>
            )}
          </>
        )}
      </div>

      {/* =====================================================================
          Milestone 6：自定義素材（本機上傳自定義配件圖 ＋ 自定義全版透明片）
         ===================================================================== */}
      <div className="flex flex-col gap-2.5 border-t border-zinc-100 pt-2.5">
        {/* 子區 A：自定義配件上傳 */}
        <div>
          <div className="mb-1.5 flex items-center justify-between text-xs">
            <span className="inline-flex items-center gap-1 font-semibold text-zinc-700">
              <ImagePlus className="h-3.5 w-3.5 text-rose-500" />
              自定義配件（本機上傳）
            </span>
            <span className="text-[10px] text-zinc-400">可縮放旋轉偏色</span>
          </div>

          <input
            ref={customAccessoryInputRef}
            type="file"
            accept="image/*"
            onChange={handleAccessoryFileChange}
            className="sr-only"
            aria-label="上傳自定義透明去背配件圖"
          />

          <button
            type="button"
            onClick={() => customAccessoryInputRef.current?.click()}
            className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-dashed border-rose-300 bg-rose-50/40 px-3 py-2 text-xs font-semibold text-rose-700 transition hover:border-rose-400 hover:bg-rose-50"
          >
            <ImagePlus className="h-3.5 w-3.5" />
            上傳自定義配件圖（PNG / WebP）
          </button>

          {customAssets.length > 0 && (
            <div className="mt-2 flex flex-col gap-1.5">
              {customAssets.map((asset) => {
                const matches = decorItems.filter(
                  (i) => i.typeId === 'custom_image' && i.customAssetId === asset.assetId
                );
                const count = matches.length;
                const isFull = count >= ACCESSORY_REGISTRY.custom_image.maxCount;
                const activeIndex = selectedItem
                  ? matches.findIndex((i) => i.instanceId === selectedItem.instanceId)
                  : -1;
                const isActive = activeIndex !== -1;

                return (
                  <div
                    key={asset.assetId}
                    className={`flex items-center justify-between gap-1.5 rounded-xl border px-2 py-1.5 transition ${
                      isActive
                        ? 'border-rose-400 bg-rose-50/70 ring-1 ring-rose-200'
                        : 'border-zinc-200/80 bg-zinc-50/50 hover:border-zinc-300 hover:bg-white'
                    }`}
                  >
                    <button
                      type="button"
                      disabled={count === 0}
                      onClick={() => onCycleSelectCustomAsset(asset.assetId)}
                      title={
                        count === 0
                          ? '點右側「新增」放上畫板'
                          : `點擊輪替高亮畫板上的「${asset.name}」`
                      }
                      className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 text-left disabled:cursor-default"
                    >
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-zinc-200 bg-[repeating-conic-gradient(#f4f4f5_0%_25%,#ffffff_0%_50%)] bg-[length:8px_8px]">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={asset.objectUrl}
                          alt={asset.name}
                          className="h-full w-full object-contain"
                        />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1">
                          <span className="truncate text-[11px] font-semibold text-zinc-800">
                            {asset.name}
                          </span>
                          <span
                            className={`shrink-0 rounded-full px-1.5 py-0.5 font-mono text-[10px] font-bold ${
                              count > 0
                                ? isActive
                                  ? 'bg-rose-500 text-white'
                                  : 'bg-zinc-200/80 text-zinc-700'
                                : 'bg-zinc-100 text-zinc-400'
                            }`}
                          >
                            {count}
                          </span>
                        </div>
                        {isActive && count > 1 && (
                          <p className="text-[10px] font-medium text-rose-600">
                            第 {activeIndex + 1} / {count} 個
                          </p>
                        )}
                      </div>
                    </button>

                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        disabled={isFull}
                        onClick={() => onAddCustomAccessoryInstance(asset.assetId)}
                        className="inline-flex cursor-pointer items-center gap-0.5 rounded-lg border border-zinc-200 bg-white px-2 py-1 text-[10px] font-semibold text-zinc-700 transition hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <Plus className="h-3 w-3" />
                        新增
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteCustomAsset(asset.assetId)}
                        title={`移除臨時配件「${asset.name}」`}
                        aria-label={`移除臨時配件 ${asset.name}`}
                        className="cursor-pointer rounded-lg p-1 text-zinc-400 transition hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* 子區 B：自定義全版透明片（塞於卡套內、底圖之上；支援移動縮放對位、透明度滑桿與偏色濾鏡） */}
        <div className="border-t border-zinc-100 pt-2.5">
          <div className="mb-1.5 flex items-center justify-between text-xs">
            <span className="inline-flex items-center gap-1 font-semibold text-zinc-700">
              <Layers className="h-3.5 w-3.5 text-indigo-500" />
              自定義全版透明片
            </span>
            <span className="text-[10px] text-zinc-400">卡套內 · 底圖之上</span>
          </div>

          <input
            ref={customOverlayInputRef}
            type="file"
            accept="image/*"
            onChange={handleOverlayFileChange}
            className="sr-only"
            aria-label="上傳自定義全版透明底圖"
          />

          {!customOverlay ? (
            <button
              type="button"
              onClick={() => customOverlayInputRef.current?.click()}
              className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-dashed border-indigo-300 bg-indigo-50/40 px-3 py-2 text-xs font-semibold text-indigo-700 transition hover:border-indigo-400 hover:bg-indigo-50"
            >
              <Layers className="h-3.5 w-3.5" />
              上傳全版透明片（PNG / SVG）
            </button>
          ) : (
            <div
              className={`flex flex-col gap-2 rounded-xl border p-2.5 transition ${
                isOverlaySelected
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
                  <span
                    className="truncate text-[11px] font-semibold text-zinc-800"
                    title={customOverlay.fileName}
                  >
                    {customOverlay.fileName}
                  </span>
                </div>

                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={() => customOverlayInputRef.current?.click()}
                    className="cursor-pointer rounded-md border border-zinc-200 bg-white px-2 py-0.5 text-[10px] font-semibold text-zinc-600 transition hover:bg-zinc-100"
                  >
                    更換
                  </button>
                  <button
                    type="button"
                    onClick={onRemoveCustomOverlay}
                    aria-label="移除自定義全版透明片"
                    className="cursor-pointer rounded-md p-1 text-zinc-400 transition hover:bg-red-50 hover:text-red-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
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

              {/* 狀態小提示：上方「控制透明片」即可直接拖移對位與右側點色偏色 */}
              <div className="flex items-center justify-between gap-2 px-0.5 text-[10px] text-zinc-500">
                <span>於畫布上方切「控制透明片」可拖移並直接點右側色塊偏色</span>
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
      </div>
    </div>
  );
}
