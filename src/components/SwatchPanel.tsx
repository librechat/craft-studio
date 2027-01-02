'use client';

import {
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type KeyboardEvent,
} from 'react';
import {
  ArrowUpToLine,
  Bookmark,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  FlipHorizontal2,
  History,
  ImagePlus,
  MousePointerClick,
  Paintbrush,
  Palette,
  Pipette,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Tag,
  Trash2,
  Wand2,
} from 'lucide-react';
import {
  CURATED_MOOD_LABELS,
  getBestMatchMoodSet,
  getRankedCuratedPalettes,
  pickDefaultCuratedMood,
  type CuratedPaletteMood,
} from '@/data/curatedPalettes';
import {
  getLocalizedCommonSwatch,
  getLocalizedCuratedMood,
  getLocalizedCuratedPaletteText,
  getLocalizedPaletteInfo,
  getLocalizedPaletteStyle,
  getLocalizedRibbonPattern,
} from '@/i18n';
import { useI18n } from '@/i18n/I18nProvider';
import { classifyMaterialColor } from '@/lib/colorEngine';
import { getContrastingTextHex, hexToRgb } from '@/lib/colorExtractor';
import {
  pickScreenColorHex,
  supportsNativeEyeDropper,
} from '@/lib/eyeDropper';
import { clampTintStrength } from '@/lib/imageTint';
import {
  getDefaultPathBrushScale,
  getNearestPathBrushWidthPreset,
  getPathBrushWidthPresets,
} from '@/lib/pathBrushRenderer';
import {
  buildRibbonPatternPreviewSvg,
  toCustomTextureContext,
  VISIBLE_RIBBON_PATTERNS,
} from '@/lib/ribbonPatterns';
import {
  MAX_SAVED_RECIPE_NAME_LENGTH,
  MAX_SAVED_RECIPES,
  type SavedRecipeEntry,
} from '@/lib/savedRecipes';
import { CustomTextStickerEditor } from './CustomTextStickerEditor';
import { HorizontalScrollStrip } from './HorizontalScrollStrip';
import type {
  CustomFabricTextureState,
  CustomTextFontId,
  DecorColorChannel,
  RibbonPatternId,
  SelectedTarget,
} from '@/types/canvas';
import type {
  ColorPalette,
  ExtractedSwatch,
  PaletteStyleId,
  PaletteSwatch,
} from '@/types/color';

export type ColorPanelTab = 'global_recipe' | 'part_color';

const CRAFT_COMMON_SWATCHES = [
  {
    name: '金',
    shortName: '金',
    hex: '#D4AF37',
    sheen: 'linear-gradient(135deg, #F7E5A1 0%, #D4AF37 52%, #A67E1E 100%)',
  },
  {
    name: '銀',
    shortName: '銀',
    hex: '#C8D0D8',
    sheen: 'linear-gradient(135deg, #F5F7FA 0%, #C8D0D8 52%, #8E98A6 100%)',
  },
  {
    name: '玫瑰金',
    shortName: '玫金',
    hex: '#E0A29A',
    sheen: 'linear-gradient(135deg, #F9DAD4 0%, #E0A29A 52%, #B8756E 100%)',
  },
  {
    name: '黑',
    shortName: '黑',
    hex: '#1F1D24',
    sheen: 'linear-gradient(135deg, #484252 0%, #1F1D24 55%, #0E0D12 100%)',
  },
  {
    name: '白',
    shortName: '白',
    hex: '#FFFFFF',
    sheen: 'linear-gradient(135deg, #FFFFFF 0%, #F4F4F6 100%)',
  },
  {
    name: '蕾絲米白',
    shortName: '米白',
    hex: '#FAF1E4',
    sheen: 'linear-gradient(135deg, #FFFDF8 0%, #FAF1E4 55%, #EAD9C2 100%)',
  },
] as const;

interface SwatchPanelProps {
  /** 手機抽屜內可改為無外框樣式避免雙重邊框 */
  borderless?: boolean;
  /** 手機緊湊模式：整卡配方拆分「風格／靈感庫」子頁籤，單件換色改為 2 排大圓色點＋單排 6 花色免捲動 */
  mobileCompact?: boolean;
  activeTab: ColorPanelTab;
  swatches: ExtractedSwatch[];
  extractorName: string;
  isExtracting: boolean;
  isPhotoCropDirty: boolean;
  // --- Tab 1：整卡應援配方（全域 OKLCH 5 風格 ＋ 第 6 格自訂配方 ＋ Color Hunt 策展備選） ---
  palettes: ColorPalette[];
  activePalette: ColorPalette;
  activeStyleId: PaletteStyleId;
  activeCuratedPaletteId: string | null;
  isCustomRecipeActive: boolean;
  customRecipeHexes: [string, string, string] | null;
  supportSeedHex: string;
  supportSeedSource: 'extracted' | 'custom';
  onTabChange: (tab: ColorPanelTab) => void;
  onReExtractColors: () => void;
  onApplyActiveRecipe: () => void;
  onSelectExtractedSeed: (swatch: ExtractedSwatch) => void;
  onChangeCustomSeed: (hex: string) => void;
  onSelectPaletteStyle: (palette: ColorPalette) => void;
  onActivateCustomRecipe: () => void;
  onChangeCustomRecipeColor: (roleIndex: 0 | 1 | 2, hex: string) => void;
  onSelectCuratedPalette: (palette: ColorPalette) => void;
  // --- CP4：本機「我的配方收藏」（最多 5 組命名草稿） ---
  savedRecipes: SavedRecipeEntry[];
  hasCustomMediaOnBoard: boolean;
  onSaveNamedRecipe: (name: string) => boolean;
  onApplySavedRecipe: (entry: SavedRecipeEntry) => void;
  onDeleteSavedRecipe: (id: string) => void;
  // --- Tab 2：單件換色（局部上色，色塊不做高亮；僅由「正在上色」卡片提示目標，不顯示獨立底層邊框分區列） ---
  selectedTarget: SelectedTarget;
  selectedTargetLabel: string | null;
  selectedTargetColor: string | null;
  /** CP2 + M12.6：目前選取表層配件之置頂、翻轉與路徑筆刷粗細控制資訊 */
  selectedDecorActions?: {
    instanceId: string;
    isTopLayer: boolean;
    canFlip: boolean;
    flipX: boolean;
    isPathBrush?: boolean;
    brushTypeId?: import('@/types/canvas').PathBrushTypeId;
    brushScale?: number;
  };
  onBringDecorToFront?: (instanceId: string) => void;
  onToggleDecorFlipX?: (instanceId: string) => void;
  onChangePathBrushScale?: (instanceId: string, scale: number) => void;
  /** 當選取對象為雙色配件（如雙層蝴蝶結／皇冠／文字貼紙）時，支援主色與輔色分開選色 */
  selectedTargetDualColor?: {
    primaryLabel: string;
    accentLabel: string;
    primaryHex: string;
    accentHex: string;
    activeChannel: DecorColorChannel;
  };
  onChangeColorChannel?: (channel: DecorColorChannel) => void;
  /** 當選取對象支援緞帶／布料花色（絲帶邊框分區／緞帶類配件）時，提供目前花色與切換回呼 */
  selectedTargetPattern?: RibbonPatternId | null;
  onChangeTargetPattern?: (pattern: RibbonPatternId) => void;
  /** 自訂材質紋理（套用於任一選取「自訂」花色的布套、緞帶邊框或緞帶配件） */
  customFabricTexture?: CustomFabricTextureState | null;
  onUploadFabricTexture?: (file: File) => void;
  onChangeFabricTextureScale?: (scale: number) => void;
  onRemoveFabricTexture?: () => void;
  /** 自定義上傳配件（custom_image）與全版透明片（customOverlay）共用偏色濾鏡狀態與強度控制 */
  selectedTargetTintInfo?: {
    isTintable: boolean;
    tintEnabled: boolean;
    tintStrength: number;
  };
  /** CP5：自訂短字貼紙編輯器（1..12 字元 ＋ 4 款字型） */
  selectedTargetTextInfo?: {
    text: string;
    fontStyle: CustomTextFontId;
  };
  onChangeTargetCustomText?: (text: string, fontStyle?: CustomTextFontId) => void;
  recentCustomColors: string[];
  onPaintTargetColor: (hex: string) => void;
  onClearTargetTint?: () => void;
  onChangeTargetTintStrength?: (strength: number) => void;
  onPreviewPartCustomColor: (hex: string) => void;
  onCommitPartCustomColor: (hex: string) => void;
  onSelectRecentCustomColor: (hex: string) => void;
}

export function SwatchPanel({
  borderless = false,
  mobileCompact = false,
  activeTab,
  swatches,
  extractorName,
  isExtracting,
  isPhotoCropDirty,
  palettes,
  activePalette,
  activeStyleId,
  activeCuratedPaletteId,
  isCustomRecipeActive,
  customRecipeHexes,
  supportSeedHex,
  supportSeedSource,
  onTabChange,
  onReExtractColors,
  onApplyActiveRecipe,
  onSelectExtractedSeed,
  onChangeCustomSeed,
  onSelectPaletteStyle,
  onActivateCustomRecipe,
  onChangeCustomRecipeColor,
  onSelectCuratedPalette,
  savedRecipes,
  hasCustomMediaOnBoard,
  onSaveNamedRecipe,
  onApplySavedRecipe,
  onDeleteSavedRecipe,
  selectedTarget,
  selectedTargetLabel,
  selectedTargetColor,
  selectedDecorActions,
  onBringDecorToFront,
  onToggleDecorFlipX,
  onChangePathBrushScale,
  selectedTargetDualColor,
  onChangeColorChannel,
  selectedTargetPattern,
  onChangeTargetPattern,
  customFabricTexture,
  onUploadFabricTexture,
  onChangeFabricTextureScale,
  onRemoveFabricTexture,
  selectedTargetTintInfo,
  selectedTargetTextInfo,
  onChangeTargetCustomText,
  recentCustomColors,
  onPaintTargetColor,
  onClearTargetTint,
  onChangeTargetTintStrength,
  onPreviewPartCustomColor,
  onCommitPartCustomColor,
  onSelectRecentCustomColor,
}: SwatchPanelProps) {
  const { locale, messages, format } = useI18n();
  const pm = messages.palette;
  const localizedRoleTag = (label: string | undefined, pct: number): string => {
    if (!label) return `${pct}%`;
    if (label.includes('焦點')) return pm.swatchRoleFocus;
    if (label.includes('跳色')) return pm.swatchRolePop;
    if (label.includes('氛圍')) return pm.swatchRoleAmbient;
    if (label.includes('淺階')) return pm.swatchRoleLightExt;
    if (label.includes('深階')) return pm.swatchRoleDarkExt;
    return `${pct}%`;
  };
  const localizedMaterialName = (hex: string, fallbackZh: string): string =>
    locale === 'zh-TW' ? fallbackZh : classifyMaterialColor(hex, locale).name;
  const activePaletteInfo = activePalette
    ? getLocalizedPaletteInfo(activePalette, locale)
    : null;
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [appliedRecipeFlash, setAppliedRecipeFlash] = useState<boolean>(false);
  const [showCustomSeedEditor, setShowCustomSeedEditor] = useState<boolean>(false);
  const [showMobilePartCustomPicker, setShowMobilePartCustomPicker] =
    useState<boolean>(false);
  const [mobileGlobalSubTab, setMobileGlobalSubTab] = useState<
    'recipes' | 'curated' | 'saved'
  >('recipes');
  const [showCuratedDrawer, setShowCuratedDrawer] = useState<boolean>(false);
  const [showSavedDrawer, setShowSavedDrawer] = useState<boolean>(false);
  const [savedNameDraft, setSavedNameDraft] = useState<string>('');
  const [appliedSavedId, setAppliedSavedId] = useState<string | null>(null);
  const [curatedMood, setCuratedMood] = useState<CuratedPaletteMood>('sweet');
  const [activeCustomSlot, setActiveCustomSlot] = useState<0 | 1 | 2>(0);
  const [eyedropperSlot, setEyedropperSlot] = useState<0 | 1 | 2 | null>(null);
  const activePickingSlot = isCustomRecipeActive ? eyedropperSlot : null;
  const customTextureInputRef = useRef<HTMLInputElement | null>(null);

  const customTextureCtx = useMemo(
    () => toCustomTextureContext(customFabricTexture),
    [customFabricTexture]
  );

  const handleCustomTextureFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file && onUploadFabricTexture) {
      onUploadFabricTexture(file);
    }
    event.target.value = '';
  };

  /** 僅於材質列選取「自訂」時向下展開上傳與紋理縮放介面，切換至其他材質自動收合 */
  const renderCustomTextureDrawer = (compact: boolean) => {
    if (selectedTargetPattern !== 'custom_texture' || !onUploadFabricTexture) {
      return null;
    }
    return (
      <div
        data-custom-texture-drawer="true"
        className={`rounded-xl border border-rose-200/80 bg-rose-50/50 ${
          compact ? 'mt-1.5 p-2' : 'mt-2 p-2.5'
        }`}
      >
        <input
          ref={customTextureInputRef}
          type="file"
          accept="image/*"
          onChange={handleCustomTextureFileChange}
          className="sr-only"
          aria-label={pm.customTextureInputAria}
        />
        {customFabricTexture ? (
          <div className="flex flex-col gap-2">
            <div className="flex items-center gap-2">
              <img
                src={customFabricTexture.objectUrl}
                alt={customFabricTexture.fileName}
                className={`${
                  compact ? 'h-7 w-7' : 'h-8 w-8'
                } shrink-0 rounded-lg border border-zinc-200 object-cover`}
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[10.5px] font-bold text-zinc-700">
                  {pm.customTextureTitle}
                </p>
                <p className="truncate text-[10px] text-zinc-500">
                  {customFabricTexture.fileName}
                </p>
              </div>
              <button
                type="button"
                disabled={!hasTarget}
                onClick={() => customTextureInputRef.current?.click()}
                className="shrink-0 cursor-pointer rounded-md border border-zinc-200 bg-white px-2 py-1 text-[10px] font-semibold text-zinc-600 transition hover:border-rose-300 hover:text-rose-600"
              >
                {pm.customTextureChangeBtn}
              </button>
              {onRemoveFabricTexture && (
                <button
                  type="button"
                  disabled={!hasTarget}
                  onClick={onRemoveFabricTexture}
                  aria-label={pm.customTextureRemoveAria}
                  title={pm.customTextureRemoveAria}
                  className="inline-flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-md border border-zinc-200 bg-white text-zinc-400 transition hover:border-rose-300 hover:bg-rose-50 hover:text-rose-600"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              )}
            </div>
            {onChangeFabricTextureScale && (
              <div className="flex items-center gap-2">
                <span className="shrink-0 text-[10px] font-semibold text-zinc-600">
                  {pm.customTextureScaleLabel}
                </span>
                <input
                  type="range"
                  min={0.4}
                  max={2.5}
                  step={0.05}
                  value={customFabricTexture.tileScale}
                  disabled={!hasTarget}
                  onChange={(e) => onChangeFabricTextureScale(Number(e.target.value))}
                  aria-label={pm.customTextureScaleAria}
                  className="h-1.5 flex-1 cursor-pointer accent-rose-500"
                />
                <span className="w-8 shrink-0 text-right font-mono text-[10px] font-bold text-rose-700">
                  {Math.round(customFabricTexture.tileScale * 100)}%
                </span>
              </div>
            )}
          </div>
        ) : (
          <button
            type="button"
            disabled={!hasTarget}
            onClick={() => customTextureInputRef.current?.click()}
            className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-dashed border-rose-300 bg-white px-2.5 py-2 text-[11px] font-semibold text-rose-700 transition hover:border-rose-400 hover:bg-rose-50/70"
          >
            <ImagePlus className="h-3.5 w-3.5 shrink-0" />
            <span>{pm.customTextureUploadBtn}</span>
          </button>
        )}
      </div>
    );
  };

  const applyCustomSlotColor = (slotIdx: 0 | 1 | 2, hex: string) => {
    const upper = hex.toUpperCase();
    setCustomRecipeDrafts((prev) => {
      const copy: [string, string, string] = [...prev];
      copy[slotIdx] = upper;
      return copy;
    });
    onChangeCustomRecipeColor(slotIdx, upper);
  };

  /**
   * 自訂配方單一色格「吸色管」點擊處理：
   * - Chrome / Edge 安全網域：直接啟動原生 EyeDropper 放大鏡，點畫面任意色票或小卡直接吸色，免開第二層調色盤；
   * - Safari / Firefox / 行動端：切換站內吸色模式，再點任意色票（小卡主色／常用色）直接吸入該格。
   */
  const handleCustomSlotPipetteClick = async (slotIdx: 0 | 1 | 2) => {
    setActiveCustomSlot(slotIdx);
    if (supportsNativeEyeDropper()) {
      setEyedropperSlot(slotIdx);
      const picked = await pickScreenColorHex();
      setEyedropperSlot(null);
      if (picked) {
        applyCustomSlotColor(slotIdx, picked);
      }
      return;
    }
    setEyedropperSlot((prev) => (prev === slotIdx ? null : slotIdx));
  };

  // 自訂配方 3 格 Hex 輸入草稿（與 activePalette 同步）
  const activeHexTuple: [string, string, string] = [
    activePalette.swatches.primary.hex,
    activePalette.swatches.secondary.hex,
    activePalette.swatches.accent.hex,
  ];
  const activeTupleKey = activeHexTuple.join('|');
  const [customRecipeDrafts, setCustomRecipeDrafts] =
    useState<[string, string, string]>(activeHexTuple);
  const [prevTupleKey, setPrevTupleKey] = useState<string>(activeTupleKey);
  if (activeTupleKey !== prevTupleKey) {
    setPrevTupleKey(activeTupleKey);
    setCustomRecipeDrafts(activeHexTuple);
  }

  const isCuratedVisible =
    showCuratedDrawer || (mobileCompact && mobileGlobalSubTab === 'curated');

  const bestMatchMoods = useMemo(
    () =>
      isCuratedVisible
        ? getBestMatchMoodSet(supportSeedHex)
        : new Set<CuratedPaletteMood>(),
    [isCuratedVisible, supportSeedHex]
  );

  const rankedCurated = useMemo(
    () =>
      isCuratedVisible
        ? getRankedCuratedPalettes(supportSeedHex, curatedMood)
        : [],
    [curatedMood, isCuratedVisible, supportSeedHex]
  );

  const handleToggleCuratedDrawer = () => {
    setShowCuratedDrawer((prev) => {
      if (!prev) {
        // 展開時自動打開有嚴格「最搭」配色的最左側分類（無嚴格最搭時開全局最近分類）
        setCuratedMood(pickDefaultCuratedMood(supportSeedHex));
      }
      return !prev;
    });
  };

  const handleApplyActiveRecipeClick = () => {
    onApplyActiveRecipe();
    setAppliedRecipeFlash(true);
    window.setTimeout(() => setAppliedRecipeFlash(false), 1200);
  };

  const defaultSavedRecipeName = useMemo(() => {
    const base = (
      activePaletteInfo?.name ?? pm.savedRecipesTitle
    ).trim();
    const existingNames = new Set(savedRecipes.map((r) => r.name.trim()));
    if (!existingNames.has(base)) {
      return base.slice(0, MAX_SAVED_RECIPE_NAME_LENGTH);
    }
    for (let n = 2; n <= MAX_SAVED_RECIPES + 1; n += 1) {
      const candidate = `${base} ${n}`;
      if (!existingNames.has(candidate)) {
        return candidate.slice(0, MAX_SAVED_RECIPE_NAME_LENGTH);
      }
    }
    return base.slice(0, MAX_SAVED_RECIPE_NAME_LENGTH);
  }, [activePaletteInfo?.name, pm.savedRecipesTitle, savedRecipes]);

  const handleSaveRecipeSubmit = () => {
    if (savedRecipes.length >= MAX_SAVED_RECIPES) return;
    const ok = onSaveNamedRecipe(
      savedNameDraft.trim() || defaultSavedRecipeName
    );
    if (ok) {
      setSavedNameDraft('');
    }
  };

  const handleApplySavedClick = (entry: SavedRecipeEntry) => {
    onApplySavedRecipe(entry);
    setAppliedSavedId(entry.id);
    window.setTimeout(() => {
      setAppliedSavedId((curr) => (curr === entry.id ? null : curr));
    }, 1100);
  };

  const renderCustomRecipeQuickStrip = () => {
    const activeSwatch = activeRoles[activeCustomSlot];
    if (!activeSwatch) return null;
    const isPicking = activePickingSlot !== null;
    const targetSlot = activePickingSlot ?? activeCustomSlot;
    const targetRatio = activeRoles[targetSlot]?.ratio ?? 60;

    return (
      <div
        data-custom-recipe-quick-strip="true"
        className="mt-2 flex flex-col gap-1.5 border-t border-rose-200/70 pt-2"
      >
        {isPicking && (
          <p className="text-[10px] font-bold text-rose-600">
            {format(pm.customRecipePickingHint, { ratio: targetRatio })}
          </p>
        )}
        <div className="flex items-center gap-1">
          <span className="shrink-0 rounded-md bg-rose-500 px-1 py-0.5 font-mono text-[9px] font-bold text-white">
            {targetRatio}%
          </span>
          <div className="flex min-w-0 flex-1 items-center justify-between gap-[3px] py-0.5">
            {swatches.slice(0, 3).map((sw, i) => (
              <button
                key={`cr-ext-${sw.id}`}
                type="button"
                onClick={() => {
                  applyCustomSlotColor(targetSlot, sw.hex);
                  setEyedropperSlot(null);
                }}
                title={format(pm.applyCardColorTitle, {
                  index: i + 1,
                  hex: sw.hex,
                })}
                aria-label={format(pm.applyCardColorTitle, {
                  index: i + 1,
                  hex: sw.hex,
                })}
                className="h-4.5 w-4.5 shrink-0 cursor-pointer rounded-full border border-black/20 shadow-2xs transition hover:scale-110 active:scale-95"
                style={{ backgroundColor: sw.hex }}
              />
            ))}
            <span aria-hidden="true" className="h-3.5 w-px shrink-0 bg-rose-200" />
            {CRAFT_COMMON_SWATCHES.map((sw) => {
              const locCommon = getLocalizedCommonSwatch(sw.hex, locale);
              return (
                <button
                  key={`cr-common-${sw.hex}`}
                  type="button"
                  onClick={() => {
                    applyCustomSlotColor(targetSlot, sw.hex);
                    setEyedropperSlot(null);
                  }}
                  title={format(pm.applyCommonAria, {
                    name: locCommon.name,
                    hex: sw.hex,
                  })}
                  aria-label={format(pm.applyCommonAria, {
                    name: locCommon.name,
                    hex: sw.hex,
                  })}
                  className="h-4.5 w-4.5 shrink-0 cursor-pointer rounded-full border border-black/20 shadow-2xs transition hover:scale-110 active:scale-95"
                  style={{ background: sw.sheen }}
                />
              );
            })}
          </div>
          <label
            title={format(pm.customRecipeSlotPickerAria, { ratio: targetRatio })}
            className="relative flex h-5 w-5 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-full border border-zinc-300 bg-gradient-to-tr from-rose-300 via-amber-200 to-sky-300 text-zinc-800 shadow-2xs transition hover:scale-110"
          >
            <Palette className="h-3 w-3" />
            <input
              type="color"
              value={activeRoles[targetSlot]?.hex ?? '#E87996'}
              onChange={(e) => {
                applyCustomSlotColor(targetSlot, e.target.value);
                setEyedropperSlot(null);
              }}
              aria-label={format(pm.customRecipeSlotPickerAria, {
                ratio: targetRatio,
              })}
              className="sr-only"
            />
          </label>
        </div>
      </div>
    );
  };

  const renderSavedRecipesBody = () => {
    const isFull = savedRecipes.length >= MAX_SAVED_RECIPES;
    return (
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-1.5">
          <input
            type="text"
            value={savedNameDraft}
            disabled={isFull}
            maxLength={MAX_SAVED_RECIPE_NAME_LENGTH}
            onChange={(e) => setSavedNameDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleSaveRecipeSubmit();
              }
            }}
            aria-label={pm.savedRecipeNameAria}
            placeholder={isFull ? pm.savedRecipeFullHint : defaultSavedRecipeName}
            className="h-7.5 min-w-0 flex-1 rounded-lg border border-zinc-200 bg-white px-2 text-[11px] font-medium text-zinc-800 placeholder:text-zinc-400 focus:border-rose-400 focus:outline-none disabled:bg-zinc-100 disabled:text-zinc-400"
          />
          <button
            type="button"
            disabled={isFull}
            onClick={handleSaveRecipeSubmit}
            className="inline-flex h-7.5 shrink-0 cursor-pointer items-center gap-1 rounded-lg bg-rose-500 px-2.5 text-[11px] font-bold text-white transition hover:bg-rose-600 disabled:cursor-not-allowed disabled:bg-zinc-200 disabled:text-zinc-400"
          >
            <Bookmark className="h-3 w-3" />
            {pm.savedRecipeSaveBtn}
          </button>
        </div>

        {hasCustomMediaOnBoard && (
          <p className="text-[10px] leading-tight text-zinc-500">
            {pm.savedRecipeMediaNote}
          </p>
        )}

        {savedRecipes.length > 0 ? (
          <div className="flex flex-col gap-1.5">
            {savedRecipes.map((entry) => {
              const isJustApplied = appliedSavedId === entry.id;
              return (
                <div
                  key={entry.id}
                  data-saved-recipe-id={entry.id}
                  className="flex items-center justify-between gap-1.5 rounded-xl border border-zinc-200/80 bg-white px-2 py-1.5 transition hover:border-rose-300"
                >
                  <button
                    type="button"
                    onClick={() => handleApplySavedClick(entry)}
                    className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 text-left"
                  >
                    <span className="flex shrink-0 items-center -space-x-1">
                      {entry.previewColors.slice(0, 4).map((hex, i) => (
                        <span
                          key={`${entry.id}-c-${i}`}
                          className="h-3.5 w-3.5 rounded-full border border-white ring-1 ring-black/15"
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </span>
                    <span className="truncate text-[11px] font-bold text-zinc-800">
                      {entry.name}
                    </span>
                    {isJustApplied && (
                      <Check className="h-3 w-3 shrink-0 text-emerald-600" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteSavedRecipe(entry.id)}
                    aria-label={format(pm.savedRecipeDeleteAria, { name: entry.name })}
                    title={pm.savedRecipeDeleteBtn}
                    className="shrink-0 cursor-pointer rounded-md p-1 text-zinc-400 transition hover:bg-red-50 hover:text-red-600"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              );
            })}
          </div>
        ) : (
          <p className="rounded-lg border border-dashed border-zinc-200 bg-white/60 py-2 text-center text-[10.5px] text-zinc-400">
            {pm.savedRecipeEmpty}
          </p>
        )}
      </div>
    );
  };

  const renderCustomTextEditor = () => {
    if (!selectedTargetTextInfo || !onChangeTargetCustomText) return null;
    return (
      <CustomTextStickerEditor
        text={selectedTargetTextInfo.text}
        fontStyle={selectedTargetTextInfo.fontStyle}
        onChange={onChangeTargetCustomText}
      />
    );
  };

  /** 路徑筆刷粗細三段快選（全 6 款統一 細 100%／中 150%／粗 200%），內嵌於選取列不佔額外高度 */
  const renderPathBrushWidthPills = () => {
    if (!selectedDecorActions?.isPathBrush || !onChangePathBrushScale) {
      return null;
    }
    const brushTypeId = selectedDecorActions.brushTypeId;
    const presets = getPathBrushWidthPresets(brushTypeId);
    const activePreset = getNearestPathBrushWidthPreset(
      selectedDecorActions.brushScale ?? getDefaultPathBrushScale(brushTypeId),
      brushTypeId
    );
    return (
      <div
        role="group"
        aria-label={pm.brushThicknessAria}
        className="inline-flex shrink-0 items-center rounded-md border border-rose-200 bg-white p-0.5"
      >
        {presets.map((preset) => {
          const isActive = activePreset === preset.id;
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() =>
                onChangePathBrushScale(
                  selectedDecorActions.instanceId,
                  preset.scale
                )
              }
              aria-pressed={isActive}
              className={`cursor-pointer rounded px-1.5 py-0.5 text-[10px] leading-none font-bold transition ${
                isActive
                  ? 'bg-rose-500 text-white shadow-2xs'
                  : 'text-zinc-600 hover:text-rose-600'
              }`}
            >
              {pm.brushWidthPresets[preset.id]}
            </button>
          );
        })}
      </div>
    );
  };

  // 全域自訂主色輸入框草稿
  const [seedHexDraft, setSeedHexDraft] = useState<string>(supportSeedHex);
  const [prevSeedHex, setPrevSeedHex] = useState<string>(supportSeedHex);
  if (supportSeedHex !== prevSeedHex) {
    setPrevSeedHex(supportSeedHex);
    setSeedHexDraft(supportSeedHex);
  }

  // 單件自訂色盤輸入框草稿
  const effectivePartHex = selectedTargetColor ?? '#E87996';
  const [partHexDraft, setPartHexDraft] = useState<string>(effectivePartHex);
  const [prevPartHex, setPrevPartHex] = useState<string>(effectivePartHex);
  const partCustomDirtyRef = useRef<boolean>(false);
  if (effectivePartHex !== prevPartHex) {
    setPrevPartHex(effectivePartHex);
    setPartHexDraft(effectivePartHex);
  }

  const activeRoles: PaletteSwatch[] = activePalette
    ? [
        activePalette.swatches.primary,
        activePalette.swatches.secondary,
        activePalette.swatches.accent,
      ]
    : [];

  const hasTarget = Boolean(selectedTarget && selectedTargetLabel);
  const isCustomSeedOpen = showCustomSeedEditor || supportSeedSource === 'custom';

  const handleCopyHex = async (key: string, hex: string) => {
    try {
      await navigator.clipboard.writeText(hex);
      setCopiedKey(key);
      window.setTimeout(() => {
        setCopiedKey((current) => (current === key ? null : current));
      }, 1200);
    } catch {
      // ignore clipboard restriction
    }
  };

  // --- Tab 1：全域 OKLCH 自訂基準色處理 ---
  const handleGlobalSeedHexInput = (event: ChangeEvent<HTMLInputElement>) => {
    const raw = event.target.value.toUpperCase();
    const prefixed = raw.startsWith('#') ? raw : `#${raw}`;
    setSeedHexDraft(prefixed);
    if (hexToRgb(prefixed)) {
      onChangeCustomSeed(prefixed);
    }
  };

  const handleGlobalSeedHexBlur = () => {
    if (!hexToRgb(seedHexDraft)) {
      setSeedHexDraft(supportSeedHex);
    }
  };

  // --- Tab 2：單件自訂色盤處理 ---
  const handlePartColorPickerChange = (event: ChangeEvent<HTMLInputElement>) => {
    const nextHex = event.target.value.toUpperCase();
    partCustomDirtyRef.current = true;
    setPartHexDraft(nextHex);
    onPreviewPartCustomColor(nextHex);
  };

  const handlePartColorPickerBlur = () => {
    if (partCustomDirtyRef.current && hexToRgb(partHexDraft)) {
      partCustomDirtyRef.current = false;
      onCommitPartCustomColor(partHexDraft.toUpperCase());
    }
  };

  const handlePartHexInput = (event: ChangeEvent<HTMLInputElement>) => {
    const raw = event.target.value.toUpperCase();
    const prefixed = raw.startsWith('#') ? raw : `#${raw}`;
    setPartHexDraft(prefixed);
    if (hexToRgb(prefixed)) {
      partCustomDirtyRef.current = true;
      onPreviewPartCustomColor(prefixed);
    }
  };

  const handlePartHexKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter' && hexToRgb(partHexDraft)) {
      partCustomDirtyRef.current = false;
      onCommitPartCustomColor(partHexDraft.toUpperCase());
    }
  };

  const handlePartHexBlur = () => {
    if (hexToRgb(partHexDraft)) {
      if (partCustomDirtyRef.current) {
        partCustomDirtyRef.current = false;
        onCommitPartCustomColor(partHexDraft.toUpperCase());
      }
    } else {
      setPartHexDraft(effectivePartHex);
    }
  };

  const handleApplyPartCustomClick = () => {
    const targetHex = hexToRgb(partHexDraft)
      ? partHexDraft.toUpperCase()
      : effectivePartHex;
    partCustomDirtyRef.current = false;
    onCommitPartCustomColor(targetHex);
  };

  return (
    <div
      className={
        borderless
          ? 'flex flex-col gap-3'
          : 'flex flex-col gap-3 rounded-2xl border border-[#f0e4e0] bg-white p-4 shadow-2xs'
      }
    >
      {/* 頂部雙分頁切換：明確區隔「整卡應援配方（全域）」與「單件換色（局部）」 */}
      <div
        role="tablist"
        aria-label={pm.modeSwitchAria}
        className="grid grid-cols-2 gap-1 rounded-xl bg-zinc-100 p-1"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'global_recipe'}
          onClick={() => onTabChange('global_recipe')}
          className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-xs font-bold transition ${
            activeTab === 'global_recipe'
              ? 'bg-white text-rose-600 shadow-2xs'
              : 'text-zinc-500 hover:text-zinc-800'
          }`}
        >
          <Sparkles className="h-3.5 w-3.5" />
          {pm.tabGlobal}
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'part_color'}
          onClick={() => onTabChange('part_color')}
          className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-xs font-bold transition ${
            activeTab === 'part_color'
              ? 'bg-white text-rose-600 shadow-2xs'
              : 'text-zinc-500 hover:text-zinc-800'
          }`}
        >
          <Paintbrush className="h-3.5 w-3.5" />
          <span>{pm.tabPart}</span>
          {hasTarget && (
            <span
              className="h-2 w-2 rounded-full bg-rose-500"
              aria-hidden="true"
            />
          )}
        </button>
      </div>

      {/* =====================================================================
          分頁 1：整卡應援配方（全域模式：選基準主色 → OKLCH 60:30:10 整卡套色）
          - 手機緊湊模式：拆為「主色與 5 風格」｜「靈感配色庫」子分頁，大幅減少垂直捲動
         ===================================================================== */}
      {activeTab === 'global_recipe' && mobileCompact ? (
        <div className="flex flex-col gap-2">
          {/* 緊湊子切頁 ＋ 重新抓色／一鍵套色快捷鈕（4 語彈性換行零擠壓） */}
          <div className="flex flex-wrap items-center justify-between gap-1.5">
            <div className="inline-flex shrink-0 rounded-lg bg-zinc-100 p-0.5 text-[10.5px]">
              <button
                type="button"
                onClick={() => setMobileGlobalSubTab('recipes')}
                aria-pressed={mobileGlobalSubTab === 'recipes'}
                className={`cursor-pointer rounded-md px-1.5 py-1 font-bold whitespace-nowrap transition ${
                  mobileGlobalSubTab === 'recipes'
                    ? 'bg-white text-rose-600 shadow-2xs'
                    : 'text-zinc-500 hover:text-zinc-800'
                }`}
              >
                {pm.mobileSubRecipes}
              </button>
              <button
                type="button"
                onClick={() => {
                  setCuratedMood(pickDefaultCuratedMood(supportSeedHex));
                  setMobileGlobalSubTab('curated');
                }}
                aria-pressed={mobileGlobalSubTab === 'curated'}
                className={`cursor-pointer rounded-md px-1.5 py-1 font-bold whitespace-nowrap transition ${
                  mobileGlobalSubTab === 'curated'
                    ? 'bg-white text-indigo-600 shadow-2xs'
                    : 'text-zinc-500 hover:text-zinc-800'
                }`}
              >
                {pm.mobileSubCurated}
              </button>
              <button
                type="button"
                onClick={() => setMobileGlobalSubTab('saved')}
                aria-pressed={mobileGlobalSubTab === 'saved'}
                className={`inline-flex cursor-pointer items-center gap-0.5 rounded-md px-1.5 py-1 font-bold whitespace-nowrap transition ${
                  mobileGlobalSubTab === 'saved'
                    ? 'bg-white text-rose-600 shadow-2xs'
                    : 'text-zinc-500 hover:text-zinc-800'
                }`}
              >
                <span>{pm.mobileSubSaved}</span>
                <span className="font-mono text-[9.5px] opacity-75">
                  {savedRecipes.length}/{MAX_SAVED_RECIPES}
                </span>
              </button>
            </div>

            {mobileGlobalSubTab !== 'saved' && (
              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  disabled={isExtracting}
                  onClick={onReExtractColors}
                  title={pm.reExtractTooltip}
                  className={`inline-flex cursor-pointer items-center gap-0.5 rounded-lg border px-1.5 py-1 text-[10.5px] font-semibold whitespace-nowrap transition disabled:opacity-50 ${
                    isPhotoCropDirty
                      ? 'border-rose-300 bg-rose-50 text-rose-700'
                      : 'border-zinc-200 bg-zinc-50 text-zinc-600'
                  }`}
                >
                  <RefreshCw
                    className={`h-3 w-3 ${isExtracting ? 'animate-spin' : ''}`}
                  />
                  {pm.reExtractShort}
                </button>
                <button
                  type="button"
                  onClick={handleApplyActiveRecipeClick}
                  title={pm.applyAllTooltip}
                  className={`inline-flex cursor-pointer items-center gap-0.5 rounded-lg border px-2 py-1 text-[10.5px] font-bold whitespace-nowrap transition ${
                    appliedRecipeFlash
                      ? 'border-emerald-300 bg-emerald-50 text-emerald-700'
                      : 'border-rose-200 bg-rose-50 text-rose-700'
                  }`}
                >
                  {appliedRecipeFlash ? (
                    <>
                      <Check className="h-3 w-3" />
                      {pm.applyAllDone}
                    </>
                  ) : (
                    <>
                      <Wand2 className="h-3 w-3" />
                      {pm.applyAllBtn}
                    </>
                  )}
                </button>
              </div>
            )}
          </div>

          {mobileGlobalSubTab === 'recipes' ? (
            <div className="flex flex-col gap-2">
              {/* 單排精簡基準主色（3 提取色 ＋ 自訂主色） */}
              <div className="grid grid-cols-4 gap-1.5">
                {swatches.map((swatch, index) => {
                  const isActiveSeed =
                    supportSeedSource === 'extracted' &&
                    swatch.hex.toUpperCase() === supportSeedHex.toUpperCase();
                  const pct = Math.max(1, Math.round(swatch.weight * 100));
                  return (
                    <button
                      key={`m-seed-${swatch.id}`}
                      type="button"
                      onClick={() => {
                        if (activePickingSlot !== null) {
                          applyCustomSlotColor(activePickingSlot, swatch.hex);
                          setEyedropperSlot(null);
                          return;
                        }
                        setShowCustomSeedEditor(false);
                        onSelectExtractedSeed(swatch);
                      }}
                      aria-pressed={isActiveSeed}
                      title={`${localizedRoleTag(swatch.label, pct)} #${index + 1} (${swatch.hex})`}
                      className={`flex cursor-pointer items-center gap-1.5 rounded-xl border px-2 py-1.5 transition ${
                        isActiveSeed
                          ? 'border-rose-500 bg-rose-50/70 ring-1 ring-rose-300'
                          : 'border-zinc-200 bg-white'
                      }`}
                    >
                      <span
                        className="h-4 w-4 shrink-0 rounded-full border border-black/15"
                        style={{ backgroundColor: swatch.hex }}
                      />
                      <span className="truncate text-[10px] font-bold text-zinc-700">
                        {localizedRoleTag(swatch.label, pct)}
                      </span>
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => setShowCustomSeedEditor((prev) => !prev)}
                  aria-pressed={supportSeedSource === 'custom'}
                  className={`flex cursor-pointer items-center justify-center gap-1 rounded-xl border px-1.5 py-1.5 text-[10px] font-bold transition ${
                    supportSeedSource === 'custom'
                      ? 'border-rose-500 bg-rose-50/70 text-rose-700 ring-1 ring-rose-300'
                      : 'border-dashed border-zinc-300 bg-zinc-50 text-zinc-700'
                  }`}
                >
                  <Pipette className="h-3 w-3 text-rose-500" />
                  {pm.customSeedShort}
                </button>
              </div>

              {isCustomSeedOpen && (
                <div className="flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50/50 p-2">
                  <label className="relative h-7 w-9 shrink-0 cursor-pointer overflow-hidden rounded-lg border border-zinc-300">
                    <input
                      type="color"
                      value={supportSeedHex}
                      onChange={(e) => {
                        const next = e.target.value.toUpperCase();
                        setSeedHexDraft(next);
                        onChangeCustomSeed(next);
                      }}
                      aria-label={pm.customSeedPickerAria}
                      className="absolute -inset-2 h-12 w-14 cursor-pointer border-0 bg-transparent p-0"
                    />
                  </label>
                  <input
                    type="text"
                    value={seedHexDraft}
                    onChange={handleGlobalSeedHexInput}
                    onBlur={handleGlobalSeedHexBlur}
                    maxLength={7}
                    spellCheck={false}
                    aria-label={pm.customSeedHexAria}
                    placeholder="#E87996"
                    className="h-7 min-w-0 flex-1 rounded-lg border border-zinc-200 bg-white px-2 font-mono text-xs font-semibold uppercase"
                  />
                </div>
              )}

              {/* 自訂配方 3 色直調列（點格切換焦點、吸色管直接吸色免跳雙重調色盤，底下附小卡主色＋常用色快選列） */}
              {isCustomRecipeActive && (
                <div className="rounded-xl border border-rose-200 bg-rose-50/40 p-1.5">
                  <div className="grid grid-cols-3 gap-1.5">
                    {activeRoles.map((swatch, roleIdx) => {
                      const idx = roleIdx as 0 | 1 | 2;
                      const isSlotSelected = activeCustomSlot === idx;
                      const isSlotPicking = activePickingSlot === idx;
                      return (
                        <div
                          key={`m-cust-rec-${swatch.role}`}
                          onClick={() => setActiveCustomSlot(idx)}
                          className={`flex cursor-pointer items-center justify-between rounded-lg border px-2 py-1 text-[10px] font-bold transition ${
                            isSlotSelected
                              ? 'border-rose-500 ring-2 ring-rose-300/80'
                              : 'border-black/10'
                          }`}
                          style={{
                            backgroundColor: swatch.hex,
                            color: swatch.recommendedTextHex,
                          }}
                        >
                          <span>{swatch.ratio}%</span>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              void handleCustomSlotPipetteClick(idx);
                            }}
                            aria-pressed={isSlotPicking}
                            aria-label={format(pm.customRecipeEyedropperAria, {
                              ratio: swatch.ratio,
                            })}
                            title={format(pm.customRecipeEyedropperAria, {
                              ratio: swatch.ratio,
                            })}
                            className={`flex h-5 w-5 cursor-pointer items-center justify-center rounded-md transition ${
                              isSlotPicking
                                ? 'bg-rose-500 text-white ring-2 ring-white'
                                : 'bg-black/15 hover:bg-black/25'
                            }`}
                          >
                            <Pipette className="h-3 w-3" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                  {renderCustomRecipeQuickStrip()}
                </div>
              )}

              {/* 緊湊 3×2 風格配方網格（5 套演算法配方 ＋ 第 6 格自訂配方，單屏免滾看完） */}
              <div className="grid grid-cols-3 gap-1.5">
                {palettes.map((palette) => {
                  const isActive =
                    !isCustomRecipeActive &&
                    !activeCuratedPaletteId &&
                    palette.styleId === activeStyleId;
                  const { primary, secondary, accent } = palette.swatches;
                  const locStyle = getLocalizedPaletteStyle(palette.styleId, locale);
                  return (
                    <button
                      key={`m-pal-${palette.styleId}`}
                      type="button"
                      onClick={() => onSelectPaletteStyle(palette)}
                      aria-pressed={isActive}
                      className={`flex cursor-pointer flex-col gap-1 rounded-xl border px-2 py-1.5 text-left transition ${
                        isActive
                          ? 'border-rose-500 bg-rose-50/70 ring-1 ring-rose-300'
                          : 'border-zinc-200 bg-zinc-50/50'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-0.5">
                        <span
                          className={`truncate text-[10.5px] font-bold ${
                            isActive ? 'text-rose-700' : 'text-zinc-800'
                          }`}
                        >
                          {locStyle.shortName}
                        </span>
                        {isActive && (
                          <Check className="h-2.5 w-2.5 shrink-0 text-rose-600" />
                        )}
                      </div>
                      <div className="flex h-2 w-full overflow-hidden rounded-full ring-1 ring-black/10">
                        <span className="h-full w-[60%]" style={{ backgroundColor: primary.hex }} />
                        <span className="h-full w-[30%]" style={{ backgroundColor: secondary.hex }} />
                        <span className="h-full w-[10%]" style={{ backgroundColor: accent.hex }} />
                      </div>
                    </button>
                  );
                })}

                <button
                  type="button"
                  onClick={onActivateCustomRecipe}
                  aria-pressed={isCustomRecipeActive}
                  className={`flex cursor-pointer flex-col gap-1 rounded-xl border px-2 py-1.5 text-left transition ${
                    isCustomRecipeActive
                      ? 'border-rose-500 bg-rose-50/70 ring-1 ring-rose-300'
                      : 'border-dashed border-zinc-300 bg-zinc-50/50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-0.5">
                    <span className="truncate text-[10.5px] font-bold text-zinc-700">
                      {pm.customRecipeName}
                    </span>
                    <Pipette className="h-2.5 w-2.5 shrink-0 text-rose-500" />
                  </div>
                  <div className="flex h-2 w-full overflow-hidden rounded-full bg-gradient-to-r from-rose-200 via-amber-200 to-sky-200 ring-1 ring-black/5">
                    {customRecipeHexes && (
                      <>
                        <span className="h-full w-[60%]" style={{ backgroundColor: customRecipeHexes[0] }} />
                        <span className="h-full w-[30%]" style={{ backgroundColor: customRecipeHexes[1] }} />
                        <span className="h-full w-[10%]" style={{ backgroundColor: customRecipeHexes[2] }} />
                      </>
                    )}
                  </div>
                </button>
              </div>
            </div>
          ) : mobileGlobalSubTab === 'saved' ? (
            <div className="rounded-xl border border-rose-200/70 bg-rose-50/25 p-2">
              {renderSavedRecipesBody()}
            </div>
          ) : (
            /* 子分頁 2：120 組靈感庫（橫滑分類膠囊 ＋ 3×2 精選 6 組） */
            <div className="flex flex-col gap-2">
              <HorizontalScrollStrip
                ariaLabel={pm.curatedMoodAria}
                className="gap-1 pb-0.5"
              >
                {CURATED_MOOD_LABELS.map((mood) => {
                  const isMoodActive = curatedMood === mood.id;
                  const hasBestInMood = bestMatchMoods.has(mood.id);
                  return (
                    <button
                      key={`m-mood-${mood.id}`}
                      type="button"
                      onClick={() => setCuratedMood(mood.id)}
                      className={`inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-full px-2.5 py-1 text-[10.5px] font-bold transition ${
                        isMoodActive
                          ? 'bg-indigo-600 text-white'
                          : 'border border-zinc-200 bg-white text-zinc-600'
                      }`}
                    >
                      <span>{getLocalizedCuratedMood(mood.id, locale)}</span>
                      {hasBestInMood && (
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            isMoodActive ? 'bg-rose-300' : 'bg-rose-500'
                          }`}
                          aria-hidden="true"
                        />
                      )}
                    </button>
                  );
                })}
              </HorizontalScrollStrip>
              <div className="grid grid-cols-3 gap-1.5">
                {rankedCurated.map(({ seed, palette, isBestMatch }) => {
                  const isPicked =
                    !isCustomRecipeActive && activeCuratedPaletteId === seed.id;
                  const locSeed = getLocalizedCuratedPaletteText(seed.id, locale, {
                    name: seed.name,
                    tagline: seed.tagline,
                  });
                  return (
                    <button
                      key={`m-cur-${seed.id}`}
                      type="button"
                      onClick={() => onSelectCuratedPalette(palette)}
                      aria-pressed={isPicked}
                      title={`${locSeed.name}: ${locSeed.tagline}`}
                      className={`flex cursor-pointer flex-col gap-1 rounded-xl border px-2 py-1.5 text-left transition ${
                        isPicked
                          ? 'border-indigo-500 bg-indigo-50 ring-1 ring-indigo-300'
                          : 'border-zinc-200 bg-white'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-0.5">
                        <span className="truncate text-[10px] font-bold text-zinc-800">
                          {locSeed.name}
                        </span>
                        {isPicked ? (
                          <Check className="h-2.5 w-2.5 shrink-0 text-indigo-600" />
                        ) : isBestMatch ? (
                          <span className="shrink-0 rounded bg-rose-100 px-1 py-0.2 text-[8px] font-bold text-rose-600">
                            {pm.bestMatchBadge}
                          </span>
                        ) : null}
                      </div>
                      <div className="flex h-2 w-full overflow-hidden rounded-full ring-1 ring-black/10">
                        <span className="h-full w-[60%]" style={{ backgroundColor: seed.hexes[0] }} />
                        <span className="h-full w-[30%]" style={{ backgroundColor: seed.hexes[1] }} />
                        <span className="h-full w-[10%]" style={{ backgroundColor: seed.hexes[2] }} />
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      ) : activeTab === 'global_recipe' ? (
        <div className="flex flex-col gap-3">
          {/* 步驟 1：選擇應援基準色（本機提取 3 主色 + 第 4 格「自訂主色」明確並列） */}
          <div>
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <span
                className="text-xs font-bold text-zinc-800"
                title={extractorName}
              >
                {pm.step1Title}
              </span>
              <button
                type="button"
                disabled={isExtracting}
                onClick={onReExtractColors}
                title={pm.reExtractTooltip}
                className={`inline-flex cursor-pointer items-center gap-1 rounded-lg border px-2 py-0.5 text-[11px] font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${
                  isPhotoCropDirty
                    ? 'border-rose-300 bg-rose-50 text-rose-700 hover:bg-rose-100'
                    : 'border-zinc-200 bg-zinc-50 text-zinc-700 hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700'
                }`}
              >
                <RefreshCw
                  className={`h-3 w-3 ${isExtracting ? 'animate-spin' : ''}`}
                />
                {pm.reExtractBtn}
              </button>
            </div>

            {isExtracting ? (
              <div className="grid grid-cols-4 gap-1.5">
                {[1, 2, 3, 4].map((idx) => (
                  <div
                    key={idx}
                    className="h-14 animate-pulse rounded-xl bg-zinc-100"
                  />
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-4 gap-1.5">
                {swatches.map((swatch, index) => {
                  const isActiveSeed =
                    supportSeedSource === 'extracted' &&
                    swatch.hex.toUpperCase() === supportSeedHex.toUpperCase();
                  const contrastText = getContrastingTextHex(swatch.hex);
                  const pct = Math.max(1, Math.round(swatch.weight * 100));
                  const roleTag = localizedRoleTag(swatch.label, pct);

                  return (
                    <button
                      key={swatch.id}
                      type="button"
                      onClick={() => {
                        if (activePickingSlot !== null) {
                          applyCustomSlotColor(activePickingSlot, swatch.hex);
                          setEyedropperSlot(null);
                          return;
                        }
                        setShowCustomSeedEditor(false);
                        onSelectExtractedSeed(swatch);
                      }}
                      aria-pressed={isActiveSeed}
                      title={`${roleTag} #${index + 1} (${swatch.hex}, ~${pct}%)`}
                      className={`flex cursor-pointer flex-col overflow-hidden rounded-xl border text-left transition ${
                        isActiveSeed
                          ? 'border-rose-500 bg-rose-50/40 ring-2 ring-rose-300/80'
                          : 'border-zinc-200 bg-white hover:border-zinc-300'
                      }`}
                    >
                      <div
                        className="flex h-7 w-full items-center justify-between px-1.5"
                        style={{
                          backgroundColor: swatch.hex,
                          color: contrastText,
                        }}
                      >
                        <span className="text-[9px] font-bold opacity-95">
                          {roleTag}
                        </span>
                        {isActiveSeed && <Check className="h-3 w-3" />}
                      </div>
                      <div className="flex items-center justify-center py-1">
                        <span className="font-mono text-[9px] font-bold text-zinc-700">
                          {swatch.hex.slice(1)}
                        </span>
                      </div>
                    </button>
                  );
                })}

                {/* 第 4 格：明確並列「自訂主色」入口 */}
                <button
                  type="button"
                  onClick={() => setShowCustomSeedEditor((prev) => !prev)}
                  aria-pressed={supportSeedSource === 'custom'}
                  title={pm.customSeedOpenTitle}
                  className={`flex cursor-pointer flex-col overflow-hidden rounded-xl border text-left transition ${
                    supportSeedSource === 'custom'
                      ? 'border-rose-500 bg-rose-50/40 ring-2 ring-rose-300/80'
                      : isCustomSeedOpen
                        ? 'border-zinc-400 bg-zinc-50'
                        : 'border-dashed border-zinc-300 bg-zinc-50/60 hover:border-rose-300 hover:bg-rose-50/30'
                  }`}
                >
                  <div
                    className="flex h-7 w-full items-center justify-center"
                    style={
                      supportSeedSource === 'custom'
                        ? {
                            backgroundColor: supportSeedHex,
                            color: getContrastingTextHex(supportSeedHex),
                          }
                        : undefined
                    }
                  >
                    <Pipette
                      className={`h-3.5 w-3.5 ${
                        supportSeedSource === 'custom' ? '' : 'text-rose-500'
                      }`}
                    />
                  </div>
                  <div className="flex items-center justify-center py-1">
                    <span className="truncate px-1 text-[10px] font-bold text-zinc-700">
                      {pm.customSeedBtn}
                    </span>
                  </div>
                </button>
              </div>
            )}

            {/* 展開的全域應援基準色自訂色盤 */}
            {isCustomSeedOpen && (
              <div className="mt-2 rounded-xl border border-rose-200/80 bg-rose-50/40 p-2.5">
                <p className="mb-1.5 text-[11px] font-semibold text-rose-900">
                  {pm.customSeedOpenTitle}
                </p>
                <div className="flex items-center gap-2">
                  <label className="relative h-8 w-10 shrink-0 cursor-pointer overflow-hidden rounded-lg border border-zinc-300 shadow-2xs">
                    <input
                      type="color"
                      value={supportSeedHex}
                      onChange={(e) => {
                        const next = e.target.value.toUpperCase();
                        setSeedHexDraft(next);
                        onChangeCustomSeed(next);
                      }}
                      aria-label={pm.customSeedPickerAria}
                      className="absolute -inset-2 h-14 w-16 cursor-pointer border-0 bg-transparent p-0"
                    />
                  </label>
                  <input
                    type="text"
                    value={seedHexDraft}
                    onChange={handleGlobalSeedHexInput}
                    onBlur={handleGlobalSeedHexBlur}
                    maxLength={7}
                    spellCheck={false}
                    aria-label={pm.customSeedHexAria}
                    placeholder="#E87996"
                    className="h-8 min-w-0 flex-1 rounded-lg border border-zinc-200 bg-white px-2.5 font-mono text-xs font-semibold tracking-wider text-zinc-900 uppercase focus:border-rose-400 focus:outline-none"
                  />
                </div>
              </div>
            )}
          </div>

          {/* 步驟 2：當前選色區置頂 → 3×2 風格配方網格（5 套＋自訂配方）→ 更多靈感配色 */}
          {activePalette && activePaletteInfo && (
            <div className="border-t border-zinc-100 pt-2.5">
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-zinc-800">
                  {pm.step2Title}
                </span>
                <button
                  type="button"
                  onClick={handleApplyActiveRecipeClick}
                  title={pm.applyAllTooltip}
                  className={`inline-flex cursor-pointer items-center gap-1 rounded-lg border px-2 py-0.5 text-[11px] font-semibold transition ${
                    appliedRecipeFlash
                      ? 'border-emerald-300 bg-emerald-50 text-emerald-700'
                      : 'border-rose-200 bg-rose-50/70 text-rose-700 hover:border-rose-300 hover:bg-rose-100'
                  }`}
                >
                  {appliedRecipeFlash ? (
                    <>
                      <Check className="h-3 w-3" />
                      {pm.applyAllDone}
                    </>
                  ) : (
                    <>
                      <Wand2 className="h-3 w-3" />
                      {pm.applyAllBtn}
                    </>
                  )}
                </button>
              </div>

              {/* 區域最上層：目前套用方案的 60 / 30 / 10 當前選色 */}
              <div
                className={`rounded-xl border p-2.5 transition ${
                  isCustomRecipeActive
                    ? 'border-rose-300 bg-rose-50/45'
                    : 'border-zinc-200/80 bg-zinc-50/60'
                }`}
              >
                <div className="mb-2 flex items-center justify-between gap-2 text-[10px]">
                  <span
                    title={
                      isCustomRecipeActive
                        ? pm.customRecipeHint
                        : activePaletteInfo.tagline
                    }
                    className="truncate font-semibold text-zinc-700"
                  >
                    {isCustomRecipeActive
                      ? pm.customRecipeName
                      : activePaletteInfo.name}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-1.5">
                  {activeRoles.map((swatch, roleIdx) => {
                    const idx = roleIdx as 0 | 1 | 2;
                    const copyKey = `recipe-${swatch.role}`;
                    const matName = localizedMaterialName(
                      swatch.hex,
                      swatch.materialColorName
                    );

                    if (isCustomRecipeActive) {
                      const isSlotSelected = activeCustomSlot === idx;
                      const isSlotPicking = activePickingSlot === idx;
                      return (
                        <div
                          key={swatch.role}
                          onClick={() => setActiveCustomSlot(idx)}
                          className={`flex cursor-pointer flex-col overflow-hidden rounded-xl border bg-white transition ${
                            isSlotSelected
                              ? 'border-rose-500 ring-2 ring-rose-200'
                              : 'border-rose-200 hover:border-rose-300'
                          }`}
                        >
                          <div
                            className="relative flex h-9 w-full items-center justify-between px-1.5"
                            style={{
                              backgroundColor: swatch.hex,
                              color: swatch.recommendedTextHex,
                            }}
                          >
                            <span className="font-mono text-[10px] font-bold">
                              {swatch.ratio}%
                            </span>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                void handleCustomSlotPipetteClick(idx);
                              }}
                              aria-pressed={isSlotPicking}
                              aria-label={format(pm.customRecipeEyedropperAria, {
                                ratio: swatch.ratio,
                              })}
                              title={format(pm.customRecipeEyedropperAria, {
                                ratio: swatch.ratio,
                              })}
                              className={`flex h-5.5 w-5.5 cursor-pointer items-center justify-center rounded-md transition ${
                                isSlotPicking
                                  ? 'bg-rose-500 text-white ring-2 ring-white'
                                  : 'bg-black/15 hover:bg-black/25'
                              }`}
                            >
                              <Pipette className="h-3 w-3" />
                            </button>
                          </div>
                          <div className="flex flex-col gap-0.5 px-1.5 py-1">
                            <input
                              type="text"
                              value={customRecipeDrafts[idx]}
                              maxLength={7}
                              spellCheck={false}
                              aria-label={format(pm.customRecipeSlotHexAria, {
                                ratio: swatch.ratio,
                              })}
                              onFocus={() => setActiveCustomSlot(idx)}
                              onChange={(e) => {
                                const raw = e.target.value.toUpperCase();
                                const prefixed = raw.startsWith('#') ? raw : `#${raw}`;
                                setCustomRecipeDrafts((prev) => {
                                  const copy: [string, string, string] = [...prev];
                                  copy[idx] = prefixed;
                                  return copy;
                                });
                                if (hexToRgb(prefixed)) {
                                  onChangeCustomRecipeColor(idx, prefixed);
                                }
                              }}
                              onBlur={() => {
                                if (!hexToRgb(customRecipeDrafts[idx])) {
                                  setCustomRecipeDrafts((prev) => {
                                    const copy: [string, string, string] = [...prev];
                                    copy[idx] = swatch.hex;
                                    return copy;
                                  });
                                }
                              }}
                              className="w-full rounded border border-zinc-200 bg-zinc-50 px-1 py-0.5 font-mono text-[10px] font-bold text-zinc-800 uppercase focus:border-rose-400 focus:bg-white focus:outline-none"
                            />
                            <span className="inline-flex items-center gap-0.5 truncate text-[10px] text-zinc-500">
                              <Tag className="h-2.5 w-2.5 shrink-0 text-rose-400" />
                              {matName}
                            </span>
                          </div>
                        </div>
                      );
                    }

                    return (
                      <button
                        key={swatch.role}
                        type="button"
                        onClick={() => void handleCopyHex(copyKey, swatch.hex)}
                        title={format(pm.copyHexTitle, { hex: swatch.hex })}
                        className="flex cursor-pointer flex-col overflow-hidden rounded-xl border border-zinc-200 bg-white text-left transition hover:border-zinc-300"
                      >
                        <div
                          className="flex h-9 w-full items-center justify-between px-1.5"
                          style={{
                            backgroundColor: swatch.hex,
                            color: swatch.recommendedTextHex,
                          }}
                        >
                          <span className="font-mono text-[10px] font-bold">
                            {swatch.ratio}%
                          </span>
                          {copiedKey === copyKey ? (
                            <Check className="h-3 w-3" />
                          ) : (
                            <Copy className="h-2.5 w-2.5 opacity-80" />
                          )}
                        </div>
                        <div className="flex flex-col gap-0.5 px-1.5 py-1.5">
                          <span className="font-mono text-[10px] font-bold text-zinc-800">
                            {swatch.hex}
                          </span>
                          <span className="inline-flex items-center gap-0.5 truncate text-[10px] text-zinc-500">
                            <Tag className="h-2.5 w-2.5 shrink-0 text-rose-400" />
                            {matName}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {isCustomRecipeActive && renderCustomRecipeQuickStrip()}
              </div>

              {/* 固定每排 3 組（3×2 網格）：5 套演算法配方 ＋ 第 6 格「自訂配方」 */}
              <div className="mt-2 grid grid-cols-3 gap-1.5">
                {palettes.map((palette) => {
                  const isActive =
                    !isCustomRecipeActive &&
                    !activeCuratedPaletteId &&
                    palette.styleId === activeStyleId;
                  const { primary, secondary, accent } = palette.swatches;
                  const locStyle = getLocalizedPaletteStyle(palette.styleId, locale);

                  return (
                    <button
                      key={palette.styleId}
                      type="button"
                      onClick={() => onSelectPaletteStyle(palette)}
                      aria-pressed={isActive}
                      title={`${locStyle.name}: ${locStyle.tagline}`}
                      className={`flex cursor-pointer flex-col gap-1.5 rounded-xl border px-2 py-2 text-left transition ${
                        isActive
                          ? 'border-rose-500 bg-rose-50/70 ring-2 ring-rose-200/80'
                          : 'border-zinc-200 bg-zinc-50/50 hover:border-zinc-300 hover:bg-white'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span
                          className={`truncate text-[11px] font-bold ${
                            isActive ? 'text-rose-700' : 'text-zinc-800'
                          }`}
                        >
                          {locStyle.shortName}
                        </span>
                        {isActive && (
                          <Check className="h-3 w-3 shrink-0 text-rose-600" />
                        )}
                      </div>
                      <div className="flex h-2.5 w-full overflow-hidden rounded-full ring-1 ring-black/10">
                        <span
                          className="h-full w-[60%]"
                          style={{ backgroundColor: primary.hex }}
                        />
                        <span
                          className="h-full w-[30%]"
                          style={{ backgroundColor: secondary.hex }}
                        />
                        <span
                          className="h-full w-[10%]"
                          style={{ backgroundColor: accent.hex }}
                        />
                      </div>
                    </button>
                  );
                })}

                {/* 第 6 格：使用者自訂 60:30:10 配方 */}
                <button
                  type="button"
                  onClick={onActivateCustomRecipe}
                  aria-pressed={isCustomRecipeActive}
                  title={pm.customRecipeTagline}
                  className={`flex cursor-pointer flex-col gap-1.5 rounded-xl border px-2 py-2 text-left transition ${
                    isCustomRecipeActive
                      ? 'border-rose-500 bg-rose-50/70 ring-2 ring-rose-200/80'
                      : 'border-dashed border-zinc-300 bg-zinc-50/50 hover:border-rose-300 hover:bg-rose-50/30'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span
                      className={`truncate text-[11px] font-bold ${
                        isCustomRecipeActive ? 'text-rose-700' : 'text-zinc-700'
                      }`}
                    >
                      {pm.customRecipeName}
                    </span>
                    {isCustomRecipeActive ? (
                      <Check className="h-3 w-3 shrink-0 text-rose-600" />
                    ) : (
                      <Pipette className="h-3 w-3 shrink-0 text-rose-500" />
                    )}
                  </div>
                  {customRecipeHexes ? (
                    <div className="flex h-2.5 w-full overflow-hidden rounded-full ring-1 ring-black/10">
                      <span
                        className="h-full w-[60%]"
                        style={{ backgroundColor: customRecipeHexes[0] }}
                      />
                      <span
                        className="h-full w-[30%]"
                        style={{ backgroundColor: customRecipeHexes[1] }}
                      />
                      <span
                        className="h-full w-[10%]"
                        style={{ backgroundColor: customRecipeHexes[2] }}
                      />
                    </div>
                  ) : (
                    <div className="flex h-2.5 w-full items-center justify-center rounded-full bg-gradient-to-r from-rose-200 via-amber-200 to-sky-200 ring-1 ring-black/5" />
                  )}
                </button>
              </div>

              {/* Milestone 8：Color Hunt／和田三造靈感備選配色盤（每分類依色差取前 6 組、3×2 整齊排版） */}
              <div className="mt-2">
                <button
                  type="button"
                  onClick={handleToggleCuratedDrawer}
                  aria-expanded={showCuratedDrawer}
                  className="flex w-full cursor-pointer items-center justify-between rounded-xl border border-zinc-200/80 bg-zinc-50/70 px-2.5 py-2 text-[11px] font-semibold text-zinc-700 transition hover:border-indigo-300 hover:bg-indigo-50/40 hover:text-indigo-700"
                >
                  <span className="inline-flex items-center gap-1.5">
                    <Palette className="h-3.5 w-3.5 text-indigo-500" />
                    <span>{pm.expandCuratedBtn}</span>
                  </span>
                  {showCuratedDrawer ? (
                    <ChevronUp className="h-3.5 w-3.5 shrink-0" />
                  ) : (
                    <ChevronDown className="h-3.5 w-3.5 shrink-0" />
                  )}
                </button>

                {showCuratedDrawer && (
                  <div className="mt-2 rounded-xl border border-indigo-200/70 bg-indigo-50/25 p-2.5">
                    <div className="mb-2 flex flex-wrap items-center gap-1">
                      {CURATED_MOOD_LABELS.map((mood) => {
                        const isMoodActive = curatedMood === mood.id;
                        const hasBestInMood = bestMatchMoods.has(mood.id);
                        return (
                          <button
                            key={mood.id}
                            type="button"
                            onClick={() => setCuratedMood(mood.id)}
                            className={`inline-flex cursor-pointer items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold transition ${
                              isMoodActive
                                ? 'bg-indigo-600 text-white'
                                : 'border border-zinc-200 bg-white text-zinc-600 hover:border-indigo-300 hover:text-indigo-700'
                            }`}
                          >
                            <span>{getLocalizedCuratedMood(mood.id, locale)}</span>
                            {hasBestInMood && (
                              <span
                                className={`h-1.5 w-1.5 rounded-full ${
                                  isMoodActive ? 'bg-rose-300' : 'bg-rose-500'
                                }`}
                                aria-hidden="true"
                              />
                            )}
                          </button>
                        );
                      })}
                    </div>

                    <div className="grid grid-cols-3 gap-1.5">
                      {rankedCurated.map(({ seed, palette, isBestMatch }) => {
                        const isPicked =
                          !isCustomRecipeActive && activeCuratedPaletteId === seed.id;
                        const locSeed = getLocalizedCuratedPaletteText(seed.id, locale, {
                          name: seed.name,
                          tagline: seed.tagline,
                        });
                        return (
                          <button
                            key={seed.id}
                            type="button"
                            onClick={() => onSelectCuratedPalette(palette)}
                            aria-pressed={isPicked}
                            title={`${locSeed.name}: ${locSeed.tagline}`}
                            className={`flex cursor-pointer flex-col gap-1.5 rounded-xl border px-2 py-2 text-left transition ${
                              isPicked
                                ? 'border-indigo-500 bg-indigo-50 ring-2 ring-indigo-200'
                                : 'border-zinc-200 bg-white hover:border-indigo-300'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-0.5">
                              <span className="truncate text-[10px] font-bold text-zinc-800">
                                {locSeed.name}
                              </span>
                              {isPicked ? (
                                <Check className="h-2.5 w-2.5 shrink-0 text-indigo-600" />
                              ) : isBestMatch ? (
                                <span className="shrink-0 rounded bg-rose-100 px-1 py-0.5 text-[8px] leading-none font-bold text-rose-600">
                                  {pm.bestMatchBadge}
                                </span>
                              ) : null}
                            </div>
                            <div className="flex h-2.5 w-full overflow-hidden rounded-full ring-1 ring-black/10">
                              <span
                                className="h-full w-[60%]"
                                style={{ backgroundColor: seed.hexes[0] }}
                              />
                              <span
                                className="h-full w-[30%]"
                                style={{ backgroundColor: seed.hexes[1] }}
                              />
                              <span
                                className="h-full w-[10%]"
                                style={{ backgroundColor: seed.hexes[2] }}
                              />
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* CP4：本機「我的配方收藏」（上限 5 組，可摺疊不壓縮主版面） */}
              <div className="mt-2">
                <button
                  type="button"
                  onClick={() => setShowSavedDrawer((prev) => !prev)}
                  aria-expanded={showSavedDrawer}
                  className="flex w-full cursor-pointer items-center justify-between rounded-xl border border-zinc-200/80 bg-zinc-50/70 px-2.5 py-2 text-[11px] font-semibold text-zinc-700 transition hover:border-rose-300 hover:bg-rose-50/40 hover:text-rose-700"
                >
                  <span className="inline-flex items-center gap-1.5">
                    <Bookmark className="h-3.5 w-3.5 text-rose-500" />
                    <span>{pm.savedRecipesTitle}</span>
                    <span className="rounded-full bg-zinc-200/80 px-1.5 py-0.2 font-mono text-[9.5px] font-bold text-zinc-700">
                      {savedRecipes.length}/{MAX_SAVED_RECIPES}
                    </span>
                  </span>
                  {showSavedDrawer ? (
                    <ChevronUp className="h-3.5 w-3.5 shrink-0" />
                  ) : (
                    <ChevronDown className="h-3.5 w-3.5 shrink-0" />
                  )}
                </button>

                {showSavedDrawer && (
                  <div className="mt-2 rounded-xl border border-rose-200/70 bg-rose-50/25 p-2.5">
                    {renderSavedRecipesBody()}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      ) : mobileCompact ? (
        /* ===================================================================
           手機緊湊版「單件換色」：單行目標＋單排 6 花色＋雙排大圓色點＋50/50自訂吸色
           =================================================================== */
        <div className="flex flex-col gap-2">
          {hasTarget ? (
            <div className="flex flex-col gap-1.5 rounded-xl border border-rose-200 bg-rose-50/70 px-2.5 py-1.5">
              <div className="flex items-center justify-between gap-1.5">
                <div className="flex min-w-0 items-center gap-1.5">
                  <span
                    className="h-4.5 w-4.5 shrink-0 rounded-full border border-black/15"
                    style={{
                      backgroundColor:
                        selectedTargetTintInfo?.isTintable &&
                        !selectedTargetTintInfo.tintEnabled
                          ? '#E4E4E7'
                          : selectedTargetColor ?? '#E87996',
                    }}
                  />
                  <p className="truncate text-[11px] font-bold text-zinc-900">
                    {pm.paintingTargetPrefix}
                    {selectedTargetLabel}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-1">
                  {renderPathBrushWidthPills()}
                  {selectedDecorActions && onBringDecorToFront && (
                    <button
                      type="button"
                      disabled={selectedDecorActions.isTopLayer}
                      onClick={() =>
                        onBringDecorToFront(selectedDecorActions.instanceId)
                      }
                      aria-label={pm.bringToFrontBtn}
                      title={pm.bringToFrontBtn}
                      className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-md border border-rose-200 bg-white text-zinc-600 transition hover:text-rose-600 disabled:cursor-not-allowed disabled:opacity-35"
                    >
                      <ArrowUpToLine className="h-3 w-3" />
                    </button>
                  )}
                  {selectedDecorActions?.canFlip && onToggleDecorFlipX && (
                    <button
                      type="button"
                      onClick={() =>
                        onToggleDecorFlipX(selectedDecorActions.instanceId)
                      }
                      aria-pressed={selectedDecorActions.flipX}
                      aria-label={
                        selectedDecorActions.isPathBrush
                          ? pm.flipLaceSideBtn
                          : pm.flipHorizontalBtn
                      }
                      title={
                        selectedDecorActions.isPathBrush
                          ? pm.flipLaceSideBtn
                          : pm.flipHorizontalBtn
                      }
                      className={`inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-md border transition ${
                        selectedDecorActions.flipX
                          ? 'border-rose-500 bg-rose-500 text-white'
                          : 'border-rose-200 bg-white text-zinc-600 hover:text-rose-600'
                      }`}
                    >
                      <FlipHorizontal2 className="h-3 w-3" />
                    </button>
                  )}
                  {selectedTargetDualColor && onChangeColorChannel && (
                    <div
                      role="group"
                      aria-label={pm.dualChannelGroupAria}
                      className="inline-flex shrink-0 rounded-lg bg-white/90 p-0.5 ring-1 ring-rose-200"
                    >
                      <button
                        type="button"
                        onClick={() => onChangeColorChannel('primary')}
                        aria-pressed={
                          selectedTargetDualColor.activeChannel === 'primary'
                        }
                        className={`cursor-pointer rounded-md px-1.5 py-0.5 text-[10px] font-bold transition ${
                          selectedTargetDualColor.activeChannel === 'primary'
                            ? 'bg-rose-500 text-white'
                            : 'text-zinc-600'
                        }`}
                      >
                        {selectedTargetDualColor.primaryLabel}
                      </button>
                      <button
                        type="button"
                        onClick={() => onChangeColorChannel('accent')}
                        aria-pressed={
                          selectedTargetDualColor.activeChannel === 'accent'
                        }
                        className={`cursor-pointer rounded-md px-1.5 py-0.5 text-[10px] font-bold transition ${
                          selectedTargetDualColor.activeChannel === 'accent'
                            ? 'bg-rose-500 text-white'
                            : 'text-zinc-600'
                        }`}
                      >
                        {selectedTargetDualColor.accentLabel}
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {renderCustomTextEditor()}

              {selectedTargetTintInfo?.isTintable &&
                selectedTargetTintInfo.tintEnabled && (
                  <div className="flex items-center gap-2 rounded-lg bg-white/90 px-2 py-1 text-[10px]">
                    <span className="shrink-0 font-semibold text-zinc-600">
                      {pm.tintStrengthShort}
                    </span>
                    <input
                      type="range"
                      min={0.2}
                      max={1}
                      step={0.05}
                      value={selectedTargetTintInfo.tintStrength}
                      onChange={(e) =>
                        onChangeTargetTintStrength?.(
                          clampTintStrength(Number.parseFloat(e.target.value))
                        )
                      }
                      aria-label={pm.tintStrengthAria}
                      className="h-1.5 min-w-0 flex-1 cursor-pointer accent-rose-500"
                    />
                    <span className="w-7 shrink-0 text-right font-mono font-bold text-zinc-700">
                      {Math.round(selectedTargetTintInfo.tintStrength * 100)}%
                    </span>
                    <button
                      type="button"
                      onClick={onClearTargetTint}
                      className="inline-flex shrink-0 cursor-pointer items-center gap-0.5 rounded-md border border-zinc-200 bg-zinc-50 px-1.5 py-0.5 font-semibold text-zinc-600"
                    >
                      <RotateCcw className="h-2.5 w-2.5" />
                      {pm.restoreOriginalShort}
                    </button>
                  </div>
                )}
            </div>
          ) : (
            <div className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50/70 px-2.5 py-2 text-[11px] text-amber-900">
              <MousePointerClick className="h-4 w-4 shrink-0 text-amber-600" />
              <span>{pm.noTargetMobileHint}</span>
            </div>
          )}

          <div
            className={`flex flex-col gap-2 transition-opacity ${
              hasTarget ? 'opacity-100' : 'pointer-events-none opacity-45'
            }`}
          >
            {/* 單排 6 款材質列（素色／學院格／棋盤格／水玉／雪紡／自訂），選自訂時展開上傳與縮放 */}
            {selectedTargetPattern && onChangeTargetPattern && (
              <div>
                <div className="grid grid-cols-6 gap-1">
                  {VISIBLE_RIBBON_PATTERNS.map((pat) => {
                    const isActivePat = selectedTargetPattern === pat.id;
                    const locPat = getLocalizedRibbonPattern(pat.id, locale);
                    const previewSvg = buildRibbonPatternPreviewSvg(
                      pat.id,
                      effectivePartHex,
                      'swatch-mc',
                      customTextureCtx
                    );
                    return (
                      <button
                        key={`mc-pat-${pat.id}`}
                        type="button"
                        disabled={!hasTarget}
                        onClick={() => onChangeTargetPattern(pat.id)}
                        aria-pressed={isActivePat}
                        title={`${locPat.name}: ${locPat.description}`}
                        className={`flex cursor-pointer flex-col items-center gap-0.5 rounded-lg border px-0.5 py-1 transition ${
                          isActivePat
                            ? 'border-rose-500 bg-rose-50/80 ring-1 ring-rose-300'
                            : 'border-zinc-200 bg-white'
                        }`}
                      >
                        <span
                          className="h-4.5 w-8 overflow-hidden rounded-xs"
                          aria-hidden="true"
                          dangerouslySetInnerHTML={{ __html: previewSvg }}
                        />
                        <span
                          className={`max-w-full truncate text-[9px] leading-tight font-bold ${
                            isActivePat ? 'text-rose-700' : 'text-zinc-600'
                          }`}
                        >
                          {locPat.shortName}
                        </span>
                      </button>
                    );
                  })}
                </div>
                {renderCustomTextureDrawer(true)}
              </div>
            )}

            {/* 緊湊色點第 1 排：分成「應援配方」(3 色) 與「小卡主色」(3 色) 兩區 */}
            <div className="grid grid-cols-2 divide-x divide-zinc-200/80 rounded-xl border border-zinc-100 bg-zinc-50/50 py-1.5">
              <div className="flex flex-col items-center gap-1 px-2">
                <span className="text-[10px] font-bold text-zinc-500">
                  {pm.groupRecipeColors}
                </span>
                <div className="flex w-full items-center justify-around gap-1">
                  {activeRoles.map((swatch) => {
                    const matName = localizedMaterialName(
                      swatch.hex,
                      swatch.materialColorName
                    );
                    const label = format(pm.applyRecipeColorTitle, {
                      name: matName,
                      hex: swatch.hex,
                    });
                    return (
                      <button
                        key={`mc-oklch-${swatch.role}`}
                        type="button"
                        disabled={!hasTarget}
                        onClick={() => onPaintTargetColor(swatch.hex)}
                        title={label}
                        aria-label={label}
                        className="flex cursor-pointer items-center justify-center rounded-full p-0.5 transition active:scale-95"
                      >
                        <span
                          className="h-7 w-7 rounded-full border-2 border-white shadow-xs ring-1 ring-black/15"
                          style={{ backgroundColor: swatch.hex }}
                        />
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-col items-center gap-1 px-2">
                <span className="text-[10px] font-bold text-zinc-500">
                  {pm.groupCardColors}
                </span>
                <div className="flex w-full items-center justify-around gap-1">
                  {swatches.slice(0, 3).map((swatch, idx) => {
                    const label = format(pm.applyCardColorTitle, {
                      index: idx + 1,
                      hex: swatch.hex,
                    });
                    return (
                      <button
                        key={`mc-ext-${swatch.id}`}
                        type="button"
                        disabled={!hasTarget}
                        onClick={() => onPaintTargetColor(swatch.hex)}
                        title={label}
                        aria-label={label}
                        className="flex cursor-pointer items-center justify-center rounded-full p-0.5 transition active:scale-95"
                      >
                        <span
                          className="h-7 w-7 rounded-full border border-black/15 shadow-inner"
                          style={{ backgroundColor: swatch.hex }}
                        />
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* 緊湊色點第 2 排：常用 6 色 ＋ 自訂吸色鈕（共 7 顆一排） */}
            <div className="grid grid-cols-7 gap-1 border-t border-zinc-100 pt-1.5">
              {CRAFT_COMMON_SWATCHES.map((swatch) => {
                const locCommon = getLocalizedCommonSwatch(swatch.hex, locale);
                return (
                  <button
                    key={`mc-common-${swatch.hex}`}
                    type="button"
                    disabled={!hasTarget}
                    title={format(pm.applyCommonAria, {
                      name: locCommon.name,
                      hex: swatch.hex,
                    })}
                    aria-label={format(pm.applyCommonAria, {
                      name: locCommon.name,
                      hex: swatch.hex,
                    })}
                    onClick={() => onPaintTargetColor(swatch.hex)}
                    className="flex cursor-pointer flex-col items-center gap-0.5 rounded-lg py-0.5 active:scale-95"
                  >
                    <span
                      className="h-6.5 w-6.5 rounded-full border border-black/20 shadow-inner"
                      style={{ background: swatch.sheen }}
                    />
                    <span className="max-w-full truncate text-[9px] font-medium text-zinc-600">
                      {locCommon.shortName}
                    </span>
                  </button>
                );
              })}
              <button
                type="button"
                disabled={!hasTarget}
                onClick={() => setShowMobilePartCustomPicker((prev) => !prev)}
                aria-expanded={showMobilePartCustomPicker}
                title={pm.customPartToggleTitle}
                className="flex cursor-pointer flex-col items-center gap-0.5 rounded-lg py-0.5 active:scale-95"
              >
                <span
                  className={`flex h-6.5 w-6.5 items-center justify-center rounded-full border shadow-inner ${
                    showMobilePartCustomPicker
                      ? 'border-rose-500 bg-rose-50 text-rose-600'
                      : 'border-zinc-300 bg-gradient-to-tr from-rose-200 via-amber-100 to-sky-200 text-zinc-700'
                  }`}
                >
                  <Pipette className="h-3.5 w-3.5" />
                </span>
                <span className="max-w-full truncate text-[9px] font-bold text-zinc-700">
                  {pm.customPartToggleBtn}
                </span>
              </button>
            </div>

            {/* 展開式自訂色盤（左半：選色＋Hex＋套用 ｜ 右半：最近 5 個用過的自訂色） */}
            {showMobilePartCustomPicker && (
              <div className="grid grid-cols-2 items-center gap-2 rounded-xl border border-zinc-200 bg-zinc-50/70 p-1.5">
                <div className="flex min-w-0 items-center gap-1">
                  <label className="relative h-7 w-7 shrink-0 cursor-pointer overflow-hidden rounded-md border border-zinc-300">
                    <input
                      type="color"
                      disabled={!hasTarget}
                      value={effectivePartHex}
                      onChange={handlePartColorPickerChange}
                      onBlur={handlePartColorPickerBlur}
                      aria-label={pm.customPartPickerAria}
                      className="absolute -inset-2 h-11 w-11 cursor-pointer border-0 bg-transparent p-0"
                    />
                  </label>
                  <input
                    type="text"
                    disabled={!hasTarget}
                    value={partHexDraft}
                    onChange={handlePartHexInput}
                    onKeyDown={handlePartHexKeyDown}
                    onBlur={handlePartHexBlur}
                    maxLength={7}
                    spellCheck={false}
                    aria-label={pm.customPartHexAria}
                    placeholder="#E87996"
                    className="h-7 min-w-0 flex-1 rounded-md border border-zinc-200 bg-white px-1.5 font-mono text-[11px] font-semibold uppercase"
                  />
                  <button
                    type="button"
                    disabled={!hasTarget}
                    onClick={handleApplyPartCustomClick}
                    className="h-7 shrink-0 cursor-pointer rounded-md bg-zinc-900 px-2 text-[11px] font-semibold text-white transition hover:bg-zinc-700"
                  >
                    {pm.applyBtn}
                  </button>
                </div>

                <div
                  aria-label={pm.recentCustomAria}
                  className="flex min-w-0 items-center gap-1 border-l border-zinc-200 pl-2"
                >
                  <History
                    className="h-3 w-3 shrink-0 text-zinc-400"
                    aria-hidden="true"
                  />
                  {recentCustomColors.length > 0 ? (
                    <div className="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                      {recentCustomColors.map((hex) => (
                        <button
                          key={`mc-recent-${hex}`}
                          type="button"
                          disabled={!hasTarget}
                          title={format(pm.applyRecentAria, { hex })}
                          aria-label={format(pm.applyRecentAria, { hex })}
                          onClick={() => onSelectRecentCustomColor(hex)}
                          className="h-5.5 w-5.5 shrink-0 cursor-pointer rounded-full border border-black/20 shadow-inner transition hover:scale-110 active:scale-95"
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </div>
                  ) : (
                    <span className="truncate text-[10px] text-zinc-400">
                      {pm.recentCustomEmpty}
                    </span>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      ) : (
        /* ===================================================================
           分頁 2：單件換色（桌機版）
           =================================================================== */
        <div className="flex flex-col gap-3">
          {hasTarget ? (
            <div className="flex flex-col gap-2 rounded-xl border border-rose-200 bg-rose-50/70 px-3 py-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2">
                  <span
                    className="h-6 w-6 shrink-0 rounded-full border border-black/15 shadow-2xs"
                    style={{
                      backgroundColor:
                        selectedTargetTintInfo?.isTintable &&
                        !selectedTargetTintInfo.tintEnabled
                          ? '#E4E4E7'
                          : selectedTargetColor ?? '#E87996',
                    }}
                  />
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-zinc-900">
                      {pm.paintingTargetPrefix}
                      {selectedTargetLabel}
                    </p>
                    <p className="font-mono text-[10px] text-zinc-600">
                      {selectedTargetTintInfo?.isTintable
                        ? selectedTargetTintInfo.tintEnabled
                          ? format(pm.tintStatusActive, {
                              hex: selectedTargetColor ?? '',
                            })
                          : pm.tintStatusOriginal
                        : format(pm.colorStatusNormal, {
                            hex: selectedTargetColor ?? '',
                          })}
                    </p>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  {renderPathBrushWidthPills()}
                  {selectedDecorActions && onBringDecorToFront && (
                    <button
                      type="button"
                      disabled={selectedDecorActions.isTopLayer}
                      onClick={() =>
                        onBringDecorToFront(selectedDecorActions.instanceId)
                      }
                      aria-label={pm.bringToFrontBtn}
                      title={pm.bringToFrontBtn}
                      className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-md border border-rose-200 bg-white text-zinc-600 transition hover:text-rose-600 disabled:cursor-not-allowed disabled:opacity-35"
                    >
                      <ArrowUpToLine className="h-3.5 w-3.5" />
                    </button>
                  )}
                  {selectedDecorActions?.canFlip && onToggleDecorFlipX && (
                    <button
                      type="button"
                      onClick={() =>
                        onToggleDecorFlipX(selectedDecorActions.instanceId)
                      }
                      aria-pressed={selectedDecorActions.flipX}
                      aria-label={
                        selectedDecorActions.isPathBrush
                          ? pm.flipLaceSideBtn
                          : pm.flipHorizontalBtn
                      }
                      title={
                        selectedDecorActions.isPathBrush
                          ? pm.flipLaceSideBtn
                          : pm.flipHorizontalBtn
                      }
                      className={`inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-md border transition ${
                        selectedDecorActions.flipX
                          ? 'border-rose-500 bg-rose-500 text-white'
                          : 'border-rose-200 bg-white text-zinc-600 hover:text-rose-600'
                      }`}
                    >
                      <FlipHorizontal2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {renderCustomTextEditor()}

              {selectedTargetDualColor && onChangeColorChannel && (
                <div
                  role="group"
                  aria-label={pm.dualChannelGroupAria}
                  className="grid grid-cols-2 gap-1 rounded-lg bg-white/80 p-1 ring-1 ring-rose-200/70"
                >
                  <button
                    type="button"
                    onClick={() => onChangeColorChannel('primary')}
                    aria-pressed={selectedTargetDualColor.activeChannel === 'primary'}
                    className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-md px-2 py-1 text-[11px] font-bold transition ${
                      selectedTargetDualColor.activeChannel === 'primary'
                        ? 'bg-rose-500 text-white shadow-2xs'
                        : 'text-zinc-600 hover:bg-rose-50 hover:text-zinc-900'
                    }`}
                  >
                    <span
                      className="h-3 w-3 shrink-0 rounded-full border border-black/20"
                      style={{ backgroundColor: selectedTargetDualColor.primaryHex }}
                    />
                    <span className="truncate">
                      {selectedTargetDualColor.primaryLabel}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeColorChannel('accent')}
                    aria-pressed={selectedTargetDualColor.activeChannel === 'accent'}
                    className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-md px-2 py-1 text-[11px] font-bold transition ${
                      selectedTargetDualColor.activeChannel === 'accent'
                        ? 'bg-rose-500 text-white shadow-2xs'
                        : 'text-zinc-600 hover:bg-rose-50 hover:text-zinc-900'
                    }`}
                  >
                    <span
                      className="h-3 w-3 shrink-0 rounded-full border border-black/20"
                      style={{ backgroundColor: selectedTargetDualColor.accentHex }}
                    />
                    <span className="truncate">
                      {selectedTargetDualColor.accentLabel}
                    </span>
                  </button>
                </div>
              )}

              {selectedTargetTintInfo?.isTintable &&
                selectedTargetTintInfo.tintEnabled && (
                  <div className="flex items-center gap-2 rounded-lg bg-white/90 px-2 py-1 text-[10px]">
                    <span className="shrink-0 font-semibold text-zinc-600">
                      {pm.tintStrengthLabel}
                    </span>
                    <input
                      type="range"
                      min={0.2}
                      max={1}
                      step={0.05}
                      value={selectedTargetTintInfo.tintStrength}
                      onChange={(e) =>
                        onChangeTargetTintStrength?.(
                          clampTintStrength(Number.parseFloat(e.target.value))
                        )
                      }
                      aria-label={pm.tintStrengthAria}
                      className="h-1.5 min-w-0 flex-1 cursor-pointer accent-rose-500"
                    />
                    <span className="w-7 shrink-0 text-right font-mono font-bold text-zinc-700">
                      {Math.round(selectedTargetTintInfo.tintStrength * 100)}%
                    </span>
                    <button
                      type="button"
                      onClick={onClearTargetTint}
                      className="inline-flex shrink-0 cursor-pointer items-center gap-0.5 rounded-md border border-zinc-200 bg-zinc-50 px-1.5 py-0.5 font-semibold text-zinc-600 transition hover:bg-zinc-200 hover:text-zinc-900"
                    >
                      <RotateCcw className="h-2.5 w-2.5" />
                      {pm.restoreOriginalBtn}
                    </button>
                  </div>
                )}
            </div>
          ) : (
            <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50/70 px-3 py-2.5 text-[11px] leading-relaxed text-amber-900">
              <MousePointerClick className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              <span>{pm.noTargetDesktopSub}</span>
            </div>
          )}

          <div
            className={`flex flex-col gap-2.5 transition-opacity ${
              hasTarget ? 'opacity-100' : 'pointer-events-none opacity-45'
            }`}
          >
            {/* 緞帶花色選擇器 */}
            {selectedTargetPattern && onChangeTargetPattern && (
              <div>
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <span
                    title={pm.ribbonPatternHint}
                    className="text-[11px] font-semibold text-zinc-600"
                  >
                    {pm.ribbonPatternTitle}
                    {selectedTargetDualColor
                      ? ` (${
                          selectedTargetDualColor.activeChannel === 'accent'
                            ? selectedTargetDualColor.accentLabel
                            : selectedTargetDualColor.primaryLabel
                        })`
                      : ''}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {VISIBLE_RIBBON_PATTERNS.map((pat) => {
                    const isActivePat = selectedTargetPattern === pat.id;
                    const locPat = getLocalizedRibbonPattern(pat.id, locale);
                    const previewSvg = buildRibbonPatternPreviewSvg(
                      pat.id,
                      effectivePartHex,
                      `swatch-${borderless ? 'm' : 'd'}`,
                      customTextureCtx
                    );
                    return (
                      <button
                        key={`ribbon-pat-${pat.id}`}
                        type="button"
                        disabled={!hasTarget}
                        onClick={() => onChangeTargetPattern(pat.id)}
                        aria-pressed={isActivePat}
                        title={`${locPat.name}: ${locPat.description}`}
                        className={`flex cursor-pointer flex-col items-center gap-1 rounded-xl border p-1.5 text-center transition ${
                          isActivePat
                            ? 'border-rose-500 bg-rose-50/70 ring-1 ring-rose-300'
                            : 'border-zinc-200 bg-white hover:border-zinc-300 hover:bg-zinc-50'
                        }`}
                      >
                        <span
                          className="h-6 w-11 overflow-hidden rounded"
                          aria-hidden="true"
                          dangerouslySetInnerHTML={{ __html: previewSvg }}
                        />
                        <span
                          className={`text-[10px] leading-tight font-bold ${
                            isActivePat ? 'text-rose-700' : 'text-zinc-700'
                          }`}
                        >
                          {locPat.shortName}
                        </span>
                      </button>
                    );
                  })}
                </div>
                {renderCustomTextureDrawer(false)}
              </div>
            )}

            {/* 顏料 1：目前套用配方 3 色 */}
            {activePalette && activePaletteInfo && (
              <div>
                <p className="mb-1.5 text-[11px] font-semibold text-zinc-600">
                  {pm.groupRecipeColors} ({activePaletteInfo.name})
                </p>
                <div className="grid grid-cols-3 gap-1.5">
                  {activeRoles.map((swatch) => {
                    const matName = localizedMaterialName(
                      swatch.hex,
                      swatch.materialColorName
                    );
                    return (
                      <button
                        key={`paint-oklch-${swatch.role}`}
                        type="button"
                        disabled={!hasTarget}
                        onClick={() => onPaintTargetColor(swatch.hex)}
                        title={format(pm.applyRecipeColorTitle, {
                          name: matName,
                          hex: swatch.hex,
                        })}
                        className="flex cursor-pointer flex-col overflow-hidden rounded-xl border border-zinc-200 bg-white text-left transition hover:-translate-y-0.5 hover:border-zinc-400 hover:shadow-2xs active:translate-y-0"
                      >
                        <div
                          className="flex h-7 w-full items-center justify-between px-1.5"
                          style={{
                            backgroundColor: swatch.hex,
                            color: swatch.recommendedTextHex,
                          }}
                        >
                          <span className="font-mono text-[10px] font-bold">
                            {swatch.ratio}%
                          </span>
                          <span className="font-mono text-[9px] opacity-90">
                            {swatch.hex.slice(1)}
                          </span>
                        </div>
                        <span className="truncate px-1.5 py-1 text-[10px] font-medium text-zinc-600">
                          {matName}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* 顏料 2：本機提取 3 主色 */}
            <div>
              <p className="mb-1.5 text-[11px] font-semibold text-zinc-600">
                {pm.groupCardColors}
              </p>
              <div className="grid grid-cols-3 gap-1.5">
                {swatches.map((swatch, idx) => (
                  <button
                    key={`paint-ext-${swatch.id}`}
                    type="button"
                    disabled={!hasTarget}
                    onClick={() => onPaintTargetColor(swatch.hex)}
                    title={format(pm.applyCardColorTitle, {
                      index: idx + 1,
                      hex: swatch.hex,
                    })}
                    className="flex cursor-pointer items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-2 py-1.5 transition hover:-translate-y-0.5 hover:border-zinc-400 hover:shadow-2xs active:translate-y-0"
                  >
                    <span
                      className="h-4 w-4 shrink-0 rounded-full border border-black/15"
                      style={{ backgroundColor: swatch.hex }}
                    />
                    <span className="truncate font-mono text-[10px] font-semibold text-zinc-700">
                      {swatch.hex.slice(1)}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* 顏料 3：常用色（6 色） */}
            <div>
              <div className="mb-1 flex items-center justify-between gap-2">
                <span
                  title={pm.commonColorsHint}
                  className="text-[11px] font-semibold text-zinc-600"
                >
                  {pm.commonColorsTitle}
                </span>
              </div>
              <div className="grid grid-cols-6 gap-1">
                {CRAFT_COMMON_SWATCHES.map((swatch) => {
                  const locCommon = getLocalizedCommonSwatch(swatch.hex, locale);
                  return (
                    <button
                      key={`paint-common-${swatch.hex}`}
                      type="button"
                      disabled={!hasTarget}
                      title={format(pm.applyCommonAria, {
                        name: locCommon.name,
                        hex: swatch.hex,
                      })}
                      aria-label={format(pm.applyCommonAria, {
                        name: locCommon.name,
                        hex: swatch.hex,
                      })}
                      onClick={() => onPaintTargetColor(swatch.hex)}
                      className="group flex cursor-pointer flex-col items-center gap-0.5 rounded-lg py-1 transition hover:bg-zinc-100/80 active:scale-95"
                    >
                      <span
                        className="h-5.5 w-5.5 rounded-full border border-black/20 shadow-inner transition group-hover:scale-110"
                        style={{ background: swatch.sheen }}
                      />
                      <span className="max-w-full truncate text-[9.5px] leading-tight font-medium text-zinc-600">
                        {locCommon.shortName}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 顏料 4：自訂色盤／Hex + 最近 5 個確定套用之自訂色 */}
            <div className="border-t border-zinc-100 pt-2.5">
              <p className="mb-1.5 inline-flex items-center gap-1 text-[11px] font-semibold text-zinc-700">
                <Pipette className="h-3.5 w-3.5 text-zinc-500" />
                {pm.customPartTitle}
              </p>

              <div className="flex items-center gap-1.5">
                <label className="relative h-8 w-9 shrink-0 cursor-pointer overflow-hidden rounded-lg border border-zinc-300 shadow-2xs">
                  <input
                    type="color"
                    disabled={!hasTarget}
                    value={effectivePartHex}
                    onChange={handlePartColorPickerChange}
                    onBlur={handlePartColorPickerBlur}
                    aria-label={pm.customPartPickerAria}
                    className="absolute -inset-2 h-14 w-16 cursor-pointer border-0 bg-transparent p-0"
                  />
                </label>
                <input
                  type="text"
                  disabled={!hasTarget}
                  value={partHexDraft}
                  onChange={handlePartHexInput}
                  onKeyDown={handlePartHexKeyDown}
                  onBlur={handlePartHexBlur}
                  maxLength={7}
                  spellCheck={false}
                  aria-label={pm.customPartHexAria}
                  placeholder="#E87996"
                  className="h-8 min-w-0 flex-1 rounded-lg border border-zinc-200 bg-zinc-50 px-2 font-mono text-xs font-semibold tracking-wider text-zinc-900 uppercase transition focus:border-rose-400 focus:bg-white focus:outline-none"
                />
                <button
                  type="button"
                  disabled={!hasTarget}
                  onClick={handleApplyPartCustomClick}
                  className="h-8 shrink-0 cursor-pointer rounded-lg bg-zinc-900 px-2.5 text-xs font-semibold text-white transition hover:bg-zinc-700 disabled:cursor-not-allowed disabled:bg-zinc-200 disabled:text-zinc-400"
                >
                  {pm.applyBtn}
                </button>
              </div>

              {recentCustomColors.length > 0 && (
                <div className="mt-2">
                  <div className="mb-1 flex items-center justify-between text-[10px] text-zinc-500">
                    <span className="inline-flex items-center gap-1 font-semibold">
                      <History className="h-3 w-3" />
                      {pm.recentCustomTitle}
                    </span>
                    <span className="font-mono text-zinc-400">
                      {recentCustomColors.length}/5
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {recentCustomColors.map((hex) => (
                      <button
                        key={`paint-recent-${hex}`}
                        type="button"
                        disabled={!hasTarget}
                        title={format(pm.applyRecentAria, { hex })}
                        aria-label={format(pm.applyRecentAria, { hex })}
                        onClick={() => onSelectRecentCustomColor(hex)}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-zinc-200 bg-zinc-50/70 py-0.5 pr-1.5 pl-0.5 transition hover:border-zinc-400 hover:bg-white"
                      >
                        <span
                          className="h-3.5 w-3.5 rounded-full border border-black/15"
                          style={{ backgroundColor: hex }}
                        />
                        <span className="font-mono text-[10px] font-semibold text-zinc-700">
                          {hex}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
