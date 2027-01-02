import { describe, expect, it } from 'vitest';
import {
  addCustomAccessoryInstance,
  createTemplateDesign,
} from '@/data/templates';
import type { CustomAccessoryAsset } from '@/types/canvas';
import {
  buildCustomAssetMediaKey,
  computeNextCustomAssetSeq,
  sanitizeRestoredSnapshot,
  type PersistedWorkspaceSnapshot,
} from './localMediaCache';

describe('localMediaCache (M7 IndexedDB workspace & local media snapshot)', () => {
  it('retains custom_image items whose media blobs exist and prunes missing-blob orphans safely', () => {
    const assetA: CustomAccessoryAsset = {
      assetId: 'custom-asset-2',
      name: '小貓貼紙',
      objectUrl: 'blob:unused',
      naturalWidth: 160,
      naturalHeight: 160,
      aspectRatio: 1,
    };
    const assetB: CustomAccessoryAsset = {
      assetId: 'custom-asset-5',
      name: '已遺失素材',
      objectUrl: 'blob:missing',
      naturalWidth: 120,
      naturalHeight: 120,
      aspectRatio: 1,
    };

    let design = createTemplateDesign('ribbon_ita');
    design = addCustomAccessoryInstance(design, assetA, '#FF3366').design;
    design = addCustomAccessoryInstance(design, assetB, '#2244FF').design;
    design = {
      ...design,
      decorItems: design.decorItems.map((i) =>
        i.customAssetId === assetA.assetId
          ? { ...i, tintEnabled: true, tintStrength: 1.5, scale: 9 }
          : i
      ),
    };

    const snapshot: PersistedWorkspaceSnapshot = {
      version: 1,
      savedAt: Date.now(),
      design,
      supportSeedHex: '#2563EB',
      supportSeedSource: 'custom',
      activePaletteStyleId: 'dark_academy',
      canvasBg: 'navy_velvet',
      recentCustomColors: ['#112233', '#445566'],
      photoMeta: {
        hasUploadedPhoto: true,
        fileName: 'idol.jpg',
        transform: { zoom: 4.5, offsetX: 18, offsetY: -12 },
      },
      customAssetsMeta: [
        {
          assetId: assetA.assetId,
          name: assetA.name,
          naturalWidth: 160,
          naturalHeight: 160,
          aspectRatio: 1,
        },
      ],
      customOverlayMeta: null,
    };

    // 只有 custom-asset-2 的 Blob 存在，custom-asset-5 遺失
    const restored = sanitizeRestoredSnapshot(
      snapshot,
      new Set([assetA.assetId])
    );
    expect(restored).not.toBeNull();
    if (!restored) return;

    const keptA = restored.design.decorItems.find(
      (i) => i.customAssetId === assetA.assetId
    );
    const orphanB = restored.design.decorItems.find(
      (i) => i.customAssetId === assetB.assetId
    );
    expect(keptA).toBeDefined();
    expect(keptA?.tintEnabled).toBe(true);
    expect(keptA?.tintStrength).toBe(1); // clamped to 0.2..1
    expect(keptA?.scale).toBe(3); // clamped to 300%
    expect(orphanB).toBeUndefined();
    expect(restored.canvasBg).toBe('navy_velvet');

    // 舊版 dark_velvet 也能平滑遷移至 navy_velvet
    const legacyRestored = sanitizeRestoredSnapshot(
      { ...snapshot, canvasBg: 'dark_velvet' as unknown as 'navy_velvet' },
      new Set([assetA.assetId])
    );
    expect(legacyRestored?.canvasBg).toBe('navy_velvet');

    // 照片縮放也會安全夾緊在 1..3
    expect(restored.photoTransform.zoom).toBe(3);
    expect(restored.photoTransform.offsetX).toBe(18);
    expect(restored.recentCustomColors).toEqual(['#112233', '#445566']);
  });

  it('computes collision-free next custom asset sequence number and media key', () => {
    expect(computeNextCustomAssetSeq([])).toBe(1);
    expect(
      computeNextCustomAssetSeq(['custom-asset-1', 'custom-asset-7', 'custom-asset-3'])
    ).toBe(8);
    expect(buildCustomAssetMediaKey('custom-asset-7')).toBe('asset:custom-asset-7');
  });

  it('prunes removed legacy accessory typeIds cleanly so old browser caches never crash', () => {
    const base = createTemplateDesign('ribbon_ita');
    const legacySnapshot = {
      version: 1,
      savedAt: Date.now(),
      design: {
        ...base,
        decorItems: [
          ...base.decorItems,
          {
            instanceId: 'chain_draped-1',
            typeId: 'chain_draped',
            label: '左側垂墜鍊條',
            x: 24,
            y: 248,
            scale: 0.95,
            rotation: 0,
            color: '#FFFFFF',
          },
          {
            instanceId: 'ribbon_lace_trim-1',
            typeId: 'ribbon_lace_trim',
            label: '蕾絲條 #1',
            x: 190,
            y: 460,
            scale: 1,
            rotation: 0,
            color: '#FFFFFF',
          },
        ],
      },
      supportSeedHex: '#E87996',
      supportSeedSource: 'extracted',
      activePaletteStyleId: 'idol_stage',
      recentCustomColors: [],
      photoMeta: null,
      customAssetsMeta: [],
      customOverlayMeta: null,
    };

    const restored = sanitizeRestoredSnapshot(legacySnapshot, new Set());
    expect(restored).not.toBeNull();
    expect(
      restored?.design.decorItems.some(
        (i) => (i.typeId as string) === 'chain_draped' || (i.typeId as string) === 'ribbon_lace_trim'
      )
    ).toBe(false);
    expect(restored?.design.decorItems.length).toBe(base.decorItems.length);
  });

  it('rejects malformed or wrong-version snapshots cleanly', () => {
    expect(sanitizeRestoredSnapshot(null, new Set())).toBeNull();
    expect(sanitizeRestoredSnapshot({ version: 2 }, new Set())).toBeNull();
    expect(
      sanitizeRestoredSnapshot(
        { version: 1, design: { templateId: 'unknown' } },
        new Set()
      )
    ).toBeNull();
  });
});
