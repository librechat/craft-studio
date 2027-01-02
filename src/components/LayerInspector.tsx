'use client';

import { useMemo, useRef, useState, type ChangeEvent } from 'react';
import {
  ArrowUpToLine,
  ChevronDown,
  ChevronUp,
  FlipHorizontal2,
  Frame,
  ImagePlus,
  Lock,
  Plus,
  RotateCcw,
  Shapes,
  Shuffle,
  Trash2,
} from 'lucide-react';
import {
  ACCESSORY_GROUPS,
  ACCESSORY_LIST,
  ACCESSORY_REGISTRY,
} from '@/data/accessories';
import {
  TEMPLATE_DEFINITIONS,
  VISIBLE_TEMPLATE_LIST,
} from '@/data/templates';
import {
  getLocalizedAccessory,
  getLocalizedAccessoryGroup,
  getLocalizedBorderSegmentLabel,
  getLocalizedDecorItemLabel,
  getLocalizedTemplate,
} from '@/i18n';
import { useI18n } from '@/i18n/I18nProvider';
import {
  DEFAULT_CUSTOM_STICKER_TEXT,
  normalizeCustomTextFont,
} from '@/lib/customTextSticker';
import {
  getNearestPathBrushWidthPreset,
  isPathBrushType,
  PATH_BRUSH_WIDTH_PRESETS,
  type PathBrushWidthPreset,
} from '@/lib/pathBrushRenderer';
import { normalizeRibbonBorderConfig } from '@/lib/ribbonPatterns';
import {
  ACCESSORY_DRAG_MIME,
  STAMP_SIZE_PRESETS,
  type StampSizePreset,
} from '@/lib/stampMode';
import { CustomTextStickerEditor } from './CustomTextStickerEditor';
import { HorizontalScrollStrip } from './HorizontalScrollStrip';
import type {
  AccessoryDefinition,
  AccessoryGroupId,
  AccessoryTypeId,
  BorderSegmentState,
  CustomAccessoryAsset,
  CustomTextFontId,
  DecorItemInstance,
  PathBrushTypeId,
  RibbonBorderConfig,
  RibbonInnerTrimStyle,
  RibbonMiddleStyle,
  RibbonPatternId,
  ScatterStampTypeId,
  SelectedTarget,
  TemplateStyleId,
} from '@/types/canvas';

export type LayerInspectorSectionMode = 'all' | 'border_only' | 'accessories_only';

interface LayerInspectorProps {
  /** 控制顯示範圍：桌機左欄用 'all'（風格＋配件）；手機分頁分別用 'border_only' 與 'accessories_only' */
  sectionMode?: LayerInspectorSectionMode;
  /** 手機抽屜內可取消卡片外框避免雙重邊框 */
  borderless?: boolean;
  /** 手機緊湊模式：配件庫改為橫向分類膠囊＋5 欄磚格，免除 7 大手風琴垂直捲動 */
  mobileCompact?: boolean;
  templateId: TemplateStyleId;
  ribbonBorderConfig?: RibbonBorderConfig;
  borderSegments: BorderSegmentState[];
  decorItems: DecorItemInstance[];
  customAssets: CustomAccessoryAsset[];
  selectedTarget: SelectedTarget;
  onSelectTemplate: (templateId: TemplateStyleId) => void;
  onResetLayout: () => void;
  onUpdateRibbonBorderConfig?: (patch: Partial<RibbonBorderConfig>) => void;
  onToggleCreamGlueMode?: (mode: 'single' | 'dual') => void;
  onCycleSelectAccessoryType: (typeId: AccessoryTypeId) => void;
  onAddAccessory: (typeId: AccessoryTypeId) => void;
  activeBrushType?: PathBrushTypeId | null;
  brushWidthPreset?: PathBrushWidthPreset;
  onSelectBrushType?: (typeId: PathBrushTypeId) => void;
  onChangeBrushWidthPreset?: (preset: PathBrushWidthPreset) => void;
  activeStampType?: ScatterStampTypeId | null;
  stampSizePreset?: StampSizePreset;
  stampRandomAngle?: boolean;
  onSelectStampType?: (typeId: ScatterStampTypeId) => void;
  onCancelStampMode?: () => void;
  onChangeStampSizePreset?: (preset: StampSizePreset) => void;
  onToggleStampRandomAngle?: () => void;
  onBringDecorToFront?: (instanceId: string) => void;
  onToggleDecorFlipX?: (instanceId: string) => void;
  onChangeTargetCustomText?: (text: string, fontStyle?: CustomTextFontId) => void;
  // 自定義配件上傳與管理
  onUploadCustomAccessory: (file: File) => void;
  onAddCustomAccessoryInstance: (assetId: string) => void;
  onCycleSelectCustomAsset: (assetId: string) => void;
  onDeleteCustomAsset: (assetId: string) => void;
}

/** 渲染單一配件之精簡即時向量縮圖（配件庫預設呈現日系黑邊白底線稿；畫板使用中則同步實景配色） */
function AccessoryVectorThumb({
  def,
  color = '#FFFFFF',
  accentColor = '#FFFFFF',
  pattern,
  accentPattern,
  customText,
  textFontStyle,
  scopeTag = 'lib',
  className = 'h-9 w-9',
}: {
  def: AccessoryDefinition;
  color?: string;
  accentColor?: string;
  pattern?: RibbonPatternId;
  accentPattern?: RibbonPatternId;
  customText?: string;
  textFontStyle?: DecorItemInstance['textFontStyle'];
  scopeTag?: string;
  className?: string;
}) {
  const markup = useMemo(
    () =>
      def.renderDecor({
        instanceId: `thumb-${scopeTag}-${def.typeId}`,
        typeId: def.typeId,
        label: def.name,
        x: 0,
        y: 0,
        scale: 1,
        rotation: 0,
        color,
        accentColor,
        ...(pattern ? { pattern } : {}),
        ...(accentPattern ? { accentPattern } : {}),
        ...(customText ? { customText } : {}),
        ...(textFontStyle ? { textFontStyle } : {}),
      }),
    [accentColor, accentPattern, color, customText, def, pattern, scopeTag, textFontStyle]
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
  sectionMode = 'all',
  borderless = false,
  mobileCompact = false,
  templateId,
  ribbonBorderConfig,
  borderSegments,
  decorItems,
  customAssets,
  selectedTarget,
  onSelectTemplate,
  onResetLayout,
  onUpdateRibbonBorderConfig,
  onToggleCreamGlueMode,
  onCycleSelectAccessoryType,
  onAddAccessory,
  activeBrushType = null,
  brushWidthPreset = 'medium',
  onSelectBrushType,
  onChangeBrushWidthPreset,
  activeStampType = null,
  stampSizePreset = 'medium',
  stampRandomAngle = true,
  onSelectStampType,
  onCancelStampMode,
  onChangeStampSizePreset,
  onToggleStampRandomAngle,
  onBringDecorToFront,
  onToggleDecorFlipX,
  onChangeTargetCustomText,
  onUploadCustomAccessory,
  onAddCustomAccessoryInstance,
  onCycleSelectCustomAsset,
  onDeleteCustomAsset,
}: LayerInspectorProps) {
  const { locale, messages, format } = useI18n();
  const ins = messages.inspector;
  const [expandedGroups, setExpandedGroups] = useState<
    Partial<Record<AccessoryGroupId, boolean>>
  >(() => ({
    path_brushes: true,
    scatter_stamps: true,
    [DEFAULT_OPEN_GROUPS[templateId]]: true,
  }));
  const [mobileAccessoryPill, setMobileAccessoryPill] = useState<
    'active' | AccessoryGroupId | 'custom'
  >('active');
  const [prevTemplateId, setPrevTemplateId] = useState<TemplateStyleId>(templateId);
  if (templateId !== prevTemplateId) {
    setPrevTemplateId(templateId);
    const primaryGroup = DEFAULT_OPEN_GROUPS[templateId];
    setExpandedGroups({ path_brushes: true, scatter_stamps: true, [primaryGroup]: true });
  }

  const customAccessoryInputRef = useRef<HTMLInputElement | null>(null);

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
  const selectedIsPathBrush = Boolean(
    selectedItem && isPathBrushType(selectedItem.typeId)
  );
  const effectiveBrushWidthPreset: PathBrushWidthPreset =
    selectedIsPathBrush && selectedItem
      ? getNearestPathBrushWidthPreset(selectedItem.scale, selectedItem.typeId)
      : brushWidthPreset;

  const renderBrushWidthPills = () => {
    if (!onChangeBrushWidthPreset) return null;
    return (
      <div
        role="group"
        aria-label={messages.palette.brushThicknessAria}
        className="inline-flex shrink-0 items-center rounded-md border border-rose-200 bg-white p-0.5"
      >
        {PATH_BRUSH_WIDTH_PRESETS.map((preset) => {
          const isActive = effectiveBrushWidthPreset === preset.id;
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => onChangeBrushWidthPreset(preset.id)}
              aria-pressed={isActive}
              className={`cursor-pointer rounded px-2 py-0.5 text-[10px] leading-none font-bold transition ${
                isActive
                  ? 'bg-rose-500 text-white shadow-2xs'
                  : 'text-zinc-600 hover:text-rose-600'
              }`}
            >
              {messages.palette.brushWidthPresets[preset.id]}
            </button>
          );
        })}
      </div>
    );
  };

  const renderBrushWidthStrip = (borderlessInner = false) => {
    if (!onChangeBrushWidthPreset) return null;
    return (
      <div
        data-accessory-brush-width="true"
        className={
          borderlessInner
            ? 'flex items-center justify-between gap-2 border-t border-rose-100 bg-rose-50/45 px-2.5 py-1.5'
            : 'flex items-center justify-between gap-2 rounded-xl border border-rose-100 bg-rose-50/55 px-2.5 py-1.5'
        }
      >
        <span className="text-[10.5px] font-bold text-zinc-700">
          {messages.palette.brushWidthLabel}
        </span>
        <div className="flex items-center gap-1">
          {renderBrushWidthPills()}
          {selectedIsPathBrush &&
            selectedItem &&
            !selectedItemDef?.disableFlip &&
            onToggleDecorFlipX && (
              <button
                type="button"
                onClick={() => onToggleDecorFlipX(selectedItem.instanceId)}
                aria-pressed={Boolean(selectedItem.flipX)}
                title={messages.palette.flipLaceSideBtn}
                aria-label={messages.palette.flipLaceSideBtn}
                className={`inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-md border transition ${
                  selectedItem.flipX
                    ? 'border-rose-500 bg-rose-500 text-white'
                    : 'border-rose-200 bg-white text-zinc-600 hover:text-rose-600'
                }`}
              >
                <FlipHorizontal2 className="h-3 w-3" />
              </button>
            )}
        </div>
      </div>
    );
  };

  /** 散點印章設定列（小／中／大尺寸 ＋ 隨機傾角開關），比照拉弧筆刷整齊貼合於分類底部 */
  const renderStampSettingsStrip = (borderlessInner = false) => {
    if (!onChangeStampSizePreset) return null;
    return (
      <div
        data-stamp-settings="true"
        className={
          borderlessInner
            ? 'flex flex-wrap items-center justify-between gap-1.5 border-t border-rose-100 bg-rose-50/45 px-2.5 py-1.5'
            : 'flex flex-wrap items-center justify-between gap-1.5 rounded-xl border border-rose-100 bg-rose-50/55 px-2.5 py-1.5'
        }
      >
        <div className="flex items-center gap-1.5">
          <span className="text-[10.5px] font-bold text-zinc-700">
            {ins.stampSizeLabel}
          </span>
          <div
            role="group"
            aria-label={ins.stampSizeAria}
            className="inline-flex shrink-0 items-center rounded-md border border-rose-200 bg-white p-0.5"
          >
            {STAMP_SIZE_PRESETS.map((preset) => {
              const isActive = stampSizePreset === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => onChangeStampSizePreset(preset.id)}
                  aria-pressed={isActive}
                  className={`cursor-pointer rounded px-2 py-0.5 text-[10px] leading-none font-bold transition ${
                    isActive
                      ? 'bg-rose-500 text-white shadow-2xs'
                      : 'text-zinc-600 hover:text-rose-600'
                  }`}
                >
                  {ins.stampSizePresets[preset.id]}
                </button>
              );
            })}
          </div>
        </div>
        {onToggleStampRandomAngle && (
          <button
            type="button"
            onClick={onToggleStampRandomAngle}
            aria-pressed={stampRandomAngle}
            aria-label={ins.stampRandomAngleAria}
            className={`inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-md border px-2 py-1 text-[10px] leading-none font-bold transition ${
              stampRandomAngle
                ? 'border-rose-500 bg-rose-500 text-white shadow-2xs'
                : 'border-rose-200 bg-white text-zinc-600 hover:text-rose-600'
            }`}
          >
            <Shuffle className={stampRandomAngle ? 'h-2.5 w-2.5' : 'hidden'} />
            <Lock className={stampRandomAngle ? 'hidden' : 'h-2.5 w-2.5'} />
            <span>
              {stampRandomAngle ? ins.stampRandomAngleBtn : ins.stampFixedAngleBtn}
            </span>
          </button>
        )}
      </div>
    );
  };

  const activeTemplateDef = TEMPLATE_DEFINITIONS[templateId];
  const resolvedRibbonConfig = normalizeRibbonBorderConfig(ribbonBorderConfig);
  const isCreamDual =
    templateId === 'cream_glue' &&
    borderSegments.length >= 2 &&
    borderSegments[0].color.toUpperCase() !== borderSegments[1].color.toUpperCase();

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

  // 依分類群組整理配件庫（全 7 大分類摺疊管理）
  const groupedLibrary = useMemo(() => {
    return ACCESSORY_GROUPS.map((group) => ({
      group,
      items: ACCESSORY_LIST.filter((def) => def.group === group.id),
    })).filter((entry) => entry.items.length > 0);
  }, []);

  const toggleGroup = (groupId: AccessoryGroupId) => {
    const wasOpen = Boolean(expandedGroups[groupId]);
    setExpandedGroups((prev) => ({ ...prev, [groupId]: !prev[groupId] }));
    if (activeStampType) {
      if (groupId === 'scatter_stamps' && wasOpen) {
        onCancelStampMode?.();
      } else if (groupId !== 'scatter_stamps') {
        onCancelStampMode?.();
      }
    }
  };

  const selectMobileAccessoryPill = (next: 'active' | AccessoryGroupId | 'custom') => {
    setMobileAccessoryPill(next);
    if (next !== 'scatter_stamps' && activeStampType) {
      onCancelStampMode?.();
    }
  };

  const handleAccessoryFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) onUploadCustomAccessory(file);
    event.target.value = '';
  };

  const showBorderSection = sectionMode === 'all' || sectionMode === 'border_only';
  const showAccessoriesSection =
    sectionMode === 'all' || sectionMode === 'accessories_only';

  return (
    <div
      className={
        borderless
          ? 'flex flex-col gap-3'
          : 'flex flex-col gap-3 rounded-2xl border border-[#f0e4e0] bg-white p-4 shadow-2xs'
      }
    >
      {/* =====================================================================
          區塊 A：卡套邊框風格切換 ＋ 重置排版（桌機與手機「邊框」分頁顯示）
         ===================================================================== */}
      {showBorderSection && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              {sectionMode === 'border_only' ? (
                <Frame className="h-4 w-4 text-rose-500" />
              ) : (
                <Shapes className="h-4 w-4 text-rose-500" />
              )}
              <h2 className="text-sm font-bold text-zinc-900">
                {ins.borderSectionTitle}
              </h2>
            </div>
            <button
              type="button"
              onClick={onResetLayout}
              title={ins.resetLayoutTooltip}
              className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-zinc-200 bg-white px-2 py-1 text-[11px] font-semibold text-zinc-600 transition hover:border-zinc-300 hover:bg-zinc-100 hover:text-zinc-900"
            >
              <RotateCcw className="h-3 w-3" />
              {ins.resetLayoutBtn}
            </button>
          </div>

          {/* 主流構圖風格切換（目前聚焦絲帶痛卡套與韓系貼紙咕卡；奶油膠暫緩開放） */}
          <div className="grid grid-cols-2 gap-1.5">
            {VISIBLE_TEMPLATE_LIST.map((tpl) => {
              const isActive = tpl.id === templateId;
              const locTpl = getLocalizedTemplate(tpl.id, locale);
              return (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => onSelectTemplate(tpl.id)}
                  aria-pressed={isActive}
                  title={locTpl.description}
                  className={`flex cursor-pointer flex-col rounded-xl border px-2.5 py-2 text-left transition ${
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
                      {locTpl.badge}
                    </span>
                    {isActive && (
                      <span className="h-1.5 w-1.5 rounded-full bg-rose-500" />
                    )}
                  </div>
                  <span className="mt-0.5 truncate text-[11px] font-bold text-zinc-900">
                    {locTpl.shortName}
                  </span>
                </button>
              );
            })}
          </div>

          {/* 舊版奶油膠連結向下相容提示 */}
          {templateId === 'cream_glue' && (
            <p className="rounded-xl border border-amber-200 bg-amber-50/70 px-2.5 py-1.5 text-[10.5px] leading-relaxed text-amber-900">
              {ins.creamLegacyNotice}
            </p>
          )}

          {/* Milestone 8.7：絲帶痛卡套三層可組合邊框控制列（底層大蕾絲／中層單雙層緞帶／內圈滾邊） */}
          {templateId === 'ribbon_ita' && onUpdateRibbonBorderConfig && (
            <div className="flex flex-col gap-1.5 rounded-xl border border-[#f2e4e0] bg-[#fffaf8] p-2.5">
              <div className="flex items-center justify-between gap-2">
                <span
                  title={ins.ribbonStructureHint}
                  className="shrink-0 whitespace-nowrap text-[11px] font-bold text-zinc-800"
                >
                  {ins.ribbonStructureTitle}
                </span>
              </div>

              {/* 第 1 層：底層大蕾絲裙邊（選配，超出 B8 邊框） */}
              <div className="flex items-center justify-between gap-1.5 text-[11px]">
                <span className="shrink-0 font-medium text-zinc-600">
                  {ins.outerLaceLabel}
                </span>
                <div className="grid w-[154px] shrink-0 grid-cols-2 gap-0.5 rounded-lg bg-zinc-200/70 p-0.5">
                  {(
                    [
                      { label: ins.optNone, value: false },
                      { label: ins.optOn, value: true },
                    ] as const
                  ).map((opt) => {
                    const active = resolvedRibbonConfig.outerLace === opt.value;
                    return (
                      <button
                        key={String(opt.value)}
                        type="button"
                        onClick={() =>
                          onUpdateRibbonBorderConfig({ outerLace: opt.value })
                        }
                        aria-pressed={active}
                        className={`cursor-pointer rounded-md px-1 py-0.5 text-[10px] font-semibold whitespace-nowrap transition ${
                          active
                            ? 'bg-white text-rose-600 shadow-2xs'
                            : 'text-zinc-500 hover:text-zinc-800'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 第 2 層：中層主框（單層／雙層緞帶裙邊，或無皺褶平布套） */}
              <div className="flex items-center justify-between gap-1.5 text-[11px]">
                <span className="shrink-0 font-medium text-zinc-600">
                  {ins.ribbonLayersLabel}
                </span>
                <div className="grid w-[154px] shrink-0 grid-cols-3 gap-0.5 rounded-lg bg-zinc-200/70 p-0.5">
                  {(
                    [
                      { label: ins.optSingle, value: 1 as RibbonMiddleStyle },
                      { label: ins.optDual, value: 2 as RibbonMiddleStyle },
                      { label: ins.optFabric, value: 'fabric' as RibbonMiddleStyle },
                    ] as const
                  ).map((opt) => {
                    const active = resolvedRibbonConfig.ribbonLayers === opt.value;
                    return (
                      <button
                        key={String(opt.value)}
                        type="button"
                        onClick={() =>
                          onUpdateRibbonBorderConfig({ ribbonLayers: opt.value })
                        }
                        aria-pressed={active}
                        className={`cursor-pointer rounded-md px-1 py-0.5 text-[10px] font-semibold whitespace-nowrap transition ${
                          active
                            ? 'bg-white text-rose-600 shadow-2xs'
                            : 'text-zinc-500 hover:text-zinc-800'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 第 3 層：最內圈細帶滾邊（無／細緞帶／細蕾絲） */}
              <div className="flex items-center justify-between gap-1.5 text-[11px]">
                <span className="shrink-0 font-medium text-zinc-600">
                  {ins.innerTrimLabel}
                </span>
                <div className="grid w-[154px] shrink-0 grid-cols-3 gap-0.5 rounded-lg bg-zinc-200/70 p-0.5">
                  {(
                    [
                      { label: ins.optNone, value: 'none' as RibbonInnerTrimStyle },
                      { label: ins.optSatin, value: 'satin' as RibbonInnerTrimStyle },
                      { label: ins.optLace, value: 'lace' as RibbonInnerTrimStyle },
                    ] as const
                  ).map((opt) => {
                    const active = resolvedRibbonConfig.innerTrim === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() =>
                          onUpdateRibbonBorderConfig({ innerTrim: opt.value })
                        }
                        aria-pressed={active}
                        className={`cursor-pointer rounded-md px-1 py-0.5 text-[10px] font-semibold whitespace-nowrap transition ${
                          active
                            ? 'bg-white text-rose-600 shadow-2xs'
                            : 'text-zinc-500 hover:text-zinc-800'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* 奶油膠舊版連結專屬：單色／雙色交錯擠花切換 */}
          {activeTemplateDef.supportsDualBorderToggle &&
            onToggleCreamGlueMode && (
              <div className="flex items-center gap-1 rounded-xl bg-zinc-100/80 p-1 text-[11px]">
                <button
                  type="button"
                  onClick={() => onToggleCreamGlueMode('single')}
                  className={`flex-1 cursor-pointer rounded-lg py-1 font-semibold transition ${
                    !isCreamDual
                      ? 'bg-white text-zinc-900 shadow-2xs'
                      : 'text-zinc-500 hover:text-zinc-800'
                  }`}
                >
                  {ins.creamSingleBtn}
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
                  {ins.creamDualBtn}
                </button>
              </div>
            )}
        </>
      )}

      {/* 桌機左欄選取狀態精簡條（CP2 置頂／翻轉快捷鍵 ＋ CP8 減字降噪，移除冗餘說明句） */}
      {sectionMode === 'all' &&
        (selectedBorder ? (
          <div className="rounded-xl border border-rose-200 bg-rose-50/60 px-2.5 py-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2">
                <span
                  className="h-4.5 w-4.5 shrink-0 rounded-full border border-black/15"
                  style={{ backgroundColor: selectedBorder.color }}
                />
                <span className="truncate text-xs font-bold text-zinc-900">
                  {getLocalizedBorderSegmentLabel(
                    selectedBorder.id,
                    locale,
                    resolvedRibbonConfig
                  )}
                </span>
              </div>
              <span
                title={ins.fixedBorderHint}
                className="inline-flex shrink-0 items-center gap-1 rounded-md bg-white/90 px-2 py-0.5 text-[10px] font-semibold text-zinc-600"
              >
                <Lock className="h-3 w-3" />
                {ins.fixedBorderBadge}
              </span>
            </div>
          </div>
        ) : selectedItem ? (
          <div className="rounded-xl border border-rose-200 bg-rose-50/50 px-2.5 py-2">
            <div className="flex items-center justify-between gap-1.5">
              <div className="flex min-w-0 items-center gap-1.5">
                <span
                  className="h-4 w-4 shrink-0 rounded-full border border-black/15"
                  style={{
                    backgroundColor:
                      selectedItem.typeId === 'custom_image' &&
                      !selectedItem.tintEnabled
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
                  {getLocalizedDecorItemLabel(selectedItem, locale)}
                </span>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                {selectedIsPathBrush ? (
                  renderBrushWidthPills()
                ) : (
                  <span className="font-mono text-[10px] text-zinc-500">
                    {Math.round(selectedItem.scale * 100)}%·{selectedItem.rotation}°
                  </span>
                )}
                {onBringDecorToFront && (
                  <button
                    type="button"
                    disabled={
                      decorItems[decorItems.length - 1]?.instanceId ===
                      selectedItem.instanceId
                    }
                    onClick={() => onBringDecorToFront(selectedItem.instanceId)}
                    title={messages.palette.bringToFrontBtn}
                    aria-label={messages.palette.bringToFrontBtn}
                    className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-md border border-zinc-200 bg-white text-zinc-600 transition hover:border-rose-300 hover:text-rose-600 disabled:cursor-not-allowed disabled:opacity-35"
                  >
                    <ArrowUpToLine className="h-3 w-3" />
                  </button>
                )}
                {onToggleDecorFlipX && !selectedItemDef?.disableFlip && (
                  <button
                    type="button"
                    onClick={() => onToggleDecorFlipX(selectedItem.instanceId)}
                    aria-pressed={Boolean(selectedItem.flipX)}
                    title={messages.palette.flipHorizontalBtn}
                    aria-label={messages.palette.flipHorizontalBtn}
                    className={`inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-md border transition ${
                      selectedItem.flipX
                        ? 'border-rose-500 bg-rose-500 text-white'
                        : 'border-zinc-200 bg-white text-zinc-600 hover:border-rose-300 hover:text-rose-600'
                    }`}
                  >
                    <FlipHorizontal2 className="h-3 w-3" />
                  </button>
                )}
              </div>
            </div>
          </div>
        ) : null)}

      {/* =====================================================================
          區塊 B：畫板使用中配件 ＋ 分類配件庫 ＋ 自定義配件上傳
          - 手機緊湊模式（mobileCompact）：頂部橫向分類膠囊（使用中 / 7 分類 / ＋自訂）＋ 5 欄磚格，極大幅減少垂直捲動
          - 桌機寬版：保留使用中區塊 ＋ 可摺疊 7 大分類配件庫 ＋ 自定義配件上傳
         ===================================================================== */}
      {showAccessoriesSection && mobileCompact ? (
        <div className="flex flex-col gap-2">
          <input
            ref={customAccessoryInputRef}
            type="file"
            accept="image/*"
            onChange={handleAccessoryFileChange}
            className="sr-only"
            aria-label={ins.customUploadInputAria}
          />

          {/* 橫向可滑動分類膠囊列（支援手機觸控滑動 ＋ 桌機滑鼠滾輪／按住拖曳／左右箭頭） */}
          <HorizontalScrollStrip
            role="tablist"
            ariaLabel={ins.mobileCategoryAria}
            className="gap-1.5 pb-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mobileAccessoryPill === 'active'}
              onClick={() => selectMobileAccessoryPill('active')}
              className={`inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold transition ${
                mobileAccessoryPill === 'active'
                  ? 'bg-rose-500 text-white shadow-2xs'
                  : 'border border-zinc-200 bg-zinc-50 text-zinc-700 hover:border-rose-300'
              }`}
            >
              <span>{ins.pillActive}</span>
              <span
                className={`rounded-full px-1 font-mono text-[9.5px] ${
                  mobileAccessoryPill === 'active'
                    ? 'bg-white/25 text-white'
                    : 'bg-zinc-200 text-zinc-700'
                }`}
              >
                {decorItems.length}
              </span>
            </button>

            {groupedLibrary.map(({ group, items }) => {
              const isSelected = mobileAccessoryPill === group.id;
              const locGroup = getLocalizedAccessoryGroup(group.id, locale);
              const placedCount = items.reduce(
                (sum, def) =>
                  sum + decorItems.filter((i) => i.typeId === def.typeId).length,
                0
              );
              return (
                <button
                  key={`pill-${group.id}`}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => selectMobileAccessoryPill(group.id)}
                  className={`inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold transition ${
                    isSelected
                      ? 'bg-zinc-900 text-white shadow-2xs'
                      : 'border border-zinc-200 bg-white text-zinc-600 hover:border-zinc-300 hover:text-zinc-900'
                  }`}
                >
                  <span>{locGroup.shortLabel}</span>
                  {placedCount > 0 && (
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        isSelected ? 'bg-rose-400' : 'bg-rose-500'
                      }`}
                      aria-hidden="true"
                    />
                  )}
                </button>
              );
            })}

            <button
              type="button"
              role="tab"
              aria-selected={mobileAccessoryPill === 'custom'}
              onClick={() => selectMobileAccessoryPill('custom')}
              className={`inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold transition ${
                mobileAccessoryPill === 'custom'
                  ? 'bg-indigo-600 text-white shadow-2xs'
                  : 'border border-dashed border-rose-300 bg-rose-50/60 text-rose-700 hover:bg-rose-50'
              }`}
            >
              <ImagePlus className="h-3 w-3" />
              <span>
                {ins.pillCustom}
                {customAssets.length > 0 ? `(${customAssets.length})` : ''}
              </span>
            </button>
          </HorizontalScrollStrip>

          {/* 選中自訂文字貼紙時，直接在「貼紙文字／使用中」分頁內展開文字與字型編輯列，免跳頁即可輸入 */}
          {selectedItem?.typeId === 'sticker_custom_text' &&
            onChangeTargetCustomText &&
            (mobileAccessoryPill === 'stickers_deco' ||
              mobileAccessoryPill === 'active') && (
              <CustomTextStickerEditor
                text={selectedItem.customText ?? DEFAULT_CUSTOM_STICKER_TEXT}
                fontStyle={normalizeCustomTextFont(selectedItem.textFontStyle)}
                onChange={onChangeTargetCustomText}
              />
            )}

          {/* 選中拉弧筆刷時，在「使用中」分頁直接提供細／中／粗快選，免切換至調色盤 */}
          {mobileAccessoryPill === 'active' &&
            selectedIsPathBrush &&
            renderBrushWidthStrip()}

          {/* 依目前選中膠囊呈現精簡 5 欄磚格或自訂上傳區 */}
          {mobileAccessoryPill === 'active' ? (
            activeBoardDefs.length > 0 ? (
              <div className="grid grid-cols-5 gap-1.5">
                {activeBoardDefs.map((def) => {
                  const locAcc = getLocalizedAccessory(def.typeId, locale);
                  const matches = decorItems.filter(
                    (item) => item.typeId === def.typeId
                  );
                  const count = matches.length;
                  const isFull = count >= def.maxCount;
                  const activeIndex = selectedItem
                    ? matches.findIndex(
                        (i) => i.instanceId === selectedItem.instanceId
                      )
                    : -1;
                  const isActiveType = activeIndex !== -1;
                  const sampleItem = isActiveType ? selectedItem : matches[0];

                  return (
                    <div
                      key={`m-board-${def.typeId}`}
                      className={`relative flex flex-col items-center rounded-xl border p-1 transition ${
                        isActiveType
                          ? 'border-rose-400 bg-rose-50/75 ring-1 ring-rose-200'
                          : 'border-zinc-200/90 bg-zinc-50/50'
                      }`}
                    >
                      <span
                        className={`pointer-events-none absolute top-0.5 left-0.5 rounded-full px-1 font-mono text-[8.5px] leading-tight font-bold ${
                          isActiveType
                            ? 'bg-rose-500 text-white'
                            : 'bg-zinc-200/90 text-zinc-700'
                        }`}
                      >
                        {isActiveType && count > 1
                          ? `${activeIndex + 1}/${count}`
                          : `×${count}`}
                      </span>

                      <button
                        type="button"
                        disabled={isFull}
                        onClick={(e) => {
                          e.stopPropagation();
                          if (def.isPathBrush && onSelectBrushType) {
                            onSelectBrushType(def.typeId as PathBrushTypeId);
                          } else if (def.isScatterStamp && onSelectStampType) {
                            setMobileAccessoryPill('scatter_stamps');
                            onSelectStampType(def.typeId as ScatterStampTypeId);
                          } else {
                            onAddAccessory(def.typeId);
                          }
                        }}
                        aria-label={format(ins.addOneAria, { name: locAcc.name })}
                        className="absolute top-0.5 right-0.5 flex h-4 w-4 cursor-pointer items-center justify-center rounded-full border border-zinc-200 bg-white text-zinc-600 shadow-2xs transition hover:border-rose-400 hover:bg-rose-500 hover:text-white disabled:cursor-not-allowed disabled:opacity-35"
                      >
                        <Plus className="h-2.5 w-2.5" />
                      </button>

                      <button
                        type="button"
                        onClick={() => onCycleSelectAccessoryType(def.typeId)}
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
                          pattern={sampleItem?.pattern}
                          accentPattern={sampleItem?.accentPattern}
                          customText={sampleItem?.customText}
                          textFontStyle={sampleItem?.textFontStyle}
                          scopeTag="board-m"
                          className="h-7 w-7"
                        />
                        <span className="mt-0.5 max-w-full truncate text-[9.5px] font-semibold text-zinc-700">
                          {locAcc.shortName}
                        </span>
                      </button>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-zinc-200 bg-zinc-50/60 px-3 py-3 text-center">
                <p className="text-[11px] text-zinc-500">{ins.activeBoardEmpty}</p>
                <button
                  type="button"
                  onClick={() => selectMobileAccessoryPill('ribbons_chains')}
                  className="cursor-pointer rounded-full bg-rose-500 px-3 py-1 text-[11px] font-bold text-white"
                >
                  {getLocalizedAccessoryGroup('ribbons_chains', locale).label} →
                </button>
              </div>
            )
          ) : mobileAccessoryPill === 'custom' ? (
            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={() => customAccessoryInputRef.current?.click()}
                className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-dashed border-rose-300 bg-rose-50/40 px-3 py-2 text-xs font-semibold text-rose-700 transition hover:border-rose-400 hover:bg-rose-50"
              >
                <ImagePlus className="h-3.5 w-3.5" />
                {ins.customUploadBtn}
              </button>
              {customAssets.length > 0 && (
                <div className="flex flex-col gap-1.5">
                  {customAssets.map((asset) => {
                    const matches = decorItems.filter(
                      (i) =>
                        i.typeId === 'custom_image' &&
                        i.customAssetId === asset.assetId
                    );
                    const count = matches.length;
                    const isFull = count >= ACCESSORY_REGISTRY.custom_image.maxCount;
                    return (
                      <div
                        key={`m-asset-${asset.assetId}`}
                        className="flex items-center justify-between gap-2 rounded-xl border border-zinc-200 bg-zinc-50/60 px-2 py-1.5"
                      >
                        <button
                          type="button"
                          disabled={count === 0}
                          onClick={() => onCycleSelectCustomAsset(asset.assetId)}
                          className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 text-left disabled:cursor-default"
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={asset.objectUrl}
                            alt={asset.name}
                            className="h-7 w-7 shrink-0 rounded border border-zinc-200 bg-white object-contain"
                          />
                          <span className="truncate text-[11px] font-semibold text-zinc-800">
                            {asset.name}
                          </span>
                          <span className="rounded-full bg-zinc-200 px-1.5 font-mono text-[9.5px] font-bold text-zinc-700">
                            {count}
                          </span>
                        </button>
                        <div className="flex shrink-0 items-center gap-1">
                          <button
                            type="button"
                            disabled={isFull}
                            onClick={() => onAddCustomAccessoryInstance(asset.assetId)}
                            className="inline-flex cursor-pointer items-center gap-0.5 rounded-lg border border-zinc-200 bg-white px-2 py-1 text-[10px] font-semibold text-zinc-700 disabled:opacity-40"
                          >
                            <Plus className="h-3 w-3" />
                            {ins.customAddBtn}
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteCustomAsset(asset.assetId)}
                            aria-label={format(ins.customDeleteAssetAria, {
                              name: asset.name,
                            })}
                            className="cursor-pointer rounded-lg p-1 text-zinc-400 hover:bg-red-50 hover:text-red-600"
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
          ) : (
            <div className="flex flex-col gap-2">
              <div
                className={`grid gap-1.5 ${
                  mobileAccessoryPill === 'path_brushes' ? 'grid-cols-3' : 'grid-cols-5'
                }`}
              >
                {(
                  groupedLibrary.find((entry) => entry.group.id === mobileAccessoryPill)
                    ?.items ?? []
                ).map((def) => {
                  const locAcc = getLocalizedAccessory(def.typeId, locale);
                  const count = decorItems.filter((i) => i.typeId === def.typeId).length;
                  const isFull = count >= def.maxCount;
                  const isBrushActive =
                    Boolean(def.isPathBrush) && activeBrushType === def.typeId;
                  const isStampActive =
                    Boolean(def.isScatterStamp) && activeStampType === def.typeId;
                  const isToolActive = isBrushActive || isStampActive;
                  return (
                    <button
                      key={`m-lib-${def.typeId}`}
                      type="button"
                      disabled={isFull && !isToolActive}
                      data-brush-tool={def.isPathBrush ? def.typeId : undefined}
                      data-stamp-tool={def.isScatterStamp ? def.typeId : undefined}
                      aria-pressed={
                        def.isPathBrush
                          ? isBrushActive
                          : def.isScatterStamp
                            ? isStampActive
                            : undefined
                      }
                      onClick={() => {
                        if (def.isPathBrush && onSelectBrushType) {
                          onSelectBrushType(def.typeId as PathBrushTypeId);
                        } else if (def.isScatterStamp && onSelectStampType) {
                          onSelectStampType(def.typeId as ScatterStampTypeId);
                        } else {
                          onAddAccessory(def.typeId);
                        }
                      }}
                      title={
                        isFull
                          ? format(ins.maxCountReached, { max: def.maxCount })
                          : def.isPathBrush
                            ? format(ins.clickToDrawBrushTitle, { name: locAcc.name })
                            : def.isScatterStamp
                              ? format(ins.clickToStampTitle, { name: locAcc.name })
                              : format(ins.clickToAddTitle, { name: locAcc.name })
                      }
                      className={`relative flex cursor-pointer flex-col items-center rounded-xl border px-1 py-1.5 transition active:scale-95 disabled:cursor-not-allowed disabled:opacity-40 ${
                        isToolActive
                          ? 'border-rose-500 bg-rose-50 ring-2 ring-rose-300'
                          : 'border-zinc-200/80 bg-zinc-50/50 hover:border-rose-300 hover:bg-rose-50/50'
                      }`}
                    >
                      {isBrushActive ? (
                        <span className="absolute top-0.5 right-0.5 rounded-full bg-rose-500 px-1 text-[8px] leading-tight font-bold text-white">
                          {ins.brushActiveBadge}
                        </span>
                      ) : isStampActive ? (
                        <span className="absolute top-0.5 right-0.5 rounded-full bg-rose-500 px-1 text-[8px] leading-tight font-bold text-white">
                          {ins.stampActiveBadge}
                        </span>
                      ) : count > 0 ? (
                        <span className="absolute top-0.5 right-0.5 rounded-full bg-rose-500 px-1 font-mono text-[8.5px] leading-tight font-bold text-white">
                          {count}
                        </span>
                      ) : null}
                      <AccessoryVectorThumb
                        def={def}
                        color="#FFFFFF"
                        accentColor="#FFFFFF"
                        scopeTag="lib-m"
                        className={def.isPathBrush ? 'h-7 w-12' : 'h-7 w-7'}
                      />
                      <span
                        className={`mt-0.5 max-w-full truncate text-[9.5px] font-medium ${
                          isToolActive ? 'font-bold text-rose-700' : 'text-zinc-700'
                        }`}
                      >
                        {locAcc.shortName}
                      </span>
                    </button>
                  );
                })}
              </div>
              {mobileAccessoryPill === 'path_brushes' && renderBrushWidthStrip()}
              {mobileAccessoryPill === 'scatter_stamps' && renderStampSettingsStrip()}
            </div>
          )}
        </div>
      ) : showAccessoriesSection ? (
        <>
          <div className={showBorderSection ? 'border-t border-zinc-100 pt-2.5' : ''}>
            <div className="mb-1.5 flex items-center justify-between text-xs">
              <span className="font-semibold text-zinc-700">
                {ins.activeBoardTitle}
              </span>
              <span className="rounded-full bg-zinc-100 px-2 py-0.5 font-mono text-[10px] font-semibold text-zinc-600">
                {decorItems.length}
              </span>
            </div>

            {activeBoardDefs.length > 0 ? (
              <div className="grid grid-cols-4 gap-1.5">
                {activeBoardDefs.map((def) => {
                  const locAcc = getLocalizedAccessory(def.typeId, locale);
                  const matches = decorItems.filter(
                    (item) => item.typeId === def.typeId
                  );
                  const count = matches.length;
                  const isFull = count >= def.maxCount;
                  const activeIndex = selectedItem
                    ? matches.findIndex(
                        (i) => i.instanceId === selectedItem.instanceId
                      )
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

                      <button
                        type="button"
                        disabled={isFull}
                        onClick={(e) => {
                          e.stopPropagation();
                          if (def.isPathBrush && onSelectBrushType) {
                            onSelectBrushType(def.typeId as PathBrushTypeId);
                          } else if (def.isScatterStamp && onSelectStampType) {
                            setExpandedGroups((prev) => ({
                              ...prev,
                              scatter_stamps: true,
                            }));
                            onSelectStampType(def.typeId as ScatterStampTypeId);
                          } else {
                            onAddAccessory(def.typeId);
                          }
                        }}
                        title={
                          isFull
                            ? format(ins.maxCountReached, { max: def.maxCount })
                            : def.isPathBrush
                              ? format(ins.clickToDrawBrushTitle, { name: locAcc.name })
                              : def.isScatterStamp
                                ? format(ins.clickToStampTitle, { name: locAcc.name })
                                : format(ins.clickToAddTitle, { name: locAcc.name })
                        }
                        aria-label={format(ins.addOneAria, { name: locAcc.name })}
                        className="absolute top-1 right-1 flex h-4.5 w-4.5 cursor-pointer items-center justify-center rounded-full border border-zinc-200 bg-white text-zinc-600 shadow-2xs transition hover:border-rose-400 hover:bg-rose-500 hover:text-white disabled:cursor-not-allowed disabled:opacity-35"
                      >
                        <Plus className="h-2.5 w-2.5" />
                      </button>

                      <button
                        type="button"
                        onClick={() => onCycleSelectAccessoryType(def.typeId)}
                        title={format(ins.clickToCycleTitle, { name: locAcc.name })}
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
                          pattern={sampleItem?.pattern}
                          accentPattern={sampleItem?.accentPattern}
                          customText={sampleItem?.customText}
                          textFontStyle={sampleItem?.textFontStyle}
                          scopeTag={borderless ? 'board-m' : 'board-d'}
                          className="h-8 w-8"
                        />
                        <span className="mt-1 max-w-full truncate text-[10px] font-semibold text-zinc-700">
                          {locAcc.shortName}
                        </span>
                      </button>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="rounded-xl border border-dashed border-zinc-200 bg-zinc-50/50 px-3 py-2 text-center text-[11px] text-zinc-400">
                {ins.activeBoardEmpty}
              </p>
            )}
          </div>

          {/* 可摺疊分類配件庫 */}
          <div className="border-t border-zinc-100 pt-2.5">
            <div className="mb-1.5 flex items-center justify-between text-xs">
              <span className="font-semibold text-zinc-700">{ins.libraryTitle}</span>
              <span className="font-mono text-[10px] text-zinc-400">
                {ACCESSORY_LIST.length}
              </span>
            </div>

            <div className="flex flex-col gap-1.5">
              {groupedLibrary.map(({ group, items }) => {
                const isOpen = Boolean(expandedGroups[group.id]);
                const locGroup = getLocalizedAccessoryGroup(group.id, locale);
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
                        <span>{locGroup.label}</span>
                        <span className="font-normal text-zinc-400">
                          ({items.length})
                        </span>
                      </span>
                      <span className="flex items-center gap-1.5">
                        {placedInGroup > 0 && (
                          <span className="rounded-full bg-rose-100 px-1.5 py-0.2 font-mono text-[9px] font-bold text-rose-700">
                            ×{placedInGroup}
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
                      <>
                        <div
                          className={`grid gap-1.5 border-t border-zinc-200/60 bg-white p-2 ${
                            group.id === 'path_brushes'
                              ? 'grid-cols-3'
                              : group.id === 'scatter_stamps'
                                ? 'grid-cols-5'
                                : 'grid-cols-4'
                          }`}
                        >
                          {items.map((def) => {
                            const locAcc = getLocalizedAccessory(def.typeId, locale);
                            const count = decorItems.filter(
                              (i) => i.typeId === def.typeId
                            ).length;
                            const isFull = count >= def.maxCount;
                            const isBrushActive =
                              Boolean(def.isPathBrush) && activeBrushType === def.typeId;
                            const isStampActive =
                              Boolean(def.isScatterStamp) && activeStampType === def.typeId;
                            const isToolActive = isBrushActive || isStampActive;

                            return (
                              <button
                                key={`lib-${def.typeId}`}
                                type="button"
                                disabled={isFull && !isToolActive}
                                draggable={!isFull && !def.isPathBrush}
                                onDragStart={(e) => {
                                  if (isFull || def.isPathBrush) return;
                                  e.dataTransfer.setData(ACCESSORY_DRAG_MIME, def.typeId);
                                  e.dataTransfer.effectAllowed = 'copy';
                                }}
                                data-library-accessory={def.typeId}
                                data-brush-tool={def.isPathBrush ? def.typeId : undefined}
                                data-stamp-tool={def.isScatterStamp ? def.typeId : undefined}
                                aria-pressed={
                                  def.isPathBrush
                                    ? isBrushActive
                                    : def.isScatterStamp
                                      ? isStampActive
                                      : undefined
                                }
                                onClick={() => {
                                  if (def.isPathBrush && onSelectBrushType) {
                                    onSelectBrushType(def.typeId as PathBrushTypeId);
                                  } else if (def.isScatterStamp && onSelectStampType) {
                                    onSelectStampType(def.typeId as ScatterStampTypeId);
                                  } else {
                                    onAddAccessory(def.typeId);
                                  }
                                }}
                                title={
                                  isFull
                                    ? format(ins.maxCountReached, { max: def.maxCount })
                                    : def.isPathBrush
                                      ? format(ins.clickToDrawBrushTitle, {
                                          name: locAcc.name,
                                        })
                                      : def.isScatterStamp
                                        ? format(ins.clickToStampTitle, {
                                            name: locAcc.name,
                                          })
                                        : format(ins.clickToAddTitle, { name: locAcc.name })
                                }
                                aria-label={format(ins.addOneAria, { name: locAcc.name })}
                                className={`group relative flex cursor-pointer flex-col items-center rounded-lg border py-1.5 transition disabled:cursor-not-allowed disabled:opacity-45 ${
                                  group.id === 'scatter_stamps' ? 'px-0.5' : 'px-1'
                                } ${
                                  isToolActive
                                    ? 'border-rose-500 bg-rose-50 ring-2 ring-rose-300'
                                    : 'border-zinc-200/80 bg-zinc-50/40 hover:border-rose-300 hover:bg-rose-50/50'
                                }`}
                              >
                                {isBrushActive ? (
                                  <span className="absolute top-0.5 right-0.5 rounded-full bg-rose-500 px-1 text-[8px] leading-tight font-bold text-white">
                                    {ins.brushActiveBadge}
                                  </span>
                                ) : isStampActive ? (
                                  <span className="absolute top-0.5 right-0.5 rounded-full bg-rose-500 px-1 text-[8px] leading-tight font-bold text-white">
                                    {ins.stampActiveBadge}
                                  </span>
                                ) : count > 0 ? (
                                  <span className="absolute top-0.5 right-0.5 rounded-full bg-zinc-800 px-1 font-mono text-[8px] leading-tight font-bold text-white">
                                    {count}
                                  </span>
                                ) : null}
                                {def.dualColor && (
                                  <span
                                    title={ins.dualColorHint}
                                    className="absolute top-0.5 left-0.5 rounded bg-rose-100 px-1 text-[8px] leading-tight font-bold text-rose-700"
                                  >
                                    2C
                                  </span>
                                )}
                                <AccessoryVectorThumb
                                  def={def}
                                  color="#FFFFFF"
                                  accentColor="#FFFFFF"
                                  className={`${
                                    def.isPathBrush
                                      ? 'h-8 w-14'
                                      : group.id === 'scatter_stamps'
                                        ? 'h-7 w-7'
                                        : 'h-8 w-8'
                                  } transition-transform group-hover:scale-105`}
                                />
                                <span
                                  className={`mt-1 max-w-full truncate font-medium ${
                                    group.id === 'scatter_stamps' ? 'text-[9.5px]' : 'text-[10px]'
                                  } ${
                                    isToolActive ? 'font-bold text-rose-700' : 'text-zinc-700'
                                  }`}
                                >
                                  {locAcc.shortName}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                        {group.id === 'path_brushes' && renderBrushWidthStrip(true)}
                        {group.id === 'scatter_stamps' && renderStampSettingsStrip(true)}
                        {group.id === 'stickers_deco' &&
                          selectedItem?.typeId === 'sticker_custom_text' &&
                          onChangeTargetCustomText && (
                            <div className="border-t border-rose-100 bg-rose-50/45 p-2">
                              <CustomTextStickerEditor
                                text={
                                  selectedItem.customText ??
                                  DEFAULT_CUSTOM_STICKER_TEXT
                                }
                                fontStyle={normalizeCustomTextFont(
                                  selectedItem.textFontStyle
                                )}
                                onChange={onChangeTargetCustomText}
                              />
                            </div>
                          )}
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* 自定義配件上傳 */}
          <div className="border-t border-zinc-100 pt-2.5">
            <div className="mb-1.5 flex items-center justify-between text-xs">
              <span className="inline-flex items-center gap-1 font-semibold text-zinc-700">
                <ImagePlus className="h-3.5 w-3.5 text-rose-500" />
                {ins.customUploadSectionTitle}
              </span>
            </div>

            <input
              ref={customAccessoryInputRef}
              type="file"
              accept="image/*"
              onChange={handleAccessoryFileChange}
              className="sr-only"
              aria-label={ins.customUploadInputAria}
            />

            <button
              type="button"
              onClick={() => customAccessoryInputRef.current?.click()}
              className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-dashed border-rose-300 bg-rose-50/40 px-3 py-2 text-xs font-semibold text-rose-700 transition hover:border-rose-400 hover:bg-rose-50"
            >
              <ImagePlus className="h-3.5 w-3.5" />
              {ins.customUploadBtn}
            </button>

            {customAssets.length > 0 && (
              <div className="mt-2 flex flex-col gap-1.5">
                {customAssets.map((asset) => {
                  const matches = decorItems.filter(
                    (i) =>
                      i.typeId === 'custom_image' &&
                      i.customAssetId === asset.assetId
                  );
                  const count = matches.length;
                  const isFull = count >= ACCESSORY_REGISTRY.custom_image.maxCount;
                  const activeIndex = selectedItem
                    ? matches.findIndex(
                        (i) => i.instanceId === selectedItem.instanceId
                      )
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
                        title={format(ins.clickToCycleTitle, { name: asset.name })}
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
                              {activeIndex + 1} / {count}
                            </p>
                          )}
                        </div>
                      </button>

                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          disabled={isFull}
                          onClick={() =>
                            onAddCustomAccessoryInstance(asset.assetId)
                          }
                          className="inline-flex cursor-pointer items-center gap-0.5 rounded-lg border border-zinc-200 bg-white px-2 py-1 text-[10px] font-semibold text-zinc-700 transition hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          <Plus className="h-3 w-3" />
                          {ins.customAddBtn}
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteCustomAsset(asset.assetId)}
                          title={format(ins.customDeleteAssetAria, {
                            name: asset.name,
                          })}
                          aria-label={format(ins.customDeleteAssetAria, {
                            name: asset.name,
                          })}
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
        </>
      ) : null}
    </div>
  );
}
