/**
 * 純前端有限步數操作歷史堆疊引擎（Milestone 8.6）
 *
 * 設計原則：
 * - 100% 純函式、零 React 相依，便於獨立單元測試與日後擴充（如 M8.7 新欄位自動納入快照）
 * - 嚴格限制歷史步數上限（預設 10 步），避免記憶體膨脹
 * - 支援「連續手勢／滑桿合併（coalesceKey）」：拖移、縮放、旋轉、拉滑桿或調色盤拖動合併為單一步驟
 * - 支援「無變化防呆（areEqual）」：相同狀態不重複寫入歷史
 */

export const DEFAULT_HISTORY_LIMIT = 10;
export const DEFAULT_COALESCE_WINDOW_MS = 900;

export interface HistoryStack<T> {
  past: T[];
  present: T;
  future: T[];
  limit: number;
  lastCoalesceKey: string | null;
  lastCommitAt: number;
}

export interface PushHistoryOptions<T> {
  /**
   * 連續操作合併鍵（例如 'decor:move:bow-1'、'slider:overlay-opacity'）。
   * 省略或傳 null 表示獨立單次操作（一定獨立成新的一步）。
   */
  coalesceKey?: string | null;
  /** 呼叫方是否正處於按下拖曳手勢中（按下期間同 key 永遠合併為單步，不因中途停頓拆碎） */
  isPointerGestureActive?: boolean;
  /** 非拖曳型連續輸入（如原生色盤、鍵盤微調）的合併時間窗（毫秒） */
  coalesceWindowMs?: number;
  /** 時間戳記（供單元測試注入決定性時間） */
  now?: number;
  /** 狀態相等判定（若相等則視為無變化，不推入歷史） */
  areEqual?: (a: T, b: T) => boolean;
}

function clampLimit(limit: number): number {
  if (!Number.isFinite(limit) || limit < 1) return DEFAULT_HISTORY_LIMIT;
  return Math.floor(limit);
}

/** 建立初始歷史堆疊（past 與 future 皆為空） */
export function createHistoryStack<T>(
  initialPresent: T,
  limit: number = DEFAULT_HISTORY_LIMIT
): HistoryStack<T> {
  return {
    past: [],
    present: initialPresent,
    future: [],
    limit: clampLimit(limit),
    lastCoalesceKey: null,
    lastCommitAt: 0,
  };
}

/**
 * 寫入新的操作快照：
 * - 若 next 與 present 相等則略過
 * - 若命中同一連續操作（同 coalesceKey 且仍在拖曳手勢或合併時間窗內），直接覆寫 present，不新增 past 步數
 * - 否則將舊 present 推入 past（超過 limit 自動丟棄最舊一筆），並清空 future
 */
export function pushHistoryState<T>(
  stack: HistoryStack<T>,
  nextPresent: T,
  options: PushHistoryOptions<T> = {}
): HistoryStack<T> {
  const {
    coalesceKey = null,
    isPointerGestureActive = false,
    coalesceWindowMs = DEFAULT_COALESCE_WINDOW_MS,
    now = Date.now(),
    areEqual = Object.is,
  } = options;

  if (areEqual(stack.present, nextPresent)) {
    return stack;
  }

  const canCoalesce =
    Boolean(coalesceKey) &&
    stack.lastCoalesceKey === coalesceKey &&
    stack.past.length > 0 &&
    (isPointerGestureActive || now - stack.lastCommitAt <= coalesceWindowMs);

  if (canCoalesce) {
    return {
      ...stack,
      present: nextPresent,
      future: [],
      lastCommitAt: now,
    };
  }

  const nextPast =
    stack.past.length >= stack.limit
      ? [...stack.past.slice(stack.past.length - stack.limit + 1), stack.present]
      : [...stack.past, stack.present];

  return {
    ...stack,
    past: nextPast,
    present: nextPresent,
    future: [],
    lastCoalesceKey: coalesceKey,
    lastCommitAt: now,
  };
}

/**
 * 靜默更新目前狀態（不新增歷史步數、不清空 future）。
 * 適用於背景系統同步（例如圖片自然尺寸載入後的邊界校正、自動取色更新基準指示色）。
 */
export function replaceHistoryPresent<T>(
  stack: HistoryStack<T>,
  nextPresent: T,
  areEqual: (a: T, b: T) => boolean = Object.is
): HistoryStack<T> {
  if (areEqual(stack.present, nextPresent)) {
    return stack;
  }
  return {
    ...stack,
    present: nextPresent,
  };
}

/** 重置整個歷史堆疊（適用於首次載入還原 URL / 本機快取或恢復全新預設） */
export function resetHistoryStack<T>(
  stack: HistoryStack<T>,
  nextPresent: T
): HistoryStack<T> {
  return createHistoryStack(nextPresent, stack.limit);
}

/** 中斷目前的連續合併狀態（例如滑鼠／手指放開時呼叫，確保下一次拖移同一物件成為獨立步驟） */
export function breakHistoryCoalesce<T>(stack: HistoryStack<T>): HistoryStack<T> {
  if (stack.lastCoalesceKey === null) {
    return stack;
  }
  return {
    ...stack,
    lastCoalesceKey: null,
    lastCommitAt: 0,
  };
}

/** 復原上一步（Undo） */
export function undoHistory<T>(stack: HistoryStack<T>): HistoryStack<T> {
  if (stack.past.length === 0) {
    return stack;
  }
  const previous = stack.past[stack.past.length - 1];
  const nextPast = stack.past.slice(0, -1);
  const nextFuture = [stack.present, ...stack.future].slice(0, stack.limit);

  return {
    ...stack,
    past: nextPast,
    present: previous,
    future: nextFuture,
    lastCoalesceKey: null,
    lastCommitAt: 0,
  };
}

/** 反復原下一步（Redo） */
export function redoHistory<T>(stack: HistoryStack<T>): HistoryStack<T> {
  if (stack.future.length === 0) {
    return stack;
  }
  const [next, ...remainingFuture] = stack.future;
  const nextPast = [...stack.past, stack.present].slice(-stack.limit);

  return {
    ...stack,
    past: nextPast,
    present: next,
    future: remainingFuture,
    lastCoalesceKey: null,
    lastCommitAt: 0,
  };
}

export function canUndoHistory<T>(stack: HistoryStack<T>): boolean {
  return stack.past.length > 0;
}

export function canRedoHistory<T>(stack: HistoryStack<T>): boolean {
  return stack.future.length > 0;
}
