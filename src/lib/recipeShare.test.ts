import { describe, expect, it } from 'vitest';
import {
  addAccessoryInstance,
  addCustomAccessoryInstance,
  createTemplateDesign,
} from '@/data/templates';
import { DEFAULT_OVERLAY_TRANSFORM } from '@/lib/b8Geometry';
import type { CustomAccessoryAsset, CustomOverlayState } from '@/types/canvas';
import {
  buildRecipeShareUrl,
  clearSavedRecipeFromStorage,
  countNonShareableCustomLayers,
  decodeRecipeFromParam,
  encodeRecipeToParam,
  extractRecipeParamFromSearch,
  loadRecipeFromStorage,
  saveRecipeToStorage,
  type SharedRecipePayload,
} from './recipeShare';

function createMemoryStorage(): Storage {
  const store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.get(key) ?? null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, value);
    },
  };
}

describe('recipeShare (M7 URL recipe codec & localStorage auto-save)', () => {
  it('round-trips template, palette style, border colors, and custom-placed vector accessories cleanly', () => {
    let design = createTemplateDesign('cream_glue', ['#E87996', '#FFF5EB', '#ECC978']);
    design = {
      ...design,
      borderSegments: design.borderSegments.map((seg) =>
        seg.id === 'cream_odd'
          ? { ...seg, color: '#2563EB' }
          : { ...seg, color: '#FEF3C7' }
      ),
      decorItems: design.decorItems.map((item, idx) =>
        idx === 0
          ? { ...item, x: 112, y: 28, scale: 2.35, rotation: -35, color: '#FF3366' }
          : item
      ),
    };
    const added = addAccessoryInstance(design, 'bow', '#11AA88');
    design = added.design;

    const payload: SharedRecipePayload = {
      design,
      supportSeedHex: '#2563EB',
      supportSeedSource: 'custom',
      activePaletteStyleId: 'dark_academy',
    };

    const encoded = encodeRecipeToParam(payload);
    // 採嚴格 URL 安全字元集（v1_ + Base64URL），貼上 LINE / Threads / 噗浪絕不截斷
    expect(encoded).toMatch(/^v1_[A-Za-z0-9_-]+$/);
    expect(encoded.length).toBeLessThan(320);

    const decoded = decodeRecipeFromParam(encoded);
    expect(decoded.ok).toBe(true);
    if (!decoded.ok) return;

    expect(decoded.recipe.design.templateId).toBe('cream_glue');
    expect(decoded.recipe.activePaletteStyleId).toBe('dark_academy');
    expect(decoded.recipe.supportSeedHex).toBe('#2563EB');
    expect(decoded.recipe.supportSeedSource).toBe('custom');
    expect(decoded.recipe.design.borderSegments[0].color).toBe('#2563EB');
    expect(decoded.recipe.design.borderSegments[1].color).toBe('#FEF3C7');
    expect(decoded.recipe.design.decorItems).toHaveLength(design.decorItems.length);

    const first = decoded.recipe.design.decorItems[0];
    expect(first.x).toBe(112);
    expect(first.y).toBe(28);
    expect(first.scale).toBe(2.35);
    expect(first.rotation).toBe(-35);
    expect(first.color).toBe('#FF3366');
  });

  it('excludes local uploaded custom_image accessories from encoded URL and counts non-shareable custom layers', () => {
    const asset: CustomAccessoryAsset = {
      assetId: 'custom-asset-1',
      name: '本機貼紙',
      objectUrl: 'blob:http://localhost/local-sticker',
      naturalWidth: 200,
      naturalHeight: 200,
      aspectRatio: 1,
    };
    const overlay: CustomOverlayState = {
      objectUrl: 'blob:http://localhost/local-overlay',
      fileName: 'holo.png',
      naturalWidth: 690,
      naturalHeight: 980,
      opacity: 1,
      tintColor: null,
      tintStrength: 0.78,
      transform: DEFAULT_OVERLAY_TRANSFORM,
    };

    const base = createTemplateDesign('ribbon_ita');
    const { design } = addCustomAccessoryInstance(base, asset, '#E87996');

    const summary = countNonShareableCustomLayers(design, overlay);
    expect(summary).toEqual({
      customDecorCount: 1,
      hasCustomOverlay: true,
      hasAny: true,
    });

    const url = buildRecipeShareUrl('https://librechat.github.io/craft-studio/', {
      design,
      supportSeedHex: '#E87996',
      supportSeedSource: 'extracted',
      activePaletteStyleId: 'idol_stage',
    });
    expect(url).not.toContain('blob:');

    const param = extractRecipeParamFromSearch(new URL(url).search);
    expect(param).not.toBeNull();
    const decoded = decodeRecipeFromParam(param!);
    expect(decoded.ok).toBe(true);
    if (!decoded.ok) return;
    expect(
      decoded.recipe.design.decorItems.some((i) => i.typeId === 'custom_image')
    ).toBe(false);
    expect(decoded.recipe.design.decorItems).toHaveLength(base.decorItems.length);
  });

  it('safely rejects corrupted, truncated, or unsupported recipe parameters without throwing', () => {
    expect(decodeRecipeFromParam('').ok).toBe(false);
    expect(decodeRecipeFromParam('v2_invalid').ok).toBe(false);
    expect(decodeRecipeFromParam('v1_***not-base64***').ok).toBe(false);
    expect(decodeRecipeFromParam('v1_MTIzNDU2').ok).toBe(false);
    expect(decodeRecipeFromParam(`v1_${'A'.repeat(5000)}`).ok).toBe(false);
  });

  it('persists and restores recipe plus recent custom colors via localStorage cleanly', () => {
    const storage = createMemoryStorage();
    const design = createTemplateDesign('korean_guka', ['#3B82F6', '#FFF5EB', '#ECC978']);

    const saved = saveRecipeToStorage(
      {
        design,
        supportSeedHex: '#3B82F6',
        supportSeedSource: 'custom',
        activePaletteStyleId: 'morandi_soft',
        recentCustomColors: ['#112233', '#445566'],
      },
      storage
    );
    expect(saved).toBe(true);

    const loaded = loadRecipeFromStorage(storage);
    expect(loaded).not.toBeNull();
    expect(loaded?.design.templateId).toBe('korean_guka');
    expect(loaded?.activePaletteStyleId).toBe('morandi_soft');
    expect(loaded?.supportSeedHex).toBe('#3B82F6');
    expect(loaded?.recentCustomColors).toEqual(['#112233', '#445566']);

    clearSavedRecipeFromStorage(storage);
    expect(loadRecipeFromStorage(storage)).toBeNull();
  });
});
