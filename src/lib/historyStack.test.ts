import { describe, expect, it } from 'vitest';
import {
  breakHistoryCoalesce,
  canRedoHistory,
  canUndoHistory,
  createHistoryStack,
  DEFAULT_HISTORY_LIMIT,
  pushHistoryState,
  redoHistory,
  replaceHistoryPresent,
  resetHistoryStack,
  undoHistory,
} from './historyStack';

interface DemoState {
  color: string;
  x: number;
}

const equalDemo = (a: DemoState, b: DemoState) =>
  a.color === b.color && a.x === b.x;

describe('historyStack (Milestone 8.6 有限步數操作歷史引擎)', () => {
  it('支援基本的推入、復原與反復原，並於新操作後清空 future', () => {
    let stack = createHistoryStack<DemoState>({ color: '#111111', x: 0 });
    expect(canUndoHistory(stack)).toBe(false);
    expect(canRedoHistory(stack)).toBe(false);

    stack = pushHistoryState(stack, { color: '#222222', x: 10 }, { areEqual: equalDemo });
    stack = pushHistoryState(stack, { color: '#333333', x: 20 }, { areEqual: equalDemo });

    expect(stack.past).toHaveLength(2);
    expect(stack.present).toEqual({ color: '#333333', x: 20 });

    stack = undoHistory(stack);
    expect(stack.present).toEqual({ color: '#222222', x: 10 });
    expect(canUndoHistory(stack)).toBe(true);
    expect(canRedoHistory(stack)).toBe(true);

    stack = redoHistory(stack);
    expect(stack.present).toEqual({ color: '#333333', x: 20 });
    expect(canRedoHistory(stack)).toBe(false);

    // 復原後執行新分支操作，必須清空舊的 future
    stack = undoHistory(stack);
    expect(canRedoHistory(stack)).toBe(true);
    stack = pushHistoryState(stack, { color: '#444444', x: 30 }, { areEqual: equalDemo });
    expect(canRedoHistory(stack)).toBe(false);
    expect(stack.future).toHaveLength(0);
    expect(stack.present).toEqual({ color: '#444444', x: 30 });
  });

  it('嚴格限制復原與反復原步數上限（預設 10 步），超過時自動丟棄最舊紀錄', () => {
    expect(DEFAULT_HISTORY_LIMIT).toBe(10);
    let stack = createHistoryStack<number>(0, 10);

    for (let i = 1; i <= 15; i += 1) {
      stack = pushHistoryState(stack, i);
    }

    expect(stack.present).toBe(15);
    expect(stack.past).toHaveLength(10);
    // 最舊的 0..4 已被移除，保留 5..14
    expect(stack.past[0]).toBe(5);
    expect(stack.past[stack.past.length - 1]).toBe(14);

    // 連續復原 10 次後回到 5，再按一次也不會出錯
    for (let i = 0; i < 12; i += 1) {
      stack = undoHistory(stack);
    }
    expect(stack.present).toBe(5);
    expect(stack.past).toHaveLength(0);
    expect(stack.future).toHaveLength(10);

    // 連續反復原 10 次後回到 15
    for (let i = 0; i < 12; i += 1) {
      stack = redoHistory(stack);
    }
    expect(stack.present).toBe(15);
    expect(stack.future).toHaveLength(0);
    expect(stack.past).toHaveLength(10);
  });

  it('無變化操作（相等快照）不會重複推入歷史堆疊', () => {
    const init = createHistoryStack<DemoState>({ color: '#FF0000', x: 5 });
    const afterSame = pushHistoryState(
      init,
      { color: '#FF0000', x: 5 },
      { areEqual: equalDemo }
    );
    expect(afterSame).toBe(init);
    expect(afterSame.past).toHaveLength(0);
  });

  it('連續手勢與合併鍵（coalesceKey）可將拖移／滑桿合併為單一步驟，放開後自動切分下一步', () => {
    let stack = createHistoryStack<DemoState>({ color: '#E87996', x: 0 });

    // 模擬按下拖移：即使中途停頓超過時間窗（3000ms），只要手勢仍按住就合併成同一步
    stack = pushHistoryState(
      stack,
      { color: '#E87996', x: 10 },
      { coalesceKey: 'decor:move:bow-1', isPointerGestureActive: true, now: 1000, areEqual: equalDemo }
    );
    stack = pushHistoryState(
      stack,
      { color: '#E87996', x: 50 },
      { coalesceKey: 'decor:move:bow-1', isPointerGestureActive: true, now: 4000, areEqual: equalDemo }
    );
    stack = pushHistoryState(
      stack,
      { color: '#E87996', x: 80 },
      { coalesceKey: 'decor:move:bow-1', isPointerGestureActive: true, now: 4500, areEqual: equalDemo }
    );

    expect(stack.past).toHaveLength(1);
    expect(stack.past[0].x).toBe(0);
    expect(stack.present.x).toBe(80);

    // 放開手指／滑鼠（breakHistoryCoalesce）後，再次拖移同一顆蝴蝶結應成為第 2 步
    stack = breakHistoryCoalesce(stack);
    stack = pushHistoryState(
      stack,
      { color: '#E87996', x: 120 },
      { coalesceKey: 'decor:move:bow-1', isPointerGestureActive: true, now: 4600, areEqual: equalDemo }
    );
    expect(stack.past).toHaveLength(2);
    expect(stack.past[1].x).toBe(80);
    expect(stack.present.x).toBe(120);

    // 復原兩次分別回到 80 與 0
    stack = undoHistory(stack);
    expect(stack.present.x).toBe(80);
    stack = undoHistory(stack);
    expect(stack.present.x).toBe(0);
  });

  it('原生調色盤等無 pointerup 事件可透過合併時間窗合併成單步，逾時則自動分步', () => {
    let stack = createHistoryStack<string>('#FFFFFF');
    stack = pushHistoryState(stack, '#FFE0E0', {
      coalesceKey: 'part-color-picker',
      coalesceWindowMs: 800,
      now: 1000,
    });
    stack = pushHistoryState(stack, '#FF8080', {
      coalesceKey: 'part-color-picker',
      coalesceWindowMs: 800,
      now: 1500,
    });
    expect(stack.past).toEqual(['#FFFFFF']);
    expect(stack.present).toBe('#FF8080');

    // 超過 800ms 後再選色，成為獨立新一步
    stack = pushHistoryState(stack, '#FF0000', {
      coalesceKey: 'part-color-picker',
      coalesceWindowMs: 800,
      now: 2600,
    });
    expect(stack.past).toEqual(['#FFFFFF', '#FF8080']);
    expect(stack.present).toBe('#FF0000');
  });

  it('replacePresent 不影響歷史堆疊，resetHistoryStack 完整清空 past 與 future', () => {
    let stack = createHistoryStack<DemoState>({ color: '#111111', x: 0 });
    stack = pushHistoryState(stack, { color: '#222222', x: 10 }, { areEqual: equalDemo });
    stack = undoHistory(stack);
    expect(stack.future).toHaveLength(1);

    // 靜默更新 present 不清空 future 也不增加 past
    stack = replaceHistoryPresent(
      stack,
      { color: '#111111', x: 1 },
      equalDemo
    );
    expect(stack.past).toHaveLength(0);
    expect(stack.future).toHaveLength(1);
    expect(stack.present.x).toBe(1);

    // reset 清空一切
    stack = resetHistoryStack(stack, { color: '#999999', x: 99 });
    expect(stack.past).toHaveLength(0);
    expect(stack.future).toHaveLength(0);
    expect(stack.present).toEqual({ color: '#999999', x: 99 });
  });
});
