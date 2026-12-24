'use client';

import { useMemo, useRef, useState, type ChangeEvent } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Check,
  ChevronDown,
  ChevronUp,
  ImagePlus,
  Layers,
  Lock,
  Move,
  Plus,
  RotateCcw,
  Shapes,
  Sparkles,
  Trash2,
  Wand2,
} from 'lucide-react';
import {
  ACCESSORY_GROUPS,
  ACCESSORY_LIST,
  ACCESSORY_REGISTRY,
} from '@/data/accessories';
import { BUILTIN_OVERLAY_LIST } from '@/data/overlayPresets';
import { TEMPLATE_LIST } from '@/data/templates';
import { clampOverlayZoom } from '@/lib/b8Geometry';
import { clampOverlayOpacity } from '@/lib/imageTint';
import type {
  AccessoryDefinition,
  AccessoryGroupId,
  AccessoryTypeId,
  BorderSegmentState,
  BuiltinOverlayPresetId,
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
  // Milestone 6 & 6.5：自定義配件上傳、內建 3 款透明片 & 自定義全版透明片
  onUploadCustomAccessory: (file: File) => void;
  onAddCustomAccessoryInstance: (assetId: string) => void;
  onCycleSelectCustomAsset: (assetId: string) => void;
  onDeleteCustomAsset: (assetId: string) => void;
  onSelectBuiltinOverlay: (presetId: BuiltinOverlayPresetId) => void;
  onUploadCustomOverlay: (file: File) => void;
  onRemoveCustomOverlay: () => void;
  onChangeOverlayOpacity: (opacity: number) => void;
  onOverlayZoomChange: (zoom: number) => void;
  onResetOverlayTransform: () => void;
}

/** 渲染單一配件之精簡即時向量縮圖（配件庫預設呈現日系黑邊白底線稿；畫板使用中則同步實景配色） */
function AccessoryVectorThumb({
  def,
  color = '#FFFFFF',
  accentColor = '#FFFFFF',
  className = 'h-9 w-9',
}: {
  def: AccessoryDefinition;
  color?: string;
  accentColor?: string;
  className?: string;
}) {
  const markup = useMemo(
    () =>
      def.renderDecor({
        instanceId: `thumb-${def.typeId}`,
        typeId: def.typeId,
        label: def.name,
        x: 0,
        y: 0,
        scale: 1,
        rotation: 0,
        color,
        accentColor,
      }),
    [accentColor, color, def]
  );

  return (
    <svg
      viewBox={def.previewViewBox ?? '-46 -46 92 92'}
      className={`${className} shrink-0 overflow-visible`}
      aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: markup }}
    />
  );
}

const DEFAULT_OPEN_GROUPS: Record<TemplateStyleId, AccessoryGroupId> = {
  ribbon_ita: 'ribbons_chains',
  cream_glue: 'fruits_sweets',
  korean_guka: 'stickers_deco',
};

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
  onSelectBuiltinOverlay,
  onUploadCustomOverlay,
  onRemoveCustomOverlay,
  onChangeOverlayOpacity,
  onOverlayZoomChange,
  onResetOverlayTransform,
}: LayerInspectorProps) {
  const [expandedGroups, setExpandedGroups] = useState<
    Partial<Record<AccessoryGroupId, boolean>>
  >(() => ({
    [DEFAULT_OPEN_GROUPS[templateId]]: true,
  }));
  const [prevTemplateId, setPrevTemplateId] = useState<TemplateStyleId>(templateId);
  if (templateId !== prevTemplateId) {
    setPrevTemplateId(templateId);
    const primaryGroup = DEFAULT_OPEN_GROUPS[templateId];
    setExpandedGroups({ [primaryGroup]: true });
  }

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

  const selectedItemDef = selectedItem
    ? ACCESSORY_REGISTRY[selectedItem.typeId]
    : null;

  const isOverlaySelected = selectedTarget?.kind === 'custom_overlay';

  // 目前畫板上使用中的內建向量配件種類（依實際放置順序去重）
  const activeBoardDefs = useMemo(() => {
    const seen = new Set<AccessoryTypeId>();
    const list: AccessoryDefinition[] = [];
    for (const item of decorItems) {
      if (item.typeId === 'custom_image' || seen.has(item.typeId)) continue;
      seen.add(item.typeId);
      const def = ACCESSORY_REGISTRY[item.typeId];
      if (def) list.push(def);
    }
    return list;
  }, [decorItems]);

  // 依分類群組整理配件庫（只顯示已有配件的分類，批次 2 新增配件時自動納入對應折疊分類）
  const groupedLibrary = useMemo(() => {
    return ACCESSORY_GROUPS.map((group) => ({
      group,
      items: ACCESSORY_LIST.filter((def) => def.group === group.id),
    })).filter((entry) => entry.items.length > 0);
  }, []);

  const toggleGroup = (groupId: AccessoryGroupId) => {
    setExpandedGroups((prev) => ({ ...prev, [groupId]: !prev[groupId] }));
  };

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

      {/* 3 套主流構圖風格切換 */}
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
            <div className="flex min-w-0 items-center gap-1.5">
              <span
                className="h-4 w-4 shrink-0 rounded-full border border-black/15"
                style={{
                  backgroundColor:
                    selectedItem.typeId === 'custom_image' && !selectedItem.tintEnabled
                      ? '#E4E4E7'
                      : selectedItem.color,
                }}
              />
              {selectedItemDef?.dualColor && (
                <span
                  className="-ml-2.5 h-4 w-4 shrink-0 rounded-full border border-black/20 ring-1 ring-white"
                  style={{
                    backgroundColor:
                      selectedItem.accentColor ??
                      selectedItemDef.dualColor.defaultAccentColor,
                  }}
                />
              )}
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
              : selectedItemDef?.dualColor
                ? '雙色配件：右側可切換「外層主色／內層輔色」獨立上色'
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

      {/* =====================================================================
          區塊 1：目前畫板使用中配件（精簡圖示磚格：點圖示輪替高亮、點右上 + 快速增件）
         ===================================================================== */}
      <div className="border-t border-zinc-100 pt-2.5">
        <div className="mb-1.5 flex items-center justify-between text-xs">
          <span className="font-semibold text-zinc-700">
            畫板使用中（點圖示輪替高亮）
          </span>
          <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-[10px] font-semibold text-zinc-600">
            共 {decorItems.length} 件
          </span>
        </div>

        {activeBoardDefs.length > 0 ? (
          <div className="grid grid-cols-4 gap-1.5">
            {activeBoardDefs.map((def) => {
              const matches = decorItems.filter((item) => item.typeId === def.typeId);
              const count = matches.length;
              const isFull = count >= def.maxCount;
              const activeIndex = selectedItem
                ? matches.findIndex((i) => i.instanceId === selectedItem.instanceId)
                : -1;
              const isActiveType = activeIndex !== -1;
              const sampleItem = isActiveType ? selectedItem : matches[0];

              return (
                <div
                  key={`board-${def.typeId}`}
                  className={`relative flex flex-col items-center rounded-xl border p-1.5 transition ${
                    isActiveType
                      ? 'border-rose-400 bg-rose-50/75 ring-1 ring-rose-200'
                      : 'border-zinc-200/90 bg-zinc-50/50 hover:border-zinc-300 hover:bg-white'
                  }`}
                >
                  {/* 左上數量／輪替序號標章 */}
                  <span
                    className={`pointer-events-none absolute top-1 left-1 rounded-full px-1 py-0.2 font-mono text-[9px] leading-tight font-bold ${
                      isActiveType
                        ? 'bg-rose-500 text-white'
                        : 'bg-zinc-200/90 text-zinc-700'
                    }`}
                  >
                    {isActiveType && count > 1
                      ? `${activeIndex + 1}/${count}`
                      : `×${count}`}
                  </span>

                  {/* 右上快速 +1 按鈕 */}
                  <button
                    type="button"
                    disabled={isFull}
                    onClick={(e) => {
                      e.stopPropagation();
                      onAddAccessory(def.typeId);
                    }}
                    title={isFull ? `${def.name}已達上限 (${def.maxCount})` : `再新增一個${def.name}`}
                    aria-label={`新增一個${def.name}`}
                    className="absolute top-1 right-1 flex h-4.5 w-4.5 cursor-pointer items-center justify-center rounded-full border border-zinc-200 bg-white text-zinc-600 shadow-2xs transition hover:border-rose-400 hover:bg-rose-500 hover:text-white disabled:cursor-not-allowed disabled:opacity-35"
                  >
                    <Plus className="h-2.5 w-2.5" />
                  </button>

                  {/* 點選圖示本體輪替高亮畫板實例 */}
                  <button
                    type="button"
                    onClick={() => onCycleSelectAccessoryType(def.typeId)}
                    title={
                      count > 1
                        ? `點擊輪替高亮畫板上的${def.name}（共 ${count} 個）`
                        : `點擊高亮畫板上的${def.name}`
                    }
                    className="flex w-full cursor-pointer flex-col items-center pt-2"
                  >
                    <AccessoryVectorThumb
                      def={def}
                      color={sampleItem?.color ?? '#FFFFFF'}
                      accentColor={
                        sampleItem?.accentColor ??
                        def.dualColor?.defaultAccentColor ??
                        '#FFFFFF'
                      }
                      className="h-8 w-8"
                    />
                    <span className="mt-1 max-w-full truncate text-[10px] font-semibold text-zinc-700">
                      {def.shortName}
                    </span>
                  </button>
                </div>
              );
            })}
          </div>
        ) : (
          <p className="rounded-xl border border-dashed border-zinc-200 bg-zinc-50/50 px-3 py-2 text-center text-[11px] text-zinc-400">
            畫板目前尚無小配件，請從下方分類配件庫點選新增
          </p>
        )}
      </div>

      {/* =====================================================================
          區塊 2：可摺疊分類配件庫（精簡日系黑白漫畫圖示磚格，點選立即加入畫板）
         ===================================================================== */}
      <div className="border-t border-zinc-100 pt-2.5">
        <div className="mb-1.5 flex items-center justify-between text-xs">
          <span className="font-semibold text-zinc-700">
            配件庫（按分類展開 · 點擊新增）
          </span>
          <span className="text-[10px] text-zinc-400">共 {ACCESSORY_LIST.length} 款</span>
        </div>

        <div className="flex flex-col gap-1.5">
          {groupedLibrary.map(({ group, items }) => {
            const isOpen = Boolean(expandedGroups[group.id]);
            const placedInGroup = items.reduce(
              (sum, def) =>
                sum + decorItems.filter((i) => i.typeId === def.typeId).length,
              0
            );

            return (
              <div
                key={group.id}
                className="overflow-hidden rounded-xl border border-zinc-200/80 bg-zinc-50/40"
              >
                <button
                  type="button"
                  onClick={() => toggleGroup(group.id)}
                  aria-expanded={isOpen}
                  className="flex w-full cursor-pointer items-center justify-between px-2.5 py-1.5 text-left transition hover:bg-zinc-100/70"
                >
                  <span className="flex items-center gap-1.5 text-[11px] font-bold text-zinc-800">
                    <span>{group.label}</span>
                    <span className="font-normal text-zinc-400">
                      ({items.length})
                    </span>
                  </span>
                  <span className="flex items-center gap-1.5">
                    {placedInGroup > 0 && (
                      <span className="rounded-full bg-rose-100 px-1.5 py-0.2 font-mono text-[9px] font-bold text-rose-700">
                        已放 {placedInGroup}
                      </span>
                    )}
                    {isOpen ? (
                      <ChevronUp className="h-3.5 w-3.5 text-zinc-400" />
                    ) : (
                      <ChevronDown className="h-3.5 w-3.5 text-zinc-400" />
                    )}
                  </span>
                </button>

                {isOpen && (
                  <div className="grid grid-cols-4 gap-1.5 border-t border-zinc-200/60 bg-white p-2">
                    {items.map((def) => {
                      const count = decorItems.filter(
                        (i) => i.typeId === def.typeId
                      ).length;
                      const isFull = count >= def.maxCount;

                      return (
                        <button
                          key={`lib-${def.typeId}`}
                          type="button"
                          disabled={isFull}
                          onClick={() => onAddAccessory(def.typeId)}
                          title={
                            isFull
                              ? `${def.name}已達上限（${def.maxCount} 個）`
                              : `點擊新增「${def.name}」${def.dualColor ? '（支援雙色換色）' : ''}`
                          }
                          aria-label={`新增${def.name}`}
                          className="group relative flex cursor-pointer flex-col items-center rounded-lg border border-zinc-200/80 bg-zinc-50/40 px-1 py-1.5 transition hover:border-rose-300 hover:bg-rose-50/50 disabled:cursor-not-allowed disabled:opacity-45"
                        >
                          {count > 0 && (
                            <span className="absolute top-0.5 right-0.5 rounded-full bg-zinc-800 px-1 font-mono text-[8px] leading-tight font-bold text-white">
                              {count}
                            </span>
                          )}
                          {def.dualColor && (
                            <span
                              title="支援雙色換色"
                              className="absolute top-0.5 left-0.5 rounded bg-rose-100 px-1 text-[8px] leading-tight font-bold text-rose-700"
                            >
                              2色
                            </span>
                          )}
                          <AccessoryVectorThumb
                            def={def}
                            color="#FFFFFF"
                            accentColor="#FFFFFF"
                            className="h-8 w-8 transition-transform group-hover:scale-105"
                          />
                          <span className="mt-1 max-w-full truncate text-[10px] font-medium text-zinc-700">
                            {def.shortName}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* =====================================================================
          區塊 3：自定義素材上傳 ＋ 卡套內透明片（內建 3 款＋自定義上傳）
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

        {/* 子區 B：卡套內透明片（內建 3 款：拍立得白邊／蕾絲窗框／閃膜 ＋ 本機自定義上傳） */}
        <div className="border-t border-zinc-100 pt-2.5">
          <div className="mb-1.5 flex items-center justify-between text-xs">
            <span className="inline-flex items-center gap-1 font-semibold text-zinc-700">
              <Layers className="h-3.5 w-3.5 text-indigo-500" />
              卡套內透明片
            </span>
            <span className="text-[10px] text-zinc-400">卡套內 · 底圖之上</span>
          </div>

          {/* 3 款免上傳內建透明片快速切換列 */}
          <div className="mb-2 grid grid-cols-3 gap-1.5">
            {BUILTIN_OVERLAY_LIST.map((preset) => {
              const isSelected = customOverlay?.presetId === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => onSelectBuiltinOverlay(preset.id)}
                  aria-pressed={isSelected}
                  title={`${preset.name}：${preset.description}${isSelected ? '（再點一次可卸除）' : ''}`}
                  className={`relative flex cursor-pointer flex-col items-center gap-1 rounded-xl border px-1.5 py-2 transition ${
                    isSelected
                      ? 'border-indigo-500 bg-indigo-50/80 ring-1 ring-indigo-300'
                      : 'border-zinc-200 bg-zinc-50/50 hover:border-indigo-300 hover:bg-white'
                  }`}
                >
                  {isSelected && (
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
                      isSelected ? 'text-indigo-700' : 'text-zinc-700'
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
              className={`mt-2 flex flex-col gap-2 rounded-xl border p-2.5 transition ${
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

              {/* 狀態小提示：上方「控制透明片」即可直接拖移對位與右側點色偏色 */}
              <div className="flex items-center justify-between gap-2 px-0.5 text-[10px] text-zinc-500">
                <span>切上方「控制透明片」可拖移並直接點右側色塊偏色</span>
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
