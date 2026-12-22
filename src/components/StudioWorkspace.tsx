'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Download, Share2, ShieldCheck, Sparkles } from 'lucide-react';
import {
  addAccessoryInstance,
  clampDecorPosition,
  clampDecorScale,
  createTemplateDesign,
  getNextCyclingInstanceId,
  pushRecentCustomColor,
  recolorDesignPreservingLayout,
  recolorDesignWithPalette,
} from '@/data/templates';
import { trackEvent } from '@/lib/analytics';
import {
  computePhotoCoverLayout,
  DEFAULT_PHOTO_TRANSFORM,
} from '@/lib/b8Geometry';
import { generateSupportPaletteList } from '@/lib/colorEngine';
import { defaultColorExtractor, extractSwatchesFromUrl } from '@/lib/colorExtractor';
import {
  renderBlueprintPng,
  type ExportBlueprintResult,
} from '@/lib/exportCard';
import type {
  AccessoryTypeId,
  CardDesignState,
  PhotoTransform,
  SelectedTarget,
  TemplateStyleId,
} from '@/types/canvas';
import type {
  ColorExtractor,
  ColorPalette,
  ExtractedSwatch,
  PaletteStyleId,
} from '@/types/color';
import { B8Stage } from './B8Stage';
import { CardUploader } from './CardUploader';
import { ExportShareModal } from './ExportShareModal';
import { LayerInspector } from './LayerInspector';
import { SwatchPanel, type ColorPanelTab } from './SwatchPanel';

const DEMO_CARD_URL = `${process.env.NEXT_PUBLIC_BASE_PATH ?? ''}/demo-card.svg`;

interface CardSourceState {
  url: string;
  source: 'demo' | 'file';
  fileName?: string;
}

interface StudioWorkspaceProps {
  /** 可注入自訂取色模組（解耦設計，便於後續演算法替換） */
  colorExtractor?: ColorExtractor;
}

export function StudioWorkspace({
  colorExtractor = defaultColorExtractor,
}: StudioWorkspaceProps) {
  const [cardSource, setCardSource] = useState<CardSourceState>({
    url: DEMO_CARD_URL,
    source: 'demo',
  });
  const [photoNaturalSize, setPhotoNaturalSize] = useState<{
    width: number;
    height: number;
  }>({ width: 690, height: 980 });
  const [photoTransform, setPhotoTransform] = useState<PhotoTransform>(
    DEFAULT_PHOTO_TRANSFORM
  );
  const [extractNonce, setExtractNonce] = useState<number>(0);
  const [isPhotoCropDirty, setIsPhotoCropDirty] = useState<boolean>(false);

  const [swatches, setSwatches] = useState<ExtractedSwatch[]>([]);
  const [recentCustomColors, setRecentCustomColors] = useState<string[]>([]);

  // 右側面板分頁（全域整卡配方 vs. 單件換色）
  const [colorPanelTab, setColorPanelTab] =
    useState<ColorPanelTab>('global_recipe');

  // OKLCH 應援配色基準色與風格狀態
  const [supportSeedHex, setSupportSeedHex] = useState<string>('#E87996');
  const [supportSeedSource, setSupportSeedSource] = useState<
    'extracted' | 'custom'
  >('extracted');
  const [activePaletteStyleId, setActivePaletteStyleId] =
    useState<PaletteStyleId>('idol_stage');

  const [isExtracting, setIsExtracting] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [showSafeZone, setShowSafeZone] = useState<boolean>(false);

  // Milestone 4：PNG 施工圖匯出與社群分享彈窗狀態
  const [exportModalOpen, setExportModalOpen] = useState<boolean>(false);
  const [exportModalFocus, setExportModalFocus] = useState<'export' | 'share'>('export');
  const [isRenderingPng, setIsRenderingPng] = useState<boolean>(false);
  const [exportError, setExportError] = useState<string | null>(null);
  const [exportResult, setExportResult] = useState<ExportBlueprintResult | null>(null);

  // B8 卡套設計狀態與選取目標
  const [design, setDesign] = useState<CardDesignState>(() => {
    const initialPalettes = generateSupportPaletteList('#E87996');
    return recolorDesignWithPalette(
      createTemplateDesign('ribbon_ita'),
      initialPalettes[0]
    );
  });
  const [selectedTarget, setSelectedTarget] = useState<SelectedTarget>(null);

  // 即時由 OKLCH 引擎計算 3 套 60:30:10 應援配色方案
  const palettes = useMemo(
    () => generateSupportPaletteList(supportSeedHex),
    [supportSeedHex]
  );
  const activePalette = useMemo(
    () => palettes.find((p) => p.styleId === activePaletteStyleId) ?? palettes[0],
    [activePaletteStyleId, palettes]
  );

  const objectUrlRef = useRef<string | null>(null);
  const pendingAppliedCustomHexRef = useRef<string | null>(null);
  const hasSeededInitialDesignRef = useRef<boolean>(false);
  const photoTransformRef = useRef<PhotoTransform>(DEFAULT_PHOTO_TRANSFORM);
  photoTransformRef.current = photoTransform;

  useEffect(() => {
    return () => {
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
        objectUrlRef.current = null;
      }
    };
  }, []);

  // 當切換小卡圖片或使用者手動點擊「重新抓色」時，依目前可視 69:98 裁切範圍提取 3 主色票
  useEffect(() => {
    let cancelled = false;
    setIsExtracting(true);
    setErrorMessage(null);

    extractSwatchesFromUrl(
      cardSource.url,
      colorExtractor,
      3,
      photoTransformRef.current
    )
      .then((extracted) => {
        if (cancelled) return;
        setSwatches(extracted);
        setIsPhotoCropDirty(false);
        if (extracted.length > 0) {
          setSupportSeedHex(extracted[0].hex);
          setSupportSeedSource('extracted');
          if (!hasSeededInitialDesignRef.current) {
            hasSeededInitialDesignRef.current = true;
            const seededPalettes = generateSupportPaletteList(extracted[0].hex);
            setDesign((prev) => recolorDesignWithPalette(prev, seededPalettes[0]));
          }
        }
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setErrorMessage(
          err instanceof Error ? err.message : '取色過程發生錯誤，請重新上傳圖片'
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
  }, [cardSource.url, colorExtractor, extractNonce]);

  const selectedTargetInfo = useMemo(() => {
    if (!selectedTarget) return { label: null, color: null };
    if (selectedTarget.kind === 'border_segment') {
      const seg = design.borderSegments.find(
        (s) => s.id === selectedTarget.segmentId
      );
      return { label: seg?.label ?? null, color: seg?.color ?? null };
    }
    const item = design.decorItems.find(
      (i) => i.instanceId === selectedTarget.instanceId
    );
    return { label: item?.label ?? null, color: item?.color ?? null };
  }, [design.borderSegments, design.decorItems, selectedTarget]);

  const flushPendingCustomColor = () => {
    const pending = pendingAppliedCustomHexRef.current;
    if (!pending) return;
    pendingAppliedCustomHexRef.current = null;
    setRecentCustomColors((prev) => pushRecentCustomColor(prev, pending, 5));
  };

  const applyColorToSelectedTarget = (hex: string): boolean => {
    const upper = hex.toUpperCase();
    if (!selectedTarget) return false;

    if (selectedTarget.kind === 'border_segment') {
      setDesign((prev) => ({
        ...prev,
        borderSegments: prev.borderSegments.map((seg) =>
          seg.id === selectedTarget.segmentId ? { ...seg, color: upper } : seg
        ),
      }));
      return true;
    }

    setDesign((prev) => ({
      ...prev,
      decorItems: prev.decorItems.map((item) =>
        item.instanceId === selectedTarget.instanceId ? { ...item, color: upper } : item
      ),
    }));
    return true;
  };

  const handleSelectTarget = (target: SelectedTarget) => {
    flushPendingCustomColor();
    setSelectedTarget(target);
    // 點擊畫布配件或邊框時自動切到「單件換色」分頁；取消選取時自動回到「整卡應援配方」
    if (target) {
      setColorPanelTab('part_color');
    } else {
      setColorPanelTab('global_recipe');
    }
  };

  const handleColorPanelTabChange = (tab: ColorPanelTab) => {
    flushPendingCustomColor();
    setColorPanelTab(tab);
    // 手動切回「整卡應援配方」時清除畫布單件選取框，避免視覺殘留造成模式混淆
    if (tab === 'global_recipe') {
      setSelectedTarget(null);
    }
  };

  const handlePhotoTransformChange = (next: PhotoTransform) => {
    setPhotoTransform(next);
    setIsPhotoCropDirty(true);
  };

  const handlePhotoZoomChange = (nextZoom: number) => {
    const clamped = computePhotoCoverLayout(
      photoNaturalSize.width,
      photoNaturalSize.height,
      {
        zoom: nextZoom,
        offsetX: photoTransform.offsetX,
        offsetY: photoTransform.offsetY,
      }
    );
    setPhotoTransform(clamped.transform);
    setIsPhotoCropDirty(true);
  };

  const handleResetPhotoTransform = () => {
    setPhotoTransform(DEFAULT_PHOTO_TRANSFORM);
    setIsPhotoCropDirty(true);
  };

  const handleReExtractColors = () => {
    setExtractNonce((n) => n + 1);
  };

  const handlePhotoNaturalSizeChange = (width: number, height: number) => {
    setPhotoNaturalSize({ width, height });
    setPhotoTransform((prev) => {
      const clamped = computePhotoCoverLayout(width, height, prev);
      return clamped.transform;
    });
  };

  const handleSelectFile = (file: File) => {
    if (!file.type.startsWith('image/')) {
      setErrorMessage('請選擇圖片檔案（支援 JPG、PNG、WebP 等格式）');
      return;
    }

    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
    }
    const nextUrl = URL.createObjectURL(file);
    objectUrlRef.current = nextUrl;

    setErrorMessage(null);
    photoTransformRef.current = DEFAULT_PHOTO_TRANSFORM;
    setPhotoTransform(DEFAULT_PHOTO_TRANSFORM);
    setIsPhotoCropDirty(false);
    setCardSource({
      url: nextUrl,
      source: 'file',
      fileName: file.name,
    });
    trackEvent({
      name: 'upload_image',
      params: { source: 'file', extractedCount: 3 },
    });
  };

  const handleResetToDemo = () => {
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
    setErrorMessage(null);
    photoTransformRef.current = DEFAULT_PHOTO_TRANSFORM;
    setPhotoTransform(DEFAULT_PHOTO_TRANSFORM);
    setIsPhotoCropDirty(false);
    setCardSource({
      url: DEMO_CARD_URL,
      source: 'demo',
    });
  };

  // --- Tab 1（全域）：選擇提取主色或自訂基準色 → 即時重算並套用目前 OKLCH 風格 ---
  const applySeedHexToCurrentStyle = (
    hex: string,
    source: 'extracted' | 'custom'
  ) => {
    const upper = hex.toUpperCase();
    setSupportSeedHex(upper);
    setSupportSeedSource(source);
    const nextPalettes = generateSupportPaletteList(upper);
    const matched =
      nextPalettes.find((p) => p.styleId === activePaletteStyleId) ??
      nextPalettes[0];
    setDesign((prev) => recolorDesignWithPalette(prev, matched));
  };

  const handleSelectExtractedSeed = (swatch: ExtractedSwatch) => {
    applySeedHexToCurrentStyle(swatch.hex, 'extracted');
  };

  const handleChangeCustomSeed = (hex: string) => {
    applySeedHexToCurrentStyle(hex, 'custom');
  };

  const handleSelectPaletteStyle = (palette: ColorPalette) => {
    flushPendingCustomColor();
    setActivePaletteStyleId(palette.styleId);
    setDesign((prev) => recolorDesignWithPalette(prev, palette));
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
    applyColorToSelectedTarget(hex);
  };

  const handlePreviewPartCustomColor = (hex: string) => {
    const upper = hex.toUpperCase();
    const applied = applyColorToSelectedTarget(upper);
    pendingAppliedCustomHexRef.current = applied ? upper : null;
  };

  const handleCommitPartCustomColor = (hex: string) => {
    const upper = hex.toUpperCase();
    const applied = applyColorToSelectedTarget(upper);
    pendingAppliedCustomHexRef.current = null;
    if (applied) {
      setRecentCustomColors((prev) => pushRecentCustomColor(prev, upper, 5));
    }
  };

  const handleSelectRecentCustomColor = (hex: string) => {
    const upper = hex.toUpperCase();
    pendingAppliedCustomHexRef.current = null;
    const applied = applyColorToSelectedTarget(upper);
    if (applied) {
      setRecentCustomColors((prev) => pushRecentCustomColor(prev, upper, 5));
    }
  };

  const handleSelectTemplate = (templateId: TemplateStyleId) => {
    flushPendingCustomColor();
    const baseDesign = createTemplateDesign(templateId);
    setDesign(
      activePalette
        ? recolorDesignWithPalette(baseDesign, activePalette)
        : recolorDesignPreservingLayout(
            baseDesign,
            swatches.map((s) => s.hex)
          )
    );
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

  /** 主色重配：先依目前小卡可視範圍重新抓色，再以當前 OKLCH 風格套色（保留排版位置與數量） */
  const handleAutoColorTemplate = async () => {
    flushPendingCustomColor();
    setIsExtracting(true);
    setErrorMessage(null);

    try {
      const extracted = await extractSwatchesFromUrl(
        cardSource.url,
        colorExtractor,
        3,
        photoTransformRef.current
      );
      setSwatches(extracted);
      setIsPhotoCropDirty(false);
      if (extracted.length > 0) {
        const nextSeed = extracted[0].hex;
        setSupportSeedHex(nextSeed);
        setSupportSeedSource('extracted');
        const freshPalettes = generateSupportPaletteList(nextSeed);
        const targetPalette =
          freshPalettes.find((p) => p.styleId === activePaletteStyleId) ??
          freshPalettes[0];
        setDesign((prev) => recolorDesignWithPalette(prev, targetPalette));
      }
    } catch (err: unknown) {
      setErrorMessage(
        err instanceof Error ? err.message : '重新抓色失敗，請再試一次'
      );
    } finally {
      setIsExtracting(false);
    }
  };

  /** 重置排版：將目前風格恢復為預設位置、大小、角度與預設配件數量，套用目前 OKLCH 配色 */
  const handleResetLayout = () => {
    flushPendingCustomColor();
    const baseDesign = createTemplateDesign(design.templateId);
    setDesign(
      activePalette
        ? recolorDesignWithPalette(baseDesign, activePalette)
        : recolorDesignPreservingLayout(
            baseDesign,
            swatches.map((s) => s.hex)
          )
    );
    setSelectedTarget(null);
    setColorPanelTab('global_recipe');
  };

  const handleToggleCreamGlueMode = (mode: 'single' | 'dual') => {
    setDesign((prev) => {
      if (prev.templateId !== 'cream_glue' || prev.borderSegments.length < 2) return prev;
      const oddColor = prev.borderSegments[0].color;
      const paletteSecondary = activePalette?.swatches.secondary.hex ?? '#FFF5EB';
      const dualAltColor =
        oddColor.toUpperCase() === paletteSecondary.toUpperCase()
          ? '#FFF5EB'
          : paletteSecondary;

      return {
        ...prev,
        borderSegments: prev.borderSegments.map((seg) =>
          seg.id === 'cream_even'
            ? { ...seg, color: mode === 'single' ? oddColor : dualAltColor }
            : seg
        ),
      };
    });
  };

  const handleMoveDecorItem = (instanceId: string, x: number, y: number) => {
    const clamped = clampDecorPosition(x, y);
    setDesign((prev) => ({
      ...prev,
      decorItems: prev.decorItems.map((item) =>
        item.instanceId === instanceId
          ? { ...item, x: clamped.x, y: clamped.y }
          : item
      ),
    }));
  };

  const handleNudgeDecorItem = (instanceId: string, dx: number, dy: number) => {
    setDesign((prev) => ({
      ...prev,
      decorItems: prev.decorItems.map((item) => {
        if (item.instanceId !== instanceId) return item;
        const clamped = clampDecorPosition(item.x + dx, item.y + dy);
        return { ...item, x: clamped.x, y: clamped.y };
      }),
    }));
  };

  const handleSetDecorScale = (instanceId: string, scale: number) => {
    const clamped = clampDecorScale(scale);
    setDesign((prev) => ({
      ...prev,
      decorItems: prev.decorItems.map((item) =>
        item.instanceId === instanceId ? { ...item, scale: clamped } : item
      ),
    }));
  };

  const handleSetDecorRotation = (instanceId: string, rotation: number) => {
    setDesign((prev) => ({
      ...prev,
      decorItems: prev.decorItems.map((item) =>
        item.instanceId === instanceId ? { ...item, rotation } : item
      ),
    }));
  };

  const handleAddAccessory = (typeId: AccessoryTypeId) => {
    flushPendingCustomColor();
    const defaultNewColor =
      activePalette?.swatches.primary.hex ?? supportSeedHex;
    const result = addAccessoryInstance(design, typeId, defaultNewColor);
    if (!result.addedItem) return;
    setDesign(result.design);
    setSelectedTarget({
      kind: 'decor_item',
      instanceId: result.addedItem.instanceId,
    });
    setColorPanelTab('part_color');
  };

  const handleCycleSelectAccessoryType = (typeId: AccessoryTypeId) => {
    const currentId =
      selectedTarget?.kind === 'decor_item' ? selectedTarget.instanceId : null;
    const nextId = getNextCyclingInstanceId(design.decorItems, typeId, currentId);
    if (!nextId) return;
    handleSelectTarget({ kind: 'decor_item', instanceId: nextId });
  };

  const handleRemoveDecorItem = (instanceId: string) => {
    flushPendingCustomColor();
    setDesign((prev) => ({
      ...prev,
      decorItems: prev.decorItems.filter((item) => item.instanceId !== instanceId),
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
    const result = addAccessoryInstance(design, sourceItem.typeId, sourceItem.color);
    if (!result.addedItem) return;
    const clonedWithScale = {
      ...result.design,
      decorItems: result.design.decorItems.map((item) =>
        item.instanceId === result.addedItem?.instanceId
          ? { ...item, scale: sourceItem.scale }
          : item
      ),
    };
    setDesign(clonedWithScale);
    setSelectedTarget({
      kind: 'decor_item',
      instanceId: result.addedItem.instanceId,
    });
    setColorPanelTab('part_color');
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
        err instanceof Error ? err.message : '施工圖合成失敗，請再試一次'
      );
    } finally {
      setIsRenderingPng(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-dvh max-w-6xl flex-col px-4 py-4 sm:px-6 sm:py-6">
      {/* 頁首導覽列 */}
      <header className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-rose-500 text-white shadow-sm">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-base font-bold tracking-tight text-zinc-900 sm:text-xl">
              推活 B8 硬卡套試妝工作室
            </h1>
            <p className="text-xs text-zinc-500">
              上傳小卡 → 應援配色配方 → 兩層 SVG 自由試妝
            </p>
          </div>
        </div>

        <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700">
          <ShieldCheck className="h-3.5 w-3.5" />
          照片全程僅於裝置本機處理
        </div>
      </header>

      {/* 主工作區：手機依序「上傳小卡 → 畫布 → 配色 → 風格配件」；桌機左欄「上傳＋風格配件」、中欄「畫布」、右欄「配色」 */}
      <main className="grid flex-1 grid-cols-1 items-start gap-4 lg:grid-cols-[292px_minmax(0,1fr)_316px] lg:grid-rows-[auto_1fr] lg:gap-5">
        {/* 第一步：精簡版上傳偶像小卡（手機最頂端、桌機左欄最上方） */}
        <div className="order-1 lg:col-start-1 lg:row-start-1">
          <CardUploader
            source={cardSource.source}
            fileName={cardSource.fileName}
            errorMessage={errorMessage}
            photoTransform={photoTransform}
            onSelectFile={handleSelectFile}
            onResetToDemo={handleResetToDemo}
            onPhotoZoomChange={handlePhotoZoomChange}
            onResetPhotoTransform={handleResetPhotoTransform}
          />
        </div>

        {/* 左欄下方（手機第四位）：卡套風格與畫板小配件 */}
        <div className="order-4 lg:col-start-1 lg:row-start-2">
          <LayerInspector
            templateId={design.templateId}
            borderSegments={design.borderSegments}
            decorItems={design.decorItems}
            selectedTarget={selectedTarget}
            isReExtracting={isExtracting}
            onSelectTemplate={handleSelectTemplate}
            onAutoColorTemplate={() => {
              void handleAutoColorTemplate();
            }}
            onResetLayout={handleResetLayout}
            onCycleSelectAccessoryType={handleCycleSelectAccessoryType}
            onAddAccessory={handleAddAccessory}
            onNudgeDecorItem={handleNudgeDecorItem}
          />
        </div>

        {/* 中欄：純粹置中 B8 硬卡套雙層 SVG 互動畫布 */}
        <div className="order-2 lg:sticky lg:top-6 lg:col-start-2 lg:row-span-2 lg:row-start-1">
          <B8Stage
            imageUrl={cardSource.url}
            imageLabel={
              cardSource.source === 'demo'
                ? '預設無版權示範小卡'
                : `本機小卡：${cardSource.fileName ?? '未命名圖片'}`
            }
            isDemo={cardSource.source === 'demo'}
            activeColorHex={ambientGlowHex}
            design={design}
            photoTransform={photoTransform}
            photoNaturalSize={photoNaturalSize}
            selectedTarget={selectedTarget}
            selectedTargetLabel={selectedTargetInfo.label}
            showSafeZone={showSafeZone}
            onToggleSafeZone={() => setShowSafeZone((prev) => !prev)}
            onPhotoTransformChange={handlePhotoTransformChange}
            onPhotoNaturalSizeChange={handlePhotoNaturalSizeChange}
            onSelectTarget={handleSelectTarget}
            onMoveDecorItem={handleMoveDecorItem}
            onSetDecorScale={handleSetDecorScale}
            onSetDecorRotation={handleSetDecorRotation}
            onDuplicateDecorItem={handleDuplicateDecorItem}
            onRemoveDecorItem={handleRemoveDecorItem}
            onFileDrop={handleSelectFile}
          />
        </div>

        {/* 右欄：雙分頁配色工作室（「整卡應援配方」vs.「單件換色」） */}
        <div className="order-3 lg:col-start-3 lg:row-span-2 lg:row-start-1">
          <SwatchPanel
            activeTab={colorPanelTab}
            swatches={swatches}
            extractorName={colorExtractor.name}
            isExtracting={isExtracting}
            isPhotoCropDirty={isPhotoCropDirty}
            palettes={palettes}
            activeStyleId={activePaletteStyleId}
            supportSeedHex={supportSeedHex}
            supportSeedSource={supportSeedSource}
            onTabChange={handleColorPanelTabChange}
            onReExtractColors={handleReExtractColors}
            onSelectExtractedSeed={handleSelectExtractedSeed}
            onChangeCustomSeed={handleChangeCustomSeed}
            onSelectPaletteStyle={handleSelectPaletteStyle}
            activeTemplateId={design.templateId}
            borderSegments={design.borderSegments}
            selectedTarget={selectedTarget}
            selectedTargetLabel={selectedTargetInfo.label}
            selectedTargetColor={selectedTargetInfo.color}
            recentCustomColors={recentCustomColors}
            onSelectBorderSegment={(segmentId) =>
              handleSelectTarget({ kind: 'border_segment', segmentId })
            }
            onToggleCreamGlueMode={handleToggleCreamGlueMode}
            onPaintTargetColor={handlePaintTargetColor}
            onPreviewPartCustomColor={handlePreviewPartCustomColor}
            onCommitPartCustomColor={handleCommitPartCustomColor}
            onSelectRecentCustomColor={handleSelectRecentCustomColor}
          />
        </div>
      </main>

      {/* 頁面最底部收尾行動列：完成試妝後匯出 PNG 施工圖與分享到社群 */}
      <footer className="mt-6 flex flex-col items-center justify-between gap-3 rounded-2xl border border-[#f0e4e0] bg-white px-5 py-4 shadow-2xs sm:flex-row">
        <div className="text-center sm:text-left">
          <p className="text-sm font-bold text-zinc-900">
            完成你的 B8 硬卡套試妝設計了嗎？
          </p>
          <p className="text-xs text-zinc-500">
            一鍵本機合成 1080×1350 高畫質施工圖（含色票與材料清單），或直接分享到 X / Threads / IG / LINE。
          </p>
        </div>

        <div className="flex w-full shrink-0 items-center gap-2.5 sm:w-auto">
          <button
            type="button"
            onClick={() => void handleOpenExportModal('export')}
            className="flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl bg-rose-500 px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-rose-600 active:scale-[0.99] sm:flex-initial"
          >
            <Download className="h-4 w-4" />
            匯出施工圖 (PNG)
          </button>
          <button
            type="button"
            onClick={() => void handleOpenExportModal('share')}
            className="flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl bg-zinc-900 px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-zinc-700 active:scale-[0.99] sm:flex-initial"
          >
            <Share2 className="h-4 w-4" />
            分享到社群
          </button>
        </div>
      </footer>

      {/* Milestone 4：PNG 施工圖匯出與社群分享彈窗 */}
      <ExportShareModal
        isOpen={exportModalOpen}
        initialFocus={exportModalFocus}
        isRendering={isRenderingPng}
        renderError={exportError}
        result={exportResult}
        templateId={design.templateId}
        activePalette={activePalette}
        decorCount={design.decorItems.length}
        onClose={() => setExportModalOpen(false)}
        onRetryRender={() => void handleOpenExportModal(exportModalFocus)}
      />
    </div>
  );
}
