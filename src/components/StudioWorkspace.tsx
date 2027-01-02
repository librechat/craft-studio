'use client';

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type MouseEvent as ReactMouseEvent,
} from 'react';
import {
  AlertTriangle,
  BookOpen,
  Check,
  ChevronDown,
  ChevronUp,
  Download,
  Frame,
  HelpCircle,
  History,
  ImagePlus,
  Layers,
  Link2,
  Maximize2,
  Minimize2,
  Palette,
  Redo2,
  RotateCcw,
  Ruler,
  Shapes,
  Share2,
  Shield,
  ShieldCheck,
  Sparkles,
  Undo2,
  X,
} from 'lucide-react';
import { ACCESSORY_REGISTRY } from '@/data/accessories';
import { getCuratedPaletteById } from '@/data/curatedPalettes';
import { createBuiltinOverlayState } from '@/data/overlayPresets';
import {
  addAccessoryAtPoint,
  addAccessoryInstance,
  addCustomAccessoryInstance,
  addPathBrushInstance,
  bringDecorItemToFront,
  clampDecorPosition,
  clampDecorScale,
  createTemplateDesign,
  getNextCyclingInstanceId,
  pushRecentCustomColor,
  recolorDesignPreservingLayout,
  recolorDesignWithPalette,
  toggleDecorFlipX,
  updateDecorCurvePath,
  updateDecorCustomText,
  updatePathBrushScale,
  updateRibbonBorderConfig,
} from '@/data/templates';
import { resolveStaticRoute } from '@/lib/adsense';
import { trackEvent } from '@/lib/analytics';
import {
  computeOverlayLayout,
  computePhotoCoverLayout,
  DEFAULT_OVERLAY_TRANSFORM,
  DEFAULT_PHOTO_TRANSFORM,
  resolveCarrierGeometry,
} from '@/lib/carrierGeometry';
import {
  buildColorPaletteFromHexes,
  generateSupportPaletteList,
} from '@/lib/colorEngine';
import { defaultColorExtractor, extractSwatchesFromUrl } from '@/lib/colorExtractor';
import {
  renderBlueprintPng,
  type ExportBlueprintResult,
} from '@/lib/exportCard';
import {
  DEFAULT_CUSTOM_STICKER_TEXT,
  normalizeCustomTextFont,
} from '@/lib/customTextSticker';
import {
  clampOverlayOpacity,
  clampTintStrength,
  loadLocalImageElement,
  purgeTintCacheForUrl,
  rasterizeTextureTileDataUrl,
} from '@/lib/imageTint';
import { collectTopDesignSwatches } from '@/lib/materialResolver';
import {
  decodeSavedRecipeEntry,
  deleteSavedRecipe,
  loadSavedRecipes,
  saveRecipeToCollection,
  type SavedRecipeEntry,
} from '@/lib/savedRecipes';
import {
  buildCustomAssetMediaKey,
  clearAllLocalCacheIdb,
  computeNextCustomAssetSeq,
  loadWorkspaceFromIdb,
  MEDIA_KEY_FABRIC_TEXTURE,
  MEDIA_KEY_OVERLAY,
  MEDIA_KEY_PHOTOCARD,
  saveCachedMediaBlob,
  saveWorkspaceSnapshotToIdb,
} from '@/lib/localMediaCache';
import {
  buildQuickStripColors,
  createPaintedColorHistoryFromList,
  EMPTY_PAINTED_COLOR_HISTORY,
  recordPaintedColor,
  resolveAutoSelectedBorderSegment,
  resolveSmartAccessoryColors,
  type PaintedColorHistory,
} from '@/lib/quickSwatches';
import {
  buildRecipeShareUrl,
  clearSavedRecipeFromStorage,
  countNonShareableCustomLayers,
  decodeRecipeFromParam,
  extractRecipeParamFromSearch,
  hydrateSharedBuiltinOverlay,
  loadRecipeFromStorage,
  RECIPE_QUERY_PARAM,
  saveRecipeToStorage,
} from '@/lib/recipeShare';
import { DEFAULT_PUBLIC_SITE_URL } from '@/lib/shareHelpers';
import { resolvePublicSiteUrl } from '@/lib/siteOrigin';
import {
  getNearestPathBrushWidthPreset,
  getPathBrushScaleForPreset,
  isPathBrushType,
  type PathBrushWidthPreset,
  type Point2D,
} from '@/lib/pathBrushRenderer';
import {
  borderSegmentSupportsPattern,
  clampCustomTextureScale,
  normalizeRibbonPattern,
} from '@/lib/ribbonPatterns';
import {
  computeStampRotation,
  DEFAULT_STAMP_SIZE_PRESET,
  getStampScaleForPreset,
  type StampSizePreset,
} from '@/lib/stampMode';
import {
  renderB8StencilSheet,
  type StencilColorMode,
  type StencilExportResult,
} from '@/lib/stencilExport';
import type {
  AccessoryTypeId,
  BuiltinOverlayPresetId,
  CanvasBackgroundId,
  CardDesignState,
  CustomAccessoryAsset,
  CustomFabricTextureState,
  CustomOverlayState,
  CustomTextFontId,
  DecorColorChannel,
  InnerLayerControlMode,
  PathBrushTypeId,
  PhotoTransform,
  RibbonBorderConfig,
  RibbonPatternId,
  ScatterStampTypeId,
  SelectedTarget,
  TemplateStyleId,
} from '@/types/canvas';
import type {
  ColorExtractor,
  ColorPalette,
  ExtractedSwatch,
  PaletteStyleId,
} from '@/types/color';
import {
  getLocalizedAccessory,
  getLocalizedBorderSegmentLabel,
  getLocalizedCarrierName,
  getLocalizedDecorItemLabel,
  getLocalizedOverlayPreset,
} from '@/i18n';
import { LanguageSwitcher, useI18n } from '@/i18n/I18nProvider';
import { useUndoHistory } from '@/hooks/useUndoHistory';
import { DEFAULT_HISTORY_LIMIT } from '@/lib/historyStack';
import { AdSenseSlot } from './AdSenseSlot';
import { B8Stage } from './B8Stage';
import { ExportShareModal } from './ExportShareModal';
import { LayerInspector } from './LayerInspector';
import { MobileQuickSwatchBar } from './MobileQuickSwatchBar';
import { OverlayPanel } from './OverlayPanel';
import { StencilExportModal } from './StencilExportModal';
import { StudioInfoModal, type StudioInfoModalMode } from './StudioInfoModal';
import { SwatchPanel, type ColorPanelTab } from './SwatchPanel';

type MobileToolTab = 'border' | 'accessories' | 'palette' | 'overlay';
type MobileDrawerHeight = 'collapsed' | 'standard' | 'tall';

const DEMO_CARD_URL = `${process.env.NEXT_PUBLIC_BASE_PATH ?? ''}/demo-card.svg`;

interface CardSourceState {
  url: string;
  source: 'demo' | 'file';
  fileName?: string;
}

/**
 * 可納入復原／反復原（Undo / Redo，上限 10 步）之原子工作區狀態快照。
 * 日後於 CardDesignState 新增欄位（如 M8.7 三層邊框與花色）將自動受歷史紀錄保護，無需額外接線。
 */
interface WorkspaceSnapshot {
  design: CardDesignState;
  supportSeedHex: string;
  supportSeedSource: 'extracted' | 'custom';
  activePaletteStyleId: PaletteStyleId;
  activeCuratedPaletteId: string | null;
  customRecipeHexes: [string, string, string] | null;
  isCustomRecipeActive: boolean;
  photoTransform: PhotoTransform;
  customAssets: Record<string, CustomAccessoryAsset>;
  customOverlay: CustomOverlayState | null;
  customFabricTexture: CustomFabricTextureState | null;
}

function createDefaultWorkspaceSnapshot(
  seedHex: string = '#E87996'
): WorkspaceSnapshot {
  const initialPalettes = generateSupportPaletteList(seedHex);
  return {
    design: recolorDesignWithPalette(
      createTemplateDesign('ribbon_ita'),
      initialPalettes[0]
    ),
    supportSeedHex: seedHex,
    supportSeedSource: 'extracted',
    activePaletteStyleId: 'idol_stage',
    activeCuratedPaletteId: null,
    customRecipeHexes: null,
    isCustomRecipeActive: false,
    photoTransform: DEFAULT_PHOTO_TRANSFORM,
    customAssets: {},
    customOverlay: null,
    customFabricTexture: null,
  };
}

interface StudioWorkspaceProps {
  /** 可注入自訂取色模組（解耦設計，便於後續演算法替換） */
  colorExtractor?: ColorExtractor;
}

export function StudioWorkspace({
  colorExtractor = defaultColorExtractor,
}: StudioWorkspaceProps) {
  const { locale, messages, format } = useI18n();

  useEffect(() => {
    document.title = messages.meta.pageTitle;
  }, [messages.meta.pageTitle]);

  const [cardSource, setCardSource] = useState<CardSourceState>({
    url: DEMO_CARD_URL,
    source: 'demo',
  });
  const [photoNaturalSize, setPhotoNaturalSize] = useState<{
    width: number;
    height: number;
  }>({ width: 690, height: 980 });
  const [extractNonce, setExtractNonce] = useState<number>(0);
  const [isPhotoCropDirty, setIsPhotoCropDirty] = useState<boolean>(false);

  const [swatches, setSwatches] = useState<ExtractedSwatch[]>([]);
  const [recentCustomColors, setRecentCustomColors] = useState<string[]>([]);
  const [paintedColorHistory, setPaintedColorHistory] =
    useState<PaintedColorHistory>(EMPTY_PAINTED_COLOR_HISTORY);
  // CP7：畫布背景切換（直接同步至 PNG 設計圖匯出底色，獨立偏好狀態不干擾 Undo）
  const [canvasBg, setCanvasBg] = useState<CanvasBackgroundId>('craft_mat');
  // CP4：本機「我的配方收藏」（最多 5 組命名草稿，獨立儲存不隨恢復預設刪除）
  const [savedRecipes, setSavedRecipes] = useState<SavedRecipeEntry[]>([]);

  // 右側面板分頁（全域整卡配方 vs. 單件換色）與手機／窄版 4 格三段高度抽屜狀態（收合 0% / 標準 35% / 加高 62%）
  const [colorPanelTab, setColorPanelTab] =
    useState<ColorPanelTab>('global_recipe');
  const [mobileToolTab, setMobileToolTab] = useState<MobileToolTab>('border');
  const [mobileDrawerHeight, setMobileDrawerHeight] =
    useState<MobileDrawerHeight>('standard');
  const isMobileToolsCollapsed = mobileDrawerHeight === 'collapsed';
  const snapMobileDrawerFromTall = () => {
    setMobileDrawerHeight((prev) => (prev === 'tall' ? 'standard' : prev));
  };
  const [activeInfoModal, setActiveInfoModal] =
    useState<StudioInfoModalMode | null>(null);
  const [exportMenuOpen, setExportMenuOpen] = useState<boolean>(false);
  const headerPhotoInputRef = useRef<HTMLInputElement | null>(null);
  const exportMenuRef = useRef<HTMLDivElement | null>(null);

  const [isExtracting, setIsExtracting] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [resetConfirmOpen, setResetConfirmOpen] = useState<boolean>(false);

  // Milestone 4：PNG 施工圖匯出與社群分享彈窗狀態
  const [exportModalOpen, setExportModalOpen] = useState<boolean>(false);
  const [exportModalFocus, setExportModalFocus] = useState<'export' | 'share'>('export');
  const [isRenderingPng, setIsRenderingPng] = useState<boolean>(false);
  const [exportError, setExportError] = useState<string | null>(null);
  const [exportResult, setExportResult] = useState<ExportBlueprintResult | null>(null);

  // Milestone 5：1:1 實體尺寸 B8 描圖輔助底紙彈窗狀態（左右並排：左對照施工圖＋右描圖底紙）
  const [stencilModalOpen, setStencilModalOpen] = useState<boolean>(false);
  const [stencilColorMode, setStencilColorMode] =
    useState<StencilColorMode>('color_faint');
  const [stencilIncludePhoto, setStencilIncludePhoto] = useState<boolean>(true);
  const [isRenderingStencil, setIsRenderingStencil] = useState<boolean>(false);
  const [stencilError, setStencilError] = useState<string | null>(null);
  const [stencilResult, setStencilResult] = useState<StencilExportResult | null>(null);

  // Milestone 8.6：以單一有限步數歷史 Hook（上限 10 步）統一管理可編輯工作區狀態與 Undo / Redo 快捷鍵
  const {
    state: workspace,
    canUndo,
    canRedo,
    undoCount,
    redoCount,
    commit: commitWorkspace,
    replacePresent: replaceWorkspace,
    reset: resetWorkspace,
    undo: undoWorkspace,
    redo: redoWorkspace,
  } = useUndoHistory<WorkspaceSnapshot>(createDefaultWorkspaceSnapshot, {
    limit: DEFAULT_HISTORY_LIMIT,
    shortcutsEnabled:
      !exportModalOpen &&
      !stencilModalOpen &&
      !resetConfirmOpen &&
      activeInfoModal === null,
  });

  const {
    design,
    supportSeedHex,
    supportSeedSource,
    activePaletteStyleId,
    activeCuratedPaletteId,
    customRecipeHexes,
    isCustomRecipeActive,
    photoTransform,
    customAssets,
    customOverlay,
    customFabricTexture,
  } = workspace;

  const [selectedTarget, setSelectedTarget] = useState<SelectedTarget>(null);
  const [selectedColorChannel, setSelectedColorChannel] =
    useState<DecorColorChannel>('primary');
  const [activeBrushType, setActiveBrushType] =
    useState<PathBrushTypeId | null>(null);
  const [brushWidthPreset, setBrushWidthPreset] =
    useState<PathBrushWidthPreset>('medium');
  const [activeStampType, setActiveStampType] =
    useState<ScatterStampTypeId | null>(null);
  const [stampSizePreset, setStampSizePreset] = useState<StampSizePreset>(
    DEFAULT_STAMP_SIZE_PRESET
  );
  const [stampRandomAngle, setStampRandomAngle] = useState<boolean>(true);

  // Milestone 6：自定義配件、全版透明片與自訂布套紋理 ObjectURL 生命週期（保留至卸載或「恢復預設」再釋放，確保 Undo/Redo 絕不破圖）
  const [innerControlMode, setInnerControlMode] =
    useState<InnerLayerControlMode>('photo');
  const customAssetSeqRef = useRef<number>(1);
  const customAssetUrlsRef = useRef<Set<string>>(new Set());
  const retainedOverlayUrlsRef = useRef<Set<string>>(new Set());
  const retainedFabricUrlsRef = useRef<Set<string>>(new Set());

  // Milestone 7：URL 配方分享與本機 localStorage 自動暫存狀態
  const [shareBaseUrl, setShareBaseUrl] = useState<string>(DEFAULT_PUBLIC_SITE_URL);
  const [publicSiteUrl, setPublicSiteUrl] = useState<string>(DEFAULT_PUBLIC_SITE_URL);
  const [isRecipeHydrated, setIsRecipeHydrated] = useState<boolean>(false);
  const [copiedFooterLink, setCopiedFooterLink] = useState<boolean>(false);
  const [footerLinkNote, setFooterLinkNote] = useState<string | null>(null);
  const [recipeBanner, setRecipeBanner] = useState<
    | { kind: 'shared' }
    | { kind: 'autosaved'; hasMedia: boolean }
    | { kind: 'invalid_url' }
    | null
  >(null);

  // 即時由 OKLCH 引擎計算 5 套 60:30:10 應援配色方案；支援「自訂配方」與「Color Hunt 靈感庫」覆蓋
  const palettes = useMemo(
    () => generateSupportPaletteList(supportSeedHex),
    [supportSeedHex]
  );
  const activePalette = useMemo(() => {
    if (isCustomRecipeActive && customRecipeHexes) {
      return buildColorPaletteFromHexes({
        isCustomRecipe: true,
        styleId: activePaletteStyleId,
        name: messages.palette.customRecipeName,
        tagline: messages.palette.customRecipeTagline,
        primaryHex: customRecipeHexes[0],
        secondaryHex: customRecipeHexes[1],
        accentHex: customRecipeHexes[2],
        inputHex: customRecipeHexes[0],
      });
    }
    if (activeCuratedPaletteId) {
      const curated = getCuratedPaletteById(activeCuratedPaletteId, supportSeedHex);
      if (curated) return curated;
    }
    return palettes.find((p) => p.styleId === activePaletteStyleId) ?? palettes[0];
  }, [
    activeCuratedPaletteId,
    activePaletteStyleId,
    customRecipeHexes,
    isCustomRecipeActive,
    messages.palette.customRecipeName,
    messages.palette.customRecipeTagline,
    palettes,
    supportSeedHex,
  ]);

  const objectUrlRef = useRef<string | null>(null);
  const pendingAppliedCustomHexRef = useRef<string | null>(null);
  const hasSeededInitialDesignRef = useRef<boolean>(false);
  const restoredInitialRecipeRef = useRef<boolean>(false);
  const restoredPhotoUrlRef = useRef<string | null>(null);
  const photoTransformRef = useRef<PhotoTransform>(DEFAULT_PHOTO_TRANSFORM);
  photoTransformRef.current = photoTransform;
  const designRef = useRef<CardDesignState>(design);
  designRef.current = design;
  const activeCarrier = useMemo(
    () => resolveCarrierGeometry(design.carrierId),
    [design.carrierId]
  );

  // Milestone 7：首次於瀏覽器掛載時，依優先序還原「1. 網址分享配方 (?r=...)」→「2. 本機 IndexedDB 完整快取（含上傳圖片／素材檔）」→「3. localStorage 輕量備援」
  useEffect(() => {
    if (typeof window === 'undefined') return;
    let cancelled = false;

    const cleanOriginPath = `${window.location.origin}${window.location.pathname}`;
    setShareBaseUrl(cleanOriginPath);
    setPublicSiteUrl(resolvePublicSiteUrl());
    setSavedRecipes(loadSavedRecipes());
    try {
      const storedBg = window.localStorage.getItem('mirudeck:canvas-bg:v1');
      if (
        storedBg === 'craft_mat' ||
        storedBg === 'navy_velvet' ||
        storedBg === 'forest_velvet' ||
        storedBg === 'pure_white'
      ) {
        setCanvasBg(storedBg);
      } else if (storedBg === 'dark_velvet') {
        setCanvasBg('navy_velvet');
      }
    } catch {
      // ignore storage restriction
    }

    const rawParam = extractRecipeParamFromSearch(window.location.search);
    if (rawParam) {
      const decoded = decodeRecipeFromParam(rawParam);
      if (decoded.ok) {
        restoredInitialRecipeRef.current = true;
        hasSeededInitialDesignRef.current = true;
        const restoredBuiltinOverlay = hydrateSharedBuiltinOverlay(
          decoded.recipe.builtinOverlay
        );
        resetWorkspace({
          ...createDefaultWorkspaceSnapshot(decoded.recipe.supportSeedHex),
          design: decoded.recipe.design,
          supportSeedHex: decoded.recipe.supportSeedHex,
          supportSeedSource: decoded.recipe.supportSeedSource,
          activePaletteStyleId: decoded.recipe.activePaletteStyleId,
          customOverlay: restoredBuiltinOverlay ?? null,
        });
        setRecipeBanner({ kind: 'shared' });
      } else {
        setRecipeBanner({ kind: 'invalid_url' });
        try {
          const url = new URL(window.location.href);
          url.searchParams.delete(RECIPE_QUERY_PARAM);
          window.history.replaceState({}, '', url.toString());
        } catch {
          // ignore history API restriction
        }
      }
      setIsRecipeHydrated(true);
      return;
    }

    const hydrateLocalCache = async () => {
      const restored = await loadWorkspaceFromIdb();
      if (cancelled) return;

      if (restored) {
        restoredInitialRecipeRef.current = true;
        hasSeededInitialDesignRef.current = true;

        const restoredPhotoTransform = restored.photo
          ? restored.photo.transform
          : restored.photoTransform;
        photoTransformRef.current = restoredPhotoTransform;

        if (restored.photo) {
          const photoUrl = URL.createObjectURL(restored.photo.blob);
          if (objectUrlRef.current) {
            URL.revokeObjectURL(objectUrlRef.current);
          }
          objectUrlRef.current = photoUrl;
          restoredPhotoUrlRef.current = photoUrl;
          setCardSource({
            url: photoUrl,
            source: 'file',
            fileName: restored.photo.fileName,
          });
        }

        const restoredMap: Record<string, CustomAccessoryAsset> = {};
        if (restored.customAssets.length > 0) {
          for (const asset of restored.customAssets) {
            const url = URL.createObjectURL(asset.blob);
            customAssetUrlsRef.current.add(url);
            restoredMap[asset.assetId] = {
              assetId: asset.assetId,
              name: asset.name,
              objectUrl: url,
              naturalWidth: asset.naturalWidth,
              naturalHeight: asset.naturalHeight,
              aspectRatio: asset.aspectRatio,
            };
          }
          customAssetSeqRef.current = Math.max(
            customAssetSeqRef.current,
            computeNextCustomAssetSeq(Object.keys(restoredMap))
          );
        }

        let restoredOverlay: CustomOverlayState | null = null;
        if (restored.customOverlay) {
          if (restored.customOverlay.presetId) {
            restoredOverlay = createBuiltinOverlayState(
              restored.customOverlay.presetId,
              {
                opacity: restored.customOverlay.opacity,
                tintColor: restored.customOverlay.tintColor,
                tintStrength: restored.customOverlay.tintStrength,
                transform: restored.customOverlay.transform,
              }
            );
          } else if (restored.customOverlay.blob) {
            const overlayUrl = URL.createObjectURL(restored.customOverlay.blob);
            retainedOverlayUrlsRef.current.add(overlayUrl);
            restoredOverlay = {
              objectUrl: overlayUrl,
              fileName: restored.customOverlay.fileName,
              naturalWidth: restored.customOverlay.naturalWidth,
              naturalHeight: restored.customOverlay.naturalHeight,
              opacity: restored.customOverlay.opacity,
              tintColor: restored.customOverlay.tintColor,
              tintStrength: restored.customOverlay.tintStrength,
              transform: restored.customOverlay.transform,
            };
          }
        }

        let restoredFabricTexture: CustomFabricTextureState | null = null;
        if (restored.customFabricTexture) {
          const fabricUrl = URL.createObjectURL(restored.customFabricTexture.blob);
          retainedFabricUrlsRef.current.add(fabricUrl);
          const restoredTexImg = await loadLocalImageElement(fabricUrl).catch(
            () => null
          );
          if (cancelled) return;
          restoredFabricTexture = {
            objectUrl: fabricUrl,
            dataUrl: restoredTexImg
              ? rasterizeTextureTileDataUrl(restoredTexImg, 256)
              : undefined,
            fileName: restored.customFabricTexture.fileName,
            naturalWidth: restored.customFabricTexture.naturalWidth,
            naturalHeight: restored.customFabricTexture.naturalHeight,
            tileScale: restored.customFabricTexture.tileScale,
          };
        }

        resetWorkspace({
          design: restored.design,
          supportSeedHex: restored.supportSeedHex,
          supportSeedSource: restored.supportSeedSource,
          activePaletteStyleId: restored.activePaletteStyleId,
          activeCuratedPaletteId: restored.activeCuratedPaletteId,
          customRecipeHexes: restored.customRecipeHexes,
          isCustomRecipeActive: restored.isCustomRecipeActive,
          photoTransform: restoredPhotoTransform,
          customAssets: restoredMap,
          customOverlay: restoredOverlay,
          customFabricTexture: restoredFabricTexture,
        });
        setCanvasBg(restored.canvasBg);
        if (restored.recentCustomColors.length > 0) {
          setRecentCustomColors(restored.recentCustomColors);
          setPaintedColorHistory(
            createPaintedColorHistoryFromList(restored.recentCustomColors)
          );
        }
        setRecipeBanner({
          kind: 'autosaved',
          hasMedia: restored.hasAnyRestoredMedia,
        });
        setIsRecipeHydrated(true);
        return;
      }

      // IndexedDB 無資料或受私密模式限制時，改由 localStorage 還原輕量配方
      const saved = loadRecipeFromStorage();
      if (saved) {
        restoredInitialRecipeRef.current = true;
        hasSeededInitialDesignRef.current = true;
        const restoredBuiltinOverlay = hydrateSharedBuiltinOverlay(
          saved.builtinOverlay
        );
        resetWorkspace({
          ...createDefaultWorkspaceSnapshot(saved.supportSeedHex),
          design: saved.design,
          supportSeedHex: saved.supportSeedHex,
          supportSeedSource: saved.supportSeedSource,
          activePaletteStyleId: saved.activePaletteStyleId,
          customOverlay: restoredBuiltinOverlay ?? null,
        });
        if (saved.recentCustomColors && saved.recentCustomColors.length > 0) {
          setRecentCustomColors(saved.recentCustomColors);
          setPaintedColorHistory(
            createPaintedColorHistoryFromList(saved.recentCustomColors)
          );
        }
        setRecipeBanner({
          kind: 'autosaved',
          hasMedia: false,
        });
      }

      setIsRecipeHydrated(true);
    };

    void hydrateLocalCache();
    return () => {
      cancelled = true;
    };
  }, [resetWorkspace]);

  // Milestone 7：防抖動自動暫存工作區狀態至本機 IndexedDB（含所有自定義配件排版與對位參數）＋ localStorage 備援
  useEffect(() => {
    if (!isRecipeHydrated) return;
    const timer = window.setTimeout(() => {
      saveRecipeToStorage({
        design,
        supportSeedHex,
        supportSeedSource,
        activePaletteStyleId,
        builtinOverlay: customOverlay?.presetId
          ? {
              presetId: customOverlay.presetId,
              opacity: customOverlay.opacity,
              tintColor: customOverlay.tintColor,
              tintStrength: customOverlay.tintStrength,
            }
          : null,
        recentCustomColors,
      });

      void saveWorkspaceSnapshotToIdb({
        version: 1,
        savedAt: Date.now(),
        design,
        supportSeedHex,
        supportSeedSource,
        activePaletteStyleId,
        activeCuratedPaletteId,
        customRecipeHexes,
        isCustomRecipeActive,
        canvasBg,
        recentCustomColors,
        photoMeta: {
          hasUploadedPhoto: cardSource.source === 'file',
          fileName: cardSource.fileName,
          transform: photoTransform,
        },
        customAssetsMeta: Object.values(customAssets).map((asset) => ({
          assetId: asset.assetId,
          name: asset.name,
          naturalWidth: asset.naturalWidth,
          naturalHeight: asset.naturalHeight,
          aspectRatio: asset.aspectRatio,
        })),
        customOverlayMeta: customOverlay
          ? {
              presetId: customOverlay.presetId,
              fileName: customOverlay.fileName,
              naturalWidth: customOverlay.naturalWidth,
              naturalHeight: customOverlay.naturalHeight,
              opacity: customOverlay.opacity,
              tintColor: customOverlay.tintColor,
              tintStrength: customOverlay.tintStrength,
              transform: customOverlay.transform,
            }
          : null,
        customFabricTextureMeta: customFabricTexture
          ? {
              fileName: customFabricTexture.fileName,
              naturalWidth: customFabricTexture.naturalWidth,
              naturalHeight: customFabricTexture.naturalHeight,
              tileScale: customFabricTexture.tileScale,
            }
          : null,
      });
    }, 260);
    return () => window.clearTimeout(timer);
  }, [
    activeCuratedPaletteId,
    activePaletteStyleId,
    canvasBg,
    cardSource.fileName,
    cardSource.source,
    customAssets,
    customFabricTexture,
    customOverlay,
    customRecipeHexes,
    design,
    isCustomRecipeActive,
    isRecipeHydrated,
    photoTransform,
    recentCustomColors,
    supportSeedHex,
    supportSeedSource,
  ]);

  useEffect(() => {
    const assetUrls = customAssetUrlsRef.current;
    const overlayUrls = retainedOverlayUrlsRef.current;
    const fabricUrls = retainedFabricUrlsRef.current;
    return () => {
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
        objectUrlRef.current = null;
      }
      for (const url of overlayUrls) {
        purgeTintCacheForUrl(url);
        URL.revokeObjectURL(url);
      }
      overlayUrls.clear();
      for (const url of fabricUrls) {
        URL.revokeObjectURL(url);
      }
      fabricUrls.clear();
      for (const url of assetUrls) {
        purgeTintCacheForUrl(url);
        URL.revokeObjectURL(url);
      }
      assetUrls.clear();
    };
  }, []);

  // 當復原／反復原或外部重置導致目前選取的配件／邊框／透明片不再存在時，自動清理過期選取框
  useEffect(() => {
    if (!customOverlay && innerControlMode === 'overlay') {
      setInnerControlMode('photo');
    }
    if (!selectedTarget) return;
    if (selectedTarget.kind === 'decor_item') {
      const exists = design.decorItems.some(
        (item) => item.instanceId === selectedTarget.instanceId
      );
      if (!exists) {
        setSelectedTarget(null);
      }
    } else if (selectedTarget.kind === 'border_segment') {
      const exists = design.borderSegments.some(
        (seg) => seg.id === selectedTarget.segmentId
      );
      if (!exists) {
        setSelectedTarget(null);
      }
    } else if (selectedTarget.kind === 'custom_overlay' && !customOverlay) {
      setSelectedTarget(null);
    }
  }, [
    customOverlay,
    design.borderSegments,
    design.decorItems,
    innerControlMode,
    selectedTarget,
  ]);

  // 當切換小卡圖片或使用者手動點擊「重新抓色」時，依目前可視 69:98 裁切範圍提取 3 主色票
  useEffect(() => {
    if (!isRecipeHydrated) return;
    let cancelled = false;
    setIsExtracting(true);
    setErrorMessage(null);

    extractSwatchesFromUrl(
      cardSource.url,
      colorExtractor,
      3,
      photoTransformRef.current,
      resolveCarrierGeometry(designRef.current.carrierId)
    )
      .then((extracted) => {
        if (cancelled) return;
        setSwatches(extracted);
        setIsPhotoCropDirty(false);
        // 若首次載入已從 URL 分享連結或本機快取還原配方／圖片，僅填入小卡提取色票，不覆蓋已還原的基準色與設計
        const isRestoredInitialExtract =
          restoredInitialRecipeRef.current &&
          extractNonce === 0 &&
          (cardSource.source === 'demo' ||
            cardSource.url === restoredPhotoUrlRef.current);
        if (extracted.length > 0 && !isRestoredInitialExtract) {
          const topHex = extracted[0].hex;
          if (!hasSeededInitialDesignRef.current) {
            hasSeededInitialDesignRef.current = true;
            const seededPalettes = generateSupportPaletteList(topHex);
            replaceWorkspace((prev) => ({
              ...prev,
              supportSeedHex: topHex,
              supportSeedSource: 'extracted',
              design: recolorDesignWithPalette(prev.design, seededPalettes[0]),
            }));
          } else {
            replaceWorkspace((prev) => ({
              ...prev,
              supportSeedHex: topHex,
              supportSeedSource: 'extracted',
            }));
          }
        }
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setErrorMessage(
          err instanceof Error ? err.message : messages.errors.extractFailed
        );
      })
      .finally(() => {
        if (!cancelled) {
          setIsExtracting(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [
    cardSource.source,
    cardSource.url,
    colorExtractor,
    extractNonce,
    isRecipeHydrated,
    replaceWorkspace,
  ]);

  // 實際接受右側「單件換色」的對象：若未選中任何配件／邊框且正處於「控制透明片」模式，直接指向全版透明片
  const effectiveTarget: SelectedTarget = useMemo(
    () =>
      selectedTarget ??
      (customOverlay && innerControlMode === 'overlay'
        ? { kind: 'custom_overlay' }
        : null),
    [customOverlay, innerControlMode, selectedTarget]
  );

  const selectedTargetInfo = useMemo(() => {
    if (!effectiveTarget) {
      return {
        label: null,
        color: null,
        decorActions: undefined,
        dualColor: undefined,
        ribbonPattern: undefined,
        tintInfo: undefined,
        textInfo: undefined,
      };
    }
    if (effectiveTarget.kind === 'custom_overlay') {
      const overlayName = customOverlay
        ? customOverlay.presetId
          ? getLocalizedOverlayPreset(customOverlay.presetId, locale).name
          : customOverlay.fileName
        : null;
      return {
        label: overlayName
          ? `${messages.overlay.sectionTitle}（${overlayName}）`
          : null,
        color: customOverlay?.tintColor ?? null,
        decorActions: undefined,
        dualColor: undefined,
        ribbonPattern: undefined,
        tintInfo: customOverlay
          ? {
              isTintable: true,
              tintEnabled: Boolean(customOverlay.tintColor),
              tintStrength: customOverlay.tintStrength,
            }
          : undefined,
        textInfo: undefined,
      };
    }
    if (effectiveTarget.kind === 'border_segment') {
      const seg = design.borderSegments.find(
        (s) => s.id === effectiveTarget.segmentId
      );
      const supportsPattern =
        seg && design.templateId === 'ribbon_ita'
          ? borderSegmentSupportsPattern(seg.id, design.ribbonBorderConfig)
          : false;
      return {
        label: seg
          ? getLocalizedBorderSegmentLabel(
              seg.id,
              locale,
              design.ribbonBorderConfig
            )
          : null,
        color: seg?.color ?? null,
        decorActions: undefined,
        dualColor: undefined,
        ribbonPattern: supportsPattern
          ? normalizeRibbonPattern(seg?.pattern)
          : undefined,
        tintInfo: undefined,
        textInfo: undefined,
      };
    }
    const itemIndex = design.decorItems.findIndex(
      (i) => i.instanceId === effectiveTarget.instanceId
    );
    const item = itemIndex >= 0 ? design.decorItems[itemIndex] : undefined;
    const isCustom = item?.typeId === 'custom_image';
    const isCustomText = item?.typeId === 'sticker_custom_text';
    const def = item ? ACCESSORY_REGISTRY[item.typeId] : undefined;
    const localizedAcc = item
      ? getLocalizedAccessory(item.typeId, locale)
      : undefined;
    const dualSpec = def?.dualColor;
    const activeChannel: DecorColorChannel = dualSpec ? selectedColorChannel : 'primary';
    const accentHex =
      item?.accentColor ?? dualSpec?.defaultAccentColor ?? '#FFFFFF';
    const activeColor = item
      ? activeChannel === 'accent'
        ? accentHex
        : item.color
      : null;
    const ribbonPattern: RibbonPatternId | undefined =
      item && def?.supportsRibbonPattern
        ? normalizeRibbonPattern(
            activeChannel === 'accent' ? item.accentPattern : item.pattern
          )
        : undefined;

    return {
      label: item ? getLocalizedDecorItemLabel(item, locale) : null,
      color: activeColor,
      decorActions: item
        ? {
            instanceId: item.instanceId,
            isTopLayer: itemIndex === design.decorItems.length - 1,
            canFlip: !def?.disableFlip,
            flipX: Boolean(item.flipX) && !def?.disableFlip,
            isPathBrush: isPathBrushType(item.typeId),
            brushTypeId: isPathBrushType(item.typeId) ? item.typeId : undefined,
            brushScale: isPathBrushType(item.typeId) ? item.scale : undefined,
          }
        : undefined,
      dualColor:
        item && dualSpec
          ? {
              primaryLabel:
                localizedAcc?.dualColor?.primary ?? dualSpec.primaryLabel,
              accentLabel:
                localizedAcc?.dualColor?.accent ?? dualSpec.accentLabel,
              primaryHex: item.color,
              accentHex,
              activeChannel,
            }
          : undefined,
      ribbonPattern,
      tintInfo:
        isCustom && item
          ? {
              isTintable: true,
              tintEnabled: Boolean(item.tintEnabled),
              tintStrength: item.tintStrength ?? 0.8,
            }
          : undefined,
      textInfo:
        isCustomText && item
          ? {
              text: item.customText ?? DEFAULT_CUSTOM_STICKER_TEXT,
              fontStyle: normalizeCustomTextFont(item.textFontStyle),
            }
          : undefined,
    };
  }, [
    customOverlay,
    design.borderSegments,
    design.decorItems,
    design.ribbonBorderConfig,
    design.templateId,
    effectiveTarget,
    locale,
    messages.overlay.sectionTitle,
    selectedColorChannel,
  ]);

  const flushPendingCustomColor = () => {
    const pending = pendingAppliedCustomHexRef.current;
    if (!pending) return;
    pendingAppliedCustomHexRef.current = null;
    setRecentCustomColors((prev) => pushRecentCustomColor(prev, pending, 5));
    setPaintedColorHistory((prev) => recordPaintedColor(prev, pending));
  };

  const applyColorToSelectedTarget = (
    hex: string,
    coalesceKey?: string | null
  ): boolean => {
    const upper = hex.toUpperCase();
    if (!effectiveTarget) return false;

    if (effectiveTarget.kind === 'custom_overlay') {
      commitWorkspace(
        (prev) => ({
          ...prev,
          customOverlay: prev.customOverlay
            ? { ...prev.customOverlay, tintColor: upper }
            : prev.customOverlay,
        }),
        { coalesceKey: coalesceKey ?? null }
      );
      return true;
    }

    if (effectiveTarget.kind === 'border_segment') {
      commitWorkspace(
        (prev) => ({
          ...prev,
          design: {
            ...prev.design,
            borderSegments: prev.design.borderSegments.map((seg) =>
              seg.id === effectiveTarget.segmentId ? { ...seg, color: upper } : seg
            ),
          },
        }),
        { coalesceKey: coalesceKey ?? null }
      );
      return true;
    }

    commitWorkspace(
      (prev) => ({
        ...prev,
        design: {
          ...prev.design,
          decorItems: prev.design.decorItems.map((item) => {
            if (item.instanceId !== effectiveTarget.instanceId) return item;
            if (item.typeId === 'custom_image') {
              return { ...item, color: upper, tintEnabled: true };
            }
            const hasDual = Boolean(ACCESSORY_REGISTRY[item.typeId]?.dualColor);
            if (hasDual && selectedColorChannel === 'accent') {
              return { ...item, accentColor: upper };
            }
            return { ...item, color: upper };
          }),
        },
      }),
      { coalesceKey: coalesceKey ?? null }
    );
    return true;
  };

  /** 關閉目前選取之自定義配件／全版透明片的偏色濾鏡（恢復原圖色彩） */
  const handleClearTargetTint = () => {
    pendingAppliedCustomHexRef.current = null;
    if (!effectiveTarget) return;

    if (effectiveTarget.kind === 'custom_overlay') {
      commitWorkspace((prev) => ({
        ...prev,
        customOverlay: prev.customOverlay
          ? { ...prev.customOverlay, tintColor: null }
          : prev.customOverlay,
      }));
      return;
    }

    if (effectiveTarget.kind === 'decor_item') {
      commitWorkspace((prev) => ({
        ...prev,
        design: {
          ...prev.design,
          decorItems: prev.design.decorItems.map((item) =>
            item.instanceId === effectiveTarget.instanceId &&
            item.typeId === 'custom_image'
              ? { ...item, tintEnabled: false }
              : item
          ),
        },
      }));
    }
  };

  /** 調整目前選取之自定義配件／全版透明片的偏色強度 */
  const handleChangeTargetTintStrength = (strength: number) => {
    const safe = clampTintStrength(strength);
    if (!effectiveTarget) return;

    if (effectiveTarget.kind === 'custom_overlay') {
      commitWorkspace(
        (prev) => ({
          ...prev,
          customOverlay: prev.customOverlay
            ? { ...prev.customOverlay, tintStrength: safe }
            : prev.customOverlay,
        }),
        { coalesceKey: 'slider:overlay-tint-strength' }
      );
      return;
    }

    if (effectiveTarget.kind === 'decor_item') {
      commitWorkspace(
        (prev) => ({
          ...prev,
          design: {
            ...prev.design,
            decorItems: prev.design.decorItems.map((item) =>
              item.instanceId === effectiveTarget.instanceId &&
              item.typeId === 'custom_image'
                ? { ...item, tintStrength: safe }
                : item
            ),
          },
        }),
        { coalesceKey: `slider:decor-tint:${effectiveTarget.instanceId}` }
      );
    }
  };

  /** CP5：更新自訂短字貼紙文字與字型 */
  const handleChangeTargetCustomText = (
    text: string,
    fontStyle?: CustomTextFontId
  ) => {
    if (!effectiveTarget || effectiveTarget.kind !== 'decor_item') return;
    commitWorkspace(
      (prev) => ({
        ...prev,
        design: updateDecorCustomText(
          prev.design,
          effectiveTarget.instanceId,
          text,
          fontStyle
        ),
      }),
      { coalesceKey: `decor:custom-text:${effectiveTarget.instanceId}` }
    );
  };

  /** CP7：切換畫布背景並保存偏好（同步控制 PNG 匯出底色） */
  const handleChangeCanvasBg = (nextBg: CanvasBackgroundId) => {
    setCanvasBg(nextBg);
    try {
      window.localStorage.setItem('mirudeck:canvas-bg:v1', nextBg);
    } catch {
      // ignore storage restriction
    }
  };

  /** CP4：儲存命名配方至本機收藏（最多 5 組，不含私人小卡與自訂上傳圖） */
  const handleSaveNamedRecipe = (name: string): boolean => {
    flushPendingCustomColor();
    const previewColors = collectTopDesignSwatches(design, 5).map((s) => s.hex);
    const res = saveRecipeToCollection({
      name,
      payload: {
        design,
        supportSeedHex,
        supportSeedSource,
        activePaletteStyleId,
        builtinOverlay: customOverlay?.presetId
          ? {
              presetId: customOverlay.presetId,
              opacity: customOverlay.opacity,
              tintColor: customOverlay.tintColor,
              tintStrength: customOverlay.tintStrength,
            }
          : null,
      },
      previewColors,
      customRecipeHexes,
      isCustomRecipeActive,
      activeCuratedPaletteId,
      canvasBg,
    });
    setSavedRecipes(res.list);
    return res.ok;
  };

  /** CP4：套用已收藏配方（保留目前小卡底圖，且納入 Undo 歷史） */
  const handleApplySavedRecipe = (entry: SavedRecipeEntry) => {
    flushPendingCustomColor();
    const decoded = decodeSavedRecipeEntry(entry);
    if (!decoded) return;
    const restoredBuiltinOverlay = hydrateSharedBuiltinOverlay(
      decoded.builtinOverlay
    );
    commitWorkspace((prev) => ({
      ...prev,
      design: decoded.design,
      supportSeedHex: decoded.supportSeedHex,
      supportSeedSource: decoded.supportSeedSource,
      activePaletteStyleId: decoded.activePaletteStyleId,
      activeCuratedPaletteId: entry.activeCuratedPaletteId ?? null,
      customRecipeHexes: entry.customRecipeHexes ?? null,
      isCustomRecipeActive: Boolean(
        entry.isCustomRecipeActive && entry.customRecipeHexes
      ),
      customOverlay: restoredBuiltinOverlay ?? null,
    }));
    if (entry.canvasBg) {
      handleChangeCanvasBg(entry.canvasBg);
    }
    setSelectedTarget(null);
    snapMobileDrawerFromTall();
  };

  /** CP4：刪除已收藏配方 */
  const handleDeleteSavedRecipe = (id: string) => {
    setSavedRecipes(deleteSavedRecipe(id));
  };

  /** 切換絲帶痛卡套三層邊框結構（底層大蕾絲／中層單雙層緞帶／內圈滾邊），開啟新層時自動選中該分區以便即時換色 */
  const handleUpdateRibbonBorderConfig = (patch: Partial<RibbonBorderConfig>) => {
    flushPendingCustomColor();
    setActiveStampType(null);
    const prevConfig: RibbonBorderConfig = design.ribbonBorderConfig ?? {
      outerLace: false,
      ribbonLayers: 1,
      innerTrim: 'satin',
    };
    const nextDesign = updateRibbonBorderConfig(design, patch, activePalette);
    commitWorkspace((prev) => ({
      ...prev,
      design: updateRibbonBorderConfig(prev.design, patch, activePalette),
    }));

    const autoSelectedId = resolveAutoSelectedBorderSegment(
      prevConfig,
      patch,
      nextDesign.borderSegments
    );
    if (autoSelectedId) {
      setSelectedTarget({ kind: 'border_segment', segmentId: autoSelectedId });
      setColorPanelTab('part_color');
    } else if (
      selectedTarget?.kind === 'border_segment' &&
      !nextDesign.borderSegments.some((seg) => seg.id === selectedTarget.segmentId)
    ) {
      setSelectedTarget(null);
    }
  };

  /** 為目前選取的絲帶邊框分區或緞帶類配件套用花色／紋理（支援雙層蝴蝶結主／輔層獨立花色） */
  const handleChangeTargetPattern = (pattern: RibbonPatternId) => {
    flushPendingCustomColor();
    if (!effectiveTarget) return;
    const normalized = normalizeRibbonPattern(pattern);

    if (effectiveTarget.kind === 'border_segment') {
      if (
        design.templateId !== 'ribbon_ita' ||
        !borderSegmentSupportsPattern(
          effectiveTarget.segmentId,
          design.ribbonBorderConfig
        )
      ) {
        return;
      }
      commitWorkspace((prev) => ({
        ...prev,
        design: {
          ...prev.design,
          borderSegments: prev.design.borderSegments.map((seg) =>
            seg.id === effectiveTarget.segmentId
              ? {
                  ...seg,
                  pattern: normalized === 'solid' ? undefined : normalized,
                }
              : seg
          ),
        },
      }));
      if (normalized !== 'custom_texture') {
        snapMobileDrawerFromTall();
      }
      return;
    }

    if (effectiveTarget.kind === 'decor_item') {
      commitWorkspace((prev) => ({
        ...prev,
        design: {
          ...prev.design,
          decorItems: prev.design.decorItems.map((item) => {
            if (item.instanceId !== effectiveTarget.instanceId) return item;
            const def = ACCESSORY_REGISTRY[item.typeId];
            if (!def?.supportsRibbonPattern) return item;
            if (def.dualColor && selectedColorChannel === 'accent') {
              return {
                ...item,
                accentPattern: normalized === 'solid' ? undefined : normalized,
              };
            }
            return {
              ...item,
              pattern: normalized === 'solid' ? undefined : normalized,
            };
          }),
        },
      }));
      if (normalized !== 'custom_texture') {
        snapMobileDrawerFromTall();
      }
    }
  };

  const handleUndo = () => {
    pendingAppliedCustomHexRef.current = null;
    undoWorkspace();
  };

  const handleRedo = () => {
    pendingAppliedCustomHexRef.current = null;
    redoWorkspace();
  };

  // 點擊選單外部或按 Esc 關閉頂欄「匯出」下拉選單
  useEffect(() => {
    if (!exportMenuOpen) return;
    const handlePointerDown = (event: MouseEvent) => {
      if (
        exportMenuRef.current &&
        !exportMenuRef.current.contains(event.target as Node)
      ) {
        setExportMenuOpen(false);
      }
    };
    const handleKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') {
        setExportMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [exportMenuOpen]);

  // 按 Esc 關閉重置全部內容確認彈窗
  useEffect(() => {
    if (!resetConfirmOpen) return;
    const handleKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') {
        setResetConfirmOpen(false);
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [resetConfirmOpen]);

  const handleHeaderPhotoChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      handleSelectFile(file);
    }
    event.target.value = '';
  };

  const handleSelectTarget = (
    target: SelectedTarget,
    options?: { source?: 'canvas' | 'panel' }
  ) => {
    flushPendingCustomColor();
    if (target) {
      setActiveStampType(null);
    }
    const isSameDecorItem =
      target?.kind === 'decor_item' &&
      selectedTarget?.kind === 'decor_item' &&
      target.instanceId === selectedTarget.instanceId;
    if (!isSameDecorItem) {
      setSelectedColorChannel('primary');
    }
    setSelectedTarget(target);
    // 桌機右側自動切到「單件換色」；手機端點擊畫布「邊框」或「自訂文字貼紙」自動跳轉調色盤（方便換色、改字與切字型），
    // 其餘畫布配件則停留在目前分頁，改以情境快選色條免切頁換色
    if (target || (customOverlay && innerControlMode === 'overlay')) {
      setColorPanelTab('part_color');
      if (target && options?.source === 'canvas' && !isMobileToolsCollapsed) {
        const isCanvasCustomText =
          target.kind === 'decor_item' &&
          design.decorItems.some(
            (item) =>
              item.instanceId === target.instanceId &&
              item.typeId === 'sticker_custom_text'
          );
        if (target.kind === 'border_segment' || isCanvasCustomText) {
          setMobileToolTab('palette');
        }
        snapMobileDrawerFromTall();
      }
    } else {
      setColorPanelTab('global_recipe');
    }
  };

  const handleChangeInnerControlMode = (mode: InnerLayerControlMode) => {
    flushPendingCustomColor();
    setInnerControlMode(mode);
    if (mode === 'overlay' && customOverlay) {
      // 切換至「控制透明片」時清除配件選取並自動開起「單件換色」，直接點色塊即可套用透明片偏色
      setSelectedTarget(null);
      setColorPanelTab('part_color');
    } else if (mode === 'photo' && !selectedTarget) {
      setColorPanelTab('global_recipe');
    }
  };

  const handleColorPanelTabChange = (tab: ColorPanelTab) => {
    flushPendingCustomColor();
    setActiveStampType(null);
    setColorPanelTab(tab);
    // 手動切回「整卡應援配方」時清除畫布單件選取框，避免視覺殘留造成模式混淆
    if (tab === 'global_recipe') {
      setSelectedTarget(null);
    }
  };

  const handlePhotoTransformChange = (next: PhotoTransform) => {
    commitWorkspace((prev) => ({ ...prev, photoTransform: next }), {
      coalesceKey: 'inner:photo-pan',
    });
    setIsPhotoCropDirty(true);
  };

  const handlePhotoZoomChange = (nextZoom: number) => {
    commitWorkspace(
      (prev) => {
        const carrier = resolveCarrierGeometry(prev.design.carrierId);
        const clamped = computePhotoCoverLayout(
          photoNaturalSize.width,
          photoNaturalSize.height,
          {
            zoom: nextZoom,
            offsetX: prev.photoTransform.offsetX,
            offsetY: prev.photoTransform.offsetY,
          },
          carrier.innerSlot.width,
          carrier.innerSlot.height
        );
        return { ...prev, photoTransform: clamped.transform };
      },
      { coalesceKey: 'slider:photo-zoom' }
    );
    setIsPhotoCropDirty(true);
  };

  const handleResetPhotoTransform = () => {
    commitWorkspace((prev) => ({
      ...prev,
      photoTransform: DEFAULT_PHOTO_TRANSFORM,
    }));
    setIsPhotoCropDirty(true);
  };

  const handleReExtractColors = () => {
    setExtractNonce((n) => n + 1);
  };

  const handlePhotoNaturalSizeChange = (width: number, height: number) => {
    setPhotoNaturalSize({ width, height });
    replaceWorkspace((prev) => {
      const carrier = resolveCarrierGeometry(prev.design.carrierId);
      const clamped = computePhotoCoverLayout(
        width,
        height,
        prev.photoTransform,
        carrier.innerSlot.width,
        carrier.innerSlot.height
      );
      return { ...prev, photoTransform: clamped.transform };
    });
  };

  const handleSelectFile = (file: File) => {
    if (!file.type.startsWith('image/')) {
      setErrorMessage(messages.errors.invalidPhotoFile);
      return;
    }

    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
    }
    const nextUrl = URL.createObjectURL(file);
    objectUrlRef.current = nextUrl;
    void saveCachedMediaBlob(MEDIA_KEY_PHOTOCARD, file);

    setErrorMessage(null);
    photoTransformRef.current = DEFAULT_PHOTO_TRANSFORM;
    replaceWorkspace((prev) => ({
      ...prev,
      photoTransform: DEFAULT_PHOTO_TRANSFORM,
    }));
    setInnerControlMode('photo');
    setIsPhotoCropDirty(false);
    setCardSource({
      url: nextUrl,
      source: 'file',
      fileName: file.name,
    });
    // 上傳完成後自動引導至調色盤挑選應援配色（對齊四大步驟：上傳小卡 → 挑選配色）
    setSelectedTarget(null);
    setActiveStampType(null);
    setColorPanelTab('global_recipe');
    setMobileToolTab('palette');
    setMobileDrawerHeight((prev) => (prev === 'collapsed' ? 'standard' : prev));
    trackEvent({
      name: 'upload_image',
      params: { source: 'file', extractedCount: 3 },
    });
  };

  // --- Tab 1（全域）：選擇提取主色或自訂基準色 → 即時重算並套用目前 OKLCH 風格 ---
  const applySeedHexToCurrentStyle = (
    hex: string,
    source: 'extracted' | 'custom'
  ) => {
    const upper = hex.toUpperCase();
    commitWorkspace(
      (prev) => {
        const nextPalettes = generateSupportPaletteList(upper);
        const matched =
          nextPalettes.find((p) => p.styleId === prev.activePaletteStyleId) ??
          nextPalettes[0];
        return {
          ...prev,
          isCustomRecipeActive: false,
          activeCuratedPaletteId: null,
          supportSeedHex: upper,
          supportSeedSource: source,
          design: recolorDesignWithPalette(prev.design, matched),
        };
      },
      { coalesceKey: source === 'custom' ? 'seed:custom-picker' : null }
    );
  };

  const handleSelectExtractedSeed = (swatch: ExtractedSwatch) => {
    applySeedHexToCurrentStyle(swatch.hex, 'extracted');
  };

  const handleChangeCustomSeed = (hex: string) => {
    applySeedHexToCurrentStyle(hex, 'custom');
  };

  const handleSelectPaletteStyle = (palette: ColorPalette) => {
    flushPendingCustomColor();
    commitWorkspace((prev) => ({
      ...prev,
      isCustomRecipeActive: false,
      activeCuratedPaletteId: null,
      activePaletteStyleId: palette.styleId,
      design: recolorDesignWithPalette(prev.design, palette),
    }));
    snapMobileDrawerFromTall();
    trackEvent({
      name: 'select_style',
      params: {
        paletteStyle: palette.styleId,
        templateStyle: design.templateId,
        primaryHex: palette.swatches.primary.hex,
      },
    });
  };

  /** 切換至第 6 格「自訂配方」：若尚未建立自訂 3 色，先從當前套用配方複製為起點，方便微調 */
  const handleActivateCustomRecipe = () => {
    flushPendingCustomColor();
    const nextHexes: [string, string, string] = customRecipeHexes ?? [
      activePalette.swatches.primary.hex,
      activePalette.swatches.secondary.hex,
      activePalette.swatches.accent.hex,
    ];
    const customPalette = buildColorPaletteFromHexes({
      isCustomRecipe: true,
      styleId: activePaletteStyleId,
      name: messages.palette.customRecipeName,
      tagline: messages.palette.customRecipeTagline,
      primaryHex: nextHexes[0],
      secondaryHex: nextHexes[1],
      accentHex: nextHexes[2],
      inputHex: nextHexes[0],
    });
    commitWorkspace((prev) => ({
      ...prev,
      customRecipeHexes: nextHexes,
      activeCuratedPaletteId: null,
      isCustomRecipeActive: true,
      design: recolorDesignWithPalette(prev.design, customPalette),
    }));
  };

  /** 修改自訂配方的 60% / 30% / 10% 其中一格並即時重繪整卡 */
  const handleChangeCustomRecipeColor = (roleIndex: 0 | 1 | 2, hex: string) => {
    const upper = hex.toUpperCase();
    const fallbackHexes: [string, string, string] = [
      activePalette.swatches.primary.hex,
      activePalette.swatches.secondary.hex,
      activePalette.swatches.accent.hex,
    ];
    commitWorkspace(
      (prev) => {
        const baseHexes: [string, string, string] =
          prev.customRecipeHexes ?? fallbackHexes;
        const nextHexes: [string, string, string] = [...baseHexes];
        nextHexes[roleIndex] = upper;
        const customPalette = buildColorPaletteFromHexes({
          isCustomRecipe: true,
          styleId: prev.activePaletteStyleId,
          name: messages.palette.customRecipeName,
          tagline: messages.palette.customRecipeTagline,
          primaryHex: nextHexes[0],
          secondaryHex: nextHexes[1],
          accentHex: nextHexes[2],
          inputHex: nextHexes[0],
        });
        return {
          ...prev,
          customRecipeHexes: nextHexes,
          activeCuratedPaletteId: null,
          isCustomRecipeActive: true,
          design: recolorDesignWithPalette(prev.design, customPalette),
        };
      },
      { coalesceKey: `recipe:custom:${roleIndex}` }
    );
  };

  const handleSelectCuratedPalette = (palette: ColorPalette) => {
    flushPendingCustomColor();
    commitWorkspace((prev) => ({
      ...prev,
      isCustomRecipeActive: false,
      activeCuratedPaletteId: palette.curatedId ?? null,
      activePaletteStyleId: palette.styleId,
      design: recolorDesignWithPalette(prev.design, palette),
    }));
    snapMobileDrawerFromTall();
    trackEvent({
      name: 'select_style',
      params: {
        paletteStyle: palette.styleId,
        templateStyle: design.templateId,
        primaryHex: palette.swatches.primary.hex,
      },
    });
  };

  // --- Tab 2（局部）：單純為選中部件換色，不動到全域 OKLCH 基準色 ---
  const handlePaintTargetColor = (hex: string) => {
    pendingAppliedCustomHexRef.current = null;
    const applied = applyColorToSelectedTarget(hex);
    if (applied) {
      setPaintedColorHistory((prev) => recordPaintedColor(prev, hex));
    }
    snapMobileDrawerFromTall();
  };

  const handlePreviewPartCustomColor = (hex: string) => {
    const upper = hex.toUpperCase();
    const applied = applyColorToSelectedTarget(upper, 'part:custom-picker');
    pendingAppliedCustomHexRef.current = applied ? upper : null;
  };

  const handleCommitPartCustomColor = (hex: string) => {
    const upper = hex.toUpperCase();
    const applied = applyColorToSelectedTarget(upper, 'part:custom-picker');
    pendingAppliedCustomHexRef.current = null;
    if (applied) {
      setRecentCustomColors((prev) => pushRecentCustomColor(prev, upper, 5));
      setPaintedColorHistory((prev) => recordPaintedColor(prev, upper));
    }
  };

  const handleSelectRecentCustomColor = (hex: string) => {
    const upper = hex.toUpperCase();
    pendingAppliedCustomHexRef.current = null;
    const applied = applyColorToSelectedTarget(upper);
    if (applied) {
      setRecentCustomColors((prev) => pushRecentCustomColor(prev, upper, 5));
      setPaintedColorHistory((prev) => recordPaintedColor(prev, upper));
    }
  };

  const handleSelectTemplate = (templateId: TemplateStyleId) => {
    flushPendingCustomColor();
    setActiveBrushType(null);
    setActiveStampType(null);
    const baseDesign = createTemplateDesign(templateId);
    const nextDesign = activePalette
      ? recolorDesignWithPalette(baseDesign, activePalette)
      : recolorDesignPreservingLayout(
          baseDesign,
          swatches.map((s) => s.hex)
        );
    commitWorkspace((prev) => ({ ...prev, design: nextDesign }));
    setSelectedTarget(null);
    setColorPanelTab('global_recipe');
    trackEvent({
      name: 'select_style',
      params: {
        paletteStyle: activePaletteStyleId,
        templateStyle: templateId,
        primaryHex: activePalette?.swatches.primary.hex ?? supportSeedHex,
      },
    });
  };

  /** 一鍵套色：將目前顯示的 60:30:10 配方（5 風格／自訂配方／靈感庫）重新套色至整張卡套，保留既有排版與數量 */
  const handleApplyActiveRecipe = () => {
    flushPendingCustomColor();
    commitWorkspace((prev) => ({
      ...prev,
      design: recolorDesignWithPalette(prev.design, activePalette),
    }));
  };

  /** 重置排版：將目前風格恢復為預設位置、大小、角度與預設配件數量，套用目前 OKLCH 配色（可復原） */
  const handleResetLayout = () => {
    flushPendingCustomColor();
    const baseDesign = createTemplateDesign(design.templateId);
    const nextDesign = activePalette
      ? recolorDesignWithPalette(baseDesign, activePalette)
      : recolorDesignPreservingLayout(
          baseDesign,
          swatches.map((s) => s.hex)
        );
    commitWorkspace((prev) => ({ ...prev, design: nextDesign }));
    setActiveBrushType(null);
    setActiveStampType(null);
    setSelectedTarget(null);
    setColorPanelTab('global_recipe');
  };

  const handleToggleCreamGlueMode = (mode: 'single' | 'dual') => {
    commitWorkspace((prev) => {
      if (
        prev.design.templateId !== 'cream_glue' ||
        prev.design.borderSegments.length < 2
      ) {
        return prev;
      }
      const oddColor = prev.design.borderSegments[0].color;
      const paletteSecondary = activePalette?.swatches.secondary.hex ?? '#FFF5EB';
      const dualAltColor =
        oddColor.toUpperCase() === paletteSecondary.toUpperCase()
          ? '#FFF5EB'
          : paletteSecondary;

      return {
        ...prev,
        design: {
          ...prev.design,
          borderSegments: prev.design.borderSegments.map((seg) =>
            seg.id === 'cream_even'
              ? { ...seg, color: mode === 'single' ? oddColor : dualAltColor }
              : seg
          ),
        },
      };
    });
  };

  const handleMoveDecorItem = (instanceId: string, x: number, y: number) => {
    const clamped = clampDecorPosition(x, y);
    commitWorkspace(
      (prev) => ({
        ...prev,
        design: {
          ...prev.design,
          decorItems: prev.design.decorItems.map((item) =>
            item.instanceId === instanceId
              ? { ...item, x: clamped.x, y: clamped.y }
              : item
          ),
        },
      }),
      { coalesceKey: `decor:move:${instanceId}` }
    );
  };

  /** CP1：單一縮放＋旋轉原子更新（整個拖拉手勢合併為 1 步 Undo 歷史） */
  const handleTransformDecorItem = (
    instanceId: string,
    scale: number,
    rotation: number
  ) => {
    const clampedScale = clampDecorScale(scale);
    commitWorkspace(
      (prev) => ({
        ...prev,
        design: {
          ...prev.design,
          decorItems: prev.design.decorItems.map((item) =>
            item.instanceId === instanceId
              ? { ...item, scale: clampedScale, rotation }
              : item
          ),
        },
      }),
      { coalesceKey: `decor:transform:${instanceId}` }
    );
  };

  /** CP2：切換單一配件水平鏡像翻轉（文字貼紙自動忽略） */
  const handleToggleDecorFlipX = (instanceId: string) => {
    flushPendingCustomColor();
    commitWorkspace((prev) => ({
      ...prev,
      design: toggleDecorFlipX(prev.design, instanceId),
    }));
  };

  /** CP2：將單一配件置頂（移至陣列尾端，跨內建與自定義圖片統一 Z-Index） */
  const handleBringDecorToFront = (instanceId: string) => {
    flushPendingCustomColor();
    commitWorkspace((prev) => ({
      ...prev,
      design: bringDecorItemToFront(prev.design, instanceId),
    }));
  };

  const handleAddAccessory = (typeId: AccessoryTypeId) => {
    flushPendingCustomColor();
    setActiveStampType(null);
    const smartColors = resolveSmartAccessoryColors(
      typeId,
      activePalette,
      supportSeedHex
    );
    const result = addAccessoryInstance(
      design,
      typeId,
      smartColors.color,
      smartColors.accentColor
    );
    if (!result.addedItem) return;
    commitWorkspace((prev) => ({ ...prev, design: result.design }));
    setSelectedColorChannel('primary');
    setSelectedTarget({
      kind: 'decor_item',
      instanceId: result.addedItem.instanceId,
    });
    setColorPanelTab('part_color');
    snapMobileDrawerFromTall();
  };

  const handleCycleSelectAccessoryType = (typeId: AccessoryTypeId) => {
    const currentId =
      selectedTarget?.kind === 'decor_item' ? selectedTarget.instanceId : null;
    const nextId = getNextCyclingInstanceId(design.decorItems, typeId, currentId);
    if (!nextId) return;
    handleSelectTarget(
      { kind: 'decor_item', instanceId: nextId },
      { source: 'panel' }
    );
  };

  const handleRemoveDecorItem = (instanceId: string) => {
    flushPendingCustomColor();
    commitWorkspace((prev) => ({
      ...prev,
      design: {
        ...prev.design,
        decorItems: prev.design.decorItems.filter(
          (item) => item.instanceId !== instanceId
        ),
      },
    }));
    if (
      selectedTarget?.kind === 'decor_item' &&
      selectedTarget.instanceId === instanceId
    ) {
      setSelectedTarget(null);
    }
  };

  const handleDuplicateDecorItem = (instanceId: string) => {
    flushPendingCustomColor();
    const sourceItem = design.decorItems.find((i) => i.instanceId === instanceId);
    if (!sourceItem) return;

    if (sourceItem.typeId === 'custom_image' && sourceItem.customAssetId) {
      const asset = customAssets[sourceItem.customAssetId];
      if (!asset) return;
      const result = addCustomAccessoryInstance(design, asset, sourceItem.color);
      if (!result.addedItem) return;
      const cloned = {
        ...result.design,
        decorItems: result.design.decorItems.map((item) =>
          item.instanceId === result.addedItem?.instanceId
            ? {
                ...item,
                scale: sourceItem.scale,
                rotation: sourceItem.rotation,
                ...(sourceItem.flipX ? { flipX: true } : {}),
                tintEnabled: sourceItem.tintEnabled,
                tintStrength: sourceItem.tintStrength,
              }
            : item
        ),
      };
      commitWorkspace((prev) => ({ ...prev, design: cloned }));
      setSelectedTarget({
        kind: 'decor_item',
        instanceId: result.addedItem.instanceId,
      });
      setColorPanelTab('part_color');
      return;
    }

    const result = addAccessoryInstance(design, sourceItem.typeId, sourceItem.color);
    if (!result.addedItem) return;
      commitWorkspace((prev) => ({
        ...prev,
        design: {
          ...prev.design,
          decorItems: result.design.decorItems.map((item) =>
            item.instanceId === result.addedItem?.instanceId
              ? {
                  ...item,
                  ...(isPathBrushType(sourceItem.typeId)
                    ? clampDecorPosition(
                        sourceItem.x + 18,
                        sourceItem.y + 18,
                        activeCarrier
                      )
                    : {}),
                  scale: sourceItem.scale,
                  rotation: sourceItem.rotation,
                  ...(sourceItem.flipX ? { flipX: true } : {}),
                  ...(sourceItem.accentColor
                    ? { accentColor: sourceItem.accentColor }
                    : {}),
                  ...(sourceItem.pattern ? { pattern: sourceItem.pattern } : {}),
                  ...(sourceItem.accentPattern
                    ? { accentPattern: sourceItem.accentPattern }
                    : {}),
                  ...(sourceItem.customText
                    ? { customText: sourceItem.customText }
                    : {}),
                  ...(sourceItem.textFontStyle
                    ? { textFontStyle: sourceItem.textFontStyle }
                    : {}),
                  ...(sourceItem.curvePath
                    ? { curvePath: { ...sourceItem.curvePath } }
                    : {}),
                }
              : item
          ),
        },
      }));
    setSelectedColorChannel('primary');
    setSelectedTarget({
      kind: 'decor_item',
      instanceId: result.addedItem.instanceId,
    });
    setColorPanelTab('part_color');
  };

  // --- Milestone 12.6 Phase 1：兩點拉弧路徑筆刷繪製、三點曲線編輯與粗細調整 ---
  const handleSelectBrushType = (typeId: PathBrushTypeId) => {
    flushPendingCustomColor();
    setActiveStampType(null);
    setActiveBrushType((prev) => {
      const next = prev === typeId ? null : typeId;
      if (next) {
        setSelectedTarget(null);
        snapMobileDrawerFromTall();
      }
      return next;
    });
  };

  const handleCommitPathBrush = (
    typeId: PathBrushTypeId,
    start: Point2D,
    control: Point2D,
    end: Point2D
  ) => {
    flushPendingCustomColor();
    const smart = resolveSmartAccessoryColors(typeId, activePalette, supportSeedHex);
    const initialScale = getPathBrushScaleForPreset(brushWidthPreset, typeId);
    const result = addPathBrushInstance(
      design,
      typeId,
      smart.color,
      start,
      control,
      end,
      activeCarrier,
      initialScale
    );
    setActiveBrushType(null);
    if (!result.addedItem) return;
    commitWorkspace((prev) => ({ ...prev, design: result.design }));
    setSelectedColorChannel('primary');
    setSelectedTarget({
      kind: 'decor_item',
      instanceId: result.addedItem.instanceId,
    });
    setColorPanelTab('part_color');
  };

  const handleUpdatePathBrushCurve = (
    instanceId: string,
    start: Point2D,
    control: Point2D,
    end: Point2D
  ) => {
    commitWorkspace(
      (prev) => ({
        ...prev,
        design: updateDecorCurvePath(
          prev.design,
          instanceId,
          start,
          control,
          end,
          resolveCarrierGeometry(prev.design.carrierId)
        ),
      }),
      { coalesceKey: `curve:edit:${instanceId}` }
    );
  };

  const handleChangePathBrushScale = (instanceId: string, scale: number) => {
    const targetItem = design.decorItems.find((i) => i.instanceId === instanceId);
    if (targetItem && isPathBrushType(targetItem.typeId)) {
      setBrushWidthPreset(getNearestPathBrushWidthPreset(scale, targetItem.typeId));
    }
    commitWorkspace(
      (prev) => ({
        ...prev,
        design: updatePathBrushScale(prev.design, instanceId, scale),
      }),
      { coalesceKey: `slider:brush-scale:${instanceId}` }
    );
  };

  /** 從配件工具區（拉弧筆刷／使用中）直接切換細／中／粗：同時記憶為下筆粗細，並即時套用於目前選中的拉弧筆刷 */
  const handleChangeBrushWidthPreset = (preset: PathBrushWidthPreset) => {
    setBrushWidthPreset(preset);
    if (effectiveTarget?.kind === 'decor_item') {
      const targetItem = design.decorItems.find(
        (i) => i.instanceId === effectiveTarget.instanceId
      );
      if (targetItem && isPathBrushType(targetItem.typeId)) {
        const nextScale = getPathBrushScaleForPreset(preset, targetItem.typeId);
        commitWorkspace(
          (prev) => ({
            ...prev,
            design: updatePathBrushScale(prev.design, targetItem.instanceId, nextScale),
          }),
          { coalesceKey: `slider:brush-scale:${targetItem.instanceId}` }
        );
      }
    }
  };

  /** Milestone 12.6 Phase 2：散點印章模式切換、連續點擊蓋章與桌機拖曳放置 */
  const handleSelectStampType = (typeId: ScatterStampTypeId) => {
    flushPendingCustomColor();
    setActiveBrushType(null);
    setActiveStampType((prev) => {
      const next = prev === typeId ? null : typeId;
      if (next) {
        setSelectedTarget(null);
        snapMobileDrawerFromTall();
      }
      return next;
    });
  };

  const handleStampAtPoint = (typeId: ScatterStampTypeId, point: Point2D) => {
    flushPendingCustomColor();
    const smart = resolveSmartAccessoryColors(typeId, activePalette, supportSeedHex);
    const scale = getStampScaleForPreset(stampSizePreset);
    const rotation = computeStampRotation(stampRandomAngle);
    const result = addAccessoryAtPoint(
      design,
      typeId,
      smart.color,
      point.x,
      point.y,
      {
        scale,
        rotation,
        accentColorOverride: smart.accentColor,
        carrier: activeCarrier,
      }
    );
    if (!result.addedItem) {
      setActiveStampType(null);
      return;
    }
    commitWorkspace((prev) => ({ ...prev, design: result.design }));
    const nextCount = result.design.decorItems.filter(
      (i) => i.typeId === typeId
    ).length;
    if (nextCount >= ACCESSORY_REGISTRY[typeId].maxCount) {
      setActiveStampType(null);
    }
  };

  const handleDropAccessoryAtPoint = (typeId: AccessoryTypeId, point: Point2D) => {
    flushPendingCustomColor();
    setActiveBrushType(null);
    setActiveStampType(null);
    const smart = resolveSmartAccessoryColors(typeId, activePalette, supportSeedHex);
    const result = addAccessoryAtPoint(
      design,
      typeId,
      smart.color,
      point.x,
      point.y,
      {
        accentColorOverride: smart.accentColor,
        carrier: activeCarrier,
      }
    );
    if (!result.addedItem) return;
    commitWorkspace((prev) => ({ ...prev, design: result.design }));
    setSelectedColorChannel('primary');
    setSelectedTarget({
      kind: 'decor_item',
      instanceId: result.addedItem.instanceId,
    });
  };

  // --- Milestone 6：自定義配件上傳與管理 ---
  const handleUploadCustomAccessory = async (file: File) => {
    if (!file.type.startsWith('image/')) {
      setErrorMessage(messages.errors.invalidCustomAccessoryFile);
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    try {
      const img = await loadLocalImageElement(objectUrl);
      const naturalWidth = img.naturalWidth || img.width || 128;
      const naturalHeight = img.naturalHeight || img.height || 128;
      const assetId = `custom-asset-${customAssetSeqRef.current++}`;
      const cleanName =
        file.name.replace(/\.[^/.]+$/, '').trim().slice(0, 14) || '自訂配件';

      const newAsset: CustomAccessoryAsset = {
        assetId,
        name: cleanName,
        objectUrl,
        naturalWidth,
        naturalHeight,
        aspectRatio: naturalWidth / naturalHeight,
      };

      customAssetUrlsRef.current.add(objectUrl);
      void saveCachedMediaBlob(buildCustomAssetMediaKey(assetId), file);
      setErrorMessage(null);

      // 上傳後直接自動放 1 個到畫板上並高亮選取，立即可以移動／縮放／旋轉／偏色
      const defaultTintHex = activePalette?.swatches.primary.hex ?? supportSeedHex;
      const res = addCustomAccessoryInstance(
        designRef.current,
        newAsset,
        defaultTintHex
      );
      commitWorkspace((prev) => ({
        ...prev,
        customAssets: { ...prev.customAssets, [assetId]: newAsset },
        design: res.design,
      }));
      if (res.addedItem) {
        setSelectedTarget({
          kind: 'decor_item',
          instanceId: res.addedItem.instanceId,
        });
        setColorPanelTab('part_color');
      }
    } catch (err: unknown) {
      URL.revokeObjectURL(objectUrl);
      setErrorMessage(
        err instanceof Error ? err.message : messages.errors.customAccessoryLoadFailed
      );
    }
  };

  const handleAddCustomAccessoryInstance = (assetId: string) => {
    const asset = customAssets[assetId];
    if (!asset) return;
    flushPendingCustomColor();
    setActiveStampType(null);
    const defaultTintHex = activePalette?.swatches.primary.hex ?? supportSeedHex;
    const result = addCustomAccessoryInstance(design, asset, defaultTintHex);
    if (!result.addedItem) return;
    commitWorkspace((prev) => ({ ...prev, design: result.design }));
    setSelectedTarget({
      kind: 'decor_item',
      instanceId: result.addedItem.instanceId,
    });
    setColorPanelTab('part_color');
  };

  const handleCycleSelectCustomAsset = (assetId: string) => {
    const currentId =
      selectedTarget?.kind === 'decor_item' ? selectedTarget.instanceId : null;
    const nextId = getNextCyclingInstanceId(
      design.decorItems,
      'custom_image',
      currentId,
      assetId
    );
    if (!nextId) return;
    handleSelectTarget(
      { kind: 'decor_item', instanceId: nextId },
      { source: 'panel' }
    );
  };

  const handleDeleteCustomAsset = (assetId: string) => {
    const targetAsset = customAssets[assetId];
    if (!targetAsset) return;

    // 同步移除畫板上該自定義資產的所有實例（ObjectURL 與 IDB 保留至卸載或恢復預設，確保 Undo 可無損復原）
    commitWorkspace((prev) => {
      const nextAssets = { ...prev.customAssets };
      delete nextAssets[assetId];
      return {
        ...prev,
        customAssets: nextAssets,
        design: {
          ...prev.design,
          decorItems: prev.design.decorItems.filter(
            (item) => item.customAssetId !== assetId
          ),
        },
      };
    });

    if (selectedTarget?.kind === 'decor_item') {
      const stillExists = design.decorItems.some(
        (i) => i.instanceId === selectedTarget.instanceId && i.customAssetId !== assetId
      );
      if (!stillExists) {
        setSelectedTarget(null);
        setColorPanelTab('global_recipe');
      }
    }
  };

  // --- Milestone 6 & 6.5：內建 3 款透明片切換 ＋ 自定義全版透明片上傳與控制 ---
  const handleSelectBuiltinOverlay = (presetId: BuiltinOverlayPresetId) => {
    flushPendingCustomColor();
    setActiveStampType(null);
    // 再次點選已啟用之內建透明片即快速卸除
    if (customOverlay?.presetId === presetId) {
      handleRemoveCustomOverlay();
      return;
    }

    commitWorkspace((prev) => ({
      ...prev,
      customOverlay: createBuiltinOverlayState(presetId),
    }));
    setSelectedTarget(null);
    setInnerControlMode('overlay');
    setColorPanelTab('part_color');
    setErrorMessage(null);
  };

  const handleUploadCustomOverlay = async (file: File) => {
    if (!file.type.startsWith('image/')) {
      setErrorMessage(messages.errors.invalidOverlayFile);
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    try {
      const img = await loadLocalImageElement(objectUrl);
      const naturalWidth =
        img.naturalWidth || img.width || activeCarrier.viewBoxWidth;
      const naturalHeight =
        img.naturalHeight || img.height || activeCarrier.viewBoxHeight;

      retainedOverlayUrlsRef.current.add(objectUrl);
      void saveCachedMediaBlob(MEDIA_KEY_OVERLAY, file);

      commitWorkspace((prev) => ({
        ...prev,
        customOverlay: {
          objectUrl,
          fileName: file.name,
          naturalWidth,
          naturalHeight,
          // 上傳預設 100% 沿用透明片原本透明度（若先前為內建預設透明片則重設為 100% 原色）
          opacity:
            prev.customOverlay && !prev.customOverlay.presetId
              ? prev.customOverlay.opacity
              : 1,
          tintColor:
            prev.customOverlay && !prev.customOverlay.presetId
              ? prev.customOverlay.tintColor
              : null,
          tintStrength:
            prev.customOverlay && !prev.customOverlay.presetId
              ? prev.customOverlay.tintStrength
              : 0.78,
          transform: DEFAULT_OVERLAY_TRANSFORM,
        },
      }));
      // 上傳後自動切到「控制透明片」並開啟右側單件換色，立即可以拖移對位與點色偏色
      setSelectedTarget(null);
      setInnerControlMode('overlay');
      setColorPanelTab('part_color');
      setErrorMessage(null);
    } catch (err: unknown) {
      URL.revokeObjectURL(objectUrl);
      setErrorMessage(
        err instanceof Error ? err.message : messages.errors.overlayLoadFailed
      );
    }
  };

  const handleRemoveCustomOverlay = () => {
    commitWorkspace((prev) => ({ ...prev, customOverlay: null }));
    setInnerControlMode('photo');
    if (!selectedTarget || selectedTarget.kind === 'custom_overlay') {
      setSelectedTarget(null);
      setColorPanelTab('global_recipe');
    }
  };

  const handleChangeOverlayOpacity = (opacity: number) => {
    const safe = clampOverlayOpacity(opacity);
    commitWorkspace(
      (prev) => ({
        ...prev,
        customOverlay: prev.customOverlay
          ? { ...prev.customOverlay, opacity: safe }
          : prev.customOverlay,
      }),
      { coalesceKey: 'slider:overlay-opacity' }
    );
  };

  const handleOverlayTransformChange = (next: PhotoTransform) => {
    commitWorkspace(
      (prev) => ({
        ...prev,
        customOverlay: prev.customOverlay
          ? { ...prev.customOverlay, transform: next }
          : prev.customOverlay,
      }),
      { coalesceKey: 'inner:overlay-pan' }
    );
  };

  const handleOverlayZoomChange = (nextZoom: number) => {
    commitWorkspace(
      (prev) => {
        if (!prev.customOverlay) return prev;
        const carrier = resolveCarrierGeometry(prev.design.carrierId);
        const clamped = computeOverlayLayout(
          prev.customOverlay.naturalWidth,
          prev.customOverlay.naturalHeight,
          {
            zoom: nextZoom,
            offsetX: prev.customOverlay.transform.offsetX,
            offsetY: prev.customOverlay.transform.offsetY,
          },
          carrier.innerSlot.width,
          carrier.innerSlot.height
        );
        return {
          ...prev,
          customOverlay: { ...prev.customOverlay, transform: clamped.transform },
        };
      },
      { coalesceKey: 'slider:overlay-zoom' }
    );
  };

  const handleResetOverlayTransform = () => {
    commitWorkspace((prev) => ({
      ...prev,
      customOverlay: prev.customOverlay
        ? { ...prev.customOverlay, transform: DEFAULT_OVERLAY_TRANSFORM }
        : prev.customOverlay,
    }));
  };

  // --- 自訂材質紋理上傳、縮放與移除（布套與緞帶共用；內嵌壓縮 PNG dataUrl 供純本機離線匯出；ObjectURL 保留至卸載或恢復預設確保 Undo/Redo 無損） ---
  const handleUploadFabricTexture = async (file: File) => {
    if (!file.type.startsWith('image/')) {
      setErrorMessage(messages.errors.invalidFabricFile);
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    try {
      const img = await loadLocalImageElement(objectUrl);
      const naturalWidth = img.naturalWidth || img.width || 256;
      const naturalHeight = img.naturalHeight || img.height || 256;
      const dataUrl = rasterizeTextureTileDataUrl(img, 256);

      retainedFabricUrlsRef.current.add(objectUrl);
      void saveCachedMediaBlob(MEDIA_KEY_FABRIC_TEXTURE, file);

      commitWorkspace((prev) => ({
        ...prev,
        customFabricTexture: {
          objectUrl,
          dataUrl,
          fileName: file.name,
          naturalWidth,
          naturalHeight,
          tileScale: prev.customFabricTexture?.tileScale ?? 1,
        },
      }));
      setErrorMessage(null);
    } catch (err: unknown) {
      URL.revokeObjectURL(objectUrl);
      setErrorMessage(
        err instanceof Error ? err.message : messages.errors.fabricLoadFailed
      );
    }
  };

  const handleChangeFabricTextureScale = (scale: number) => {
    const safe = clampCustomTextureScale(scale);
    commitWorkspace(
      (prev) => ({
        ...prev,
        customFabricTexture: prev.customFabricTexture
          ? { ...prev.customFabricTexture, tileScale: safe }
          : prev.customFabricTexture,
      }),
      { coalesceKey: 'slider:fabric-tile-scale' }
    );
  };

  const handleRemoveFabricTexture = () => {
    commitWorkspace((prev) => ({
      ...prev,
      customFabricTexture: null,
    }));
  };

  const ambientGlowHex =
    selectedTargetInfo.color ??
    activePalette?.swatches.primary.hex ??
    supportSeedHex;

  const handleOpenExportModal = async (focus: 'export' | 'share') => {
    flushPendingCustomColor();
    setExportModalFocus(focus);
    setExportModalOpen(true);
    setIsRenderingPng(true);
    setExportError(null);
    setExportResult(null);

    try {
      const generated = await renderBlueprintPng({
        imageUrl: cardSource.url,
        photoTransform: photoTransformRef.current,
        design,
        activePalette,
        customAssets,
        customOverlay,
        customFabricTexture,
        canvasBg,
        locale,
      });
      setExportResult(generated);
      trackEvent({
        name: 'export_png',
        params: {
          paletteStyle: activePalette.styleId,
          templateStyle: design.templateId,
          method: 'modal_preview',
        },
      });
    } catch (err: unknown) {
      setExportError(
        err instanceof Error ? err.message : messages.errors.exportFailed
      );
    } finally {
      setIsRenderingPng(false);
    }
  };

  const generateStencil = async (
    mode: StencilColorMode,
    includePhoto: boolean
  ) => {
    setStencilColorMode(mode);
    setStencilIncludePhoto(includePhoto);
    setIsRenderingStencil(true);
    setStencilError(null);
    setStencilResult(null);

    try {
      const generated = await renderB8StencilSheet({
        imageUrl: cardSource.url,
        photoTransform: photoTransformRef.current,
        includePhotoInReference: includePhoto,
        design,
        activePalette,
        customAssets,
        customOverlay,
        customFabricTexture,
        colorMode: mode,
        locale,
      });
      setStencilResult(generated);
      trackEvent({
        name: 'export_stencil',
        params: {
          templateStyle: design.templateId,
          colorMode: mode,
          method: 'modal_preview',
        },
      });
    } catch (err: unknown) {
      setStencilError(
        err instanceof Error ? err.message : messages.errors.stencilFailed
      );
    } finally {
      setIsRenderingStencil(false);
    }
  };

  const recipeShareUrl = useMemo(
    () =>
      buildRecipeShareUrl(
        shareBaseUrl,
        {
          design,
          supportSeedHex,
          supportSeedSource,
          activePaletteStyleId,
          builtinOverlay: customOverlay?.presetId
            ? {
                presetId: customOverlay.presetId,
                opacity: customOverlay.opacity,
                tintColor: customOverlay.tintColor,
                tintStrength: customOverlay.tintStrength,
              }
            : null,
        },
        locale
      ),
    [
      activePaletteStyleId,
      customOverlay,
      design,
      locale,
      shareBaseUrl,
      supportSeedHex,
      supportSeedSource,
    ]
  );

  const nonShareableSummary = useMemo(
    () =>
      countNonShareableCustomLayers(design, customOverlay, customFabricTexture),
    [customFabricTexture, customOverlay, design]
  );

  const handleCopyFooterRecipeLink = async () => {
    flushPendingCustomColor();
    try {
      await navigator.clipboard.writeText(recipeShareUrl);
      setCopiedFooterLink(true);
      setFooterLinkNote(
        nonShareableSummary.hasAny
          ? messages.banners.copiedRecipePartialNotice
          : messages.banners.copiedRecipeNotice
      );
      trackEvent({
        name: 'share_recipe_link',
        params: {
          templateStyle: design.templateId,
          decorCount: design.decorItems.length,
          source: 'footer',
        },
      });
      window.setTimeout(() => setCopiedFooterLink(false), 2000);
    } catch {
      setFooterLinkNote(messages.banners.copyFailedNotice);
    }
  };

  /** 清除網址 ?r= 參數、localStorage 與本機 IndexedDB 快取（含上傳圖片與素材檔），恢復為全新預設工作區 */
  const handleClearRestoredRecipe = () => {
    clearSavedRecipeFromStorage();
    void clearAllLocalCacheIdb();
    restoredInitialRecipeRef.current = false;
    restoredPhotoUrlRef.current = null;
    hasSeededInitialDesignRef.current = false;
    setRecipeBanner(null);

    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
    for (const url of retainedOverlayUrlsRef.current) {
      purgeTintCacheForUrl(url);
      URL.revokeObjectURL(url);
    }
    retainedOverlayUrlsRef.current.clear();
    for (const url of retainedFabricUrlsRef.current) {
      URL.revokeObjectURL(url);
    }
    retainedFabricUrlsRef.current.clear();
    for (const url of customAssetUrlsRef.current) {
      purgeTintCacheForUrl(url);
      URL.revokeObjectURL(url);
    }
    customAssetUrlsRef.current.clear();

    if (typeof window !== 'undefined') {
      try {
        const url = new URL(window.location.href);
        if (url.searchParams.has(RECIPE_QUERY_PARAM)) {
          url.searchParams.delete(RECIPE_QUERY_PARAM);
          window.history.replaceState({}, '', url.toString());
        }
      } catch {
        // ignore history API restriction
      }
    }

    photoTransformRef.current = DEFAULT_PHOTO_TRANSFORM;
    setCardSource({ url: DEMO_CARD_URL, source: 'demo' });
    setInnerControlMode('photo');
    resetWorkspace(createDefaultWorkspaceSnapshot());
    setRecentCustomColors([]);
    setPaintedColorHistory(EMPTY_PAINTED_COLOR_HISTORY);
    setSelectedTarget(null);
    setActiveBrushType(null);
    setActiveStampType(null);
    setColorPanelTab('global_recipe');
    setExtractNonce((n) => n + 1);
  };

  const handleOpenStencilModal = async () => {
    flushPendingCustomColor();
    setStencilModalOpen(true);
    await generateStencil(stencilColorMode, stencilIncludePhoto);
  };

  const mobileTabLabels: Record<MobileToolTab, string> = {
    border: messages.mobile.drawerTitleBorder,
    accessories: messages.mobile.drawerTitleAccessories,
    palette: messages.mobile.drawerTitlePalette,
    overlay: messages.mobile.drawerTitleOverlay,
  };

  const localizedCarrierName = getLocalizedCarrierName(activeCarrier.id, locale);
  const recipeBannerMessage = recipeBanner
    ? recipeBanner.kind === 'shared'
      ? format(messages.banners.sharedRestored, { carrier: localizedCarrierName })
      : recipeBanner.kind === 'invalid_url'
        ? messages.banners.sharedInvalid
        : recipeBanner.hasMedia
          ? messages.banners.localRestoredFull
          : messages.banners.localRestoredLight
    : null;
  const innerMmCompact = `${activeCarrier.physicalInnerMm.width}×${activeCarrier.physicalInnerMm.height}mm`;

  const quickStripColors = useMemo(
    () =>
      buildQuickStripColors(
        [
          activePalette.swatches.primary.hex,
          activePalette.swatches.secondary.hex,
          activePalette.swatches.accent.hex,
        ],
        paintedColorHistory,
        5
      ),
    [activePalette, paintedColorHistory]
  );

  const handleSelectMobileTab = (tab: MobileToolTab) => {
    if (tab !== 'accessories') {
      setActiveStampType(null);
    }
    setMobileToolTab(tab);
    setMobileDrawerHeight((prev) => (prev === 'collapsed' ? 'standard' : prev));
  };

  /**
   * 漸進增強（Progressive Enhancement）：
   * 頁尾維持標準 <a href="/about/"> / <a href="/privacy/"> 供 SEO、爬蟲與中鍵／Ctrl+點擊開獨立頁；
   * 一般左鍵點擊則於畫布上方直接彈出 Panel，不離開工作室也不會清空 10 步復原歷史。
   */
  const handleProgressiveInfoLinkClick = (
    event: ReactMouseEvent<HTMLAnchorElement>,
    mode: StudioInfoModalMode
  ) => {
    if (
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey ||
      event.button !== 0
    ) {
      return;
    }
    event.preventDefault();
    setExportMenuOpen(false);
    setActiveInfoModal(mode);
  };

  const sharedSwatchProps = {
    activeTab: colorPanelTab,
    swatches,
    extractorName: colorExtractor.name,
    isExtracting,
    isPhotoCropDirty,
    palettes,
    activePalette,
    activeStyleId: activePaletteStyleId,
    activeCuratedPaletteId,
    isCustomRecipeActive,
    customRecipeHexes,
    supportSeedHex,
    supportSeedSource,
    onTabChange: handleColorPanelTabChange,
    onReExtractColors: handleReExtractColors,
    onApplyActiveRecipe: handleApplyActiveRecipe,
    onSelectExtractedSeed: handleSelectExtractedSeed,
    onChangeCustomSeed: handleChangeCustomSeed,
    onSelectPaletteStyle: handleSelectPaletteStyle,
    onActivateCustomRecipe: handleActivateCustomRecipe,
    onChangeCustomRecipeColor: handleChangeCustomRecipeColor,
    onSelectCuratedPalette: handleSelectCuratedPalette,
    savedRecipes,
    hasCustomMediaOnBoard: nonShareableSummary.hasAny,
    onSaveNamedRecipe: handleSaveNamedRecipe,
    onApplySavedRecipe: handleApplySavedRecipe,
    onDeleteSavedRecipe: handleDeleteSavedRecipe,
    selectedTarget: effectiveTarget,
    selectedTargetLabel: selectedTargetInfo.label,
    selectedTargetColor: selectedTargetInfo.color,
    selectedDecorActions: selectedTargetInfo.decorActions,
    onBringDecorToFront: handleBringDecorToFront,
    onToggleDecorFlipX: handleToggleDecorFlipX,
    onChangePathBrushScale: handleChangePathBrushScale,
    selectedTargetDualColor: selectedTargetInfo.dualColor,
    onChangeColorChannel: setSelectedColorChannel,
    selectedTargetPattern: selectedTargetInfo.ribbonPattern,
    onChangeTargetPattern: handleChangeTargetPattern,
    customFabricTexture,
    onUploadFabricTexture: (file: File) => {
      void handleUploadFabricTexture(file);
    },
    onChangeFabricTextureScale: handleChangeFabricTextureScale,
    onRemoveFabricTexture: handleRemoveFabricTexture,
    selectedTargetTintInfo: selectedTargetInfo.tintInfo,
    selectedTargetTextInfo: selectedTargetInfo.textInfo,
    onChangeTargetCustomText: handleChangeTargetCustomText,
    recentCustomColors,
    onPaintTargetColor: handlePaintTargetColor,
    onClearTargetTint: handleClearTargetTint,
    onChangeTargetTintStrength: handleChangeTargetTintStrength,
    onPreviewPartCustomColor: handlePreviewPartCustomColor,
    onCommitPartCustomColor: handleCommitPartCustomColor,
    onSelectRecentCustomColor: handleSelectRecentCustomColor,
  };

  const sharedOverlayProps = {
    customOverlay,
    isSelected: effectiveTarget?.kind === 'custom_overlay',
    onSelectBuiltinOverlay: handleSelectBuiltinOverlay,
    onUploadCustomOverlay: (file: File) => {
      void handleUploadCustomOverlay(file);
    },
    onRemoveCustomOverlay: handleRemoveCustomOverlay,
    onChangeOverlayOpacity: handleChangeOverlayOpacity,
    onOverlayZoomChange: handleOverlayZoomChange,
    onResetOverlayTransform: handleResetOverlayTransform,
  };

  const sharedLayerProps = {
    templateId: design.templateId,
    ribbonBorderConfig: design.ribbonBorderConfig,
    borderSegments: design.borderSegments,
    decorItems: design.decorItems,
    customAssets: Object.values(customAssets),
    selectedTarget: effectiveTarget,
    onSelectTemplate: handleSelectTemplate,
    onResetLayout: handleResetLayout,
    onUpdateRibbonBorderConfig: handleUpdateRibbonBorderConfig,
    onToggleCreamGlueMode: handleToggleCreamGlueMode,
    onCycleSelectAccessoryType: handleCycleSelectAccessoryType,
    onAddAccessory: handleAddAccessory,
    activeBrushType,
    brushWidthPreset,
    onSelectBrushType: handleSelectBrushType,
    onChangeBrushWidthPreset: handleChangeBrushWidthPreset,
    activeStampType,
    stampSizePreset,
    stampRandomAngle,
    onSelectStampType: handleSelectStampType,
    onCancelStampMode: () => setActiveStampType(null),
    onChangeStampSizePreset: setStampSizePreset,
    onToggleStampRandomAngle: () => setStampRandomAngle((prev) => !prev),
    onBringDecorToFront: handleBringDecorToFront,
    onToggleDecorFlipX: handleToggleDecorFlipX,
    onChangeTargetCustomText: handleChangeTargetCustomText,
    onUploadCustomAccessory: (file: File) => {
      void handleUploadCustomAccessory(file);
    },
    onAddCustomAccessoryInstance: handleAddCustomAccessoryInstance,
    onCycleSelectCustomAsset: handleCycleSelectCustomAsset,
    onDeleteCustomAsset: handleDeleteCustomAsset,
  };

  return (
    <div className="mx-auto flex h-dvh max-w-6xl flex-col overflow-hidden lg:h-auto lg:min-h-dvh lg:overflow-visible lg:px-6 lg:py-5">
      {/* 精簡統一頂欄（桌機＆手機一致：左側品牌＋隱私標章；右側說明按鈕＋語系切換＋復原／反復原＋重置確認＋上傳小卡＋匯出選單） */}
      <header className="relative z-40 flex shrink-0 items-center justify-between gap-1 border-b border-[#efe2de] bg-white/95 px-1.5 py-2 backdrop-blur-xs sm:gap-2 sm:px-3 lg:mb-4 lg:rounded-2xl lg:border lg:px-4 lg:py-2.5 lg:shadow-2xs">
        <div className="flex min-w-0 items-center gap-1 sm:gap-2">
          <div className="flex h-6.5 w-6.5 shrink-0 items-center justify-center rounded-xl bg-rose-500 text-white shadow-2xs sm:h-8 sm:w-8 lg:h-9 lg:w-9">
            <Sparkles className="h-3.5 w-3.5 sm:h-4 sm:w-4 lg:h-4.5 lg:w-4.5" />
          </div>
          <div className="min-w-0">
            <h1
              title={messages.header.brandSubtitle}
              className="truncate text-[11.5px] font-bold tracking-tight text-zinc-900 sm:text-sm lg:text-base"
            >
              <span className="sm:hidden">{messages.meta.brandTitleCompact}</span>
              <span className="hidden sm:inline">{messages.meta.brandTitleFull}</span>
            </h1>
          </div>
          <span
            title={messages.meta.privacyDetail}
            className="hidden shrink-0 items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-medium whitespace-nowrap text-emerald-700 lg:inline-flex"
          >
            <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
            <span>{messages.meta.privacyShort}</span>
          </span>
        </div>

        {/* 右側精簡動作鈕列：? 簡易說明 ＋ 語系切換 ＋ 復原／反復原 ＋ 重置按鈕 ＋ 上傳小卡 ＋ 匯出 */}
        <div className="flex shrink-0 items-center gap-0.5 sm:gap-1.5">
          <button
            type="button"
            onClick={() => {
              setExportMenuOpen(false);
              setActiveInfoModal('guide');
            }}
            aria-label={messages.footer.infoBtnAria}
            title={messages.footer.infoBtnAria}
            className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-xl border border-zinc-200 bg-zinc-50 text-zinc-600 transition hover:border-rose-300 hover:bg-rose-50 hover:text-rose-600 active:scale-95 sm:h-8 sm:w-8"
          >
            <HelpCircle className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
          </button>

          <LanguageSwitcher />

          <div
            role="group"
            aria-label={messages.header.historyGroupAria}
            className="inline-flex items-center overflow-hidden rounded-xl border border-zinc-200 bg-zinc-50"
          >
            <button
              type="button"
              onClick={handleUndo}
              disabled={!canUndo}
              title={
                canUndo
                  ? format(messages.header.undoTooltip, { count: undoCount })
                  : messages.header.undoEmptyTooltip
              }
              aria-label={messages.header.undo}
              className="inline-flex h-7 w-6.5 cursor-pointer items-center justify-center text-zinc-700 transition hover:bg-rose-50 hover:text-rose-600 active:scale-95 disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:bg-transparent disabled:hover:text-zinc-700 sm:h-8 sm:w-8"
            >
              <Undo2 className="h-3.5 w-3.5" />
            </button>
            <span aria-hidden="true" className="h-4 w-px bg-zinc-200" />
            <button
              type="button"
              onClick={handleRedo}
              disabled={!canRedo}
              title={
                canRedo
                  ? format(messages.header.redoTooltip, { count: redoCount })
                  : messages.header.redoEmptyTooltip
              }
              aria-label={messages.header.redo}
              className="inline-flex h-7 w-6.5 cursor-pointer items-center justify-center text-zinc-700 transition hover:bg-rose-50 hover:text-rose-600 active:scale-95 disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:bg-transparent disabled:hover:text-zinc-700 sm:h-8 sm:w-8"
            >
              <Redo2 className="h-3.5 w-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              setExportMenuOpen(false);
              setResetConfirmOpen(true);
            }}
            aria-label={messages.header.resetWorkspaceAria}
            title={messages.header.resetWorkspaceTooltip}
            className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-xl border border-zinc-200 bg-zinc-50 text-zinc-600 transition hover:border-rose-300 hover:bg-rose-50 hover:text-rose-600 active:scale-95 sm:h-8 sm:w-8"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>

          <input
            ref={headerPhotoInputRef}
            type="file"
            accept="image/*"
            onChange={handleHeaderPhotoChange}
            className="sr-only"
            aria-label={messages.header.uploadAriaLabel}
          />
          <button
            type="button"
            onClick={() => headerPhotoInputRef.current?.click()}
            title={messages.header.uploadTooltip}
            className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-xl border border-zinc-200 bg-zinc-50 px-1.5 text-[11px] font-bold text-zinc-800 transition hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700 active:scale-[0.98] sm:h-8 sm:gap-1.5 sm:px-3 sm:text-xs"
          >
            <ImagePlus className="h-3.5 w-3.5 shrink-0 text-rose-500" />
            <span className="min-[440px]:hidden">
              {cardSource.source === 'file'
                ? messages.header.changeCardShort
                : messages.header.uploadCardShort}
            </span>
            <span className="hidden min-[440px]:inline">
              {cardSource.source === 'file'
                ? messages.header.changeCard
                : messages.header.uploadCard}
            </span>
          </button>

          {/* 匯出按鈕＋下拉選單（收納 PNG 施工圖／1:1 描圖底紙／複製配方連結／分享到社群） */}
          <div ref={exportMenuRef} className="relative">
            <button
              type="button"
              onClick={() => setExportMenuOpen((prev) => !prev)}
              aria-expanded={exportMenuOpen}
              aria-haspopup="menu"
              className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-xl bg-rose-500 px-1.5 text-[11px] font-bold text-white shadow-2xs transition hover:bg-rose-600 active:scale-[0.98] sm:h-8 sm:px-3.5 sm:text-xs"
            >
              <Download className="h-3.5 w-3.5 shrink-0" />
              <span>{messages.header.exportBtn}</span>
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform max-[409px]:hidden ${
                  exportMenuOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {exportMenuOpen && (
              <div
                role="menu"
                aria-label={messages.header.exportMenuAria}
                className="absolute right-0 mt-1.5 w-64 origin-top-right overflow-hidden rounded-2xl border border-[#eee1dc] bg-white p-1.5 shadow-xl ring-1 ring-black/5"
              >
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setExportMenuOpen(false);
                    void handleOpenExportModal('export');
                  }}
                  className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-left transition hover:bg-rose-50"
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-rose-100 text-rose-600">
                    <Download className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-zinc-900">
                      {messages.header.exportPngTitle}
                    </p>
                    <p className="text-[10px] text-zinc-500">
                      {messages.header.exportPngSub}
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setExportMenuOpen(false);
                    void handleOpenStencilModal();
                  }}
                  className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-left transition hover:bg-indigo-50"
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-100 text-indigo-600">
                    <Ruler className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-zinc-900">
                      {messages.header.exportStencilTitle}
                    </p>
                    <p className="text-[10px] text-zinc-500">
                      {format(messages.header.exportStencilSub, {
                        innerMm: innerMmCompact,
                      })}
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    void handleCopyFooterRecipeLink();
                  }}
                  className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-left transition hover:bg-zinc-100"
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-zinc-100 text-zinc-700">
                    {copiedFooterLink ? (
                      <Check className="h-4 w-4 text-emerald-600" />
                    ) : (
                      <Link2 className="h-4 w-4" />
                    )}
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-zinc-900">
                      {copiedFooterLink
                        ? messages.header.copyRecipeCopied
                        : messages.header.copyRecipeTitle}
                    </p>
                    <p className="text-[10px] text-zinc-500">
                      {messages.header.copyRecipeSub}
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setExportMenuOpen(false);
                    void handleOpenExportModal('share');
                  }}
                  className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-left transition hover:bg-zinc-100"
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-zinc-900 text-white">
                    <Share2 className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-zinc-900">
                      {messages.header.shareTitle}
                    </p>
                    <p className="text-[10px] text-zinc-500">
                      {messages.header.shareSub}
                    </p>
                  </div>
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* 精簡錯誤／複製／還原通知條 */}
      {errorMessage && (
        <div
          role="alert"
          className="flex shrink-0 items-center justify-between gap-2 border-b border-red-200 bg-red-50 px-3 py-1.5 text-[11px] font-medium text-red-700 lg:mb-3 lg:rounded-xl lg:border"
        >
          <span className="truncate">{errorMessage}</span>
          <button
            type="button"
            onClick={() => setErrorMessage(null)}
            aria-label={messages.banners.dismissAria}
            className="cursor-pointer rounded-full p-0.5 hover:bg-red-100"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {footerLinkNote && (
        <div
          role="status"
          className="flex shrink-0 items-center justify-between gap-2 border-b border-emerald-200 bg-emerald-50 px-3 py-1.5 text-[11px] font-medium text-emerald-800 lg:mb-3 lg:rounded-xl lg:border"
        >
          <span className="truncate">{footerLinkNote}</span>
          <button
            type="button"
            onClick={() => setFooterLinkNote(null)}
            aria-label={messages.banners.dismissAria}
            className="cursor-pointer rounded-full p-0.5 hover:bg-emerald-100"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Milestone 7：分享配方載入／本機自動暫存還原通知條 */}
      {recipeBanner && recipeBannerMessage && (
        <div
          role="status"
          className={`flex shrink-0 flex-wrap items-center justify-between gap-2 border-b px-3 py-1.5 text-[11px] lg:mb-3 lg:rounded-2xl lg:border lg:px-4 lg:py-2 lg:text-xs ${
            recipeBanner.kind === 'shared'
              ? 'border-rose-200 bg-rose-50/90 text-rose-900'
              : recipeBanner.kind === 'invalid_url'
                ? 'border-amber-200 bg-amber-50/90 text-amber-900'
                : 'border-indigo-200 bg-indigo-50/80 text-indigo-900'
          }`}
        >
          <div className="flex min-w-0 flex-1 items-center gap-1.5 font-medium">
            {recipeBanner.kind === 'shared' ? (
              <Link2 className="h-3.5 w-3.5 shrink-0 text-rose-500" />
            ) : recipeBanner.kind === 'invalid_url' ? (
              <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-600" />
            ) : (
              <History className="h-3.5 w-3.5 shrink-0 text-indigo-600" />
            )}
            <span className="truncate">{recipeBannerMessage}</span>
          </div>

          <div className="flex shrink-0 items-center gap-1">
            {recipeBanner.kind !== 'invalid_url' && (
              <button
                type="button"
                onClick={handleClearRestoredRecipe}
                className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-black/10 bg-white/90 px-2 py-0.5 text-[10.5px] font-semibold text-zinc-700 transition hover:bg-white hover:text-zinc-950"
              >
                <RotateCcw className="h-2.5 w-2.5" />
                {messages.banners.restoreDefault}
              </button>
            )}
            <button
              type="button"
              onClick={() => setRecipeBanner(null)}
              aria-label={messages.banners.dismissAria}
              className="cursor-pointer rounded-full p-0.5 text-current opacity-60 transition hover:bg-black/5 hover:opacity-100"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* =====================================================================
          主工作區：
          - 手機／窄版 (<1024px)：一屏雙區 App 式佈局（上方固定畫布 ＋ 可收合獨立捲動抽屜 ＋ 底部 4 分頁）
          - 桌機寬版 (>=1024px)：精簡三欄佈局（左欄風格／配件、中欄固定畫布、右欄調色盤／透明片）
         ===================================================================== */}
      <main className="flex min-h-0 flex-1 flex-col overflow-hidden lg:grid lg:grid-cols-[292px_minmax(0,1fr)_316px] lg:items-start lg:gap-5 lg:overflow-visible">
        {/* 【桌機左欄】風格 / 配件（不含上傳卡、不含透明片） */}
        <div className="hidden lg:order-1 lg:block">
          <LayerInspector sectionMode="all" {...sharedLayerProps} />
        </div>

        {/* 【共用唯一畫布實例】手機上半部固定可視（佔滿抽屜上方全部空間，收合工具時自動展開滿版）；桌機中欄 Sticky */}
        <div className="order-1 min-h-0 flex-1 lg:sticky lg:top-5 lg:order-2 lg:h-auto lg:max-h-none lg:flex-none">
          <B8Stage
            imageUrl={cardSource.url}
            imageLabel={
              cardSource.source === 'demo'
                ? messages.header.demoCardLabel
                : `${messages.stage.localBadge}: ${cardSource.fileName ?? ''}`
            }
            isToolsCollapsed={isMobileToolsCollapsed}
            canvasBg={canvasBg}
            activeColorHex={ambientGlowHex}
            design={design}
            customAssets={customAssets}
            customOverlay={customOverlay}
            customFabricTexture={customFabricTexture}
            innerControlMode={innerControlMode}
            photoTransform={photoTransform}
            photoNaturalSize={photoNaturalSize}
            selectedTarget={selectedTarget}
            onChangeCanvasBg={handleChangeCanvasBg}
            onChangeInnerControlMode={handleChangeInnerControlMode}
            onPhotoTransformChange={handlePhotoTransformChange}
            onPhotoZoomChange={handlePhotoZoomChange}
            onResetPhotoTransform={handleResetPhotoTransform}
            onOverlayTransformChange={handleOverlayTransformChange}
            onOverlayZoomChange={handleOverlayZoomChange}
            onResetOverlayTransform={handleResetOverlayTransform}
            onPhotoNaturalSizeChange={handlePhotoNaturalSizeChange}
            onSelectTarget={(target) =>
              handleSelectTarget(target, { source: 'canvas' })
            }
            onMoveDecorItem={handleMoveDecorItem}
            onTransformDecorItem={handleTransformDecorItem}
            onToggleDecorFlipX={handleToggleDecorFlipX}
            onDuplicateDecorItem={handleDuplicateDecorItem}
            onRemoveDecorItem={handleRemoveDecorItem}
            onFileDrop={handleSelectFile}
            activeBrushType={activeBrushType}
            activeBrushPreviewColor={
              activeBrushType
                ? resolveSmartAccessoryColors(
                    activeBrushType,
                    activePalette,
                    supportSeedHex
                  ).color
                : '#FFFFFF'
            }
            activeBrushPreviewScale={getPathBrushScaleForPreset(
              brushWidthPreset,
              activeBrushType
            )}
            onCancelBrushMode={() => setActiveBrushType(null)}
            onCommitPathBrush={handleCommitPathBrush}
            onUpdatePathBrushCurve={handleUpdatePathBrushCurve}
            activeStampType={activeStampType}
            activeStampPreviewColor={
              activeStampType
                ? resolveSmartAccessoryColors(
                    activeStampType,
                    activePalette,
                    supportSeedHex
                  ).color
                : '#FFFFFF'
            }
            activeStampPreviewScale={getStampScaleForPreset(stampSizePreset)}
            activeStampCount={
              activeStampType
                ? design.decorItems.filter((i) => i.typeId === activeStampType).length
                : 0
            }
            activeStampMaxCount={
              activeStampType ? ACCESSORY_REGISTRY[activeStampType].maxCount : 16
            }
            onCancelStampMode={() => setActiveStampType(null)}
            onStampAtPoint={handleStampAtPoint}
            onDropAccessoryAtPoint={handleDropAccessoryAtPoint}
          />
        </div>

        {/* 【桌機右欄】調色盤 / 透明片 */}
        <div className="hidden lg:order-3 lg:flex lg:flex-col lg:gap-4">
          <SwatchPanel {...sharedSwatchProps} />
          <OverlayPanel {...sharedOverlayProps} />
        </div>

        {/* 【手機／窄版專屬】三段高度工具抽屜（收合 0% ↔ 標準 35% ↔ 加高瀏覽 62%，挑選物件或配方後自動回 35%） */}
        <div
          data-drawer-height={mobileDrawerHeight}
          className={`order-2 flex shrink-0 flex-col bg-white transition-[height] duration-200 ease-out lg:hidden ${
            mobileDrawerHeight === 'collapsed'
              ? 'h-auto'
              : mobileDrawerHeight === 'tall'
                ? 'h-[62dvh] max-h-[65dvh] min-h-[296px]'
                : 'h-[35dvh] max-h-[38dvh] min-h-[192px]'
          }`}
        >
          {/* 情境快選色條：畫布有選取目標且目前不在調色盤分頁時顯示，3 應援配方色 ＋ 預設金／銀／玫金與最近使用色（最多 5 色） */}
          {effectiveTarget &&
            selectedTargetInfo.label &&
            mobileToolTab !== 'palette' && (
              <MobileQuickSwatchBar
                targetLabel={selectedTargetInfo.label}
                activeColorHex={selectedTargetInfo.color}
                dualColor={selectedTargetInfo.dualColor}
                recipeColors={quickStripColors.recipeColors}
                extraColors={quickStripColors.extraColors}
                onChangeColorChannel={setSelectedColorChannel}
                onPaintColor={handlePaintTargetColor}
                onOpenFullPalette={() => {
                  setColorPanelTab('part_color');
                  setMobileToolTab('palette');
                  setMobileDrawerHeight((prev) =>
                    prev === 'collapsed' ? 'standard' : prev
                  );
                }}
              />
            )}

          {/* 抽屜頂條：目前分頁標題 ＋ 三段高度切換（加高／恢復高度 ＋ 收合／展開） */}
          <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[#f0e4e0] bg-zinc-50/90 px-3 py-1.5">
            <span className="truncate text-[11px] font-bold text-zinc-700">
              {isMobileToolsCollapsed
                ? messages.mobile.collapsedHint
                : mobileTabLabels[mobileToolTab]}
            </span>
            <div className="flex shrink-0 items-center gap-1.5">
              {!isMobileToolsCollapsed && (
                <button
                  type="button"
                  onClick={() =>
                    setMobileDrawerHeight((prev) =>
                      prev === 'tall' ? 'standard' : 'tall'
                    )
                  }
                  aria-pressed={mobileDrawerHeight === 'tall'}
                  title={
                    mobileDrawerHeight === 'tall'
                      ? messages.mobile.normalHeightToolsAria
                      : messages.mobile.tallToolsAria
                  }
                  className={`inline-flex cursor-pointer items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold shadow-2xs transition ${
                    mobileDrawerHeight === 'tall'
                      ? 'border-rose-300 bg-rose-50 text-rose-700'
                      : 'border-zinc-200 bg-white text-zinc-600 hover:border-rose-300 hover:text-rose-600'
                  }`}
                >
                  {mobileDrawerHeight === 'tall' ? (
                    <>
                      <Minimize2 className="h-3 w-3" />
                      {messages.mobile.normalHeightTools}
                    </>
                  ) : (
                    <>
                      <Maximize2 className="h-3 w-3" />
                      {messages.mobile.tallTools}
                    </>
                  )}
                </button>
              )}
              <button
                type="button"
                onClick={() =>
                  setMobileDrawerHeight((prev) =>
                    prev === 'collapsed' ? 'standard' : 'collapsed'
                  )
                }
                aria-expanded={!isMobileToolsCollapsed}
                title={
                  isMobileToolsCollapsed
                    ? messages.mobile.expandToolsAria
                    : messages.mobile.collapseToolsAria
                }
                className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-zinc-200 bg-white px-2.5 py-0.5 text-[11px] font-semibold text-zinc-700 shadow-2xs transition hover:border-rose-300 hover:text-rose-600"
              >
                {isMobileToolsCollapsed ? (
                  <>
                    <ChevronUp className="h-3.5 w-3.5 text-rose-500" />
                    {messages.mobile.expandTools}
                  </>
                ) : (
                  <>
                    <ChevronDown className="h-3.5 w-3.5 text-zinc-500" />
                    {messages.mobile.collapseTools}
                  </>
                )}
              </button>
            </div>
          </div>

          {!isMobileToolsCollapsed && (
            <div className="min-h-0 flex-1 overflow-y-auto px-3 py-2.5">
              {mobileToolTab === 'border' && (
                <LayerInspector
                  sectionMode="border_only"
                  borderless
                  mobileCompact
                  {...sharedLayerProps}
                />
              )}
              {mobileToolTab === 'overlay' && (
                <OverlayPanel
                  borderless
                  {...sharedOverlayProps}
                  onOpenTintPalette={() => {
                    setSelectedTarget(null);
                    setInnerControlMode('overlay');
                    setColorPanelTab('part_color');
                    setMobileToolTab('palette');
                    snapMobileDrawerFromTall();
                  }}
                />
              )}
              {mobileToolTab === 'accessories' && (
                <LayerInspector
                  sectionMode="accessories_only"
                  borderless
                  mobileCompact
                  {...sharedLayerProps}
                />
              )}
              {mobileToolTab === 'palette' && (
                <SwatchPanel
                  borderless
                  mobileCompact
                  {...sharedSwatchProps}
                />
              )}
            </div>
          )}
        </div>

        {/* 【手機／窄版專屬】底部固定 4 分頁導覽列：邊框 / 配件 / 透明片 / 調色盤 */}
        <nav
          aria-label={messages.mobile.navAria}
          className="order-3 grid shrink-0 grid-cols-4 border-t border-[#efe2de] bg-white/98 shadow-[0_-4px_16px_-10px_rgba(24,24,27,0.12)] lg:hidden"
        >
          {(
            [
              {
                id: 'border' as const,
                label: messages.mobile.tabBorder,
                icon: Frame,
                badge: null,
              },
              {
                id: 'accessories' as const,
                label: messages.mobile.tabAccessories,
                icon: Shapes,
                badge:
                  design.decorItems.length > 0
                    ? String(design.decorItems.length)
                    : null,
              },
              {
                id: 'overlay' as const,
                label: messages.mobile.tabOverlay,
                icon: Layers,
                badge: customOverlay ? 'dot-indigo' : null,
              },
              {
                id: 'palette' as const,
                label: messages.mobile.tabPalette,
                icon: Palette,
                badge: effectiveTarget ? 'dot-rose' : null,
              },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const isActive =
              !isMobileToolsCollapsed && mobileToolTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleSelectMobileTab(tab.id)}
                aria-pressed={isActive}
                className={`relative flex cursor-pointer flex-col items-center justify-center gap-0.5 py-2 text-[11px] font-bold transition ${
                  tab.id === 'palette' ? 'border-l border-[#efe2de]' : ''
                } ${
                  isActive
                    ? 'text-rose-600'
                    : 'text-zinc-500 hover:text-zinc-800'
                }`}
              >
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-4 top-0 h-0.5 rounded-b-full bg-rose-500"
                  />
                )}
                <span className="relative">
                  <Icon className="h-4.5 w-4.5" />
                  {tab.badge === 'dot-indigo' && (
                    <span className="absolute -top-0.5 -right-1.5 h-2 w-2 rounded-full bg-indigo-500 ring-2 ring-white" />
                  )}
                  {tab.badge === 'dot-rose' && (
                    <span className="absolute -top-0.5 -right-1.5 h-2 w-2 rounded-full bg-rose-500 ring-2 ring-white" />
                  )}
                  {tab.badge &&
                    tab.badge !== 'dot-indigo' &&
                    tab.badge !== 'dot-rose' && (
                      <span className="absolute -top-1.5 -right-3 rounded-full bg-zinc-200 px-1 font-mono text-[8.5px] leading-tight font-bold text-zinc-700">
                        {tab.badge}
                      </span>
                    )}
                </span>
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>

        {/* 【手機／窄版專屬】精簡頁尾網站導覽（與桌機版、關於／隱私頁保持一致） */}
        <footer className="order-4 flex shrink-0 items-center justify-between gap-2 border-t border-[#f3e7e3] bg-[#fdf8f6] px-3 py-1 pb-[max(4px,env(safe-area-inset-bottom))] text-[10.5px] text-zinc-500 lg:hidden">
          <span className="shrink-0 whitespace-nowrap text-zinc-400">
            {format(messages.footer.mobileShortCopyright, { year: 2026 })}
          </span>
          <nav
            aria-label={messages.footer.siteInfoHeading}
            className="flex shrink-0 items-center gap-3"
          >
            <a
              href={resolveStaticRoute('/about/')}
              onClick={(e) => handleProgressiveInfoLinkClick(e, 'guide')}
              className="whitespace-nowrap font-medium text-zinc-600 transition hover:text-rose-600"
            >
              {messages.footer.aboutGuide}
            </a>
            <a
              href={resolveStaticRoute('/privacy/')}
              onClick={(e) => handleProgressiveInfoLinkClick(e, 'privacy')}
              className="whitespace-nowrap font-medium text-zinc-600 transition hover:text-rose-600"
            >
              {messages.footer.privacyPolicy}
            </a>
          </nav>
        </footer>
      </main>

      {/* Milestone 10：桌機專屬安全廣告版位（未設定環境變數時自動收合）與關於／隱私頁尾 */}
      <div className="hidden lg:mt-6 lg:flex lg:flex-col lg:gap-4">
        <AdSenseSlot placement="studioFooter" />
        <footer className="flex items-center justify-between gap-4 border-t border-[#efe2de] pt-3.5 pb-1 text-xs text-zinc-500">
          <p className="inline-flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
            <span>{format(messages.footer.copyright, { year: 2026 })}</span>
          </p>
          <nav
            aria-label={messages.footer.siteInfoHeading}
            className="flex items-center gap-4"
          >
            <a
              href={resolveStaticRoute('/about/')}
              onClick={(e) => handleProgressiveInfoLinkClick(e, 'guide')}
              className="inline-flex items-center gap-1 font-medium text-zinc-600 transition hover:text-rose-600"
            >
              <BookOpen className="h-3.5 w-3.5" />
              <span>{messages.footer.aboutGuide}</span>
            </a>
            <a
              href={resolveStaticRoute('/privacy/')}
              onClick={(e) => handleProgressiveInfoLinkClick(e, 'privacy')}
              className="inline-flex items-center gap-1 font-medium text-zinc-600 transition hover:text-rose-600"
            >
              <Shield className="h-3.5 w-3.5" />
              <span>{messages.footer.privacyPolicy}</span>
            </a>
          </nav>
        </footer>
      </div>

      {/* Milestone 4 & 7：PNG 施工圖匯出、社群分享與配方網址帶入切換彈窗 */}
      <ExportShareModal
        isOpen={exportModalOpen}
        initialFocus={exportModalFocus}
        isRendering={isRenderingPng}
        renderError={exportError}
        result={exportResult}
        templateId={design.templateId}
        carrierId={design.carrierId}
        activePalette={activePalette}
        decorCount={design.decorItems.length}
        recipeShareUrl={recipeShareUrl}
        siteUrl={publicSiteUrl}
        nonShareableSummary={nonShareableSummary}
        onClose={() => setExportModalOpen(false)}
        onRetryRender={() => void handleOpenExportModal(exportModalFocus)}
      />

      {/* Milestone 5 & 11：A4 一紙雙用 1:1 描圖底紙＋材料清單／開工步驟＋找材料／看教學彈窗 */}
      <StencilExportModal
        isOpen={stencilModalOpen}
        isRendering={isRenderingStencil}
        renderError={stencilError}
        result={stencilResult}
        colorMode={stencilColorMode}
        includePhotoInRef={stencilIncludePhoto}
        design={design}
        customOverlay={customOverlay}
        templateId={design.templateId}
        carrierId={design.carrierId}
        onChangeColorMode={(mode) => void generateStencil(mode, stencilIncludePhoto)}
        onToggleIncludePhotoInRef={(include) =>
          void generateStencil(stencilColorMode, include)
        }
        onRetryRender={() =>
          void generateStencil(stencilColorMode, stencilIncludePhoto)
        }
        onClose={() => setStencilModalOpen(false)}
      />

      {/* 漸進增強站內資訊彈窗：頂欄「?」與頁尾「使用指南／隱私權政策」共用 */}
      <StudioInfoModal
        mode={activeInfoModal}
        onClose={() => setActiveInfoModal(null)}
      />

      {/* 頂欄重整按鈕二次確認彈窗：避免誤觸清除小卡與畫布設計（保留我的配方收藏） */}
      {resetConfirmOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={messages.header.resetConfirmTitle}
          onClick={() => setResetConfirmOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/55 p-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm overflow-hidden rounded-2xl border border-[#efe2dd] bg-white shadow-2xl"
          >
            <div className="flex items-start gap-3 p-5">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
                <RotateCcw className="h-5 w-5" />
              </span>
              <div className="min-w-0 flex-1">
                <h2 className="text-sm font-bold text-zinc-900">
                  {messages.header.resetConfirmTitle}
                </h2>
                <p className="mt-1.5 text-xs leading-relaxed text-zinc-600">
                  {messages.header.resetConfirmBody}
                </p>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2 border-t border-zinc-100 bg-zinc-50/80 px-5 py-3">
              <button
                type="button"
                onClick={() => setResetConfirmOpen(false)}
                className="cursor-pointer rounded-xl border border-zinc-200 bg-white px-3.5 py-2 text-xs font-semibold text-zinc-700 transition hover:bg-zinc-100"
              >
                {messages.header.resetConfirmCancel}
              </button>
              <button
                type="button"
                onClick={() => {
                  setResetConfirmOpen(false);
                  handleClearRestoredRecipe();
                }}
                className="cursor-pointer rounded-xl bg-rose-500 px-3.5 py-2 text-xs font-bold text-white shadow-2xs transition hover:bg-rose-600"
              >
                {messages.header.resetConfirmOk}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
