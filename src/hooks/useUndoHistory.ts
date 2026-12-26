'use client';

import { useCallback, useEffect, useReducer, useRef } from 'react';
import {
  breakHistoryCoalesce,
  canRedoHistory,
  canUndoHistory,
  createHistoryStack,
  DEFAULT_COALESCE_WINDOW_MS,
  DEFAULT_HISTORY_LIMIT,
  pushHistoryState,
  redoHistory,
  replaceHistoryPresent,
  resetHistoryStack,
  undoHistory,
  type HistoryStack,
} from '@/lib/historyStack';

export interface CommitHistoryOptions {
  /**
   * 連續操作合併鍵（如 'decor:move:bow-1'、'slider:photo-zoom'）。
   * 未提供時視為獨立單步操作。
   */
  coalesceKey?: string | null;
  /** 非拖曳型連續輸入（如原生色盤）之合併時間窗（毫秒） */
  coalesceWindowMs?: number;
}

export interface UseUndoHistoryOptions<T> {
  /** 最大可復原／反復原步數（預設 10） */
  limit?: number;
  /** 判斷兩份快照是否相等（預設以 JSON 序列化比對，對後續新增欄位零維護成本） */
  areEqual?: (a: T, b: T) => boolean;
  /** 是否啟用鍵盤快捷鍵（Ctrl+Z / Cmd+Z / Ctrl+Y / Cmd+Shift+Z）；開啟彈窗時應關閉 */
  shortcutsEnabled?: boolean;
}

export type StateUpdater<T> = T | ((prev: T) => T);

type HistoryAction<T> =
  | {
      type: 'commit';
      updater: StateUpdater<T>;
      coalesceKey?: string | null;
      coalesceWindowMs?: number;
      isPointerGestureActive: boolean;
      now: number;
      areEqual: (a: T, b: T) => boolean;
    }
  | {
      type: 'replace';
      updater: StateUpdater<T>;
      areEqual: (a: T, b: T) => boolean;
    }
  | {
      type: 'reset';
      updater: StateUpdater<T>;
    }
  | { type: 'undo' }
  | { type: 'redo' }
  | { type: 'break_coalesce' };

export function areJsonSnapshotsEqual<T>(a: T, b: T): boolean {
  if (Object.is(a, b)) return true;
  try {
    return JSON.stringify(a) === JSON.stringify(b);
  } catch {
    return false;
  }
}

function resolveUpdater<T>(prev: T, updater: StateUpdater<T>): T {
  return typeof updater === 'function'
    ? (updater as (current: T) => T)(prev)
    : updater;
}

function historyReducer<T>(
  stack: HistoryStack<T>,
  action: HistoryAction<T>
): HistoryStack<T> {
  switch (action.type) {
    case 'commit': {
      const next = resolveUpdater(stack.present, action.updater);
      return pushHistoryState(stack, next, {
        coalesceKey: action.coalesceKey ?? null,
        coalesceWindowMs: action.coalesceWindowMs ?? DEFAULT_COALESCE_WINDOW_MS,
        isPointerGestureActive: action.isPointerGestureActive,
        now: action.now,
        areEqual: action.areEqual,
      });
    }
    case 'replace': {
      const next = resolveUpdater(stack.present, action.updater);
      return replaceHistoryPresent(stack, next, action.areEqual);
    }
    case 'reset': {
      const next = resolveUpdater(stack.present, action.updater);
      return resetHistoryStack(stack, next);
    }
    case 'undo':
      return undoHistory(stack);
    case 'redo':
      return redoHistory(stack);
    case 'break_coalesce':
      return breakHistoryCoalesce(stack);
  }
}

function isEditableTextElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable) return true;
  const tag = target.tagName;
  if (tag === 'TEXTAREA' || tag === 'SELECT') return true;
  if (tag === 'INPUT') {
    const inputType = (target as HTMLInputElement).type.toLowerCase();
    // 僅文字／數值輸入框保留原生瀏覽器文字復原；range／color／checkbox／button 不攔截工作區快捷鍵
    return (
      inputType === 'text' ||
      inputType === 'search' ||
      inputType === 'email' ||
      inputType === 'url' ||
      inputType === 'password' ||
      inputType === 'tel' ||
      inputType === 'number'
    );
  }
  return false;
}

/**
 * 通用有限步數 Undo / Redo React Hook（Milestone 8.6）
 *
 * - 以單一 useReducer 統一管理多欄位原子快照，避免多組 useState 造成歷史不同步或閉包過期
 * - 自動追蹤全域 pointerdown / pointerup 手勢邊界：拖拉、縮放、旋轉與滑桿自動合併為單步，放開後自動切分
 * - 內建桌機快捷鍵（Ctrl+Z / Cmd+Z 復原、Ctrl+Y / Cmd+Shift+Z 反復原）
 */
export function useUndoHistory<T>(
  initialState: T | (() => T),
  options: UseUndoHistoryOptions<T> = {}
) {
  const {
    limit = DEFAULT_HISTORY_LIMIT,
    areEqual = areJsonSnapshotsEqual,
    shortcutsEnabled = true,
  } = options;

  const areEqualRef = useRef(areEqual);
  areEqualRef.current = areEqual;

  const isPointerDownRef = useRef<boolean>(false);

  const [stack, dispatch] = useReducer(
    historyReducer<T>,
    undefined,
    () => {
      const resolvedInitial =
        typeof initialState === 'function'
          ? (initialState as () => T)()
          : initialState;
      return createHistoryStack(resolvedInitial, limit);
    }
  );

  const commit = useCallback(
    (updater: StateUpdater<T>, commitOptions?: CommitHistoryOptions) => {
      dispatch({
        type: 'commit',
        updater,
        coalesceKey: commitOptions?.coalesceKey ?? null,
        coalesceWindowMs: commitOptions?.coalesceWindowMs,
        isPointerGestureActive: isPointerDownRef.current,
        now: Date.now(),
        areEqual: areEqualRef.current,
      });
    },
    []
  );

  const replacePresent = useCallback((updater: StateUpdater<T>) => {
    dispatch({
      type: 'replace',
      updater,
      areEqual: areEqualRef.current,
    });
  }, []);

  const reset = useCallback((updater: StateUpdater<T>) => {
    dispatch({
      type: 'reset',
      updater,
    });
  }, []);

  const undo = useCallback(() => {
    dispatch({ type: 'undo' });
  }, []);

  const redo = useCallback(() => {
    dispatch({ type: 'redo' });
  }, []);

  // 全域手勢邊界追蹤：任何拖移／縮放／旋轉／滑桿放開後自動中斷連續合併
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handlePointerDown = () => {
      isPointerDownRef.current = true;
    };
    const handlePointerEnd = () => {
      isPointerDownRef.current = false;
      dispatch({ type: 'break_coalesce' });
    };
    window.addEventListener('pointerdown', handlePointerDown, { passive: true });
    window.addEventListener('pointerup', handlePointerEnd, { passive: true });
    window.addEventListener('pointercancel', handlePointerEnd, { passive: true });
    window.addEventListener('blur', handlePointerEnd);
    return () => {
      window.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('pointerup', handlePointerEnd);
      window.removeEventListener('pointercancel', handlePointerEnd);
      window.removeEventListener('blur', handlePointerEnd);
    };
  }, []);

  // 桌機快捷鍵：Ctrl+Z / Cmd+Z 復原；Ctrl+Y / Cmd+Shift+Z / Ctrl+Shift+Z 反復原
  useEffect(() => {
    if (typeof window === 'undefined' || !shortcutsEnabled) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.altKey || !(event.ctrlKey || event.metaKey)) return;
      if (isEditableTextElement(event.target)) return;

      const key = event.key.toLowerCase();
      if (key === 'z') {
        event.preventDefault();
        if (event.shiftKey) {
          dispatch({ type: 'redo' });
        } else {
          dispatch({ type: 'undo' });
        }
      } else if (key === 'y' && !event.shiftKey) {
        event.preventDefault();
        dispatch({ type: 'redo' });
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [shortcutsEnabled]);

  return {
    state: stack.present,
    canUndo: canUndoHistory(stack),
    canRedo: canRedoHistory(stack),
    undoCount: stack.past.length,
    redoCount: stack.future.length,
    commit,
    replacePresent,
    reset,
    undo,
    redo,
  };
}
