'use client';

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useI18n } from '@/i18n/I18nProvider';

interface HorizontalScrollStripProps {
  children: ReactNode;
  className?: string;
  role?: string;
  ariaLabel?: string;
  scrollStepPx?: number;
}

const DRAG_THRESHOLD_PX = 5;

/**
 * 跨裝置橫向捲動條（手機維持原生觸控慣性滑動；桌機滑鼠支援：滾輪橫移、按住拖曳、左右箭頭點擊）。
 * 當內容未溢位時自動隱藏左右箭頭，不增加額外垂直高度。
 */
export function HorizontalScrollStrip({
  children,
  className = '',
  role,
  ariaLabel,
  scrollStepPx = 150,
}: HorizontalScrollStripProps) {
  const { messages } = useI18n();
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const dragStateRef = useRef<{
    active: boolean;
    pointerId: number | null;
    startX: number;
    startScrollLeft: number;
    moved: boolean;
  }>({
    active: false,
    pointerId: null,
    startX: 0,
    startScrollLeft: 0,
    moved: false,
  });
  const suppressClickRef = useRef(false);

  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const updateScrollEdges = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const maxScrollLeft = el.scrollWidth - el.clientWidth;
    if (maxScrollLeft <= 2) {
      setCanScrollLeft(false);
      setCanScrollRight(false);
      return;
    }
    setCanScrollLeft(el.scrollLeft > 2);
    setCanScrollRight(el.scrollLeft < maxScrollLeft - 2);
  }, []);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;

    updateScrollEdges();

    const handleScroll = () => updateScrollEdges();
    el.addEventListener('scroll', handleScroll, { passive: true });

    // 桌機滑鼠滾輪垂直滾動直接轉為水平捲動（需 passive: false 才能阻止外層捲動）
    const handleWheel = (event: WheelEvent) => {
      if (el.scrollWidth <= el.clientWidth + 2) return;
      if (Math.abs(event.deltaY) > Math.abs(event.deltaX) && event.deltaY !== 0) {
        event.preventDefault();
        el.scrollLeft += event.deltaY;
      }
    };
    el.addEventListener('wheel', handleWheel, { passive: false });

    const resizeObserver =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => updateScrollEdges())
        : null;
    resizeObserver?.observe(el);
    window.addEventListener('resize', updateScrollEdges);

    return () => {
      el.removeEventListener('scroll', handleScroll);
      el.removeEventListener('wheel', handleWheel);
      resizeObserver?.disconnect();
      window.removeEventListener('resize', updateScrollEdges);
    };
  }, [updateScrollEdges]);

  // 滑鼠按住左右拖曳捲動（僅攔截滑鼠左鍵；觸控維持原生順滑體驗）
  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== 'mouse' || event.button !== 0) return;
    const el = scrollRef.current;
    if (!el || el.scrollWidth <= el.clientWidth + 2) return;

    dragStateRef.current = {
      active: true,
      pointerId: event.pointerId,
      startX: event.clientX,
      startScrollLeft: el.scrollLeft,
      moved: false,
    };
    suppressClickRef.current = false;

    const handleWindowMove = (moveEvent: PointerEvent) => {
      const state = dragStateRef.current;
      if (!state.active || moveEvent.pointerId !== state.pointerId) return;
      const dx = moveEvent.clientX - state.startX;
      if (!state.moved && Math.abs(dx) >= DRAG_THRESHOLD_PX) {
        state.moved = true;
        setIsDragging(true);
      }
      if (state.moved) {
        el.scrollLeft = state.startScrollLeft - dx;
      }
    };

    const handleWindowUp = (upEvent: PointerEvent) => {
      const state = dragStateRef.current;
      if (!state.active || upEvent.pointerId !== state.pointerId) return;
      if (state.moved) {
        suppressClickRef.current = true;
        window.setTimeout(() => {
          suppressClickRef.current = false;
        }, 0);
      }
      dragStateRef.current.active = false;
      dragStateRef.current.pointerId = null;
      setIsDragging(false);
      window.removeEventListener('pointermove', handleWindowMove);
      window.removeEventListener('pointerup', handleWindowUp);
      window.removeEventListener('pointercancel', handleWindowUp);
    };

    window.addEventListener('pointermove', handleWindowMove);
    window.addEventListener('pointerup', handleWindowUp);
    window.addEventListener('pointercancel', handleWindowUp);
  };

  // 若剛才執行的是拖曳捲動，攔截隨後觸發的 click 避免誤切換膠囊
  const handleClickCapture = (event: ReactMouseEvent<HTMLDivElement>) => {
    if (suppressClickRef.current) {
      event.preventDefault();
      event.stopPropagation();
      suppressClickRef.current = false;
    }
  };

  const scrollByDirection = (direction: -1 | 1) => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollBy({
      left: direction * scrollStepPx,
      behavior: 'smooth',
    });
  };

  const hasOverflow = canScrollLeft || canScrollRight;

  return (
    <div className="relative -mx-1">
      <div
        ref={scrollRef}
        role={role}
        aria-label={ariaLabel}
        onPointerDown={handlePointerDown}
        onClickCapture={handleClickCapture}
        className={`flex items-center overflow-x-auto px-1 select-none [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${
          hasOverflow
            ? isDragging
              ? 'cursor-grabbing'
              : 'cursor-grab'
            : ''
        } ${className}`}
      >
        {children}
      </div>

      {canScrollLeft && (
        <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center bg-gradient-to-r from-white via-white/95 to-transparent pr-3 pl-0.5">
          <button
            type="button"
            onClick={() => scrollByDirection(-1)}
            aria-label={messages.mobile.scrollLeftAria}
            className="pointer-events-auto flex h-6 w-6 cursor-pointer items-center justify-center rounded-full border border-zinc-200 bg-white/95 text-zinc-600 shadow-xs transition hover:border-rose-300 hover:text-rose-600"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {canScrollRight && (
        <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center bg-gradient-to-l from-white via-white/95 to-transparent pr-0.5 pl-3">
          <button
            type="button"
            onClick={() => scrollByDirection(1)}
            aria-label={messages.mobile.scrollRightAria}
            className="pointer-events-auto flex h-6 w-6 cursor-pointer items-center justify-center rounded-full border border-zinc-200 bg-white/95 text-zinc-600 shadow-xs transition hover:border-rose-300 hover:text-rose-600"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
