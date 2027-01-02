import { describe, expect, it } from 'vitest';
import { createBuiltinOverlayState } from '@/data/overlayPresets';
import {
  addAccessoryInstance,
  addCustomAccessoryInstance,
  createTemplateDesign,
  updateRibbonBorderConfig,
} from '@/data/templates';
import { DEFAULT_OVERLAY_TRANSFORM } from '@/lib/b8Geometry';
import type {
  CardDesignState,
  CustomAccessoryAsset,
  CustomOverlayState,
} from '@/types/canvas';
import {
  buildRecipeShareUrl,
  clearSavedRecipeFromStorage,
  countNonShareableCustomLayers,
  decodeRecipeFromParam,
  encodeRecipeToParam,
  extractRecipeParamFromSearch,
  hydrateSharedBuiltinOverlay,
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
      hasCustomFabricTexture: false,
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

  it('round-trips curve brushes, dual-color bows, and built-in transparent overlay presets in URL recipes', () => {
    let design = createTemplateDesign('ribbon_ita', ['#E87996', '#FFF5EB', '#D4AF37']);
    design = addAccessoryInstance(design, 'brush_pearl_chain', '#FFFFFF').design;
    design = addAccessoryInstance(design, 'brush_metal_chain', '#C8D0D8').design;
    design = addAccessoryInstance(design, 'brush_lace_double', '#FAF1E4').design;
    design = {
      ...design,
      decorItems: design.decorItems.map((item) =>
        item.instanceId === 'bow-1'
          ? { ...item, color: '#E87996', accentColor: '#D4AF37' }
          : item
      ),
    };

    const builtinOverlay = createBuiltinOverlayState('lace_window', {
      opacity: 0.85,
      tintColor: '#E0A29A',
      tintStrength: 0.72,
    });

    // 內建透明片可透過網址分享，不應被計入「無法隨網址分享的自定義上傳」
    expect(countNonShareableCustomLayers(design, builtinOverlay)).toEqual({
      customDecorCount: 0,
      hasCustomOverlay: false,
      hasCustomFabricTexture: false,
      hasAny: false,
    });

    const encoded = encodeRecipeToParam({
      design,
      supportSeedHex: '#E87996',
      supportSeedSource: 'extracted',
      activePaletteStyleId: 'idol_stage',
      builtinOverlay: {
        presetId: 'lace_window',
        opacity: 0.85,
        tintColor: '#E0A29A',
        tintStrength: 0.72,
      },
    });

    const decoded = decodeRecipeFromParam(encoded);
    expect(decoded.ok).toBe(true);
    if (!decoded.ok) return;

    const restoredBow = decoded.recipe.design.decorItems.find(
      (i) => i.instanceId === 'bow-1'
    );
    expect(restoredBow?.color).toBe('#E87996');
    expect(restoredBow?.accentColor).toBe('#D4AF37');
    expect(
      decoded.recipe.design.decorItems.some((i) => i.typeId === 'brush_lace_trim')
    ).toBe(true);
    expect(
      decoded.recipe.design.decorItems.some((i) => i.typeId === 'brush_pearl_chain')
    ).toBe(true);
    expect(
      decoded.recipe.design.decorItems.some((i) => i.typeId === 'brush_metal_chain')
    ).toBe(true);
    expect(
      decoded.recipe.design.decorItems.some((i) => i.typeId === 'brush_lace_double')
    ).toBe(true);

    const hydrated = hydrateSharedBuiltinOverlay(decoded.recipe.builtinOverlay);
    expect(hydrated?.presetId).toBe('lace_window');
    expect(hydrated?.opacity).toBe(0.85);
    expect(hydrated?.tintColor).toBe('#E0A29A');
    expect(hydrated?.tintStrength).toBe(0.72);
  });

  it('round-trips all newly added ribbon craft, sticker & graphic accessories through compact URL codes with zero collisions', () => {
    const batches = [
      [
        'brush_pearl_chain',
        'brush_metal_chain',
        'brush_lace_trim',
        'brush_lace_double',
        'brush_ribbon_pleat',
        'brush_ribbon_flat',
        'bow_tie',
        'ribbon_lace_up',
        'ribbon_lace_corner',
        'ribbon_rose',
        'bijou_brooch',
        'pearl_dot',
        'rhinestone_gem',
        'wing_angel',
        'wing_devil',
        'headwear_cat_ears',
        'headwear_bunny_ears',
        'headwear_dog_ears',
        'headwear_fox_ears',
        'headwear_angel_halo',
        'headwear_devil_horns',
        'fruit_strawberry',
        'fruit_cherry',
        'fruit_lemon',
      ] as const,
      [
        'sweet_gummy_bear',
        'sweet_candy',
        'sweet_lollipop',
        'sweet_macaron',
        'flower_daisy',
        'flower_rose',
        'shell_scallop',
        'shell_conch',
        'clear_bubble',
        'clear_bubble_single',
        'clear_ice_cube',
        'clear_water_drop',
        'charm_cross',
        'charm_heart_lock',
        'charm_safety_pin',
        'charm_button',
        'sticker_doodle_heart',
        'sticker_music_single',
        'sticker_music_note',
        'sticker_washi_tape',
        'sticker_word_cute',
        'sticker_word_angel',
      ] as const,
    ];

    for (const batch of batches) {
      let design: CardDesignState = {
        ...createTemplateDesign('korean_guka'),
        decorItems: [],
      };
      for (const typeId of batch) {
        design = addAccessoryInstance(design, typeId, '#E87996').design;
      }

      const encoded = encodeRecipeToParam({
        design,
        supportSeedHex: '#E87996',
        supportSeedSource: 'extracted',
        activePaletteStyleId: 'idol_stage',
      });

      const decoded = decodeRecipeFromParam(encoded);
      expect(decoded.ok).toBe(true);
      if (!decoded.ok) return;

      expect(decoded.recipe.design.decorItems.map((i) => i.typeId)).toEqual([
        ...batch,
      ]);
    }
  });

  it('M8.7 round-trips 3-layer ribbon border config and border/accessory ribbon patterns while keeping legacy URLs compatible', () => {
    let design = createTemplateDesign('ribbon_ita', ['#E87996', '#2E4374', '#E6BE5A']);
    design = updateRibbonBorderConfig(design, {
      outerLace: true,
      ribbonLayers: 2,
      innerTrim: 'lace',
    });
    design = {
      ...design,
      borderSegments: design.borderSegments.map((seg) => {
        if (seg.id === 'ribbon_lace_skirt') return { ...seg, color: '#FAF1E4' };
        if (seg.id === 'ribbon_outer') return { ...seg, color: '#1E3A8A', pattern: 'plaid' };
        if (seg.id === 'ribbon_mid') return { ...seg, color: '#F9A8D4', pattern: 'sheer_organdy' };
        if (seg.id === 'ribbon_inner') return { ...seg, color: '#FFFFFF' };
        return seg;
      }),
      decorItems: design.decorItems.map((item) => {
        if (item.typeId === 'bow') {
          return {
            ...item,
            color: '#1E3A8A',
            accentColor: '#F9A8D4',
            pattern: 'gold_edge',
            accentPattern: 'gingham',
          };
        }
        if (item.typeId === 'bow_tie') {
          return { ...item, color: '#E87996', pattern: 'stripe' };
        }
        return item;
      }),
    };

    const encoded = encodeRecipeToParam({
      design,
      supportSeedHex: '#1E3A8A',
      supportSeedSource: 'custom',
      activePaletteStyleId: 'dark_academy',
    });
    expect(encoded).toMatch(/^v1_[A-Za-z0-9_-]+$/);

    const decoded = decodeRecipeFromParam(encoded);
    expect(decoded.ok).toBe(true);
    if (!decoded.ok) return;

    expect(decoded.recipe.design.ribbonBorderConfig).toEqual({
      outerLace: true,
      ribbonLayers: 2,
      innerTrim: 'lace',
    });
    expect(decoded.recipe.design.borderSegments.map((s) => s.id)).toEqual([
      'ribbon_lace_skirt',
      'ribbon_outer',
      'ribbon_mid',
      'ribbon_inner',
    ]);
    expect(
      decoded.recipe.design.borderSegments.find((s) => s.id === 'ribbon_outer')
    ).toMatchObject({ color: '#1E3A8A', pattern: 'plaid' });
    expect(
      decoded.recipe.design.borderSegments.find((s) => s.id === 'ribbon_mid')
    ).toMatchObject({ color: '#F9A8D4', pattern: 'sheer_organdy' });

    const decodedBow = decoded.recipe.design.decorItems.find(
      (i) => i.typeId === 'bow'
    );
    expect(decodedBow).toMatchObject({
      pattern: 'gold_edge',
      accentPattern: 'gingham',
    });
    const decodedBowTie = decoded.recipe.design.decorItems.find(
      (i) => i.typeId === 'bow_tie'
    );
    expect(decodedBowTie).toMatchObject({ pattern: 'stripe' });
  });

  it('M12.5 round-trips flipX, custom CJK/symbol text sticker, font style, and holo_prism overlay cleanly', () => {
    let design = createTemplateDesign('ribbon_ita', ['#E87996', '#5B3A82', '#F3C969']);
    design = {
      ...design,
      decorItems: design.decorItems.map((item, idx) =>
        idx === 0 ? { ...item, flipX: true } : item
      ),
    };
    const textAdded = addAccessoryInstance(design, 'sticker_custom_text', '#E87996', '#FFFDF7');
    design = {
      ...textAdded.design,
      decorItems: textAdded.design.decorItems.map((item) =>
        item.instanceId === textAdded.addedItem?.instanceId
          ? { ...item, customText: '推し♡<1>', textFontStyle: 'serif', flipX: true }
          : item
      ),
    };

    const encoded = encodeRecipeToParam({
      design,
      supportSeedHex: '#E87996',
      supportSeedSource: 'extracted',
      activePaletteStyleId: 'idol_stage',
      builtinOverlay: {
        presetId: 'holo_prism',
        opacity: 0.9,
        tintColor: null,
        tintStrength: 0.78,
      },
    });
    expect(encoded).toMatch(/^v1_[A-Za-z0-9_-]+$/);

    const decoded = decodeRecipeFromParam(encoded);
    expect(decoded.ok).toBe(true);
    if (!decoded.ok) return;

    expect(decoded.recipe.design.decorItems[0].flipX).toBe(true);
    const restoredText = decoded.recipe.design.decorItems.find(
      (i) => i.instanceId === textAdded.addedItem?.instanceId
    );
    expect(restoredText?.customText).toBe('推し♡<1>');
    expect(restoredText?.textFontStyle).toBe('serif');
    expect(restoredText?.accentColor).toBe('#FFFDF7');
    expect(restoredText?.flipX).toBeUndefined();
    expect(decoded.recipe.builtinOverlay?.presetId).toBe('holo_prism');
  });

  it('round-trips flat fabric border & polka_dot pattern while tracking active custom_texture usage as non-shareable', () => {
    let design = createTemplateDesign('ribbon_ita', ['#E87996', '#5B3A82', '#F3C969']);
    design = updateRibbonBorderConfig(design, {
      outerLace: true,
      ribbonLayers: 'fabric',
      innerTrim: 'lace',
    });

    const fabricTex = {
      objectUrl: 'blob:http://localhost/tweed-pattern',
      fileName: 'tweed.png',
      naturalWidth: 256,
      naturalHeight: 256,
      tileScale: 1.2,
    };

    // 若尚未將任何邊框或緞帶配件設為 custom_texture，已上傳暫存的自訂紋理不應計入不可分享清單
    expect(countNonShareableCustomLayers(design, null, fabricTex)).toEqual({
      customDecorCount: 0,
      hasCustomOverlay: false,
      hasCustomFabricTexture: false,
      hasAny: false,
    });

    // 邊框套用 custom_texture → 計入不可分享清單；蝴蝶結套用水玉圓點 → 可完整寫入連結
    const withCustomOnBorder: CardDesignState = {
      ...design,
      borderSegments: design.borderSegments.map((s) =>
        s.id === 'ribbon_outer' ? { ...s, pattern: 'custom_texture' } : s
      ),
      decorItems: design.decorItems.map((i) =>
        i.instanceId === 'bow-1' ? { ...i, pattern: 'polka_dot' } : i
      ),
    };
    expect(
      countNonShareableCustomLayers(withCustomOnBorder, null, fabricTex)
    ).toEqual({
      customDecorCount: 0,
      hasCustomOverlay: false,
      hasCustomFabricTexture: true,
      hasAny: true,
    });

    // 緞帶配件套用 custom_texture（即便邊框為傳統素色緞帶）也同樣計入不可分享清單
    const withCustomOnBow: CardDesignState = {
      ...updateRibbonBorderConfig(design, { ribbonLayers: 1 }),
      decorItems: design.decorItems.map((i) =>
        i.instanceId === 'bow-1' ? { ...i, accentPattern: 'custom_texture' } : i
      ),
    };
    expect(
      countNonShareableCustomLayers(withCustomOnBow, null, fabricTex)
    ).toEqual({
      customDecorCount: 0,
      hasCustomOverlay: false,
      hasCustomFabricTexture: true,
      hasAny: true,
    });

    const encoded = encodeRecipeToParam({
      design: withCustomOnBorder,
      supportSeedHex: '#E87996',
      supportSeedSource: 'extracted',
      activePaletteStyleId: 'idol_stage',
    });
    const decoded = decodeRecipeFromParam(encoded);
    expect(decoded.ok).toBe(true);
    if (!decoded.ok) return;

    expect(decoded.recipe.design.ribbonBorderConfig).toEqual({
      outerLace: true,
      ribbonLayers: 'fabric',
      innerTrim: 'lace',
    });
    const restoredOuter = decoded.recipe.design.borderSegments.find(
      (s) => s.id === 'ribbon_outer'
    );
    expect(restoredOuter?.label).toBe('平布套邊框');
    // custom_texture 不寫入分享連結，安全退回預設素色（undefined）
    expect(restoredOuter?.pattern).toBeUndefined();
    // polka_dot（~d）完整無損還原
    expect(
      decoded.recipe.design.decorItems.find((i) => i.instanceId === 'bow-1')?.pattern
    ).toBe('polka_dot');
  });
});
