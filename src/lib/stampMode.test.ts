import { describe, expect, it } from 'vitest';
import { ACCESSORY_GROUPS, ACCESSORY_LIST, ACCESSORY_REGISTRY } from '@/data/accessories';
import { addAccessoryAtPoint, createTemplateDesign } from '@/data/templates';
import {
  ACCESSORY_DRAG_MIME,
  computeStampRotation,
  DEFAULT_STAMP_SIZE_PRESET,
  getStampScaleForPreset,
  isScatterStampType,
  isValidDraggableAccessoryType,
  SCATTER_STAMP_TYPE_IDS,
} from './stampMode';

describe('stampMode (Milestone 12.6 Phase 2 散點印章與拖曳放置)', () => {
  it('11 款高頻散點小件完整歸入 scatter_stamps 分類，蝴蝶移至吊飾珠寶、紙膠帶移至兩點筆刷、文字分類純粹化', () => {
    expect(SCATTER_STAMP_TYPE_IDS).toHaveLength(11);
    expect(ACCESSORY_GROUPS.map((g) => g.id)).toEqual([
      'path_brushes',
      'scatter_stamps',
      'ribbons_chains',
      'wings_headwear',
      'fruits_sweets',
      'charms_metals',
      'stickers_deco',
    ]);

    const registryStamps = ACCESSORY_LIST.filter((def) => def.isScatterStamp);
    expect(registryStamps.map((d) => d.typeId).sort()).toEqual(
      [...SCATTER_STAMP_TYPE_IDS].sort()
    );

    for (const id of SCATTER_STAMP_TYPE_IDS) {
      expect(isScatterStampType(id)).toBe(true);
      const def = ACCESSORY_REGISTRY[id];
      expect(def.group).toBe('scatter_stamps');
      expect(def.isScatterStamp).toBe(true);
      expect(def.maxCount).toBeGreaterThanOrEqual(10);
    }

    // 確認單／雙八分音符皆支援散點，群聚泡泡／冰塊／水滴與蝴蝶歸屬吊飾珠寶，文字分類僅留純文字貼
    expect(isScatterStampType('sticker_music_single')).toBe(true);
    expect(isScatterStampType('sticker_music_note')).toBe(true);
    expect(isScatterStampType('clear_bubble_single')).toBe(true);
    expect(isScatterStampType('clear_bubble')).toBe(false);
    expect(isScatterStampType('clear_ice_cube')).toBe(false);
    expect(isScatterStampType('clear_water_drop')).toBe(false);
    expect(isScatterStampType('bow')).toBe(false);
    expect(ACCESSORY_REGISTRY.clear_bubble.group).toBe('charms_metals');
    expect(ACCESSORY_REGISTRY.clear_ice_cube.group).toBe('charms_metals');
    expect(ACCESSORY_REGISTRY.clear_water_drop.group).toBe('charms_metals');
    expect(ACCESSORY_REGISTRY.sticker_butterfly.group).toBe('charms_metals');
    expect(ACCESSORY_REGISTRY.sticker_washi_tape.group).toBe('path_brushes');
    expect(ACCESSORY_REGISTRY.sticker_washi_tape.isStraightPathBrush).toBe(true);

    const textGroupIds = ACCESSORY_LIST.filter((d) => d.group === 'stickers_deco')
      .map((d) => d.typeId)
      .sort();
    expect(textGroupIds).toEqual([
      'sticker_custom_text',
      'sticker_letter_tag',
      'sticker_word_angel',
      'sticker_word_cute',
    ]);
  });

  it('印章三段尺寸（小 65% / 中 90% / 大 125%）與可選微隨機傾角（±16°）行為正確', () => {
    expect(DEFAULT_STAMP_SIZE_PRESET).toBe('medium');
    expect(getStampScaleForPreset('small')).toBe(0.65);
    expect(getStampScaleForPreset('medium')).toBe(0.9);
    expect(getStampScaleForPreset('large')).toBe(1.25);

    expect(computeStampRotation(false, () => 0)).toBe(0);
    expect(computeStampRotation(false, () => 1)).toBe(0);
    expect(computeStampRotation(true, () => 0)).toBe(-16);
    expect(computeStampRotation(true, () => 0.5)).toBe(0);
    expect(computeStampRotation(true, () => 1)).toBe(16);
  });

  it('addAccessoryAtPoint 可於指定畫布座標精準生成、自動邊界夾限並遵守上限', () => {
    let design = createTemplateDesign('ribbon_ita', ['#E87996', '#5B3A82', '#F3C969']);

    const first = addAccessoryAtPoint(design, 'clear_bubble_single', '#FFFFFF', 112.4, 248.6, {
      scale: 1.35,
      rotation: -11,
    });
    expect(first.addedItem).not.toBeNull();
    expect(first.addedItem?.typeId).toBe('clear_bubble_single');
    expect(first.addedItem?.x).toBe(112);
    expect(first.addedItem?.y).toBe(249);
    expect(first.addedItem?.scale).toBe(1.35);
    expect(first.addedItem?.rotation).toBe(-11);
    design = first.design;

    // 測試超界座標自動夾限至安全可視範圍
    const clamped = addAccessoryAtPoint(design, 'pearl_dot', '#FFFFFF', -500, 9999);
    expect(clamped.addedItem).not.toBeNull();
    expect(clamped.addedItem!.x).toBeGreaterThanOrEqual(-42);
    expect(clamped.addedItem!.y).toBeLessThanOrEqual(547);

    // 測試雙色配件拖曳放置時正確帶入輔色
    const dual = addAccessoryAtPoint(design, 'bijou_brooch', '#E87996', 200, 220, {
      accentColorOverride: '#D4AF37',
    });
    expect(dual.addedItem?.color).toBe('#E87996');
    expect(dual.addedItem?.accentColor).toBe('#D4AF37');

    // 測試達 maxCount 上限時不重複新增
    let capDesign = createTemplateDesign('korean_guka');
    const maxBubbles = ACCESSORY_REGISTRY.clear_bubble_single.maxCount;
    for (let i = 0; i < maxBubbles; i += 1) {
      const next = addAccessoryAtPoint(capDesign, 'clear_bubble_single', '#FFFFFF', 80 + i * 8, 120);
      expect(next.addedItem).not.toBeNull();
      capDesign = next.design;
    }
    const overflow = addAccessoryAtPoint(capDesign, 'clear_bubble_single', '#FFFFFF', 200, 200);
    expect(overflow.addedItem).toBeNull();
    expect(
      overflow.design.decorItems.filter((i) => i.typeId === 'clear_bubble_single')
    ).toHaveLength(maxBubbles);
  });

  it('桌機拖曳 MIME 與配件鍵白名單驗證正確', () => {
    expect(ACCESSORY_DRAG_MIME).toBe('application/x-mirudeck-accessory');
    const keys = new Set<string>(Object.keys(ACCESSORY_REGISTRY));
    expect(isValidDraggableAccessoryType('ribbon_lace_corner', keys)).toBe(true);
    expect(isValidDraggableAccessoryType('clear_bubble_single', keys)).toBe(true);
    expect(isValidDraggableAccessoryType('chain_draped', keys)).toBe(false);
    expect(isValidDraggableAccessoryType('', keys)).toBe(false);
    expect(isValidDraggableAccessoryType(null, keys)).toBe(false);
  });
});
