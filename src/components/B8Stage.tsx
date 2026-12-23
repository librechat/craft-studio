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
  Lock,
  Move,
  RotateCcw,
  Upload,
  X,
  ZoomIn,
} from 'lucide-react';
import { ACCESSORY_REGISTRY } from '@/data/accessories';
import { clampDecorPosition, clampDecorScale } from '@/data/templates';
import {
  B8_GEOMETRY,
  B8_VIEWBOX,
  clampOverlayZoom,
  clampPhotoZoom,
  computeOverlayLayout,
  computePhotoCoverLayout,
} from '@/lib/b8Geometry';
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
  activeColorHex: string;
  design: CardDesignState;
  customAssets: Record<string, CustomAccessoryAsset>;
  customOverlay: CustomOverlayState | null;
  innerControlMode: InnerLayerControlMode;
  photoTransform: PhotoTransform;
  photoNaturalSize: { width: number; height: number };
  selectedTarget: SelectedTarget;
  selectedTargetLabel: string | null;
  showSafeZone: boolean;
  onToggleSafeZone: () => void;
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

const INNER_LEFT_PCT = `${(B8_GEOMETRY.innerSlot.x / B8_GEOMETRY.viewBoxWidth) * 100}%`;
const INNER_TOP_PCT = `${(B8_GEOMETRY.innerSlot.y / B8_GEOMETRY.viewBoxHeight) * 100}%`;
const INNER_WIDTH_PCT = `${(B8_GEOMETRY.innerSlot.width / B8_GEOMETRY.viewBoxWidth) * 100}%`;
const INNER_HEIGHT_PCT = `${(B8_GEOMETRY.innerSlot.height / B8_GEOMETRY.viewBoxHeight) * 100}%`;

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
  activeColorHex,
  design,
  customAssets,
  customOverlay,
  innerControlMode,
  photoTransform,
  photoNaturalSize,
  selectedTarget,
  selectedTargetLabel,
  showSafeZone,
  onToggleSafeZone,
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
  const [isDraggingOver, setIsDraggingOver] = useState(false);
  const [isPanningInner, setIsPanningInner] = useState(false);
  const [activeMode, setActiveMode] = useState<'move' | 'scale' | 'rotate' | null>(null);
  /** 快取離屏 Canvas 偏色後的 DataURL（key = buildTintCacheKey） */
  const [tintedUrls, setTintedUrls] = useState<Record<string, string>>({});
  const svgRef = useRef<SVGSVGElement | null>(null);
  const innerSlotRef = useRef<HTMLDivElement | null>(null);
  const interactionRef = useRef<TransformInteraction | null>(null);
  const innerPanRef = useRef<InnerLayerPanDrag | null>(null);

  const renderModel = useMemo(() => buildTwoLayerRenderModel(design), [design]);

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
        photoTransform
      ),
    [photoNaturalSize.height, photoNaturalSize.width, photoTransform]
  );

  const overlayLayout = useMemo(
    () =>
      customOverlay
        ? computeOverlayLayout(
            customOverlay.naturalWidth,
            customOverlay.naturalHeight,
            customOverlay.transform
          )
        : null,
    [customOverlay]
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
      x: ((clientX - rect.left) / rect.width) * B8_GEOMETRY.viewBoxWidth,
      y: ((clientY - rect.top) / rect.height) * B8_GEOMETRY.viewBoxHeight,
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

    const dxSlot = (dxClient / rect.width) * B8_GEOMETRY.innerSlot.width;
    const dySlot = (dyClient / rect.height) * B8_GEOMETRY.innerSlot.height;

    if (pan.target === 'overlay' && customOverlay && overlayLayout) {
      const clamped = computeOverlayLayout(
        customOverlay.naturalWidth,
        customOverlay.naturalHeight,
        {
          zoom: overlayLayout.transform.zoom,
          offsetX: pan.startOffsetX + dxSlot,
          offsetY: pan.startOffsetY + dySlot,
        }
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
      }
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
      const next = clampDecorPosition(pt.x + active.offsetX, pt.y + active.offsetY);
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
      aria-label="B8 硬卡套工作區"
      onClick={() => onSelectTarget(null)}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`craft-mat-bg relative flex flex-col items-center justify-center rounded-3xl border px-7 py-6 transition-colors sm:px-12 sm:py-8 ${
        isDraggingOver
          ? 'border-rose-400 ring-4 ring-rose-200/70'
          : 'border-[#eee1dc]'
      }`}
    >
      {/* 頂部工作區狀態列（有透明片時提供一鍵切換控制「底圖」或「透明片」） */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="mb-2.5 flex w-full max-w-[396px] flex-wrap items-center justify-between gap-2 text-xs"
      >
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/90 px-3 py-1 font-medium text-zinc-700 shadow-2xs ring-1 ring-zinc-200/70">
          <span
            className="h-2.5 w-2.5 rounded-full ring-1 ring-black/10"
            style={{ backgroundColor: activeColorHex }}
          />
          {isDemo ? '示範小卡' : '本機小卡'}
        </span>

        {customOverlay && (
          <div
            role="group"
            aria-label="切換卡套內層控制目標"
            className="inline-flex items-center rounded-full bg-white/95 p-0.5 shadow-2xs ring-1 ring-zinc-200/80"
          >
            <button
              type="button"
              onClick={() => onChangeInnerControlMode('photo')}
              aria-pressed={!isControllingOverlay}
              className={`inline-flex cursor-pointer items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold transition ${
                !isControllingOverlay
                  ? 'bg-rose-500 text-white shadow-2xs'
                  : 'text-zinc-600 hover:text-zinc-900'
              }`}
            >
              <ImageIcon className="h-3 w-3" />
              控制底圖
            </button>
            <button
              type="button"
              onClick={() => onChangeInnerControlMode('overlay')}
              aria-pressed={isControllingOverlay}
              className={`inline-flex cursor-pointer items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold transition ${
                isControllingOverlay
                  ? 'bg-indigo-600 text-white shadow-2xs'
                  : 'text-zinc-600 hover:text-zinc-900'
              }`}
            >
              <Layers className="h-3 w-3" />
              控制透明片
            </button>
          </div>
        )}

        <button
          type="button"
          onClick={onToggleSafeZone}
          className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-white/90 px-2.5 py-1 font-medium text-zinc-600 shadow-2xs ring-1 ring-zinc-200/70 transition hover:bg-white hover:text-zinc-900"
        >
          {showSafeZone ? (
            <>
              <EyeOff className="h-3.5 w-3.5 text-rose-500" />
              隱藏安全區
            </>
          ) : (
            <>
              <Eye className="h-3.5 w-3.5 text-zinc-500" />
              臉部安全區 65%
            </>
          )}
        </button>
      </div>

      {/* 目前操作引導條 */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="mb-8 flex min-h-[30px] w-full max-w-[396px] items-center justify-center sm:mb-9"
      >
        {selectedTarget && selectedTargetLabel ? (
          <div className="inline-flex items-center gap-2 rounded-full border border-rose-200 bg-rose-50/95 px-3 py-1 text-xs font-medium text-rose-800 shadow-2xs">
            {selectedTarget.kind === 'border_segment' ? (
              <Lock className="h-3.5 w-3.5 shrink-0 text-rose-500" />
            ) : selectedTarget.kind === 'custom_overlay' ? (
              <Layers className="h-3.5 w-3.5 shrink-0 text-rose-500" />
            ) : (
              <Move className="h-3.5 w-3.5 shrink-0 text-rose-500" />
            )}
            <span className="truncate">
              已選取「{selectedTargetLabel}」·{' '}
              {selectedTarget.kind === 'border_segment'
                ? '點色票換色（固定邊框）'
                : selectedTarget.kind === 'custom_overlay'
                  ? '點右側色塊套用偏色濾鏡'
                  : '拖拉移動／縮放／旋轉，點色票換色'}
            </span>
            <button
              type="button"
              onClick={() => onSelectTarget(null)}
              aria-label="取消選取部件"
              className="ml-0.5 cursor-pointer rounded-full p-0.5 text-rose-500 transition hover:bg-rose-200/70 hover:text-rose-800"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        ) : isControllingOverlay ? (
          <p className="rounded-full border border-indigo-200 bg-indigo-50/90 px-3 py-1 text-[11px] font-semibold text-indigo-700">
            控制中「全版透明片」· 直接拖移卡面可對位，右側點色塊可直接套用偏色
          </p>
        ) : (
          <p className="rounded-full bg-white/80 px-3 py-1 text-[11px] font-medium text-zinc-500 ring-1 ring-zinc-200/60">
            點邊框／配件即可編輯換色；直接拖移卡面可微調小卡主角位置
          </p>
        )}
      </div>

      {/* B8 硬卡套外層定位容器（四周保留出血空間，表層配件與控制把手皆可自然超出卡框邊緣） */}
      <div
        className="relative my-2 w-full max-w-[262px] sm:max-w-[300px]"
        style={{
          aspectRatio: `${B8_GEOMETRY.outerRatio.width} / ${B8_GEOMETRY.outerRatio.height}`,
        }}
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
              left: INNER_LEFT_PCT,
              top: INNER_TOP_PCT,
              width: INNER_WIDTH_PCT,
              height: INNER_HEIGHT_PCT,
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
                alt="卡套內自定義透明片"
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
            viewBox={B8_VIEWBOX}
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
              width={B8_GEOMETRY.viewBoxWidth - 4}
              height={B8_GEOMETRY.viewBoxHeight - 4}
              rx="18"
              fill="url(#pvcGlossSheen)"
            />
          </svg>

          {/* 拖放檔案提示遮罩 */}
          {isDraggingOver && (
            <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-rose-500/80 p-4 text-center text-white backdrop-blur-xs">
              <Upload className="mb-2 h-8 w-8" />
              <p className="text-sm font-bold">放開即可套入 B8 硬卡套</p>
              <p className="mt-1 text-xs text-rose-100">全程本機處理，不上傳伺服器</p>
            </div>
          )}
        </div>

        {/* 【兩層式 SVG - Layer 1：decorSvg 裝飾主體與互動層】 */}
        <svg
          ref={svgRef}
          viewBox={B8_VIEWBOX}
          className="pointer-events-none absolute inset-0 z-20 h-full w-full overflow-visible select-none"
          role="img"
          aria-label="B8 硬卡套裝飾圖層"
        >
          {/* 固定底層邊框各分區 */}
          {renderModel.borders.map((seg) => (
            <g
              key={seg.id}
              data-border-segment={seg.id}
              role="button"
              tabIndex={0}
              aria-label={`選取固定邊框：${seg.label}`}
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

          {/* 模組化可互動向量裝飾配件（自定義上傳配件獨立置於 shadowSvg 之上以避免邊框 Multiply 陰影透色） */}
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
                  aria-label={`選取並可拖拉配件：${entry.item.label}`}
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

        {/* 【兩層式 SVG - Layer 2：shadowSvg 光影立體層（mix-blend-mode: multiply + overflow-visible）】 */}
        <svg
          viewBox={B8_VIEWBOX}
          className="pointer-events-none absolute inset-0 z-30 h-full w-full overflow-visible"
          style={{ mixBlendMode: 'multiply' }}
          aria-hidden="true"
        >
          {renderModel.borders.map((seg) => (
            <g
              key={`shadow-${seg.id}`}
              dangerouslySetInnerHTML={{ __html: seg.shadowMarkup }}
            />
          ))}
          {renderModel.items
            .filter((entry) => entry.item.typeId !== 'custom_image')
            .map((entry) => (
              <g
                key={`shadow-${entry.item.instanceId}`}
                transform={entry.transform}
                dangerouslySetInnerHTML={{ __html: entry.shadowMarkup }}
              />
            ))}
        </svg>

        {/* 【表層自定義上傳配件圖層（z-[32] 位於 Multiply 陰影層之上，100% 保留圖片原始透明度不受底層陰影穿透影響）】 */}
        <svg
          viewBox={B8_VIEWBOX}
          className="pointer-events-none absolute inset-0 z-[32] h-full w-full overflow-visible select-none"
          aria-label="自定義上傳裝飾配件圖層"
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
                  aria-label={`選取並可拖拉自定義配件：${entry.item.label}`}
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
          viewBox={B8_VIEWBOX}
          className="pointer-events-none absolute inset-0 z-40 h-full w-full overflow-visible select-none"
          aria-label="部件選取與控制把手疊層"
        >
          {/* 65% 臉部安全區參考線 */}
          {showSafeZone && (
            <g>
              <rect
                x={B8_GEOMETRY.safeFaceZone.x}
                y={B8_GEOMETRY.safeFaceZone.y}
                width={B8_GEOMETRY.safeFaceZone.width}
                height={B8_GEOMETRY.safeFaceZone.height}
                rx={B8_GEOMETRY.safeFaceZone.rx}
                fill="rgba(255,255,255,0.06)"
                stroke="#FFFFFF"
                strokeWidth="2.4"
                strokeDasharray="8 6"
              />
              <rect
                x={B8_GEOMETRY.safeFaceZone.x + 1}
                y={B8_GEOMETRY.safeFaceZone.y + 1}
                width={B8_GEOMETRY.safeFaceZone.width - 2}
                height={B8_GEOMETRY.safeFaceZone.height - 2}
                rx={B8_GEOMETRY.safeFaceZone.rx - 1}
                fill="none"
                stroke="#F43F5E"
                strokeWidth="1.2"
                strokeDasharray="8 6"
              />
              <rect
                x={B8_GEOMETRY.viewBoxWidth / 2 - 74}
                y={B8_GEOMETRY.safeFaceZone.y + 10}
                width="148"
                height="24"
                rx="12"
                fill="rgba(24,24,27,0.72)"
              />
              <text
                x={B8_GEOMETRY.viewBoxWidth / 2}
                y={B8_GEOMETRY.safeFaceZone.y + 26}
                textAnchor="middle"
                fill="#FFFFFF"
                fontSize="11"
                fontWeight="600"
              >
                中央 65% 臉部安全區
              </text>
            </g>
          )}

          {/* 選中固定邊框分區時的高亮輪廓 */}
          {selectedBorder && (
            <g dangerouslySetInnerHTML={{ __html: selectedBorder.highlightMarkup }} />
          )}

          {/* 處於「控制透明片」且未選取任何配件／邊框時，顯示內框 69:98 虛線選取提示 */}
          {isControllingOverlay && !selectedTarget && customOverlay && (
            <g>
              <rect
                x={B8_GEOMETRY.innerSlot.x}
                y={B8_GEOMETRY.innerSlot.y}
                width={B8_GEOMETRY.innerSlot.width}
                height={B8_GEOMETRY.innerSlot.height}
                rx={B8_GEOMETRY.innerSlot.rx}
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="3.2"
              />
              <rect
                x={B8_GEOMETRY.innerSlot.x}
                y={B8_GEOMETRY.innerSlot.y}
                width={B8_GEOMETRY.innerSlot.width}
                height={B8_GEOMETRY.innerSlot.height}
                rx={B8_GEOMETRY.innerSlot.rx}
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

      {/* 工作區下方快捷縮放列（有透明片時直接顯示目前控制層的縮放與歸位控制，方便對準位置） */}
      {customOverlay && overlayLayout ? (
        <div
          onClick={(e) => e.stopPropagation()}
          className="mt-8 flex w-full max-w-[396px] items-center gap-2 rounded-2xl border border-zinc-200/80 bg-white/95 px-3 py-2 text-[11px] shadow-2xs sm:mt-9"
        >
          <span
            className={`inline-flex shrink-0 items-center gap-1 rounded-lg px-2 py-0.5 font-bold ${
              isControllingOverlay
                ? 'bg-indigo-50 text-indigo-700'
                : 'bg-rose-50 text-rose-700'
            }`}
          >
            <ZoomIn className="h-3 w-3" />
            {isControllingOverlay ? '透明片縮放' : '底圖縮放'}
          </span>

          <input
            type="range"
            min={isControllingOverlay ? 0.5 : 1}
            max={3}
            step={0.05}
            value={
              isControllingOverlay
                ? overlayLayout.transform.zoom
                : photoLayout.transform.zoom
            }
            onChange={(e) => {
              const raw = Number.parseFloat(e.target.value);
              if (isControllingOverlay) {
                onOverlayZoomChange(clampOverlayZoom(raw));
              } else {
                onPhotoZoomChange(clampPhotoZoom(raw));
              }
            }}
            aria-label={isControllingOverlay ? '調整透明片縮放比例' : '調整小卡底圖縮放比例'}
            className={`h-1.5 min-w-0 flex-1 cursor-pointer ${
              isControllingOverlay ? 'accent-indigo-600' : 'accent-rose-500'
            }`}
          />

          <span className="w-9 shrink-0 text-right font-mono text-[10px] font-bold text-zinc-700">
            {Math.round(
              (isControllingOverlay
                ? overlayLayout.transform.zoom
                : photoLayout.transform.zoom) * 100
            )}
            %
          </span>

          <button
            type="button"
            onClick={
              isControllingOverlay
                ? onResetOverlayTransform
                : onResetPhotoTransform
            }
            disabled={
              isControllingOverlay
                ? Math.abs(overlayLayout.transform.zoom - 1) < 0.01 &&
                  Math.abs(overlayLayout.transform.offsetX) < 0.5 &&
                  Math.abs(overlayLayout.transform.offsetY) < 0.5
                : Math.abs(photoLayout.transform.zoom - 1) < 0.01 &&
                  Math.abs(photoLayout.transform.offsetX) < 0.5 &&
                  Math.abs(photoLayout.transform.offsetY) < 0.5
            }
            title={
              isControllingOverlay
                ? '重設透明片位置與縮放'
                : '重設底圖位置與縮放'
            }
            className="inline-flex shrink-0 cursor-pointer items-center gap-0.5 rounded-lg border border-zinc-200 bg-zinc-50 px-2 py-0.5 text-[10px] font-semibold text-zinc-600 transition hover:bg-zinc-100 hover:text-zinc-900 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <RotateCcw className="h-2.5 w-2.5" />
            歸位
          </button>
        </div>
      ) : (
        <div className="mt-9 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[11px] text-zinc-500 sm:mt-10">
          <span>B8 外框 76:101 · 內框 69:98</span>
          <span aria-hidden="true">·</span>
          <span>
            {photoLayout.transform.zoom > 1.005
              ? `小卡縮放 ${Math.round(photoLayout.transform.zoom * 100)}%（可直接拖移卡面，調整後可點右側「重新抓色」）`
              : '直接拖移卡面可移動照片，左欄可縮放比例'}
          </span>
        </div>
      )}
    </section>
  );
}
