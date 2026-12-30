'use client';

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type DragEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import {
  Eye,
  EyeOff,
  Image as ImageIcon,
  Layers,
  RotateCcw,
  Upload,
  ZoomIn,
} from 'lucide-react';
import { ACCESSORY_REGISTRY } from '@/data/accessories';
import { clampDecorPosition, clampDecorScale } from '@/data/templates';
import {
  getLocalizedBorderSegmentLabel,
  getLocalizedCarrierName,
  getLocalizedDecorItemLabel,
} from '@/i18n';
import { useI18n } from '@/i18n/I18nProvider';
import {
  clampOverlayZoom,
  clampPhotoZoom,
  computeOverlayLayout,
  computePhotoCoverLayout,
  getCarrierInnerSlotPercents,
  getCarrierSafeZoneRatio,
  getCarrierViewBox,
  resolveCarrierGeometry,
} from '@/lib/carrierGeometry';
import {
  buildTintCacheKey,
  computeAspectFitBox,
  CUSTOM_ACCESSORY_BASE_BOX,
  getTintedImageDataUrl,
} from '@/lib/imageTint';
import { buildTwoLayerRenderModel } from '@/lib/svgRenderer';
import type {
  CardDesignState,
  CustomAccessoryAsset,
  CustomOverlayState,
  InnerLayerControlMode,
  PhotoTransform,
  SelectedTarget,
} from '@/types/canvas';

interface B8StageProps {
  imageUrl: string;
  imageLabel: string;
  isDemo: boolean;
  /** 手機端收合底部工具抽屜時，畫布放大至滿版方便細調拖拉縮放旋轉 */
  isToolsCollapsed?: boolean;
  activeColorHex: string;
  design: CardDesignState;
  customAssets: Record<string, CustomAccessoryAsset>;
  customOverlay: CustomOverlayState | null;
  innerControlMode: InnerLayerControlMode;
  photoTransform: PhotoTransform;
  photoNaturalSize: { width: number; height: number };
  selectedTarget: SelectedTarget;
  showSafeZone: boolean;
  onToggleSafeZone: () => void;
  onResetToDemo?: () => void;
  onChangeInnerControlMode: (mode: InnerLayerControlMode) => void;
  onPhotoTransformChange: (next: PhotoTransform) => void;
  onPhotoZoomChange: (zoom: number) => void;
  onResetPhotoTransform: () => void;
  onOverlayTransformChange: (next: PhotoTransform) => void;
  onOverlayZoomChange: (zoom: number) => void;
  onResetOverlayTransform: () => void;
  onPhotoNaturalSizeChange: (width: number, height: number) => void;
  onSelectTarget: (target: SelectedTarget) => void;
  onMoveDecorItem: (instanceId: string, x: number, y: number) => void;
  onSetDecorScale: (instanceId: string, scale: number) => void;
  onSetDecorRotation: (instanceId: string, rotation: number) => void;
  onDuplicateDecorItem: (instanceId: string) => void;
  onRemoveDecorItem: (instanceId: string) => void;
  onFileDrop: (file: File) => void;
}

type TransformInteraction =
  | {
      mode: 'move';
      instanceId: string;
      pointerId: number;
      offsetX: number;
      offsetY: number;
    }
  | {
      mode: 'scale';
      instanceId: string;
      pointerId: number;
      centerX: number;
      centerY: number;
      startDist: number;
      startScale: number;
    }
  | {
      mode: 'rotate';
      instanceId: string;
      pointerId: number;
      centerX: number;
      centerY: number;
      startPointerAngle: number;
      startRotation: number;
    };

interface InnerLayerPanDrag {
  target: InnerLayerControlMode;
  pointerId: number;
  startClientX: number;
  startClientY: number;
  startOffsetX: number;
  startOffsetY: number;
  moved: boolean;
}

function normalizeRotation(deg: number): number {
  let next = Math.round(deg) % 360;
  if (next > 180) next -= 360;
  if (next < -180) next += 360;
  return next;
}

export function B8Stage({
  imageUrl,
  imageLabel,
  isDemo,
  isToolsCollapsed = false,
  activeColorHex,
  design,
  customAssets,
  customOverlay,
  innerControlMode,
  photoTransform,
  photoNaturalSize,
  selectedTarget,
  showSafeZone,
  onToggleSafeZone,
  onResetToDemo,
  onChangeInnerControlMode,
  onPhotoTransformChange,
  onPhotoZoomChange,
  onResetPhotoTransform,
  onOverlayTransformChange,
  onOverlayZoomChange,
  onResetOverlayTransform,
  onPhotoNaturalSizeChange,
  onSelectTarget,
  onMoveDecorItem,
  onSetDecorScale,
  onSetDecorRotation,
  onDuplicateDecorItem,
  onRemoveDecorItem,
  onFileDrop,
}: B8StageProps) {
  const { locale, messages, format } = useI18n();
  const st = messages.stage;
  const [isDraggingOver, setIsDraggingOver] = useState(false);
  const [isPanningInner, setIsPanningInner] = useState(false);
  const [activeMode, setActiveMode] = useState<'move' | 'scale' | 'rotate' | null>(null);
  /** 快取離屏 Canvas 偏色後的 DataURL（key = buildTintCacheKey） */
  const [tintedUrls, setTintedUrls] = useState<Record<string, string>>({});
  const svgRef = useRef<SVGSVGElement | null>(null);
  const innerSlotRef = useRef<HTMLDivElement | null>(null);
  const interactionRef = useRef<TransformInteraction | null>(null);
  const innerPanRef = useRef<InnerLayerPanDrag | null>(null);

  const carrier = useMemo(
    () => resolveCarrierGeometry(design.carrierId),
    [design.carrierId]
  );
  const carrierName = getLocalizedCarrierName(carrier.id, locale);
  const carrierViewBox = useMemo(() => getCarrierViewBox(carrier), [carrier]);
  const innerSlotPercents = useMemo(
    () => getCarrierInnerSlotPercents(carrier),
    [carrier]
  );
  const safeZonePct = Math.floor(getCarrierSafeZoneRatio(carrier) * 100);
  const renderModel = useMemo(
    () => buildTwoLayerRenderModel(design, carrier),
    [carrier, design]
  );

  // 監聽需要偏色濾鏡的自定義配件與全版透明片，非同步產生離屏 Canvas 偏色快取
  useEffect(() => {
    const requests: Array<{ key: string; url: string; hex: string; strength: number }> = [];

    for (const item of design.decorItems) {
      if (item.typeId !== 'custom_image' || !item.customAssetId || !item.tintEnabled) {
        continue;
      }
      const asset = customAssets[item.customAssetId];
      if (!asset) continue;
      const strength = item.tintStrength ?? 0.8;
      const key = buildTintCacheKey(asset.objectUrl, item.color, strength);
      if (!tintedUrls[key]) {
        requests.push({ key, url: asset.objectUrl, hex: item.color, strength });
      }
    }

    if (customOverlay && customOverlay.tintColor) {
      const key = buildTintCacheKey(
        customOverlay.objectUrl,
        customOverlay.tintColor,
        customOverlay.tintStrength
      );
      if (!tintedUrls[key]) {
        requests.push({
          key,
          url: customOverlay.objectUrl,
          hex: customOverlay.tintColor,
          strength: customOverlay.tintStrength,
        });
      }
    }

    if (requests.length === 0) return;

    let cancelled = false;
    Promise.all(
      requests.map(async (req) => {
        const dataUrl = await getTintedImageDataUrl(req.url, req.hex, req.strength);
        return [req.key, dataUrl] as const;
      })
    )
      .then((entries) => {
        if (cancelled) return;
        setTintedUrls((prev) => {
          const next = { ...prev };
          for (const [k, v] of entries) {
            next[k] = v;
          }
          return next;
        });
      })
      .catch(() => {
        // 圖片解碼失敗時自動退回原圖不中斷渲染
      });

    return () => {
      cancelled = true;
    };
  }, [customAssets, customOverlay, design.decorItems, tintedUrls]);

  const resolvedOverlaySrc = useMemo(() => {
    if (!customOverlay) return null;
    if (!customOverlay.tintColor) return customOverlay.objectUrl;
    const key = buildTintCacheKey(
      customOverlay.objectUrl,
      customOverlay.tintColor,
      customOverlay.tintStrength
    );
    return tintedUrls[key] ?? customOverlay.objectUrl;
  }, [customOverlay, tintedUrls]);

  const photoLayout = useMemo(
    () =>
      computePhotoCoverLayout(
        photoNaturalSize.width,
        photoNaturalSize.height,
        photoTransform,
        carrier.innerSlot.width,
        carrier.innerSlot.height
      ),
    [
      carrier.innerSlot.height,
      carrier.innerSlot.width,
      photoNaturalSize.height,
      photoNaturalSize.width,
      photoTransform,
    ]
  );

  const overlayLayout = useMemo(
    () =>
      customOverlay
        ? computeOverlayLayout(
            customOverlay.naturalWidth,
            customOverlay.naturalHeight,
            customOverlay.transform,
            carrier.innerSlot.width,
            carrier.innerSlot.height
          )
        : null,
    [carrier.innerSlot.height, carrier.innerSlot.width, customOverlay]
  );

  const isControllingOverlay = Boolean(customOverlay && innerControlMode === 'overlay');
  const canPanPhoto = photoLayout.maxOffsetX > 0.5 || photoLayout.maxOffsetY > 0.5;
  const canPanInner = isControllingOverlay ? true : canPanPhoto;

  const clientToViewBox = (clientX: number, clientY: number) => {
    const svgEl = svgRef.current;
    if (!svgEl) return null;
    const rect = svgEl.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return null;
    return {
      x: ((clientX - rect.left) / rect.width) * carrier.viewBoxWidth,
      y: ((clientY - rect.top) / rect.height) * carrier.viewBoxHeight,
    };
  };

  const capturePointerSafely = (el: Element, pointerId: number) => {
    try {
      el.setPointerCapture(pointerId);
    } catch {
      // ignore synthetic events
    }
  };

  const releasePointerSafely = (el: Element, pointerId: number) => {
    try {
      if (el.hasPointerCapture(pointerId)) {
        el.releasePointerCapture(pointerId);
      }
    } catch {
      // ignore
    }
  };

  // --- 卡套內層拖拉平移（依目前切換模式，平移「偶像小卡底圖」或「塞在卡套內的透明片」） ---
  const handleInnerPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!canPanInner) return;
    event.stopPropagation();

    const activeTransform =
      isControllingOverlay && overlayLayout
        ? overlayLayout.transform
        : photoLayout.transform;

    innerPanRef.current = {
      target: isControllingOverlay ? 'overlay' : 'photo',
      pointerId: event.pointerId,
      startClientX: event.clientX,
      startClientY: event.clientY,
      startOffsetX: activeTransform.offsetX,
      startOffsetY: activeTransform.offsetY,
      moved: false,
    };
    setIsPanningInner(true);
    capturePointerSafely(event.currentTarget, event.pointerId);
  };

  const handleInnerPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const pan = innerPanRef.current;
    if (!pan || pan.pointerId !== event.pointerId) return;

    const slotEl = innerSlotRef.current;
    if (!slotEl) return;
    const rect = slotEl.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    const dxClient = event.clientX - pan.startClientX;
    const dyClient = event.clientY - pan.startClientY;
    if (!pan.moved && Math.hypot(dxClient, dyClient) >= 3) {
      pan.moved = true;
    }
    if (!pan.moved) return;

    const dxSlot = (dxClient / rect.width) * carrier.innerSlot.width;
    const dySlot = (dyClient / rect.height) * carrier.innerSlot.height;

    if (pan.target === 'overlay' && customOverlay && overlayLayout) {
      const clamped = computeOverlayLayout(
        customOverlay.naturalWidth,
        customOverlay.naturalHeight,
        {
          zoom: overlayLayout.transform.zoom,
          offsetX: pan.startOffsetX + dxSlot,
          offsetY: pan.startOffsetY + dySlot,
        },
        carrier.innerSlot.width,
        carrier.innerSlot.height
      );
      onOverlayTransformChange(clamped.transform);
      return;
    }

    const clamped = computePhotoCoverLayout(
      photoNaturalSize.width,
      photoNaturalSize.height,
      {
        zoom: photoLayout.transform.zoom,
        offsetX: pan.startOffsetX + dxSlot,
        offsetY: pan.startOffsetY + dySlot,
      },
      carrier.innerSlot.width,
      carrier.innerSlot.height
    );
    onPhotoTransformChange(clamped.transform);
  };

  const handleInnerPointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    const pan = innerPanRef.current;
    if (!pan || pan.pointerId !== event.pointerId) return;

    const wasClickOnly = !pan.moved;
    innerPanRef.current = null;
    setIsPanningInner(false);
    releasePointerSafely(event.currentTarget, event.pointerId);

    if (wasClickOnly) {
      onSelectTarget(null);
    }
  };

  // --- 配件拖拉移動 ---
  const handleDecorPointerDown = (
    event: ReactPointerEvent<SVGGElement>,
    instanceId: string,
    itemX: number,
    itemY: number
  ) => {
    event.stopPropagation();
    onSelectTarget({ kind: 'decor_item', instanceId });

    const pt = clientToViewBox(event.clientX, event.clientY);
    if (!pt) return;

    interactionRef.current = {
      mode: 'move',
      instanceId,
      pointerId: event.pointerId,
      offsetX: itemX - pt.x,
      offsetY: itemY - pt.y,
    };
    setActiveMode('move');
    capturePointerSafely(event.currentTarget, event.pointerId);
  };

  // --- 右下角縮放控制點 ---
  const handleScalePointerDown = (
    event: ReactPointerEvent<SVGGElement>,
    instanceId: string,
    centerX: number,
    centerY: number,
    startScale: number
  ) => {
    event.stopPropagation();
    const pt = clientToViewBox(event.clientX, event.clientY);
    if (!pt) return;

    const startDist = Math.max(10, Math.hypot(pt.x - centerX, pt.y - centerY));
    interactionRef.current = {
      mode: 'scale',
      instanceId,
      pointerId: event.pointerId,
      centerX,
      centerY,
      startDist,
      startScale,
    };
    setActiveMode('scale');
    capturePointerSafely(event.currentTarget, event.pointerId);
  };

  // --- 頂部旋轉控制點 ---
  const handleRotatePointerDown = (
    event: ReactPointerEvent<SVGGElement>,
    instanceId: string,
    centerX: number,
    centerY: number,
    startRotation: number
  ) => {
    event.stopPropagation();
    const pt = clientToViewBox(event.clientX, event.clientY);
    if (!pt) return;

    const startPointerAngle = Math.atan2(pt.y - centerY, pt.x - centerX);
    interactionRef.current = {
      mode: 'rotate',
      instanceId,
      pointerId: event.pointerId,
      centerX,
      centerY,
      startPointerAngle,
      startRotation,
    };
    setActiveMode('rotate');
    capturePointerSafely(event.currentTarget, event.pointerId);
  };

  const handleTransformPointerMove = (event: ReactPointerEvent<SVGGElement>) => {
    const active = interactionRef.current;
    if (!active || active.pointerId !== event.pointerId) return;

    const pt = clientToViewBox(event.clientX, event.clientY);
    if (!pt) return;

    if (active.mode === 'move') {
      const next = clampDecorPosition(
        pt.x + active.offsetX,
        pt.y + active.offsetY,
        carrier
      );
      onMoveDecorItem(active.instanceId, next.x, next.y);
      return;
    }

    if (active.mode === 'scale') {
      const currDist = Math.hypot(pt.x - active.centerX, pt.y - active.centerY);
      const ratio = currDist / active.startDist;
      const nextScale = clampDecorScale(active.startScale * ratio);
      onSetDecorScale(active.instanceId, nextScale);
      return;
    }

    if (active.mode === 'rotate') {
      const currAngle = Math.atan2(pt.y - active.centerY, pt.x - active.centerX);
      const deltaDeg = ((currAngle - active.startPointerAngle) * 180) / Math.PI;
      onSetDecorRotation(
        active.instanceId,
        normalizeRotation(active.startRotation + deltaDeg)
      );
    }
  };

  const handleTransformPointerUp = (event: ReactPointerEvent<SVGGElement>) => {
    const active = interactionRef.current;
    if (!active || active.pointerId !== event.pointerId) return;

    interactionRef.current = null;
    setActiveMode(null);
    releasePointerSafely(event.currentTarget, event.pointerId);
  };

  const handleDragOver = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'copy';
    if (!isDraggingOver) setIsDraggingOver(true);
  };

  const handleDragLeave = (event: DragEvent<HTMLDivElement>) => {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
      setIsDraggingOver(false);
    }
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDraggingOver(false);
    const file = event.dataTransfer.files?.[0];
    if (file) {
      onFileDrop(file);
    }
  };

  const selectedBorder =
    selectedTarget?.kind === 'border_segment'
      ? renderModel.borders.find((b) => b.id === selectedTarget.segmentId) ?? null
      : null;

  const selectedDecor =
    selectedTarget?.kind === 'decor_item'
      ? renderModel.items.find((entry) => entry.item.instanceId === selectedTarget.instanceId) ??
        null
      : null;

  const canDuplicateSelected = useMemo(() => {
    if (!selectedDecor) return false;
    const def = ACCESSORY_REGISTRY[selectedDecor.item.typeId];
    const currentCount = design.decorItems.filter((i) =>
      selectedDecor.item.typeId === 'custom_image'
        ? i.typeId === 'custom_image' &&
          i.customAssetId === selectedDecor.item.customAssetId
        : i.typeId === selectedDecor.item.typeId
    ).length;
    return currentCount < def.maxCount;
  }, [design.decorItems, selectedDecor]);

  const selectedBoxHalf = selectedDecor
    ? Math.max(26, Math.round((selectedDecor.hitRadius + 4) * selectedDecor.item.scale))
    : 32;

  return (
    <section
      aria-label={format(st.decorLayerAria, { carrier: carrierName })}
      onClick={() => onSelectTarget(null)}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`craft-mat-bg relative flex h-full w-full flex-col items-center justify-between overflow-hidden border-b px-3 py-2 transition-colors lg:h-auto lg:justify-center lg:overflow-visible lg:rounded-3xl lg:border lg:px-10 lg:py-7 ${
        isDraggingOver
          ? 'border-rose-400 ring-4 ring-rose-200/70'
          : 'border-[#eee1dc]'
      }`}
    >
      {/* 頂部工作區狀態列（精簡單行：本機／示範切換、底圖↔透明片切換、臉部安全區開關） */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex w-full max-w-[404px] shrink-0 flex-wrap items-center justify-between gap-1.5 text-xs lg:mb-7"
      >
        <div className="inline-flex items-center gap-1 rounded-full bg-white/90 py-0.5 pr-2 pl-2.5 font-medium text-zinc-700 shadow-2xs ring-1 ring-zinc-200/70">
          <span
            className="h-2 w-2 rounded-full ring-1 ring-black/10"
            style={{ backgroundColor: activeColorHex }}
          />
          <span className="text-[11px]">{isDemo ? st.demoBadge : st.localBadge}</span>
          {!isDemo && onResetToDemo && (
            <button
              type="button"
              onClick={onResetToDemo}
              title={st.resetDemoTooltip}
              className="ml-0.5 inline-flex cursor-pointer items-center gap-0.5 rounded-full bg-zinc-100 px-1.5 py-0.2 text-[10px] font-semibold text-zinc-600 transition hover:bg-zinc-200 hover:text-zinc-900"
            >
              <RotateCcw className="h-2.5 w-2.5" />
              {st.resetDemoBtn}
            </button>
          )}
        </div>

        {customOverlay && (
          <div
            role="group"
            aria-label={st.controlLayerGroupAria}
            className="inline-flex items-center rounded-full bg-white/95 p-0.5 shadow-2xs ring-1 ring-zinc-200/80"
          >
            <button
              type="button"
              onClick={() => onChangeInnerControlMode('photo')}
              aria-pressed={!isControllingOverlay}
              title={st.controlPhotoTooltip}
              className={`inline-flex cursor-pointer items-center gap-1 rounded-full px-2 py-0.5 text-[10.5px] font-bold transition ${
                !isControllingOverlay
                  ? 'bg-rose-500 text-white shadow-2xs'
                  : 'text-zinc-600 hover:text-zinc-900'
              }`}
            >
              <ImageIcon className="h-3 w-3" />
              {st.controlPhotoBtn}
            </button>
            <button
              type="button"
              onClick={() => onChangeInnerControlMode('overlay')}
              aria-pressed={isControllingOverlay}
              title={st.controlOverlayTooltip}
              className={`inline-flex cursor-pointer items-center gap-1 rounded-full px-2 py-0.5 text-[10.5px] font-bold transition ${
                isControllingOverlay
                  ? 'bg-indigo-600 text-white shadow-2xs'
                  : 'text-zinc-600 hover:text-zinc-900'
              }`}
            >
              <Layers className="h-3 w-3" />
              {st.controlOverlayBtn}
            </button>
          </div>
        )}

        <button
          type="button"
          onClick={onToggleSafeZone}
          className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-white/90 px-2.5 py-0.5 text-[11px] font-medium text-zinc-600 shadow-2xs ring-1 ring-zinc-200/70 transition hover:bg-white hover:text-zinc-900"
        >
          {showSafeZone ? (
            <>
              <EyeOff className="h-3 w-3 text-rose-500" />
              <span>{st.safeZoneHide}</span>
            </>
          ) : (
            <>
              <Eye className="h-3 w-3 text-zinc-500" />
              <span className="sm:hidden">{st.safeZoneShort}</span>
              <span className="hidden sm:inline">
                {format(st.safeZoneFull, { pct: safeZonePct })}
              </span>
            </>
          )}
        </button>
      </div>

      {/* 載體置中容器（比例由 CarrierGeometry 動態驅動，手機端等比縮放並留足配件出血） */}
      <div className="flex min-h-0 w-full flex-1 items-center justify-center py-3 lg:flex-none lg:py-4">
        <div
          style={{
            aspectRatio: `${carrier.outerRatio.width} / ${carrier.outerRatio.height}`,
          }}
          className={`relative lg:h-auto lg:max-h-none lg:w-[296px] lg:max-w-[296px] ${
            isToolsCollapsed
              ? 'h-full max-h-[480px] w-auto max-w-[310px]'
              : 'h-full max-h-[360px] w-auto max-w-[272px] sm:max-h-[410px] sm:max-w-[300px]'
          }`}
        >
        {/* 以目前主色渲染柔光底暈 */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-3 rounded-[28px] opacity-22 blur-xl transition-colors duration-300"
          style={{ backgroundColor: activeColorHex }}
        />

        {/* 硬卡套透明外殼（僅裁切內框小卡與 PVC 反光於 B8 圓角外框內） */}
        <div className="relative h-full w-full overflow-hidden rounded-[20px] border-2 border-white/95 bg-white/65 shadow-[0_18px_40px_-14px_rgba(38,24,42,0.3),inset_0_0_0_1px_rgba(255,255,255,0.85)]">
          {/* 硬卡套頂部開口視覺提示 */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-4 top-0 z-10 h-[3px] rounded-b-full bg-gradient-to-r from-transparent via-white/90 to-transparent"
          />

          {/* 內框小卡可視槽（精準對應 B8 內框 69:98；內層堆疊順序：底圖 → 卡套內透明片，皆位於所有邊框與裝飾物件之下） */}
          <div
            ref={innerSlotRef}
            onPointerDown={handleInnerPointerDown}
            onPointerMove={handleInnerPointerMove}
            onPointerUp={handleInnerPointerUp}
            onPointerCancel={handleInnerPointerUp}
            style={{
              left: innerSlotPercents.leftPct,
              top: innerSlotPercents.topPct,
              width: innerSlotPercents.widthPct,
              height: innerSlotPercents.heightPct,
              touchAction: canPanInner ? 'none' : 'auto',
            }}
            className={`absolute overflow-hidden rounded-[10px] bg-zinc-100 shadow-inner ring-1 ring-black/8 ${
              canPanInner
                ? isPanningInner
                  ? 'cursor-grabbing'
                  : 'cursor-grab'
                : 'cursor-default'
            }`}
          >
            {/* 層級 1：偶像小卡底圖 */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={imageUrl}
              alt={imageLabel}
              onLoad={(event) => {
                const img = event.currentTarget;
                onPhotoNaturalSizeChange(
                  img.naturalWidth || 690,
                  img.naturalHeight || 980
                );
              }}
              style={{
                position: 'absolute',
                width: `${photoLayout.css.widthPct}%`,
                height: `${photoLayout.css.heightPct}%`,
                left: `${photoLayout.css.leftPct}%`,
                top: `${photoLayout.css.topPct}%`,
                maxWidth: 'none',
                maxHeight: 'none',
              }}
              className="pointer-events-none select-none"
              draggable={false}
            />

            {/* 層級 2：塞於卡套內的自定義全版透明片（僅在底圖之上，位於 PVC 殼、邊框與所有配件之下） */}
            {customOverlay && resolvedOverlaySrc && overlayLayout && (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={resolvedOverlaySrc}
                alt={st.overlayImgAlt}
                style={{
                  position: 'absolute',
                  width: `${overlayLayout.css.widthPct}%`,
                  height: `${overlayLayout.css.heightPct}%`,
                  left: `${overlayLayout.css.leftPct}%`,
                  top: `${overlayLayout.css.topPct}%`,
                  maxWidth: 'none',
                  maxHeight: 'none',
                  opacity: customOverlay.opacity,
                }}
                className="pointer-events-none select-none"
                draggable={false}
              />
            )}
          </div>

          {/* 透明 PVC 基礎微反光 */}
          <svg
            viewBox={carrierViewBox}
            className="pointer-events-none absolute inset-0 z-10 h-full w-full"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="pvcGlossSheen" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.3" />
                <stop offset="24%" stopColor="#FFFFFF" stopOpacity="0.05" />
                <stop offset="50%" stopColor="#FFFFFF" stopOpacity="0" />
                <stop offset="78%" stopColor="#FFFFFF" stopOpacity="0.08" />
                <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.2" />
              </linearGradient>
            </defs>
            <rect
              x="2"
              y="2"
              width={carrier.viewBoxWidth - 4}
              height={carrier.viewBoxHeight - 4}
              rx={carrier.outerRx}
              fill="url(#pvcGlossSheen)"
            />
          </svg>

          {/* 拖放檔案提示遮罩 */}
          {isDraggingOver && (
            <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-rose-500/80 p-4 text-center text-white backdrop-blur-xs">
              <Upload className="mb-2 h-8 w-8" />
              <p className="text-sm font-bold">
                {format(st.dropHintTitle, { carrier: carrierName })}
              </p>
              <p className="mt-1 text-xs text-rose-100">{st.dropHintSub}</p>
            </div>
          )}
        </div>

        {/* 【底層邊框投影層（z-[18]，位於邊框本體下方，僅投影於卡面與桌面、絕不覆蓋邊框顯色）】 */}
        <svg
          viewBox={carrierViewBox}
          className="pointer-events-none absolute inset-0 z-[18] h-full w-full overflow-visible"
          style={{ mixBlendMode: 'multiply' }}
          aria-hidden="true"
        >
          {renderModel.borders.map((seg) => (
            <g
              key={`shadow-${seg.id}`}
              dangerouslySetInnerHTML={{ __html: seg.shadowMarkup }}
            />
          ))}
        </svg>

        {/* 【兩層式 SVG - 裝飾主體與互動層（邊框主體 → 配件投影 → 配件主體，確保所有部件 100% 顯色零灰霧）】 */}
        <svg
          ref={svgRef}
          viewBox={carrierViewBox}
          className="pointer-events-none absolute inset-0 z-20 h-full w-full overflow-visible select-none"
          role="img"
          aria-label={format(st.decorLayerAria, { carrier: carrierName })}
        >
          {/* 固定底層邊框各分區 */}
          {renderModel.borders.map((seg) => (
            <g
              key={seg.id}
              data-border-segment={seg.id}
              role="button"
              tabIndex={0}
              aria-label={format(st.selectBorderAria, {
                label: getLocalizedBorderSegmentLabel(
                  seg.id,
                  locale,
                  design.ribbonBorderConfig
                ),
              })}
              className="pointer-events-auto cursor-pointer outline-none"
              onClick={(event) => {
                event.stopPropagation();
                onSelectTarget({ kind: 'border_segment', segmentId: seg.id });
              }}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault();
                  event.stopPropagation();
                  onSelectTarget({ kind: 'border_segment', segmentId: seg.id });
                }
              }}
              dangerouslySetInnerHTML={{ __html: seg.decorMarkup }}
            />
          ))}

          {/* 表層配件投影層（位於邊框之上、配件本體之下，投影落在邊框與卡面而不蓋灰配件本身） */}
          <g
            data-item-shadows="true"
            className="pointer-events-none"
            style={{ mixBlendMode: 'multiply' }}
            aria-hidden="true"
          >
            {renderModel.items
              .filter((entry) => entry.item.typeId !== 'custom_image')
              .map((entry) => (
                <g
                  key={`shadow-${entry.item.instanceId}`}
                  transform={entry.transform}
                  dangerouslySetInnerHTML={{ __html: entry.shadowMarkup }}
                />
              ))}
          </g>

          {/* 模組化可互動向量裝飾配件（自定義上傳配件獨立置於 z-[32]） */}
          {renderModel.items
            .filter((entry) => entry.item.typeId !== 'custom_image')
            .map((entry) => {
              const isSelectedThis =
                selectedTarget?.kind === 'decor_item' &&
                selectedTarget.instanceId === entry.item.instanceId;
              return (
                <g
                  key={entry.item.instanceId}
                  data-decor-item={entry.item.instanceId}
                  transform={entry.transform}
                  role="button"
                  tabIndex={0}
                  aria-label={format(st.selectDecorAria, {
                    label: getLocalizedDecorItemLabel(entry.item, locale),
                  })}
                  style={{ touchAction: 'none' }}
                  className={
                    activeMode === 'move' && isSelectedThis
                      ? 'pointer-events-auto cursor-grabbing outline-none'
                      : 'pointer-events-auto cursor-grab outline-none'
                  }
                  onClick={(event) => {
                    event.stopPropagation();
                    onSelectTarget({
                      kind: 'decor_item',
                      instanceId: entry.item.instanceId,
                    });
                  }}
                  onPointerDown={(event) =>
                    handleDecorPointerDown(
                      event,
                      entry.item.instanceId,
                      entry.item.x,
                      entry.item.y
                    )
                  }
                  onPointerMove={handleTransformPointerMove}
                  onPointerUp={handleTransformPointerUp}
                  onPointerCancel={handleTransformPointerUp}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault();
                      event.stopPropagation();
                      onSelectTarget({
                        kind: 'decor_item',
                        instanceId: entry.item.instanceId,
                      });
                    }
                  }}
                >
                  <circle cx="0" cy="0" r={entry.hitRadius} fill="transparent" />
                  <g dangerouslySetInnerHTML={{ __html: entry.decorMarkup }} />
                </g>
              );
            })}
        </svg>

        {/* 【表層自定義上傳配件圖層（z-[32] 位於 Multiply 陰影層之上，100% 保留圖片原始透明度不受底層陰影穿透影響）】 */}
        <svg
          viewBox={carrierViewBox}
          className="pointer-events-none absolute inset-0 z-[32] h-full w-full overflow-visible select-none"
          aria-label={st.customDecorLayerAria}
        >
          {renderModel.items
            .filter((entry) => entry.item.typeId === 'custom_image')
            .map((entry) => {
              const asset = entry.item.customAssetId
                ? customAssets[entry.item.customAssetId]
                : undefined;
              if (!asset) return null;
              const isSelectedThis =
                selectedTarget?.kind === 'decor_item' &&
                selectedTarget.instanceId === entry.item.instanceId;
              const box = computeAspectFitBox(
                asset.naturalWidth,
                asset.naturalHeight,
                CUSTOM_ACCESSORY_BASE_BOX
              );
              const tintKey = entry.item.tintEnabled
                ? buildTintCacheKey(
                    asset.objectUrl,
                    entry.item.color,
                    entry.item.tintStrength ?? 0.8
                  )
                : null;
              const href =
                (tintKey ? tintedUrls[tintKey] : null) ?? asset.objectUrl;

              return (
                <g
                  key={entry.item.instanceId}
                  data-decor-item={entry.item.instanceId}
                  transform={entry.transform}
                  role="button"
                  tabIndex={0}
                  aria-label={format(st.selectCustomDecorAria, {
                    label: entry.item.label,
                  })}
                  style={{ touchAction: 'none' }}
                  className={
                    activeMode === 'move' && isSelectedThis
                      ? 'pointer-events-auto cursor-grabbing outline-none'
                      : 'pointer-events-auto cursor-grab outline-none'
                  }
                  onClick={(event) => {
                    event.stopPropagation();
                    onSelectTarget({
                      kind: 'decor_item',
                      instanceId: entry.item.instanceId,
                    });
                  }}
                  onPointerDown={(event) =>
                    handleDecorPointerDown(
                      event,
                      entry.item.instanceId,
                      entry.item.x,
                      entry.item.y
                    )
                  }
                  onPointerMove={handleTransformPointerMove}
                  onPointerUp={handleTransformPointerUp}
                  onPointerCancel={handleTransformPointerUp}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault();
                      event.stopPropagation();
                      onSelectTarget({
                        kind: 'decor_item',
                        instanceId: entry.item.instanceId,
                      });
                    }
                  }}
                >
                  <circle cx="0" cy="0" r={entry.hitRadius} fill="transparent" />
                  <image
                    href={href}
                    x={(-box.width / 2).toFixed(1)}
                    y={(-box.height / 2).toFixed(1)}
                    width={box.width.toFixed(1)}
                    height={box.height.toFixed(1)}
                    preserveAspectRatio="xMidYMid meet"
                  />
                </g>
              );
            })}
        </svg>

        {/* UI 互動疊層（安全區參考線 + 部件選取控制把手） */}
        <svg
          viewBox={carrierViewBox}
          className="pointer-events-none absolute inset-0 z-40 h-full w-full overflow-visible select-none"
          aria-label={st.handlesLayerAria}
        >
          {/* 中央臉部安全區參考線 */}
          {showSafeZone && (
            <g>
              <rect
                x={carrier.safeFaceZone.x}
                y={carrier.safeFaceZone.y}
                width={carrier.safeFaceZone.width}
                height={carrier.safeFaceZone.height}
                rx={carrier.safeFaceZone.rx}
                fill="rgba(255,255,255,0.06)"
                stroke="#FFFFFF"
                strokeWidth="2.4"
                strokeDasharray="8 6"
              />
              <rect
                x={carrier.safeFaceZone.x + 1}
                y={carrier.safeFaceZone.y + 1}
                width={carrier.safeFaceZone.width - 2}
                height={carrier.safeFaceZone.height - 2}
                rx={carrier.safeFaceZone.rx - 1}
                fill="none"
                stroke="#F43F5E"
                strokeWidth="1.2"
                strokeDasharray="8 6"
              />
              <rect
                x={carrier.viewBoxWidth / 2 - 74}
                y={carrier.safeFaceZone.y + 10}
                width="148"
                height="24"
                rx="12"
                fill="rgba(24,24,27,0.72)"
              />
              <text
                x={carrier.viewBoxWidth / 2}
                y={carrier.safeFaceZone.y + 26}
                textAnchor="middle"
                fill="#FFFFFF"
                fontSize="11"
                fontWeight="600"
              >
                {format(st.safeZoneCanvasLabel, { pct: safeZonePct })}
              </text>
            </g>
          )}

          {/* 選中固定邊框分區時的高亮輪廓 */}
          {selectedBorder && (
            <g dangerouslySetInnerHTML={{ __html: selectedBorder.highlightMarkup }} />
          )}

          {/* 處於「控制透明片」且未選取任何配件／邊框時，顯示載體內框虛線選取提示 */}
          {isControllingOverlay && !selectedTarget && customOverlay && (
            <g>
              <rect
                x={carrier.innerSlot.x}
                y={carrier.innerSlot.y}
                width={carrier.innerSlot.width}
                height={carrier.innerSlot.height}
                rx={carrier.innerSlot.rx}
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="3.2"
              />
              <rect
                x={carrier.innerSlot.x}
                y={carrier.innerSlot.y}
                width={carrier.innerSlot.width}
                height={carrier.innerSlot.height}
                rx={carrier.innerSlot.rx}
                fill="none"
                stroke="#6366F1"
                strokeWidth="2"
                strokeDasharray="8 5"
              />
            </g>
          )}

          {/* 選中裝飾配件時的可交互控制框（fill="none" 不疊加額外半透明遮罩） */}
          {selectedDecor && (
            <g
              transform={`translate(${selectedDecor.item.x.toFixed(1)} ${selectedDecor.item.y.toFixed(1)})`}
            >
              <rect
                x={-selectedBoxHalf}
                y={-selectedBoxHalf}
                width={selectedBoxHalf * 2}
                height={selectedBoxHalf * 2}
                rx="10"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="3.5"
              />
              <rect
                x={-selectedBoxHalf}
                y={-selectedBoxHalf}
                width={selectedBoxHalf * 2}
                height={selectedBoxHalf * 2}
                rx="10"
                fill="none"
                stroke="#F43F5E"
                strokeWidth="2"
                strokeDasharray="6 4"
              />

              {/* 頂部旋轉柄連線 */}
              <line
                x1="0"
                y1={-selectedBoxHalf}
                x2="0"
                y2={-selectedBoxHalf - 22}
                stroke="#FFFFFF"
                strokeWidth="3.2"
              />
              <line
                x1="0"
                y1={-selectedBoxHalf}
                x2="0"
                y2={-selectedBoxHalf - 22}
                stroke="#F43F5E"
                strokeWidth="1.8"
              />

              {/* 【上方把手】拖拉旋轉 */}
              <g
                transform={`translate(0 ${-selectedBoxHalf - 24})`}
                role="button"
                aria-label="拖拉旋轉配件"
                style={{ touchAction: 'none' }}
                className="pointer-events-auto cursor-grab active:cursor-grabbing"
                onClick={(e) => e.stopPropagation()}
                onPointerDown={(e) =>
                  handleRotatePointerDown(
                    e,
                    selectedDecor.item.instanceId,
                    selectedDecor.item.x,
                    selectedDecor.item.y,
                    selectedDecor.item.rotation
                  )
                }
                onPointerMove={handleTransformPointerMove}
                onPointerUp={handleTransformPointerUp}
                onPointerCancel={handleTransformPointerUp}
              >
                <title>按住拖拉旋轉角度</title>
                <circle cx="0" cy="0" r="16" fill="transparent" />
                <circle
                  cx="0"
                  cy="0"
                  r="11.5"
                  fill="#FFFFFF"
                  stroke="#F43F5E"
                  strokeWidth="2"
                />
                <path
                  d="M 4.2 -3.2 A 5.2 5.2 0 1 0 5.1 1.5"
                  fill="none"
                  stroke="#F43F5E"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                />
                <path
                  d="M 2.2 -5.5 L 5.2 -3.2 L 2.8 -0.6"
                  fill="none"
                  stroke="#F43F5E"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </g>

              {/* 【左上角把手】複製（+1） */}
              <g
                transform={`translate(${-selectedBoxHalf} ${-selectedBoxHalf})`}
                role="button"
                aria-label="複製此配件"
                className={
                  canDuplicateSelected
                    ? 'pointer-events-auto cursor-pointer'
                    : 'pointer-events-auto cursor-not-allowed opacity-45'
                }
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  if (canDuplicateSelected) {
                    onDuplicateDecorItem(selectedDecor.item.instanceId);
                  }
                }}
              >
                <title>
                  {canDuplicateSelected ? '複製一個同款配件' : '已達此款配件上限'}
                </title>
                <circle cx="0" cy="0" r="16" fill="transparent" />
                <circle
                  cx="0"
                  cy="0"
                  r="11.5"
                  fill="#18181B"
                  stroke="#FFFFFF"
                  strokeWidth="2"
                />
                <rect
                  x="-4.5"
                  y="-4.5"
                  width="6.2"
                  height="6.2"
                  rx="1.2"
                  fill="none"
                  stroke="#FFFFFF"
                  strokeWidth="1.5"
                />
                <rect
                  x="-1.6"
                  y="-1.6"
                  width="6.2"
                  height="6.2"
                  rx="1.2"
                  fill="#18181B"
                  stroke="#FFFFFF"
                  strokeWidth="1.5"
                />
              </g>

              {/* 【右上角把手】刪除（×） */}
              <g
                transform={`translate(${selectedBoxHalf} ${-selectedBoxHalf})`}
                role="button"
                aria-label="刪除此配件"
                className="pointer-events-auto cursor-pointer"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  onRemoveDecorItem(selectedDecor.item.instanceId);
                }}
              >
                <title>刪除此配件</title>
                <circle cx="0" cy="0" r="16" fill="transparent" />
                <circle
                  cx="0"
                  cy="0"
                  r="11.5"
                  fill="#F43F5E"
                  stroke="#FFFFFF"
                  strokeWidth="2"
                />
                <path
                  d="M -4 -4 L 4 4 M 4 -4 L -4 4"
                  stroke="#FFFFFF"
                  strokeWidth="2.1"
                  strokeLinecap="round"
                />
              </g>

              {/* 【右下角把手】拖拉縮放 */}
              <g
                transform={`translate(${selectedBoxHalf} ${selectedBoxHalf})`}
                role="button"
                aria-label="拖拉縮放配件大小"
                style={{ touchAction: 'none' }}
                className="pointer-events-auto cursor-nwse-resize"
                onClick={(e) => e.stopPropagation()}
                onPointerDown={(e) =>
                  handleScalePointerDown(
                    e,
                    selectedDecor.item.instanceId,
                    selectedDecor.item.x,
                    selectedDecor.item.y,
                    selectedDecor.item.scale
                  )
                }
                onPointerMove={handleTransformPointerMove}
                onPointerUp={handleTransformPointerUp}
                onPointerCancel={handleTransformPointerUp}
              >
                <title>按住拖拉縮放大小（50%～300%）</title>
                <circle cx="0" cy="0" r="16" fill="transparent" />
                <circle
                  cx="0"
                  cy="0"
                  r="11.5"
                  fill="#FFFFFF"
                  stroke="#F43F5E"
                  strokeWidth="2"
                />
                <path
                  d="M -4 -4 L 4 4 M -4 -0.5 L -4 -4 L -0.5 -4 M 4 0.5 L 4 4 L 0.5 4"
                  fill="none"
                  stroke="#F43F5E"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </g>

              {/* 縮放或旋轉時的即時數值浮標 */}
              {(activeMode === 'scale' || activeMode === 'rotate') && (
                <g transform={`translate(0 ${selectedBoxHalf + 20})`}>
                  <rect
                    x="-28"
                    y="-10"
                    width="56"
                    height="20"
                    rx="10"
                    fill="rgba(24,24,27,0.85)"
                  />
                  <text
                    x="0"
                    y="4"
                    textAnchor="middle"
                    fill="#FFFFFF"
                    fontSize="10.5"
                    fontWeight="700"
                    fontFamily="monospace"
                  >
                    {activeMode === 'scale'
                      ? `${Math.round(selectedDecor.item.scale * 100)}%`
                      : `${selectedDecor.item.rotation}°`}
                  </text>
                </g>
              )}
            </g>
          )}
        </svg>
        </div>
      </div>

      {/* 工作區下方常駐精簡縮放列（自動依目前控制目標顯示「底圖縮放」或「透明片縮放」與歸位） */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex w-full max-w-[404px] shrink-0 items-center gap-2 rounded-xl border border-zinc-200/80 bg-white/95 px-2.5 py-1.5 text-[11px] shadow-2xs lg:mt-8 lg:rounded-2xl lg:px-3 lg:py-2"
      >
        <span
          className={`inline-flex shrink-0 items-center gap-1 rounded-lg px-2 py-0.5 font-bold ${
            isControllingOverlay && overlayLayout
              ? 'bg-indigo-50 text-indigo-700'
              : 'bg-rose-50 text-rose-700'
          }`}
        >
          <ZoomIn className="h-3 w-3" />
          {isControllingOverlay && overlayLayout ? st.zoomOverlayLabel : st.zoomPhotoLabel}
        </span>

        <input
          type="range"
          min={isControllingOverlay && overlayLayout ? 0.5 : 1}
          max={3}
          step={0.05}
          value={
            isControllingOverlay && overlayLayout
              ? overlayLayout.transform.zoom
              : photoLayout.transform.zoom
          }
          onChange={(e) => {
            const raw = Number.parseFloat(e.target.value);
            if (isControllingOverlay && overlayLayout) {
              onOverlayZoomChange(clampOverlayZoom(raw));
            } else {
              onPhotoZoomChange(clampPhotoZoom(raw));
            }
          }}
          aria-label={
            isControllingOverlay && overlayLayout
              ? st.zoomOverlayAria
              : st.zoomPhotoAria
          }
          className={`h-1.5 min-w-0 flex-1 cursor-pointer ${
            isControllingOverlay && overlayLayout
              ? 'accent-indigo-600'
              : 'accent-rose-500'
          }`}
        />

        <span className="w-8 shrink-0 text-right font-mono text-[10px] font-bold text-zinc-700">
          {Math.round(
            (isControllingOverlay && overlayLayout
              ? overlayLayout.transform.zoom
              : photoLayout.transform.zoom) * 100
          )}
          %
        </span>

        <button
          type="button"
          onClick={
            isControllingOverlay && overlayLayout
              ? onResetOverlayTransform
              : onResetPhotoTransform
          }
          disabled={
            isControllingOverlay && overlayLayout
              ? Math.abs(overlayLayout.transform.zoom - 1) < 0.01 &&
                Math.abs(overlayLayout.transform.offsetX) < 0.5 &&
                Math.abs(overlayLayout.transform.offsetY) < 0.5
              : Math.abs(photoLayout.transform.zoom - 1) < 0.01 &&
                Math.abs(photoLayout.transform.offsetX) < 0.5 &&
                Math.abs(photoLayout.transform.offsetY) < 0.5
          }
          title={
            isControllingOverlay && overlayLayout
              ? st.resetOverlayTooltip
              : st.resetPhotoTooltip
          }
          className="inline-flex shrink-0 cursor-pointer items-center gap-0.5 rounded-lg border border-zinc-200 bg-zinc-50 px-2 py-0.5 text-[10px] font-semibold text-zinc-600 transition hover:bg-zinc-100 hover:text-zinc-900 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <RotateCcw className="h-2.5 w-2.5" />
          {st.resetTransformBtn}
        </button>
      </div>
    </section>
  );
}
