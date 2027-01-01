import { describe, expect, it } from 'vitest';
import { createTemplateDesign } from '@/data/templates';
import {
  decodeSavedRecipeEntry,
  deleteSavedRecipe,
  loadSavedRecipes,
  MAX_SAVED_RECIPES,
  saveRecipeToCollection,
} from './savedRecipes';

function createMemoryStorage() {
  const store = new Map<string, string>();
  return {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => {
      store.set(k, v);
    },
  };
}

describe('savedRecipes (Milestone 12.5 CP4 本機多組命名配方收藏)', () => {
  it('可新增、讀取、解碼與刪除收藏，並嚴格限制最多 5 組', () => {
    const storage = createMemoryStorage();
    const design = createTemplateDesign('ribbon_ita', ['#E87996', '#5B3A82', '#F3C969']);

    for (let i = 1; i <= MAX_SAVED_RECIPES; i++) {
      const res = saveRecipeToCollection(
        {
          name: `本命配方 ${i}`,
          payload: {
            design,
            supportSeedHex: '#E87996',
            supportSeedSource: 'extracted',
            activePaletteStyleId: 'idol_stage',
          },
          previewColors: ['#E87996', '#5B3A82', '#F3C969'],
          canvasBg: i % 2 === 0 ? 'navy_velvet' : 'craft_mat',
        },
        storage
      );
      expect(res.ok).toBe(true);
    }

    expect(loadSavedRecipes(storage)).toHaveLength(MAX_SAVED_RECIPES);

    // 第 6 組應被上限阻擋
    const over = saveRecipeToCollection(
      {
        name: '第 6 組',
        payload: {
          design,
          supportSeedHex: '#E87996',
          supportSeedSource: 'extracted',
          activePaletteStyleId: 'idol_stage',
        },
        previewColors: ['#E87996'],
      },
      storage
    );
    expect(over.ok).toBe(false);
    if (!over.ok) {
      expect(over.reason).toBe('limit_reached');
    }

    // 解碼還原應完整保留風格與配色
    const loaded = loadSavedRecipes(storage);
    const decoded = decodeSavedRecipeEntry(loaded[0]);
    expect(decoded?.design.templateId).toBe('ribbon_ita');
    expect(decoded?.supportSeedHex).toBe('#E87996');

    // 刪除一組後剩 4 組
    const afterDelete = deleteSavedRecipe(loaded[0].id, storage);
    expect(afterDelete).toHaveLength(MAX_SAVED_RECIPES - 1);
  });
});
