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
  Check,
  Image as ImageIcon,
  Layers,
  PenTool,
  RotateCcw,
  Stamp,
  Upload,
  ZoomIn,
} from 'lucide-react';
import { ACCESSORY_REGISTRY } from '@/data/accessories';
import { clampDecorPosition } from '@/data/templates';
import {
  getLocalizedAccessory,
  getLocalizedBorderSegmentLabel,
  getLocalizedCarrierName,
  getLocalizedDecorItemLabel,
} from '@/i18n';
import { useI18n } from '@/i18n/I18nProvider';
import {
  buildDefaultDragCurve,
  buildLocalCurveFromWorldPoints,
  computeControlPointForMidpoint,
  getWorldCurvePoints,
  isPathBrushType,
  isStraightPathBrush,
  renderPathBrushDecor,
  type Point2D,
} from '@/lib/pathBrushRenderer';
import { toCustomTextureContext } from '@/lib/ribbonPatterns';
import {
  ACCESSORY_DRAG_MIME,
  isValidDraggableAccessoryType,
} from '@/lib/stampMode';
import {
  clampOverlayZoom,
  clampPhotoZoom,
  computeOverlayLayout,
  computePhotoCoverLayout,
  getCarrierInnerSlotPercents,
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
import { computeScaleRotateGesture } from '@/lib/transformGesture';
import type {
  AccessoryTypeId,
  CanvasBackgroundId,
  CardDesignState,
  CustomAccessoryAsset,
  CustomFabricTextureState,
  CustomOverlayState,
  InnerLayerControlMode,
  PathBrushTypeId,
  PhotoTransform,
  ScatterStampTypeId,
  SelectedTarget,
} from '@/types/canvas';

interface B8StageProps {
  imageUrl: string;
  imageLabel: string;
  /** 手機端收合底部工具抽屜時，畫布放大至滿版方便細調拖拉縮放旋轉 */
  isToolsCollapsed?: boolean;
  canvasBg: CanvasBackgroundId;
  activeColorHex: string;
  design: CardDesignState;
  customAssets: Record<string, CustomAccessoryAsset>;
  customOverlay: CustomOverlayState | null;
  customFabricTexture?: CustomFabricTextureState | null;
  innerControlMode: InnerLayerControlMode;
  photoTransform: PhotoTransform;
  photoNaturalSize: { width: number; height: number };
  selectedTarget: SelectedTarget;
  onChangeCanvasBg: (bg: CanvasBackgroundId) => void;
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
  onTransformDecorItem: (instanceId: string, scale: number, rotation: number) => void;
  onToggleDecorFlipX: (instanceId: string) => void;
  onDuplicateDecorItem: (instanceId: string) => void;
  onRemoveDecorItem: (instanceId: string) => void;
  onFileDrop: (file: File) => void;
  /** Milestone 12.6 Phase 1：兩點拉弧路徑筆刷繪製與三點調整 */
  activeBrushType?: PathBrushTypeId | null;
  activeBrushPreviewColor?: string;
  activeBrushPreviewScale?: number;
  onCancelBrushMode?: () => void;
  onCommitPathBrush?: (
    typeId: PathBrushTypeId,
    start: Point2D,
    control: Point2D,
    end: Point2D
  ) => void;
  onUpdatePathBrushCurve?: (
    instanceId: string,
    start: Point2D,
    control: Point2D,
    end: Point2D
  ) => void;
  /** Milestone 12.6 Phase 2：散點印章連點放置與桌機拖曳放置 */
  activeStampType?: ScatterStampTypeId | null;
  activeStampPreviewColor?: string;
  activeStampPreviewScale?: number;
  activeStampCount?: number;
  activeStampMaxCount?: number;
  onCancelStampMode?: () => void;
  onStampAtPoint?: (typeId: ScatterStampTypeId, point: Point2D) => void;
  onDropAccessoryAtPoint?: (typeId: AccessoryTypeId, point: Point2D) => void;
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
      mode: 'scale_rotate';
      instanceId: string;
      pointerId: number;
      centerX: number;
      centerY: number;
      startDist: number;
      startAngle: number;
      startScale: number;
      startRotation: number;
    }
  | {
      mode: 'curve_handle';
      instanceId: string;
      pointerId: number;
      handle: 'start' | 'mid' | 'end';
      start: Point2D;
      control: Point2D;
      end: Point2D;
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

const CANVAS_BG_CLASS: Record<CanvasBackgroundId, string> = {
  craft_mat: 'craft-mat-bg',
  navy_velvet: 'craft-bg-navy-velvet',
  forest_velvet: 'craft-bg-forest-velvet',
  pure_white: 'craft-bg-pure-white',
};

const CANVAS_BG_OPTIONS: Array<{
  id: CanvasBackgroundId;
  swatchStyle: React.CSSProperties;
}> = [
  {
    id: 'craft_mat',
    swatchStyle: {
      backgroundColor: '#F6ECD7',
      backgroundImage:
        'linear-gradient(to right, rgba(168,134,82,0.34) 1px, transparent 1px), linear-gradient(to bottom, rgba(168,134,82,0.34) 1px, transparent 1px)',
      backgroundSize: '6px 6px',
    },
  },
  {
    id: 'navy_velvet',
    swatchStyle: {
      background:
        'radial-gradient(circle at 30% 30%, #2B4B7C 0%, #14243E 62%, #0D192B 100%)',
    },
  },
  {
    id: 'forest_velvet',
    swatchStyle: {
      background:
        'radial-gradient(circle at 30% 30%, #245B4B 0%, #122E26 62%, #0B1F19 100%)',
    },
  },
  {
    id: 'pure_white',
    swatchStyle: { backgroundColor: '#FFFFFF' },
  },
];

export function B8Stage({
  imageUrl,
  imageLabel,
  isToolsCollapsed = false,
  canvasBg,
  activeColorHex,
  design,
  customAssets,
  customOverlay,
  customFabricTexture = null,
  innerControlMode,
  photoTransform,
  photoNaturalSize,
  selectedTarget,
  onChangeCanvasBg,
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
  onTransformDecorItem,
  onToggleDecorFlipX,
  onDuplicateDecorItem,
  onRemoveDecorItem,
  onFileDrop,
  activeBrushType = null,
  activeBrushPreviewColor = '#FFFFFF',
  activeBrushPreviewScale = 1.5,
  onCancelBrushMode,
  onCommitPathBrush,
  onUpdatePathBrushCurve,
  activeStampType = null,
  activeStampPreviewColor = '#FFFFFF',
  activeStampPreviewScale = 1,
  activeStampCount = 0,
  activeStampMaxCount = 16,
  onCancelStampMode,
  onStampAtPoint,
  onDropAccessoryAtPoint,
}: B8StageProps) {
  const { locale, messages, format } = useI18n();
  const st = messages.stage;
  const [isDraggingOver, setIsDraggingOver] = useState(false);
  const [isPanningInner, setIsPanningInner] = useState(false);
  const [activeMode, setActiveMode] = useState<'move' | 'scale_rotate' | 'curve_handle' | null>(null);
  const [isAngleSnapped, setIsAngleSnapped] = useState(false);
  const [bgMenuOpen, setBgMenuOpen] = useState(false);
  const [brushDraft, setBrushDraft] = useState<{
    pointerId: number;
    start: Point2D;
    control: Point2D;
    end: Point2D;
  } | null>(null);
  const [stampHoverPt, setStampHoverPt] = useState<Point2D | null>(null);
  const validRegistryKeys = useMemo(
    () => new Set<string>(Object.keys(ACCESSORY_REGISTRY)),
    []
  );
  /** 快取離屏 Canvas 偏色後的 DataURL（供自定義配件與全版透明片共用） */
  const [tintedUrls, setTintedUrls] = useState<Record<string, string>>({});
  const svgRef = useRef<SVGSVGElement | null>(null);
  const innerSlotRef = useRef<HTMLDivElement | null>(null);
  const bgMenuRef = useRef<HTMLDivElement | null>(null);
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
  const customTextureCtx = useMemo(
    () => toCustomTextureContext(customFabricTexture),
    [customFabricTexture]
  );
  const renderModel = useMemo(
    () =>
      buildTwoLayerRenderModel(design, carrier, {
        customTexture: customTextureCtx,
      }),
    [carrier, customTextureCtx, design]
  );

  // 按 Esc 鍵快速退出兩點拉弧筆刷模式或散點印章模式
  useEffect(() => {
    if (!activeBrushType && !activeStampType) return;
    const handleEsc = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (activeBrushType && onCancelBrushMode) {
          setBrushDraft(null);
          onCancelBrushMode();
        }
        if (activeStampType && onCancelStampMode) {
          setStampHoverPt(null);
          onCancelStampMode();
        }
      }
    };
    document.addEventListener('keydown', handleEsc);
    return () => document.removeEventListener('keydown', handleEsc);
  }, [activeBrushType, activeStampType, onCancelBrushMode, onCancelStampMode]);

  // 點擊選單外部或按 Esc 關閉角落畫布背景選單
  useEffect(() => {
    if (!bgMenuOpen) return;
    const handleOutside = (event: MouseEvent) => {
      if (bgMenuRef.current && !bgMenuRef.current.contains(event.target as Node)) {
        setBgMenuOpen(false);
      }
    };
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setBgMenuOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [bgMenuOpen]);

  // 監聽開啟偏色濾鏡的自定義上傳配件與全版透明片，非同步產生離屏 Canvas 偏色快取（無額外邊框、保留原始 Alpha）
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

  // --- 右下角單一「縮放＋旋轉」控制點（CP1：徑向拖拉縮放、環繞旋轉並附 0°/±90°/±180° ±5° 磁吸） ---
  const handleScaleRotatePointerDown = (
    event: ReactPointerEvent<SVGGElement>,
    instanceId: string,
    centerX: number,
    centerY: number,
    startScale: number,
    startRotation: number
  ) => {
    event.stopPropagation();
    const pt = clientToViewBox(event.clientX, event.clientY);
    if (!pt) return;

    const startDist = Math.max(10, Math.hypot(pt.x - centerX, pt.y - centerY));
    const startAngle = Math.atan2(pt.y - centerY, pt.x - centerX);
    interactionRef.current = {
      mode: 'scale_rotate',
      instanceId,
      pointerId: event.pointerId,
      centerX,
      centerY,
      startDist,
      startAngle,
      startScale,
      startRotation,
    };
    setActiveMode('scale_rotate');
    setIsAngleSnapped(
      startRotation === 0 ||
        Math.abs(startRotation) === 90 ||
        Math.abs(startRotation) === 180
    );
    capturePointerSafely(event.currentTarget, event.pointerId);
  };

  const handleCurveHandlePointerDown = (
    event: ReactPointerEvent<SVGGElement>,
    instanceId: string,
    handle: 'start' | 'mid' | 'end',
    start: Point2D,
    control: Point2D,
    end: Point2D
  ) => {
    event.stopPropagation();
    interactionRef.current = {
      mode: 'curve_handle',
      instanceId,
      pointerId: event.pointerId,
      handle,
      start,
      control,
      end,
    };
    setActiveMode('curve_handle');
    capturePointerSafely(event.currentTarget, event.pointerId);
  };

  const clampBrushPoint = (pt: Point2D): Point2D => ({
    x: Math.max(-56, Math.min(carrier.viewBoxWidth + 56, pt.x)),
    y: Math.max(-56, Math.min(carrier.viewBoxHeight + 56, pt.y)),
  });

  const handleBrushSurfacePointerDown = (
    event: ReactPointerEvent<SVGRectElement>
  ) => {
    if (!activeBrushType) return;
    event.stopPropagation();
    const rawPt = clientToViewBox(event.clientX, event.clientY);
    if (!rawPt) return;
    const pt = clampBrushPoint(rawPt);
    setBrushDraft({
      pointerId: event.pointerId,
      start: pt,
      control: pt,
      end: pt,
    });
    capturePointerSafely(event.currentTarget, event.pointerId);
  };

  const handleBrushSurfacePointerMove = (
    event: ReactPointerEvent<SVGRectElement>
  ) => {
    if (!activeBrushType || !brushDraft || brushDraft.pointerId !== event.pointerId) {
      return;
    }
    const rawPt = clientToViewBox(event.clientX, event.clientY);
    if (!rawPt) return;
    const end = clampBrushPoint(rawPt);
    const next = buildDefaultDragCurve(activeBrushType, brushDraft.start, end);
    setBrushDraft({
      pointerId: brushDraft.pointerId,
      start: next.start,
      control: next.control,
      end: next.end,
    });
  };

  const handleBrushSurfacePointerUp = (
    event: ReactPointerEvent<SVGRectElement>
  ) => {
    if (!activeBrushType || !brushDraft || brushDraft.pointerId !== event.pointerId) {
      return;
    }
    releasePointerSafely(event.currentTarget, event.pointerId);
    const rawPt = clientToViewBox(event.clientX, event.clientY);
    const finalEnd = rawPt ? clampBrushPoint(rawPt) : brushDraft.end;
    const finalCurve = buildDefaultDragCurve(
      activeBrushType,
      brushDraft.start,
      finalEnd
    );
    const dist = Math.hypot(
      finalCurve.end.x - finalCurve.start.x,
      finalCurve.end.y - finalCurve.start.y
    );
    setBrushDraft(null);
    if (dist >= 18 && onCommitPathBrush) {
      onCommitPathBrush(
        activeBrushType,
        finalCurve.start,
        finalCurve.control,
        finalCurve.end
      );
    }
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

    if (active.mode === 'curve_handle' && onUpdatePathBrushCurve) {
      const clamped = clampBrushPoint(pt);
      const activeItem = design.decorItems.find(
        (i) => i.instanceId === active.instanceId
      );
      const isStraight = Boolean(
        activeItem && isStraightPathBrush(activeItem.typeId)
      );
      const oldMidX = (active.start.x + active.end.x) * 0.5;
      const oldMidY = (active.start.y + active.end.y) * 0.5;
      const sagX = isStraight ? 0 : active.control.x - oldMidX;
      const sagY = isStraight ? 0 : active.control.y - oldMidY;

      if (active.handle === 'start') {
        const nextMidX = (clamped.x + active.end.x) * 0.5;
        const nextMidY = (clamped.y + active.end.y) * 0.5;
        onUpdatePathBrushCurve(
          active.instanceId,
          clamped,
          { x: nextMidX + sagX, y: nextMidY + sagY },
          active.end
        );
      } else if (active.handle === 'end') {
        const nextMidX = (active.start.x + clamped.x) * 0.5;
        const nextMidY = (active.start.y + clamped.y) * 0.5;
        onUpdatePathBrushCurve(
          active.instanceId,
          active.start,
          { x: nextMidX + sagX, y: nextMidY + sagY },
          clamped
        );
      } else {
        const nextControl = computeControlPointForMidpoint(
          active.start,
          clamped,
          active.end
        );
        onUpdatePathBrushCurve(
          active.instanceId,
          active.start,
          nextControl,
          active.end
        );
      }
      return;
    }

    if (active.mode === 'scale_rotate') {
      const result = computeScaleRotateGesture({
        centerX: active.centerX,
        centerY: active.centerY,
        startDist: active.startDist,
        startScale: active.startScale,
        startPointerAngle: active.startAngle,
        startRotation: active.startRotation,
        pointerX: pt.x,
        pointerY: pt.y,
      });
      setIsAngleSnapped(result.snapped);
      onTransformDecorItem(active.instanceId, result.scale, result.rotation);
    }
  };

  const handleTransformPointerUp = (event: ReactPointerEvent<SVGGElement>) => {
    const active = interactionRef.current;
    if (!active || active.pointerId !== event.pointerId) return;

    interactionRef.current = null;
    setActiveMode(null);
    setIsAngleSnapped(false);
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
    const draggedType = event.dataTransfer.getData(ACCESSORY_DRAG_MIME);
    if (
      onDropAccessoryAtPoint &&
      isValidDraggableAccessoryType(draggedType, validRegistryKeys)
    ) {
      const rawPt = clientToViewBox(event.clientX, event.clientY);
      const pt = rawPt
        ? clampBrushPoint(rawPt)
        : { x: carrier.viewBoxWidth * 0.5, y: carrier.viewBoxHeight * 0.5 };
      onDropAccessoryAtPoint(draggedType, pt);
      return;
    }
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
  const canFlipSelected = selectedDecor
    ? !ACCESSORY_REGISTRY[selectedDecor.item.typeId]?.disableFlip
    : false;
  const selectedIsPathBrush = selectedDecor
    ? isPathBrushType(selectedDecor.item.typeId)
    : false;
  const selectedCurvePoints = useMemo(() => {
    if (!selectedDecor || !selectedIsPathBrush) return null;
    return getWorldCurvePoints(selectedDecor.item);
  }, [selectedDecor, selectedIsPathBrush]);

  const brushPreviewRender = useMemo(() => {
    if (!activeBrushType || !brushDraft) return null;
    const dist = Math.hypot(
      brushDraft.end.x - brushDraft.start.x,
      brushDraft.end.y - brushDraft.start.y
    );
    if (dist < 6) return null;
    const local = buildLocalCurveFromWorldPoints(
      brushDraft.start,
      brushDraft.control,
      brushDraft.end
    );
    const markup = renderPathBrushDecor(
      {
        instanceId: 'live-brush-preview',
        typeId: activeBrushType,
        label: '',
        x: local.x,
        y: local.y,
        scale: activeBrushPreviewScale,
        rotation: 0,
        color: activeBrushPreviewColor,
        curvePath: local.curvePath,
      },
      { customTexture: customTextureCtx }
    );
    return { x: local.x, y: local.y, markup };
  }, [
    activeBrushPreviewColor,
    activeBrushPreviewScale,
    activeBrushType,
    brushDraft,
    customTextureCtx,
  ]);

  const stampHoverPreviewMarkup = useMemo(() => {
    if (!activeStampType || !stampHoverPt) return null;
    const def = ACCESSORY_REGISTRY[activeStampType];
    if (!def) return null;
    return def.renderDecor({
      instanceId: 'live-stamp-hover',
      typeId: activeStampType,
      label: '',
      x: 0,
      y: 0,
      scale: activeStampPreviewScale,
      rotation: 0,
      color: activeStampPreviewColor,
    });
  }, [activeStampPreviewColor, activeStampPreviewScale, activeStampType, stampHoverPt]);

  const isDarkStage = canvasBg === 'navy_velvet' || canvasBg === 'forest_velvet';
  const activeBgOption =
    CANVAS_BG_OPTIONS.find((opt) => opt.id === canvasBg) ?? CANVAS_BG_OPTIONS[0];

  return (
    <section
      aria-label={format(st.decorLayerAria, { carrier: carrierName })}
      onClick={() => {
        setBgMenuOpen(false);
        onSelectTarget(null);
      }}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`${CANVAS_BG_CLASS[canvasBg]} relative flex h-full w-full flex-col items-center justify-between overflow-hidden border-b px-3 py-2.5 transition-colors lg:h-auto lg:justify-center lg:overflow-visible lg:rounded-3xl lg:border lg:px-10 lg:pt-11 lg:pb-7 ${
        isDraggingOver
          ? 'border-rose-400 ring-4 ring-rose-200/70'
          : isDarkStage
            ? 'border-white/15'
            : 'border-[#e8d9bd]'
      }`}
    >
      {/* 兩點拉弧筆刷啟用時的頂部浮動模式膠囊（醒目提示並可一鍵結束，杜絕模式誤觸） */}
      {activeBrushType && (
        <div
          data-brush-banner="true"
          onClick={(e) => e.stopPropagation()}
          className="absolute top-2.5 left-1/2 z-[45] flex w-max max-w-[calc(100%-5.5rem)] -translate-x-1/2 items-center gap-2 rounded-full border border-rose-300/90 bg-rose-500/95 py-1 pr-1.5 pl-3 text-[11px] font-bold text-white shadow-md backdrop-blur-xs lg:top-3.5"
        >
          <PenTool className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate">
            {format(st.brushBannerLabel, {
              name: getLocalizedAccessory(activeBrushType, locale).shortName,
            })}
          </span>
          {onCancelBrushMode && (
            <button
              type="button"
              onClick={() => {
                setBrushDraft(null);
                onCancelBrushMode();
              }}
              className="shrink-0 cursor-pointer rounded-full bg-white px-2.5 py-0.5 text-[10.5px] font-bold text-rose-600 transition hover:bg-rose-50"
            >
              {st.brushDoneBtn}
            </button>
          )}
        </div>
      )}

      {/* 散點印章啟用時的頂部浮動模式膠囊（顯示剩餘數量並可一鍵完成結束） */}
      {!activeBrushType && activeStampType && (
        <div
          data-stamp-banner="true"
          onClick={(e) => e.stopPropagation()}
          className="absolute top-2.5 left-1/2 z-[45] flex w-max max-w-[calc(100%-5.5rem)] -translate-x-1/2 items-center gap-2 rounded-full border border-rose-300/90 bg-rose-500/95 py-1 pr-1.5 pl-3 text-[11px] font-bold text-white shadow-md backdrop-blur-xs lg:top-3.5"
        >
          <Stamp className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate">
            {format(st.stampBannerLabel, {
              name: getLocalizedAccessory(activeStampType, locale).shortName,
            })}
          </span>
          <span className="shrink-0 rounded-full bg-white/20 px-1.5 py-0.5 font-mono text-[9.5px] leading-none font-bold text-white">
            {activeStampCount}/{activeStampMaxCount}
          </span>
          {onCancelStampMode && (
            <button
              type="button"
              onClick={() => {
                setStampHoverPt(null);
                onCancelStampMode();
              }}
              className="shrink-0 cursor-pointer rounded-full bg-white px-2.5 py-0.5 text-[10.5px] font-bold text-rose-600 transition hover:bg-rose-50"
            >
              {st.stampDoneBtn}
            </button>
          )}
        </div>
      )}

      {/* 左上角（僅在啟用透明片時出現）：底圖 ↔ 透明片對位切換 */}
      {customOverlay && (
        <div
          onClick={(e) => e.stopPropagation()}
          role="group"
          aria-label={st.controlLayerGroupAria}
          className={`absolute top-2.5 left-3 z-30 inline-flex items-center rounded-full p-0.5 shadow-sm ring-1 lg:top-3.5 lg:left-4 ${
            isDarkStage
              ? 'bg-zinc-900/85 ring-white/20'
              : 'bg-white/95 ring-zinc-200/80'
          }`}
        >
          <button
            type="button"
            onClick={() => onChangeInnerControlMode('photo')}
            aria-pressed={!isControllingOverlay}
            title={st.controlPhotoTooltip}
            className={`inline-flex cursor-pointer items-center gap-1 rounded-full px-2 py-0.5 text-[10.5px] font-bold whitespace-nowrap transition ${
              !isControllingOverlay
                ? 'bg-rose-500 text-white shadow-2xs'
                : isDarkStage
                  ? 'text-zinc-300 hover:text-white'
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
            className={`inline-flex cursor-pointer items-center gap-1 rounded-full px-2 py-0.5 text-[10.5px] font-bold whitespace-nowrap transition ${
              isControllingOverlay
                ? 'bg-indigo-600 text-white shadow-2xs'
                : isDarkStage
                  ? 'text-zinc-300 hover:text-white'
                  : 'text-zinc-600 hover:text-zinc-900'
            }`}
          >
            <Layers className="h-3 w-3" />
            {st.controlOverlayBtn}
          </button>
        </div>
      )}

      {/* 右上角單一圓形畫布色票鈕（點開彈出畫布背景選單，與卡套留足呼吸距離） */}
      <div
        ref={bgMenuRef}
        onClick={(e) => e.stopPropagation()}
        className="absolute top-2.5 right-3 z-30 lg:top-3.5 lg:right-4"
      >
        <button
          type="button"
          onClick={() => setBgMenuOpen((prev) => !prev)}
          aria-label={st.canvasBgMenuTitle}
          aria-expanded={bgMenuOpen}
          aria-haspopup="menu"
          title={`${st.canvasBgMenuTitle}：${st.canvasBgLabels[canvasBg]}`}
          data-canvas-bg-trigger="true"
          className={`flex h-7 w-7 cursor-pointer items-center justify-center rounded-full p-0.5 shadow-sm ring-1 transition hover:scale-105 active:scale-95 ${
            bgMenuOpen
              ? 'bg-white ring-2 ring-rose-400'
              : isDarkStage
                ? 'bg-zinc-900/85 ring-white/25 hover:ring-white/45'
                : 'bg-white/95 ring-zinc-300/90 hover:ring-rose-300'
          }`}
        >
          <span
            className="h-full w-full rounded-full border border-black/15"
            style={activeBgOption.swatchStyle}
          />
        </button>

        {bgMenuOpen && (
          <div
            role="menu"
            aria-label={st.canvasBgGroupAria}
            className="absolute top-9 right-0 w-44 origin-top-right rounded-2xl border border-[#eee1dc] bg-white/98 p-1.5 shadow-xl ring-1 ring-black/8 backdrop-blur-xs"
          >
            <p className="px-2 py-1 text-[10px] font-bold tracking-wide text-zinc-400">
              {st.canvasBgMenuTitle}
            </p>
            <div className="flex flex-col gap-0.5">
              {CANVAS_BG_OPTIONS.map((opt) => {
                const active = canvasBg === opt.id;
                const label = st.canvasBgLabels[opt.id];
                return (
                  <button
                    key={opt.id}
                    type="button"
                    role="menuitemradio"
                    aria-checked={active}
                    data-canvas-bg={opt.id}
                    onClick={() => {
                      onChangeCanvasBg(opt.id);
                      setBgMenuOpen(false);
                    }}
                    className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl px-2 py-1.5 text-left text-[11px] font-semibold transition ${
                      active
                        ? 'bg-rose-50 text-rose-700'
                        : 'text-zinc-700 hover:bg-zinc-100'
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <span
                        className="h-4 w-4 shrink-0 rounded-full border border-black/20 shadow-2xs"
                        style={opt.swatchStyle}
                      />
                      <span className="truncate">{label}</span>
                    </span>
                    {active && <Check className="h-3 w-3 shrink-0 text-rose-500" />}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* 載體置中容器（上下預留外層大蕾絲外擴空間，不被頂欄或縮放條遮擋） */}
      <div className="flex min-h-0 w-full flex-1 items-center justify-center py-7 lg:flex-none lg:py-6">
        <div
          style={{
            aspectRatio: `${carrier.outerRatio.width} / ${carrier.outerRatio.height}`,
          }}
          className={`relative lg:h-auto lg:max-h-none lg:w-[296px] lg:max-w-[296px] ${
            isToolsCollapsed
              ? 'h-full max-h-[430px] w-auto max-w-[300px]'
              : 'h-full max-h-[308px] w-auto max-w-[258px] sm:max-h-[390px] sm:max-w-[292px]'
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

          {/* 透明 PVC 硬殼精緻微反光（CP6：俐落斜向硬殼高光條＋細邊緣折射，不遮蔽小卡主視覺） */}
          <svg
            viewBox={carrierViewBox}
            className="pointer-events-none absolute inset-0 z-10 h-full w-full"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="pvcGlossSheen" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.34" />
                <stop offset="18%" stopColor="#FFFFFF" stopOpacity="0.06" />
                <stop offset="34%" stopColor="#FFFFFF" stopOpacity="0" />
                <stop offset="46%" stopColor="#FFFFFF" stopOpacity="0.16" />
                <stop offset="53%" stopColor="#FFFFFF" stopOpacity="0.02" />
                <stop offset="76%" stopColor="#FFFFFF" stopOpacity="0.06" />
                <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.24" />
              </linearGradient>
              <linearGradient id="pvcEdgeBevel" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.72" />
                <stop offset="50%" stopColor="#FFFFFF" stopOpacity="0.18" />
                <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.52" />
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
            <polygon
              points="0,78 132,0 164,0 0,118"
              fill="#FFFFFF"
              fillOpacity="0.15"
            />
            <polygon
              points={`${carrier.viewBoxWidth},${carrier.viewBoxHeight - 132} ${carrier.viewBoxWidth - 118},${carrier.viewBoxHeight} ${carrier.viewBoxWidth - 94},${carrier.viewBoxHeight} ${carrier.viewBoxWidth},${carrier.viewBoxHeight - 104}`}
              fill="#FFFFFF"
              fillOpacity="0.1"
            />
            <rect
              x="4"
              y="4"
              width={carrier.viewBoxWidth - 8}
              height={carrier.viewBoxHeight - 8}
              rx={Math.max(10, carrier.outerRx - 2)}
              fill="none"
              stroke="url(#pvcEdgeBevel)"
              strokeWidth="1.6"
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

          {/* 統一圖層順序渲染全部表層裝飾配件（內建向量、文字貼紙與自定義上傳圖片共用單一陣列 Z-Index，且位於投影層之上保留 100% 原圖透明與顯色） */}
          {renderModel.items.map((entry) => {
            const isSelectedThis =
              selectedTarget?.kind === 'decor_item' &&
              selectedTarget.instanceId === entry.item.instanceId;

            if (entry.item.typeId === 'custom_image') {
              const asset = entry.item.customAssetId
                ? customAssets[entry.item.customAssetId]
                : undefined;
              if (!asset) return null;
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
                  data-custom-decor="true"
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
            }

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
                {!isPathBrushType(entry.item.typeId) && (
                  <circle cx="0" cy="0" r={entry.hitRadius} fill="transparent" />
                )}
                <g dangerouslySetInnerHTML={{ __html: entry.decorMarkup }} />
              </g>
            );
          })}
        </svg>

        {/* UI 互動疊層（部件選取與控制把手） */}
        <svg
          viewBox={carrierViewBox}
          className="pointer-events-none absolute inset-0 z-40 h-full w-full overflow-visible select-none"
          aria-label={st.handlesLayerAria}
        >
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

          {/* 兩點拉弧路徑筆刷繪製層（覆蓋全畫布捕獲起終點拖曳，即時渲染向量預覽） */}
          {activeBrushType && (
            <g>
              {brushPreviewRender && (
                <g
                  data-brush-live-preview="true"
                  transform={`translate(${brushPreviewRender.x.toFixed(1)} ${brushPreviewRender.y.toFixed(1)})`}
                  opacity="0.9"
                  dangerouslySetInnerHTML={{ __html: brushPreviewRender.markup }}
                />
              )}
              {brushDraft && (
                <g className="pointer-events-none">
                  <path
                    d={`M ${brushDraft.start.x.toFixed(1)} ${brushDraft.start.y.toFixed(1)} Q ${brushDraft.control.x.toFixed(1)} ${brushDraft.control.y.toFixed(1)} ${brushDraft.end.x.toFixed(1)} ${brushDraft.end.y.toFixed(1)}`}
                    fill="none"
                    stroke="#F43F5E"
                    strokeWidth="2"
                    strokeDasharray="5 4"
                  />
                  <circle
                    cx={brushDraft.start.x}
                    cy={brushDraft.start.y}
                    r="6"
                    fill="#FFFFFF"
                    stroke="#F43F5E"
                    strokeWidth="2.2"
                  />
                  <circle
                    cx={brushDraft.end.x}
                    cy={brushDraft.end.y}
                    r="6"
                    fill="#F43F5E"
                    stroke="#FFFFFF"
                    strokeWidth="2.2"
                  />
                </g>
              )}
              <rect
                data-brush-draw-surface="true"
                role="application"
                aria-label={format(st.brushDrawSurfaceAria, {
                  name: getLocalizedAccessory(activeBrushType, locale).name,
                })}
                x={-carrier.exportBleed}
                y={-carrier.exportBleed}
                width={carrier.viewBoxWidth + carrier.exportBleed * 2}
                height={carrier.viewBoxHeight + carrier.exportBleed * 2}
                fill="transparent"
                style={{ touchAction: 'none' }}
                className="pointer-events-auto cursor-crosshair"
                onClick={(e) => e.stopPropagation()}
                onPointerDown={handleBrushSurfacePointerDown}
                onPointerMove={handleBrushSurfacePointerMove}
                onPointerUp={handleBrushSurfacePointerUp}
                onPointerCancel={handleBrushSurfacePointerUp}
              />
            </g>
          )}

          {/* 散點印章點放層（覆蓋全畫布捕獲點擊，支援桌機半透落點預覽與連續點放） */}
          {!activeBrushType && activeStampType && (
            <g>
              {stampHoverPt && stampHoverPreviewMarkup && (
                <g
                  data-stamp-hover-preview="true"
                  className="pointer-events-none"
                  transform={`translate(${stampHoverPt.x.toFixed(1)} ${stampHoverPt.y.toFixed(1)}) scale(${activeStampPreviewScale.toFixed(2)})`}
                  opacity="0.62"
                  dangerouslySetInnerHTML={{ __html: stampHoverPreviewMarkup }}
                />
              )}
              <rect
                data-stamp-surface="true"
                role="application"
                aria-label={format(st.stampSurfaceAria, {
                  name: getLocalizedAccessory(activeStampType, locale).name,
                })}
                x={-carrier.exportBleed}
                y={-carrier.exportBleed}
                width={carrier.viewBoxWidth + carrier.exportBleed * 2}
                height={carrier.viewBoxHeight + carrier.exportBleed * 2}
                fill="transparent"
                style={{ touchAction: 'none' }}
                className="pointer-events-auto cursor-crosshair"
                onClick={(e) => e.stopPropagation()}
                onPointerDown={(event) => {
                  event.stopPropagation();
                  const rawPt = clientToViewBox(event.clientX, event.clientY);
                  if (!rawPt || !onStampAtPoint) return;
                  onStampAtPoint(activeStampType, clampBrushPoint(rawPt));
                }}
                onPointerMove={(event) => {
                  if (event.pointerType !== 'mouse') return;
                  const rawPt = clientToViewBox(event.clientX, event.clientY);
                  setStampHoverPt(rawPt ? clampBrushPoint(rawPt) : null);
                }}
                onPointerLeave={() => setStampHoverPt(null)}
              />
            </g>
          )}

          {/* 選中兩點路徑筆刷時的專屬拉點編輯把手（曲線款顯示起點／弧度／終點；紙膠帶直線款僅顯示起點與終點） */}
          {!activeBrushType && !activeStampType && selectedDecor && selectedIsPathBrush && selectedCurvePoints && (() => {
            const { start, control, end, midpoint } = selectedCurvePoints;
            const selectedIsStraightBrush = isStraightPathBrush(
              selectedDecor.item.typeId
            );
            const actionCenterX = Math.max(
              52,
              Math.min(carrier.viewBoxWidth - 52, midpoint.x)
            );
            const minY = Math.min(start.y, midpoint.y, end.y);
            const actionY = Math.max(18, minY - 26);
            const actionCount = canFlipSelected ? 3 : 2;
            const actionSpacing = 28;
            const firstActionX =
              actionCenterX - ((actionCount - 1) * actionSpacing) * 0.5;
            const flipXPos = firstActionX + actionSpacing;
            const removeXPos = firstActionX + (actionCount - 1) * actionSpacing;

            return (
              <g data-curve-selection="true">
                {/* 柔和虛線引導弧線 */}
                <path
                  d={`M ${start.x.toFixed(1)} ${start.y.toFixed(1)} Q ${control.x.toFixed(1)} ${control.y.toFixed(1)} ${end.x.toFixed(1)} ${end.y.toFixed(1)}`}
                  fill="none"
                  stroke="#FFFFFF"
                  strokeWidth="3.2"
                  strokeOpacity="0.85"
                />
                <path
                  d={`M ${start.x.toFixed(1)} ${start.y.toFixed(1)} Q ${control.x.toFixed(1)} ${control.y.toFixed(1)} ${end.x.toFixed(1)} ${end.y.toFixed(1)}`}
                  fill="none"
                  stroke="#F43F5E"
                  strokeWidth="1.8"
                  strokeDasharray="6 4"
                />

                {/* 起點拉點 */}
                <g
                  transform={`translate(${start.x.toFixed(1)} ${start.y.toFixed(1)})`}
                  role="button"
                  data-curve-handle="start"
                  aria-label={st.curveStartHandleAria}
                  style={{ touchAction: 'none' }}
                  className="pointer-events-auto cursor-grab active:cursor-grabbing"
                  onClick={(e) => e.stopPropagation()}
                  onPointerDown={(e) =>
                    handleCurveHandlePointerDown(
                      e,
                      selectedDecor.item.instanceId,
                      'start',
                      start,
                      control,
                      end
                    )
                  }
                  onPointerMove={handleTransformPointerMove}
                  onPointerUp={handleTransformPointerUp}
                  onPointerCancel={handleTransformPointerUp}
                >
                  <title>{st.curveStartHandleAria}</title>
                  <circle cx="0" cy="0" r="17" fill="transparent" />
                  <circle cx="0" cy="0" r="8.5" fill="#FFFFFF" stroke="#F43F5E" strokeWidth="2.4" />
                  <circle cx="0" cy="0" r="2.8" fill="#F43F5E" />
                </g>

                {/* 終點拉點 */}
                <g
                  transform={`translate(${end.x.toFixed(1)} ${end.y.toFixed(1)})`}
                  role="button"
                  data-curve-handle="end"
                  aria-label={st.curveEndHandleAria}
                  style={{ touchAction: 'none' }}
                  className="pointer-events-auto cursor-grab active:cursor-grabbing"
                  onClick={(e) => e.stopPropagation()}
                  onPointerDown={(e) =>
                    handleCurveHandlePointerDown(
                      e,
                      selectedDecor.item.instanceId,
                      'end',
                      start,
                      control,
                      end
                    )
                  }
                  onPointerMove={handleTransformPointerMove}
                  onPointerUp={handleTransformPointerUp}
                  onPointerCancel={handleTransformPointerUp}
                >
                  <title>{st.curveEndHandleAria}</title>
                  <circle cx="0" cy="0" r="17" fill="transparent" />
                  <circle cx="0" cy="0" r="8.5" fill="#FFFFFF" stroke="#F43F5E" strokeWidth="2.4" />
                  <circle cx="0" cy="0" r="2.8" fill="#F43F5E" />
                </g>

                {/* 中段弧度控制點（僅支援拉弧的筆刷顯示；紙膠帶為兩點直線專用不顯示弧度控制點） */}
                {!selectedIsStraightBrush && (
                  <g
                    transform={`translate(${midpoint.x.toFixed(1)} ${midpoint.y.toFixed(1)})`}
                    role="button"
                    data-curve-handle="mid"
                    aria-label={st.curveMidHandleAria}
                    style={{ touchAction: 'none' }}
                    className="pointer-events-auto cursor-grab active:cursor-grabbing"
                    onClick={(e) => e.stopPropagation()}
                    onPointerDown={(e) =>
                      handleCurveHandlePointerDown(
                        e,
                        selectedDecor.item.instanceId,
                        'mid',
                        start,
                        control,
                        end
                      )
                    }
                    onPointerMove={handleTransformPointerMove}
                    onPointerUp={handleTransformPointerUp}
                    onPointerCancel={handleTransformPointerUp}
                  >
                    <title>{st.curveMidHandleAria}</title>
                    <circle cx="0" cy="0" r="18" fill="transparent" />
                    <circle cx="0" cy="0" r="9.5" fill="#F43F5E" stroke="#FFFFFF" strokeWidth="2.4" />
                    <circle cx="0" cy="0" r="3" fill="#FFFFFF" />
                  </g>
                )}

                {/* 上方精簡浮動操作鈕：複製 ／（蕾絲專屬）翻轉花邊朝向 ／ 刪除 */}
                <g
                  transform={`translate(${firstActionX.toFixed(1)} ${actionY.toFixed(1)})`}
                  role="button"
                  aria-label={st.duplicateHandleAria}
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
                    {canDuplicateSelected ? st.duplicateHandleTitle : st.duplicateLimitTitle}
                  </title>
                  <circle cx="0" cy="0" r="15" fill="transparent" />
                  <circle cx="0" cy="0" r="10.5" fill="#18181B" stroke="#FFFFFF" strokeWidth="2" />
                  <rect x="-4.2" y="-4.2" width="5.8" height="5.8" rx="1.1" fill="none" stroke="#FFFFFF" strokeWidth="1.4" />
                  <rect x="-1.4" y="-1.4" width="5.8" height="5.8" rx="1.1" fill="#18181B" stroke="#FFFFFF" strokeWidth="1.4" />
                </g>

                {canFlipSelected && (
                  <g
                    transform={`translate(${flipXPos.toFixed(1)} ${actionY.toFixed(1)})`}
                    role="button"
                    data-flip-handle="true"
                    aria-label={st.flipLaceSideAria}
                    aria-pressed={Boolean(selectedDecor.item.flipX)}
                    className="pointer-events-auto cursor-pointer"
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleDecorFlipX(selectedDecor.item.instanceId);
                    }}
                  >
                    <title>{st.flipLaceSideAria}</title>
                    <circle cx="0" cy="0" r="15" fill="transparent" />
                    <circle
                      cx="0"
                      cy="0"
                      r="10.5"
                      fill={selectedDecor.item.flipX ? '#F43F5E' : '#FFFFFF'}
                      stroke={selectedDecor.item.flipX ? '#FFFFFF' : '#18181B'}
                      strokeWidth="2"
                    />
                    <line
                      x1="-4.5"
                      y1="0"
                      x2="4.5"
                      y2="0"
                      stroke={selectedDecor.item.flipX ? '#FFFFFF' : '#18181B'}
                      strokeWidth="1.4"
                      strokeLinecap="round"
                    />
                    <path
                      d="M -3 -2.2 L 0 -5.4 L 3 -2.2 Z"
                      fill={selectedDecor.item.flipX ? '#FFFFFF' : '#18181B'}
                    />
                    <path
                      d="M -3 2.2 L 0 5.4 L 3 2.2 Z"
                      fill="none"
                      stroke={selectedDecor.item.flipX ? '#FFFFFF' : '#18181B'}
                      strokeWidth="1.25"
                      strokeLinejoin="round"
                    />
                  </g>
                )}

                <g
                  transform={`translate(${removeXPos.toFixed(1)} ${actionY.toFixed(1)})`}
                  role="button"
                  aria-label={st.removeHandleAria}
                  className="pointer-events-auto cursor-pointer"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={(e) => {
                    e.stopPropagation();
                    onRemoveDecorItem(selectedDecor.item.instanceId);
                  }}
                >
                  <title>{st.removeHandleAria}</title>
                  <circle cx="0" cy="0" r="15" fill="transparent" />
                  <circle cx="0" cy="0" r="10.5" fill="#F43F5E" stroke="#FFFFFF" strokeWidth="2" />
                  <path d="M -3.8 -3.8 L 3.8 3.8 M 3.8 -3.8 L -3.8 3.8" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
                </g>
              </g>
            );
          })()}

          {/* 選中一般裝飾配件時的可交互控制框（CP1：隨配件同步旋轉、移除頂部旋轉柄，保留四向直覺把手） */}
          {!activeBrushType && !activeStampType && selectedDecor && !selectedIsPathBrush && (
            <g>
              <g
                data-selection-box="true"
                transform={`translate(${selectedDecor.item.x.toFixed(1)} ${selectedDecor.item.y.toFixed(1)}) rotate(${selectedDecor.item.rotation.toFixed(1)})`}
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
                  stroke={isAngleSnapped && activeMode === 'scale_rotate' ? '#10B981' : '#F43F5E'}
                  strokeWidth="2"
                  strokeDasharray="6 4"
                />

                {/* 【左上角把手】複製（+1） */}
                <g
                  transform={`translate(${-selectedBoxHalf} ${-selectedBoxHalf})`}
                  role="button"
                  aria-label={st.duplicateHandleAria}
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
                    {canDuplicateSelected ? st.duplicateHandleTitle : st.duplicateLimitTitle}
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
                  aria-label={st.removeHandleAria}
                  className="pointer-events-auto cursor-pointer"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={(e) => {
                    e.stopPropagation();
                    onRemoveDecorItem(selectedDecor.item.instanceId);
                  }}
                >
                  <title>{st.removeHandleAria}</title>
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

                {/* 【左下角把手】水平鏡像翻轉（CP2：文字貼紙自動隱藏） */}
                {canFlipSelected && (
                  <g
                    transform={`translate(${-selectedBoxHalf} ${selectedBoxHalf})`}
                    role="button"
                    data-flip-handle="true"
                    aria-label={st.flipHandleAria}
                    aria-pressed={Boolean(selectedDecor.item.flipX)}
                    className="pointer-events-auto cursor-pointer"
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleDecorFlipX(selectedDecor.item.instanceId);
                    }}
                  >
                    <title>{st.flipHandleAria}</title>
                    <circle cx="0" cy="0" r="16" fill="transparent" />
                    <circle
                      cx="0"
                      cy="0"
                      r="11.5"
                      fill={selectedDecor.item.flipX ? '#F43F5E' : '#FFFFFF'}
                      stroke={selectedDecor.item.flipX ? '#FFFFFF' : '#18181B'}
                      strokeWidth="2"
                    />
                    {/* 簡潔左右鏡像三角與中軸線 */}
                    <line
                      x1="0"
                      y1="-5"
                      x2="0"
                      y2="5"
                      stroke={selectedDecor.item.flipX ? '#FFFFFF' : '#18181B'}
                      strokeWidth="1.5"
                      strokeLinecap="round"
                    />
                    <path
                      d="M -2.2 -3.4 L -5.8 0 L -2.2 3.4 Z"
                      fill={selectedDecor.item.flipX ? '#FFFFFF' : '#18181B'}
                    />
                    <path
                      d="M 2.2 -3.4 L 5.8 0 L 2.2 3.4 Z"
                      fill="none"
                      stroke={selectedDecor.item.flipX ? '#FFFFFF' : '#18181B'}
                      strokeWidth="1.35"
                      strokeLinejoin="round"
                    />
                  </g>
                )}

                {/* 【右下角單一把手】拖拉縮放＋旋轉（CP1：徑向縮放、環繞旋轉＋直角磁吸） */}
                <g
                  transform={`translate(${selectedBoxHalf} ${selectedBoxHalf})`}
                  role="button"
                  data-scale-rotate-handle="true"
                  aria-label={st.scaleRotateHandleAria}
                  style={{ touchAction: 'none' }}
                  className="pointer-events-auto cursor-grab active:cursor-grabbing"
                  onClick={(e) => e.stopPropagation()}
                  onPointerDown={(e) =>
                    handleScaleRotatePointerDown(
                      e,
                      selectedDecor.item.instanceId,
                      selectedDecor.item.x,
                      selectedDecor.item.y,
                      selectedDecor.item.scale,
                      selectedDecor.item.rotation
                    )
                  }
                  onPointerMove={handleTransformPointerMove}
                  onPointerUp={handleTransformPointerUp}
                  onPointerCancel={handleTransformPointerUp}
                >
                  <title>{st.scaleRotateHandleTitle}</title>
                  <circle cx="0" cy="0" r="17" fill="transparent" />
                  <circle
                    cx="0"
                    cy="0"
                    r="11.5"
                    fill="#FFFFFF"
                    stroke={isAngleSnapped && activeMode === 'scale_rotate' ? '#10B981' : '#F43F5E'}
                    strokeWidth="2"
                  />
                  {/* 雙向縮放斜箭頭＋微弧旋轉視覺符號 */}
                  <path
                    d="M -4.2 -4.2 L 4.2 4.2 M -4.2 -0.8 L -4.2 -4.2 L -0.8 -4.2 M 4.2 0.8 L 4.2 4.2 L 0.8 4.2"
                    fill="none"
                    stroke={isAngleSnapped && activeMode === 'scale_rotate' ? '#10B981' : '#F43F5E'}
                    strokeWidth="1.65"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </g>
              </g>

              {/* 縮放＋旋轉時的即時數值浮標（始終保持水平不隨配件旋轉，方便閱讀） */}
              {activeMode === 'scale_rotate' && (
                <g
                  transform={`translate(${selectedDecor.item.x.toFixed(1)} ${(
                    selectedDecor.item.y +
                    selectedBoxHalf * 1.28 +
                    18
                  ).toFixed(1)})`}
                >
                  <rect
                    x="-46"
                    y="-11"
                    width="92"
                    height="22"
                    rx="11"
                    fill={isAngleSnapped ? 'rgba(6,95,70,0.92)' : 'rgba(24,24,27,0.88)'}
                    stroke={isAngleSnapped ? '#34D399' : 'rgba(255,255,255,0.22)'}
                    strokeWidth="1.2"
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
                    {`${Math.round(selectedDecor.item.scale * 100)}% · ${selectedDecor.item.rotation}°`}
                  </text>
                </g>
              )}
            </g>
          )}
        </svg>
        </div>
      </div>

      {/* 工作區下方常駐精簡縮放列（自動跟隨明／暗絨布背景保持一致質感） */}
      <div
        onClick={(e) => e.stopPropagation()}
        className={`relative z-20 flex w-full max-w-[448px] shrink-0 items-center gap-2 rounded-xl border px-2.5 py-1.5 text-[11px] shadow-2xs transition-colors lg:mt-6 lg:rounded-2xl lg:px-3 lg:py-2 ${
          isDarkStage
            ? 'border-white/15 bg-zinc-900/85 text-zinc-100'
            : 'border-zinc-200/80 bg-white/95 text-zinc-700'
        }`}
      >
        <span
          className={`inline-flex shrink-0 items-center gap-1 rounded-lg px-2 py-0.5 font-bold ${
            isControllingOverlay && overlayLayout
              ? isDarkStage
                ? 'bg-indigo-500/25 text-indigo-200'
                : 'bg-indigo-50 text-indigo-700'
              : isDarkStage
                ? 'bg-rose-500/25 text-rose-200'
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
              ? 'accent-indigo-500'
              : 'accent-rose-500'
          }`}
        />

        <span
          className={`w-8 shrink-0 text-right font-mono text-[10px] font-bold ${
            isDarkStage ? 'text-zinc-200' : 'text-zinc-700'
          }`}
        >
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
          className={`inline-flex shrink-0 cursor-pointer items-center gap-0.5 rounded-lg border px-2 py-0.5 text-[10px] font-semibold transition disabled:cursor-not-allowed disabled:opacity-40 ${
            isDarkStage
              ? 'border-white/15 bg-white/10 text-zinc-200 hover:bg-white/20 hover:text-white'
              : 'border-zinc-200 bg-zinc-50 text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900'
          }`}
        >
          <RotateCcw className="h-2.5 w-2.5" />
          {st.resetTransformBtn}
        </button>
      </div>
    </section>
  );
}
