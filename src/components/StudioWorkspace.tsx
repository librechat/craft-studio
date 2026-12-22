'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { ShieldCheck, Sparkles } from 'lucide-react';
import {
  addAccessoryInstance,
  clampDecorPosition,
  clampDecorScale,
  createTemplateDesign,
  getNextCyclingInstanceId,
  pushRecentCustomColor,
  recolorDesignPreservingLayout,
} from '@/data/templates';
import {
  computePhotoCoverLayout,
  DEFAULT_PHOTO_TRANSFORM,
} from '@/lib/b8Geometry';
import { defaultColorExtractor, extractSwatchesFromUrl } from '@/lib/colorExtractor';
import type {
  AccessoryTypeId,
  CardDesignState,
  PhotoTransform,
  SelectedTarget,
  TemplateStyleId,
} from '@/types/canvas';
import type { ColorExtractor, ExtractedSwatch } from '@/types/color';
import { B8Stage } from './B8Stage';
import { CardUploader } from './CardUploader';
import { LayerInspector } from './LayerInspector';
import { SwatchPanel } from './SwatchPanel';
import { TemplateSwitcher } from './TemplateSwitcher';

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
  const [selectedSwatchId, setSelectedSwatchId] = useState<string | null>(null);
  const [activeColorHex, setActiveColorHex] = useState<string>('#E87996');
  const [recentCustomColors, setRecentCustomColors] = useState<string[]>([]);
  const [isExtracting, setIsExtracting] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [showSafeZone, setShowSafeZone] = useState<boolean>(false);

  // Milestone 2：B8 卡套設計狀態與選取目標
  const [design, setDesign] = useState<CardDesignState>(() =>
    createTemplateDesign('ribbon_ita', ['#E87996', '#5B3A82', '#F3C969'])
  );
  const [selectedTarget, setSelectedTarget] = useState<SelectedTarget>(null);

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
  // （全程保留畫板上的排版與配件狀態）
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
          setSelectedSwatchId(extracted[0].id);
          setActiveColorHex(extracted[0].hex);
          if (!hasSeededInitialDesignRef.current) {
            hasSeededInitialDesignRef.current = true;
            const hexList = extracted.map((s) => s.hex);
            setDesign((prev) => recolorDesignPreservingLayout(prev, hexList));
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

  const selectedTargetLabel = useMemo(() => {
    if (!selectedTarget) return null;
    if (selectedTarget.kind === 'border_segment') {
      return (
        design.borderSegments.find((s) => s.id === selectedTarget.segmentId)?.label ??
        null
      );
    }
    return (
      design.decorItems.find((i) => i.instanceId === selectedTarget.instanceId)?.label ??
      null
    );
  }, [design.borderSegments, design.decorItems, selectedTarget]);

  const flushPendingCustomColor = () => {
    const pending = pendingAppliedCustomHexRef.current;
    if (!pending) return;
    pendingAppliedCustomHexRef.current = null;
    setRecentCustomColors((prev) => pushRecentCustomColor(prev, pending, 5));
  };

  const syncActiveColorToHex = (hex: string) => {
    const upper = hex.toUpperCase();
    setActiveColorHex(upper);
    const matchingSwatch = swatches.find((s) => s.hex.toUpperCase() === upper);
    setSelectedSwatchId(matchingSwatch?.id ?? null);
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
    if (!target) return;

    if (target.kind === 'border_segment') {
      const seg = design.borderSegments.find((s) => s.id === target.segmentId);
      if (seg) syncActiveColorToHex(seg.color);
    } else {
      const item = design.decorItems.find((i) => i.instanceId === target.instanceId);
      if (item) syncActiveColorToHex(item.color);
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

  const handleSelectSwatch = (swatch: ExtractedSwatch) => {
    pendingAppliedCustomHexRef.current = null;
    setSelectedSwatchId(swatch.id);
    setActiveColorHex(swatch.hex);
    applyColorToSelectedTarget(swatch.hex);
  };

  const handleSelectPresetNeutral = (hex: string) => {
    const upper = hex.toUpperCase();
    pendingAppliedCustomHexRef.current = null;
    setSelectedSwatchId(null);
    setActiveColorHex(upper);
    applyColorToSelectedTarget(upper);
  };

  const handleCustomColorPreview = (hex: string) => {
    const upper = hex.toUpperCase();
    setSelectedSwatchId(null);
    setActiveColorHex(upper);
    const applied = applyColorToSelectedTarget(upper);
    pendingAppliedCustomHexRef.current = applied ? upper : null;
  };

  const handleCommitCustomColor = (hex: string) => {
    const upper = hex.toUpperCase();
    setSelectedSwatchId(null);
    setActiveColorHex(upper);
    const applied = applyColorToSelectedTarget(upper);
    pendingAppliedCustomHexRef.current = null;
    if (applied) {
      setRecentCustomColors((prev) => pushRecentCustomColor(prev, upper, 5));
    }
  };

  const handleSelectRecentCustomColor = (hex: string) => {
    const upper = hex.toUpperCase();
    pendingAppliedCustomHexRef.current = null;
    setSelectedSwatchId(null);
    setActiveColorHex(upper);
    const applied = applyColorToSelectedTarget(upper);
    if (applied) {
      setRecentCustomColors((prev) => pushRecentCustomColor(prev, upper, 5));
    }
  };

  const handleSelectTemplate = (templateId: TemplateStyleId) => {
    flushPendingCustomColor();
    const hexList = swatches.map((s) => s.hex);
    setDesign(createTemplateDesign(templateId, hexList));
    setSelectedTarget(null);
  };

  /** 主色重配：先依目前小卡可視範圍重新抓色，再重新配色（保留配件位置、大小、角度與數量） */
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
        setSelectedSwatchId(extracted[0].id);
        setActiveColorHex(extracted[0].hex);
        const hexList = extracted.map((s) => s.hex);
        setDesign((prev) => recolorDesignPreservingLayout(prev, hexList));
      }
    } catch (err: unknown) {
      setErrorMessage(
        err instanceof Error ? err.message : '重新抓色失敗，請再試一次'
      );
    } finally {
      setIsExtracting(false);
    }
  };

  /** 重置排版：將目前風格恢復為預設位置、大小、角度與預設配件數量 */
  const handleResetLayout = () => {
    flushPendingCustomColor();
    const hexList = swatches.map((s) => s.hex);
    setDesign(createTemplateDesign(design.templateId, hexList));
    setSelectedTarget(null);
  };

  const handleToggleCreamGlueMode = (mode: 'single' | 'dual') => {
    setDesign((prev) => {
      if (prev.templateId !== 'cream_glue' || prev.borderSegments.length < 2) return prev;
      const oddColor = prev.borderSegments[0].color;
      const dualAltColor =
        oddColor.toUpperCase() === '#FFF5EB'
          ? swatches[1]?.hex ?? '#E87996'
          : '#FFF5EB';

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
    const result = addAccessoryInstance(design, typeId, activeColorHex);
    if (!result.addedItem) return;
    setDesign(result.design);
    setSelectedTarget({
      kind: 'decor_item',
      instanceId: result.addedItem.instanceId,
    });
    syncActiveColorToHex(result.addedItem.color);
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
    syncActiveColorToHex(sourceItem.color);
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
              上傳小卡 → 調整構圖與取色 → 兩層 SVG 即時試妝
            </p>
          </div>
        </div>

        <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700">
          <ShieldCheck className="h-3.5 w-3.5" />
          照片全程僅於裝置本機處理
        </div>
      </header>

      {/* 主工作區 */}
      <main className="grid flex-1 grid-cols-1 items-start gap-4 lg:grid-cols-[276px_minmax(0,1fr)_308px] lg:gap-5">
        {/* 左欄：套版風格＋底層邊框分區 ＋ 小卡上傳與照片構圖 */}
        <div className="order-3 flex flex-col gap-4 lg:order-1">
          <TemplateSwitcher
            activeTemplateId={design.templateId}
            borderSegments={design.borderSegments}
            selectedTarget={selectedTarget}
            onSelectTemplate={handleSelectTemplate}
            onSelectBorderSegment={(segmentId) =>
              handleSelectTarget({ kind: 'border_segment', segmentId })
            }
            onToggleCreamGlueMode={handleToggleCreamGlueMode}
            onAutoColorTemplate={() => {
              void handleAutoColorTemplate();
            }}
            onResetLayout={handleResetLayout}
            isReExtracting={isExtracting}
          />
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

        {/* 中欄：B8 硬卡套雙層 SVG 互動畫布 */}
        <div className="order-1 lg:sticky lg:top-6 lg:order-2">
          <B8Stage
            imageUrl={cardSource.url}
            imageLabel={
              cardSource.source === 'demo'
                ? '預設無版權示範小卡'
                : `本機小卡：${cardSource.fileName ?? '未命名圖片'}`
            }
            isDemo={cardSource.source === 'demo'}
            activeColorHex={activeColorHex}
            design={design}
            photoTransform={photoTransform}
            photoNaturalSize={photoNaturalSize}
            selectedTarget={selectedTarget}
            selectedTargetLabel={selectedTargetLabel}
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

        {/* 右欄：本機提取主色票 ＋ 畫板裝飾配件列表 */}
        <div className="order-2 flex flex-col gap-4 lg:order-3">
          <SwatchPanel
            swatches={swatches}
            selectedSwatchId={selectedSwatchId}
            activeColorHex={activeColorHex}
            selectedTargetLabel={selectedTargetLabel}
            recentCustomColors={recentCustomColors}
            extractorName={colorExtractor.name}
            isExtracting={isExtracting}
            isPhotoCropDirty={isPhotoCropDirty}
            onReExtractColors={handleReExtractColors}
            onSelectSwatch={handleSelectSwatch}
            onSelectPresetNeutral={handleSelectPresetNeutral}
            onCustomColorPreview={handleCustomColorPreview}
            onCommitCustomColor={handleCommitCustomColor}
            onSelectRecentCustomColor={handleSelectRecentCustomColor}
          />
          <LayerInspector
            templateId={design.templateId}
            borderSegments={design.borderSegments}
            decorItems={design.decorItems}
            selectedTarget={selectedTarget}
            onCycleSelectAccessoryType={handleCycleSelectAccessoryType}
            onAddAccessory={handleAddAccessory}
            onNudgeDecorItem={handleNudgeDecorItem}
          />
        </div>
      </main>
    </div>
  );
}
