'use client';

import {
  useMemo,
  useRef,
  useState,
  type DragEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import {
  Eye,
  EyeOff,
  Lock,
  Move,
  Upload,
  X,
} from 'lucide-react';
import { ACCESSORY_REGISTRY } from '@/data/accessories';
import { clampDecorPosition, clampDecorScale } from '@/data/templates';
import {
  B8_GEOMETRY,
  B8_VIEWBOX,
  computePhotoCoverLayout,
} from '@/lib/b8Geometry';
import { buildTwoLayerRenderModel } from '@/lib/svgRenderer';
import type {
  CardDesignState,
  PhotoTransform,
  SelectedTarget,
} from '@/types/canvas';

interface B8StageProps {
  imageUrl: string;
  imageLabel: string;
  isDemo: boolean;
  activeColorHex: string;
  design: CardDesignState;
  photoTransform: PhotoTransform;
  photoNaturalSize: { width: number; height: number };
  selectedTarget: SelectedTarget;
  selectedTargetLabel: string | null;
  showSafeZone: boolean;
  onToggleSafeZone: () => void;
  onPhotoTransformChange: (next: PhotoTransform) => void;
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

interface PhotoPanDrag {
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
  photoTransform,
  photoNaturalSize,
  selectedTarget,
  selectedTargetLabel,
  showSafeZone,
  onToggleSafeZone,
  onPhotoTransformChange,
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
  const [isPanningPhoto, setIsPanningPhoto] = useState(false);
  const [activeMode, setActiveMode] = useState<'move' | 'scale' | 'rotate' | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const innerSlotRef = useRef<HTMLDivElement | null>(null);
  const interactionRef = useRef<TransformInteraction | null>(null);
  const photoPanRef = useRef<PhotoPanDrag | null>(null);

  const renderModel = useMemo(() => buildTwoLayerRenderModel(design), [design]);

  const photoLayout = useMemo(
    () =>
      computePhotoCoverLayout(
        photoNaturalSize.width,
        photoNaturalSize.height,
        photoTransform
      ),
    [photoNaturalSize.height, photoNaturalSize.width, photoTransform]
  );

  const canPanPhoto = photoLayout.maxOffsetX > 0.5 || photoLayout.maxOffsetY > 0.5;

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

  // --- 小卡照片拖拉平移（放大或長寬比與 69:98 不同時，直接拖動卡面即可調整主角位置） ---
  const handlePhotoPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!canPanPhoto) return;
    event.stopPropagation();

    photoPanRef.current = {
      pointerId: event.pointerId,
      startClientX: event.clientX,
      startClientY: event.clientY,
      startOffsetX: photoLayout.transform.offsetX,
      startOffsetY: photoLayout.transform.offsetY,
      moved: false,
    };
    setIsPanningPhoto(true);
    capturePointerSafely(event.currentTarget, event.pointerId);
  };

  const handlePhotoPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const pan = photoPanRef.current;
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

  const handlePhotoPointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    const pan = photoPanRef.current;
    if (!pan || pan.pointerId !== event.pointerId) return;

    const wasClickOnly = !pan.moved;
    photoPanRef.current = null;
    setIsPanningPhoto(false);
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
    const currentCount = design.decorItems.filter(
      (i) => i.typeId === selectedDecor.item.typeId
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
      {/* 頂部工作區狀態列 */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="mb-3 flex w-full max-w-[372px] flex-wrap items-center justify-between gap-2 text-xs"
      >
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/90 px-3 py-1 font-medium text-zinc-700 shadow-2xs ring-1 ring-zinc-200/70">
          <span
            className="h-2.5 w-2.5 rounded-full ring-1 ring-black/10"
            style={{ backgroundColor: activeColorHex }}
          />
          {isDemo ? '示範小卡' : '本機小卡'}
        </span>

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
        className="mb-8 flex min-h-[30px] w-full max-w-[372px] items-center justify-center sm:mb-9"
      >
        {selectedTarget && selectedTargetLabel ? (
          <div className="inline-flex items-center gap-2 rounded-full border border-rose-200 bg-rose-50/95 px-3 py-1 text-xs font-medium text-rose-800 shadow-2xs">
            {selectedTarget.kind === 'border_segment' ? (
              <Lock className="h-3.5 w-3.5 shrink-0 text-rose-500" />
            ) : (
              <Move className="h-3.5 w-3.5 shrink-0 text-rose-500" />
            )}
            <span className="truncate">
              已選取「{selectedTargetLabel}」·{' '}
              {selectedTarget.kind === 'border_segment'
                ? '點色票換色（固定邊框）'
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

          {/* 內框小卡可視槽（精準對應 B8 內框 69:98，支援直接拖移與縮放且不露白邊） */}
          <div
            ref={innerSlotRef}
            onPointerDown={handlePhotoPointerDown}
            onPointerMove={handlePhotoPointerMove}
            onPointerUp={handlePhotoPointerUp}
            onPointerCancel={handlePhotoPointerUp}
            style={{
              left: INNER_LEFT_PCT,
              top: INNER_TOP_PCT,
              width: INNER_WIDTH_PCT,
              height: INNER_HEIGHT_PCT,
              touchAction: canPanPhoto ? 'none' : 'auto',
            }}
            className={`absolute overflow-hidden rounded-[10px] bg-zinc-100 shadow-inner ring-1 ring-black/8 ${
              canPanPhoto
                ? isPanningPhoto
                  ? 'cursor-grabbing'
                  : 'cursor-grab'
                : 'cursor-default'
            }`}
          >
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

          {/* 模組化可互動裝飾配件 */}
          {renderModel.items.map((entry) => {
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
          {renderModel.items.map((entry) => (
            <g
              key={`shadow-${entry.item.instanceId}`}
              transform={entry.transform}
              dangerouslySetInnerHTML={{ __html: entry.shadowMarkup }}
            />
          ))}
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

          {/* 選中裝飾配件時的可交互控制框 */}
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
                fill="rgba(244, 63, 94, 0.06)"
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

      <div className="mt-9 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[11px] text-zinc-500 sm:mt-10">
        <span>B8 外框 76:101 · 內框 69:98</span>
        <span aria-hidden="true">·</span>
        <span>
          {photoLayout.transform.zoom > 1.005
            ? `小卡縮放 ${Math.round(photoLayout.transform.zoom * 100)}%（可直接拖移卡面，調整後可點右側「重新抓色」）`
            : '直接拖移卡面可移動照片，左欄可縮放比例'}
        </span>
      </div>
    </section>
  );
}
