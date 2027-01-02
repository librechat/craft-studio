import { ACCESSORY_REGISTRY } from '@/data/accessories';
import {
  DEFAULT_LOCALE,
  formatMessage,
  getLocalizedAccessory,
  getLocalizedOverlayPreset,
  getLocalizedRibbonPattern,
  getMessages,
  type Locale,
} from '@/i18n';
import { resolveCarrierGeometry } from '@/lib/carrierGeometry';
import { classifyMaterialColor } from '@/lib/colorEngine';
import {
  computeDecorCurveLength,
  isPathBrushType,
} from '@/lib/pathBrushRenderer';
import {
  normalizeRibbonBorderConfig,
  normalizeRibbonPattern,
} from '@/lib/ribbonPatterns';
import type { ResolvedMaterialItem } from '@/types/affiliate';
import type {
  AccessoryTypeId,
  CardDesignState,
  CustomOverlayState,
  RibbonPatternId,
} from '@/types/canvas';

function formatRibbonPatternSuffix(
  pattern: RibbonPatternId | undefined,
  locale: Locale
): string {
  const norm = normalizeRibbonPattern(pattern);
  if (norm === 'solid') return '';
  const patName = getLocalizedRibbonPattern(norm, locale).name;
  return locale === 'en' || locale === 'ko' ? `${patName} ` : `${patName}・`;
}

/** 收集一組色碼對應之去重手作材料多語色名 */
function summarizeColorNames(
  hexList: string[],
  locale: Locale
): {
  primaryHex: string | undefined;
  colorText: string;
} {
  const m = getMessages(locale).materials;
  const uniqueHexes: string[] = [];
  const uniqueNames: string[] = [];

  for (const hex of hexList) {
    const upper = hex.toUpperCase();
    if (!uniqueHexes.includes(upper)) {
      uniqueHexes.push(upper);
      const classified = classifyMaterialColor(upper, locale);
      if (!uniqueNames.includes(classified.name)) {
        uniqueNames.push(classified.name);
      }
    }
  }

  return {
    primaryHex: uniqueHexes[0],
    colorText:
      uniqueNames.slice(0, 2).join(m.colorJoiner) +
      (uniqueNames.length > 2 ? m.colorListEtc : ''),
  };
}

/**
 * 依目前畫板實際的套版、邊框分區顏色與表層配件數量／顏色，
 * 動態產出精簡手作材料清單（支援 4 語系，供 M4 施工圖與 M11/M12 採購賣場對應）。
 */
export function resolveMaterialSummary(
  design: CardDesignState,
  customOverlay?: CustomOverlayState | null,
  locale: Locale = DEFAULT_LOCALE
): ResolvedMaterialItem[] {
  const carrier = resolveCarrierGeometry(design.carrierId);
  const m = getMessages(locale).materials;
  const outerMm = `${carrier.physicalOuterMm.width}×${carrier.physicalOuterMm.height}mm`;

  const items: ResolvedMaterialItem[] = [
    {
      id: 'mat-b8-toploader',
      category: 'b8_toploader',
      itemName: formatMessage(m.baseCarrierName, { code: carrier.code }),
      quantityHint: formatMessage(m.baseCarrierQty, { outerMm }),
      suggestedHex: '#E4E4E7',
      suggestedColorName: m.baseCarrierColor,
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
      const info = classifyMaterialColor(laceSkirt.color, locale);
      items.push({
        id: 'mat-border-ribbon-lace-skirt',
        category: 'ribbon_lace',
        itemName: formatMessage(m.outerLaceName, { color: info.name }),
        quantityHint: m.outerLaceQty,
        suggestedHex: laceSkirt.color,
        suggestedColorName: info.name,
      });
    }
    if (outer) {
      const info = classifyMaterialColor(outer.color, locale);
      const patPrefix = formatRibbonPatternSuffix(outer.pattern, locale);
      if (cfg.ribbonLayers === 'fabric') {
        items.push({
          id: 'mat-border-ribbon-outer',
          category: 'ribbon_lace',
          itemName: formatMessage(m.fabricBorderName, {
            pattern: patPrefix,
            color: info.name,
          }),
          quantityHint: m.fabricBorderQty,
          suggestedHex: outer.color,
          suggestedColorName: info.name,
        });
      } else {
        items.push({
          id: 'mat-border-ribbon-outer',
          category: 'ribbon_lace',
          itemName: formatMessage(m.ribbonOuterName, {
            prefix:
              cfg.ribbonLayers === 2
                ? m.ribbonOuterDualPrefix
                : m.ribbonOuterSinglePrefix,
            pattern: patPrefix,
            color: info.name,
          }),
          quantityHint: m.ribbonOuterQty,
          suggestedHex: outer.color,
          suggestedColorName: info.name,
        });
      }
    }
    if (cfg.ribbonLayers === 2 && mid) {
      const info = classifyMaterialColor(mid.color, locale);
      const patPrefix = formatRibbonPatternSuffix(mid.pattern, locale);
      items.push({
        id: 'mat-border-ribbon-mid',
        category: 'ribbon_lace',
        itemName: formatMessage(m.ribbonMidName, {
          pattern: patPrefix,
          color: info.name,
        }),
        quantityHint: m.ribbonMidQty,
        suggestedHex: mid.color,
        suggestedColorName: info.name,
      });
    }
    if (cfg.innerTrim !== 'none' && inner) {
      const info = classifyMaterialColor(inner.color, locale);
      const isLaceTrim = cfg.innerTrim === 'lace';
      const patPrefix = isLaceTrim ? '' : formatRibbonPatternSuffix(inner.pattern, locale);
      items.push({
        id: 'mat-border-ribbon-inner',
        category: 'ribbon_lace',
        itemName: isLaceTrim
          ? formatMessage(m.innerLaceName, { color: info.name })
          : formatMessage(m.innerSatinName, {
              pattern: patPrefix,
              color: info.name,
            }),
        quantityHint: isLaceTrim ? m.innerLaceQty : m.innerSatinQty,
        suggestedHex: inner.color,
        suggestedColorName: info.name,
      });
    }
  } else if (design.templateId === 'cream_glue') {
    const segA = design.borderSegments.find((s) => s.id === 'cream_odd');
    const segB = design.borderSegments.find((s) => s.id === 'cream_even');
    if (segA && segB) {
      const isSingle = segA.color.toUpperCase() === segB.color.toUpperCase();
      const infoA = classifyMaterialColor(segA.color, locale);
      const infoB = classifyMaterialColor(segB.color, locale);

      if (isSingle) {
        items.push({
          id: 'mat-border-cream-single',
          category: 'cream_glue',
          itemName: formatMessage(m.creamSingleName, { colorA: infoA.name }),
          quantityHint: m.creamSingleQty,
          suggestedHex: segA.color,
          suggestedColorName: infoA.name,
        });
      } else {
        items.push({
          id: 'mat-border-cream-dual-a',
          category: 'cream_glue',
          itemName: `${formatMessage(m.creamSingleName, { colorA: infoA.name })} (A)`,
          quantityHint: m.creamDualQty,
          suggestedHex: segA.color,
          suggestedColorName: infoA.name,
        });
        items.push({
          id: 'mat-border-cream-dual-b',
          category: 'cream_glue',
          itemName: `${formatMessage(m.creamSingleName, { colorA: infoB.name })} (B)`,
          quantityHint: m.creamDualQty,
          suggestedHex: segB.color,
          suggestedColorName: infoB.name,
        });
      }
    }
  } else if (design.templateId === 'korean_guka') {
    const base = design.borderSegments.find((s) => s.id === 'rhinestone_base');
    const gems = design.borderSegments.find((s) => s.id === 'rhinestone_gems');
    const baseInfo = base ? classifyMaterialColor(base.color, locale) : null;
    const gemInfo = gems ? classifyMaterialColor(gems.color, locale) : null;
    const colorPair = [baseInfo?.name, gemInfo?.name]
      .filter((n): n is string => Boolean(n))
      .filter((v, idx, arr) => arr.indexOf(v) === idx)
      .join(m.colorJoiner);

    items.push({
      id: 'mat-border-rhinestone',
      category: 'rhinestone_strip',
      itemName: formatMessage(m.koreanBaseName, {
        color: colorPair || m.baseCarrierColor,
      }),
      quantityHint: m.koreanBaseQty,
      suggestedHex: base?.color ?? gems?.color ?? '#E5E7EB',
      suggestedColorName: colorPair || m.baseCarrierColor,
    });
  }

  // 2. 彙總畫板上實際擺放的所有表層裝飾配件（含混搭配件、兩點拉弧路徑與自定義上傳配件）
  const grouped = new Map<
    AccessoryTypeId,
    { count: number; totalCurvePx: number; hexes: string[]; customLabels: string[] }
  >();
  for (const decor of design.decorItems) {
    const decorDef = ACCESSORY_REGISTRY[decor.typeId];
    if (!decorDef) continue;
    const curvePx = isPathBrushType(decor.typeId) ? computeDecorCurveLength(decor) : 0;
    const entry = grouped.get(decor.typeId);
    if (entry) {
      entry.count += 1;
      entry.totalCurvePx += curvePx;
      if (decor.typeId !== 'custom_image' || decor.tintEnabled) {
        entry.hexes.push(decor.color);
        if (decor.accentColor && decorDef.dualColor) {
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
        totalCurvePx: curvePx,
        hexes:
          decor.typeId !== 'custom_image' || decor.tintEnabled
            ? [
                decor.color,
                ...(decor.accentColor && decorDef.dualColor
                  ? [decor.accentColor]
                  : []),
              ]
            : [],
        customLabels: decor.typeId === 'custom_image' ? [cleanName] : [],
      });
    }
  }

  const cmPerViewBoxPx = carrier.physicalOuterMm.width / carrier.viewBoxWidth / 10;

  for (const [typeId, group] of grouped.entries()) {
    const def = ACCESSORY_REGISTRY[typeId];
    if (!def) continue;
    if (typeId === 'custom_image') {
      const names =
        group.customLabels.slice(0, 2).join(', ') +
        (group.customLabels.length > 2 ? m.colorListEtc : '');
      const { primaryHex, colorText } = summarizeColorNames(group.hexes, locale);
      const tintTag = colorText
        ? ` · ${formatMessage(m.overlayColorTinted, { color: colorText })}`
        : '';
      items.push({
        id: 'mat-decor-custom_image',
        category: def.materialCategory,
        itemName:
          formatMessage(m.customDecorName, {
            name: names || getLocalizedAccessory('custom_image', locale).name,
          }) + tintTag,
        quantityHint: formatMessage(m.customDecorQty, { count: group.count }),
        suggestedHex: primaryHex ?? '#E4E4E7',
        suggestedColorName: colorText || m.customDecorColor,
      });
      continue;
    }

    const { primaryHex, colorText } = summarizeColorNames(group.hexes, locale);
    const localizedAcc = getLocalizedAccessory(typeId, locale);
    // 路徑筆刷依實際弧長換算公分（含 +20% 手作收邊餘量，最少 5cm）供精準採買
    const estimatedCm =
      isPathBrushType(typeId) && group.totalCurvePx > 0
        ? Math.max(5, Math.ceil(group.totalCurvePx * cmPerViewBoxPx * 1.2))
        : 0;
    const quantityHint =
      estimatedCm > 0
        ? formatMessage(m.pathBrushQty, {
            count: group.count,
            cm: estimatedCm,
          })
        : formatMessage(m.decorItemQty, { count: group.count });

    items.push({
      id: `mat-decor-${typeId}`,
      category: def.materialCategory,
      itemName:
        locale === 'en'
          ? `${localizedAcc.name} (${colorText})`
          : `${localizedAcc.name}（${colorText}）`,
      quantityHint,
      suggestedHex: primaryHex,
      suggestedColorName: colorText,
    });
  }

  // 3. 若有套用內建或自定義全版透明片，一併列為施工材料備註
  if (customOverlay) {
    const tintInfo = customOverlay.tintColor
      ? classifyMaterialColor(customOverlay.tintColor, locale)
      : null;
    const overlayDisplayName = customOverlay.presetId
      ? getLocalizedOverlayPreset(customOverlay.presetId, locale).name
      : locale === 'zh-TW'
        ? '自定義全版透明片'
        : customOverlay.fileName;
    const colorLabel = tintInfo
      ? formatMessage(m.overlayColorTinted, { color: tintInfo.name })
      : m.overlayColorOriginal;
    items.push({
      id: 'mat-custom-overlay',
      category: 'deco_stickers',
      itemName: customOverlay.presetId
        ? formatMessage(m.overlayName, { name: overlayDisplayName })
        : locale === 'zh-TW'
          ? `${overlayDisplayName}（${colorLabel}）`
          : formatMessage(m.overlayName, { name: `${overlayDisplayName} (${colorLabel})` }),
      quantityHint: customOverlay.presetId
        ? m.overlayBuiltinQty
        : formatMessage(m.overlayCustomQty, {
            pct: Math.round(customOverlay.opacity * 100),
          }),
      suggestedHex: customOverlay.tintColor ?? '#E4E4E7',
      suggestedColorName: colorLabel,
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
    if (item.accentColor && ACCESSORY_REGISTRY[item.typeId]?.dualColor) {
      maybeAdd(item.accentColor);
    }
  }

  return extras.slice(0, maxCount);
}

/**
 * 統計畫板表層配件中高頻使用的前 N 個色票（預設 5 色），
 * 依配件實際出現次數由高到低排序；若配件使用色數不足 N 色，再以底層邊框使用色補足（絕不憑空捏造未出現顏色）。
 */
export function collectTopDesignSwatches(
  design: CardDesignState,
  maxCount = 5
): Array<{ hex: string; count: number }> {
  const decorCounts = new Map<string, number>();

  const bump = (map: Map<string, number>, rawHex: string | undefined) => {
    if (!rawHex) return;
    const upper = rawHex.trim().toUpperCase();
    if (!/^#[0-9A-F]{6}$/.test(upper)) return;
    map.set(upper, (map.get(upper) ?? 0) + 1);
  };

  for (const item of design.decorItems) {
    if (item.typeId === 'custom_image' && !item.tintEnabled) continue;
    bump(decorCounts, item.color);
    if (item.accentColor && ACCESSORY_REGISTRY[item.typeId]?.dualColor) {
      bump(decorCounts, item.accentColor);
    }
  }

  const ranked = Array.from(decorCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([hex, count]) => ({ hex, count }));

  if (ranked.length >= maxCount) {
    return ranked.slice(0, maxCount);
  }

  const seen = new Set(ranked.map((r) => r.hex));
  const borderCounts = new Map<string, number>();
  for (const seg of design.borderSegments) {
    const upper = seg.color.trim().toUpperCase();
    if (!seen.has(upper)) {
      bump(borderCounts, upper);
    }
  }

  const borderFallback = Array.from(borderCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([hex, count]) => ({ hex, count }));

  return [...ranked, ...borderFallback].slice(0, maxCount);
}
