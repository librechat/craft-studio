import { ACCESSORY_REGISTRY } from '@/data/accessories';
import { classifyMaterialColor } from '@/lib/colorEngine';
import {
  normalizeRibbonBorderConfig,
  normalizeRibbonPattern,
  RIBBON_PATTERN_META,
} from '@/lib/ribbonPatterns';
import type { ResolvedMaterialItem } from '@/types/affiliate';
import type {
  AccessoryTypeId,
  CardDesignState,
  CustomOverlayState,
  RibbonPatternId,
} from '@/types/canvas';

function formatRibbonPatternSuffix(pattern?: RibbonPatternId): string {
  const norm = normalizeRibbonPattern(pattern);
  if (norm === 'solid') return '';
  return `${RIBBON_PATTERN_META[norm].name}・`;
}

/** 收集一組色碼對應之去重手作材料中文色名 */
function summarizeColorNames(hexList: string[]): {
  primaryHex: string | undefined;
  colorText: string;
} {
  const uniqueHexes: string[] = [];
  const uniqueNames: string[] = [];

  for (const hex of hexList) {
    const upper = hex.toUpperCase();
    if (!uniqueHexes.includes(upper)) {
      uniqueHexes.push(upper);
      const classified = classifyMaterialColor(upper);
      if (!uniqueNames.includes(classified.name)) {
        uniqueNames.push(classified.name);
      }
    }
  }

  return {
    primaryHex: uniqueHexes[0],
    colorText: uniqueNames.slice(0, 2).join('／') + (uniqueNames.length > 2 ? '等' : ''),
  };
}

/**
 * 依目前畫板實際的套版、邊框分區顏色與表層配件數量／顏色，
 * 動態產出精簡手作材料清單（供 M4 施工圖顯示，並直接銜接 M5 蝦皮分潤賣場對應）。
 */
export function resolveMaterialSummary(
  design: CardDesignState,
  customOverlay?: CustomOverlayState | null
): ResolvedMaterialItem[] {
  const items: ResolvedMaterialItem[] = [
    {
      id: 'mat-b8-toploader',
      category: 'b8_toploader',
      itemName: 'B8 雙面覆膜硬卡套',
      quantityHint: '1 個（外框 76×101mm）',
      suggestedHex: '#E4E4E7',
      suggestedColorName: '高透明',
    },
  ];

  // 1. 解析固定底層邊框材料（支援絲帶三層組合邊框＋6 款花色與奶油膠單／雙色狀態）
  if (design.templateId === 'ribbon_ita') {
    const cfg = normalizeRibbonBorderConfig(design.ribbonBorderConfig);
    const laceSkirt = design.borderSegments.find((s) => s.id === 'ribbon_lace_skirt');
    const outer = design.borderSegments.find((s) => s.id === 'ribbon_outer');
    const mid = design.borderSegments.find((s) => s.id === 'ribbon_mid');
    const inner = design.borderSegments.find((s) => s.id === 'ribbon_inner');

    if (cfg.outerLace && laceSkirt) {
      const info = classifyMaterialColor(laceSkirt.color);
      items.push({
        id: 'mat-border-ribbon-lace-skirt',
        category: 'ribbon_lace',
        itemName: `底層寬版大蕾絲裙邊（${info.name}）`,
        quantityHint: '約 65cm（寬 2.5～3cm 花邊蕾絲）',
        suggestedHex: laceSkirt.color,
        suggestedColorName: info.name,
      });
    }
    if (outer) {
      const info = classifyMaterialColor(outer.color);
      const patPrefix = formatRibbonPatternSuffix(outer.pattern);
      items.push({
        id: 'mat-border-ribbon-outer',
        category: 'ribbon_lace',
        itemName: `${cfg.ribbonLayers === 2 ? '外層' : '寬版'}打褶緞帶裙邊（${patPrefix}${info.name}）`,
        quantityHint: '約 60cm（四周褶皺裙邊）',
        suggestedHex: outer.color,
        suggestedColorName: info.name,
      });
    }
    if (cfg.ribbonLayers === 2 && mid) {
      const info = classifyMaterialColor(mid.color);
      const patPrefix = formatRibbonPatternSuffix(mid.pattern);
      items.push({
        id: 'mat-border-ribbon-mid',
        category: 'ribbon_lace',
        itemName: `內層疊加緞帶裙邊（${patPrefix}${info.name}）`,
        quantityHint: '約 55cm（雙層疊褶裙邊）',
        suggestedHex: mid.color,
        suggestedColorName: info.name,
      });
    }
    if (cfg.innerTrim !== 'none' && inner) {
      const info = classifyMaterialColor(inner.color);
      const isLaceTrim = cfg.innerTrim === 'lace';
      const patPrefix = isLaceTrim ? '' : formatRibbonPatternSuffix(inner.pattern);
      items.push({
        id: 'mat-border-ribbon-inner',
        category: 'ribbon_lace',
        itemName: isLaceTrim
          ? `內側細蕾絲滾邊條（${info.name}）`
          : `內側細緞帶滾邊條（${patPrefix}${info.name}）`,
        quantityHint: '約 45cm（內框滾邊收口）',
        suggestedHex: inner.color,
        suggestedColorName: info.name,
      });
    }
  } else if (design.templateId === 'cream_glue') {
    const segA = design.borderSegments.find((s) => s.id === 'cream_odd');
    const segB = design.borderSegments.find((s) => s.id === 'cream_even');
    if (segA && segB) {
      const isSingle = segA.color.toUpperCase() === segB.color.toUpperCase();
      const infoA = classifyMaterialColor(segA.color);
      const infoB = classifyMaterialColor(segB.color);

      if (isSingle) {
        items.push({
          id: 'mat-border-cream-single',
          category: 'cream_glue',
          itemName: `仿真奶油膠＋擠花嘴（${infoA.name}）`,
          quantityHint: '單色擠花 1 支（50ml）',
          suggestedHex: segA.color,
          suggestedColorName: infoA.name,
        });
      } else {
        items.push({
          id: 'mat-border-cream-dual-a',
          category: 'cream_glue',
          itemName: `奶油膠 A 色（${infoA.name}）`,
          quantityHint: '雙色交錯擠花 1 支',
          suggestedHex: segA.color,
          suggestedColorName: infoA.name,
        });
        items.push({
          id: 'mat-border-cream-dual-b',
          category: 'cream_glue',
          itemName: `奶油膠 B 色（${infoB.name}）`,
          quantityHint: '雙色交錯擠花 1 支＋花嘴',
          suggestedHex: segB.color,
          suggestedColorName: infoB.name,
        });
      }
    }
  } else if (design.templateId === 'korean_guka') {
    const base = design.borderSegments.find((s) => s.id === 'rhinestone_base');
    const gems = design.borderSegments.find((s) => s.id === 'rhinestone_gems');
    const baseInfo = base ? classifyMaterialColor(base.color) : null;
    const gemInfo = gems ? classifyMaterialColor(gems.color) : null;
    const colorPair = [baseInfo?.name, gemInfo?.name]
      .filter((n): n is string => Boolean(n))
      .filter((v, idx, arr) => arr.indexOf(v) === idx)
      .join('／');

    items.push({
      id: 'mat-border-rhinestone',
      category: 'rhinestone_strip',
      itemName: `細鑽／亮片邊框貼條（${colorPair || '銀鑽'}）`,
      quantityHint: '1 條（四周細框飾邊）',
      suggestedHex: base?.color ?? gems?.color ?? '#E5E7EB',
      suggestedColorName: colorPair || '銀鑽',
    });
  }

  // 2. 彙總畫板上實際擺放的所有表層裝飾配件（含混搭配件與自定義上傳配件）
  const grouped = new Map<AccessoryTypeId, { count: number; hexes: string[]; customLabels: string[] }>();
  for (const decor of design.decorItems) {
    const entry = grouped.get(decor.typeId);
    if (entry) {
      entry.count += 1;
      if (decor.typeId !== 'custom_image' || decor.tintEnabled) {
        entry.hexes.push(decor.color);
        if (decor.accentColor && ACCESSORY_REGISTRY[decor.typeId].dualColor) {
          entry.hexes.push(decor.accentColor);
        }
      }
      if (decor.typeId === 'custom_image') {
        const cleanName = decor.label.replace(/\s+#\d+$/, '');
        if (!entry.customLabels.includes(cleanName)) {
          entry.customLabels.push(cleanName);
        }
      }
    } else {
      const cleanName = decor.label.replace(/\s+#\d+$/, '');
      grouped.set(decor.typeId, {
        count: 1,
        hexes:
          decor.typeId !== 'custom_image' || decor.tintEnabled
            ? [
                decor.color,
                ...(decor.accentColor && ACCESSORY_REGISTRY[decor.typeId].dualColor
                  ? [decor.accentColor]
                  : []),
              ]
            : [],
        customLabels: decor.typeId === 'custom_image' ? [cleanName] : [],
      });
    }
  }

  for (const [typeId, group] of grouped.entries()) {
    const def = ACCESSORY_REGISTRY[typeId];
    if (typeId === 'custom_image') {
      const names = group.customLabels.slice(0, 2).join('、') + (group.customLabels.length > 2 ? '等' : '');
      const { primaryHex, colorText } = summarizeColorNames(group.hexes);
      items.push({
        id: 'mat-decor-custom_image',
        category: def.materialCategory,
        itemName: names
          ? `自定義配件：${names}${colorText ? `（偏色：${colorText}）` : ''}`
          : '自定義配件',
        quantityHint: `共 ${group.count} 件`,
        suggestedHex: primaryHex ?? '#E4E4E7',
        suggestedColorName: colorText || '原色',
      });
      continue;
    }

    const { primaryHex, colorText } = summarizeColorNames(group.hexes);
    items.push({
      id: `mat-decor-${typeId}`,
      category: def.materialCategory,
      itemName: `${def.name}（${colorText}）`,
      quantityHint: `共 ${group.count} 件`,
      suggestedHex: primaryHex,
      suggestedColorName: colorText,
    });
  }

  // 3. 若有套用內建或自定義全版透明片，一併列為施工材料備註
  if (customOverlay) {
    const tintInfo = customOverlay.tintColor
      ? classifyMaterialColor(customOverlay.tintColor)
      : null;
    const baseLabel = customOverlay.presetId
      ? `卡套透明片：${customOverlay.fileName}`
      : '自定義全版透明片';
    items.push({
      id: 'mat-custom-overlay',
      category: 'deco_stickers',
      itemName: tintInfo
        ? `${baseLabel}（偏色：${tintInfo.name}）`
        : `${baseLabel}（原色）`,
      quantityHint: `1 張（透明度 ${Math.round(customOverlay.opacity * 100)}%）`,
      suggestedHex: customOverlay.tintColor ?? '#E4E4E7',
      suggestedColorName: tintInfo ? tintInfo.name : '透明原色',
    });
  }

  return items;
}

/** 收集畫板上除了主要 OKLCH 3 色外，使用者實際有用到的額外自訂色碼（去重，最多 4 色） */
export function collectExtraBoardHexes(
  design: CardDesignState,
  paletteHexes: string[],
  maxCount = 4
): string[] {
  const paletteSet = new Set(paletteHexes.map((h) => h.toUpperCase()));
  const extras: string[] = [];

  const maybeAdd = (hex: string) => {
    const upper = hex.toUpperCase();
    if (!paletteSet.has(upper) && !extras.includes(upper)) {
      extras.push(upper);
    }
  };

  for (const seg of design.borderSegments) maybeAdd(seg.color);
  for (const item of design.decorItems) {
    if (item.typeId === 'custom_image' && !item.tintEnabled) continue;
    maybeAdd(item.color);
    if (item.accentColor && ACCESSORY_REGISTRY[item.typeId].dualColor) {
      maybeAdd(item.accentColor);
    }
  }

  return extras.slice(0, maxCount);
}
