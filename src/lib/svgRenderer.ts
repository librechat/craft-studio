import { ACCESSORY_REGISTRY } from '@/data/accessories';
import {
  DEFAULT_CARRIER_GEOMETRY,
  getCarrierViewBox,
  resolveCarrierGeometry,
} from '@/lib/carrierGeometry';
import {
  renderTemplateBorderSegments,
  type RenderedBorderSegment,
} from '@/lib/borderRenderers';
import { hoistSvgDefs } from '@/lib/ribbonPatterns';
import type {
  CardDesignState,
  CarrierGeometry,
  DecorItemInstance,
} from '@/types/canvas';

export interface RenderedDecorItem {
  item: DecorItemInstance;
  hitRadius: number;
  transform: string;
  decorMarkup: string;
  shadowMarkup: string;
}

export interface TwoLayerRenderModel {
  borders: RenderedBorderSegment[];
  items: RenderedDecorItem[];
}

export interface TwoLayerSvgStrings {
  /** 主體裝飾層 SVG（具體 Hex 色碼，無 foreignObject，含出血邊避免突出配件被裁切） */
  decorSvg: string;
  /** 光影立體層 SVG（搭配 mix-blend-mode: multiply / Canvas multiply 合成） */
  shadowSvg: string;
  /** 四周外擴出血量（B8 座標單位，供 M4 Canvas 精準對齊貼合用） */
  bleed: number;
  width: number;
  height: number;
}

/** 預設出血邊（90px）：確保位於卡緣且放大至 300% 的表層配件於 PNG 匯出時不被裁切 */
export const DEFAULT_EXPORT_BLEED = DEFAULT_CARRIER_GEOMETRY.exportBleed;

/** 計算單一配件的標準 SVG transform 字串 */
export function buildDecorTransform(item: DecorItemInstance): string {
  return `translate(${item.x.toFixed(1)} ${item.y.toFixed(1)}) rotate(${item.rotation.toFixed(1)}) scale(${item.scale.toFixed(2)})`;
}

/**
 * 產生兩層式向量渲染模型（供 React 互動預覽與純 SVG 字串輸出共用單一資料來源）
 */
export function buildTwoLayerRenderModel(
  design: CardDesignState,
  carrierOverride?: CarrierGeometry
): TwoLayerRenderModel {
  const carrier = carrierOverride ?? resolveCarrierGeometry(design.carrierId);
  const borders = renderTemplateBorderSegments(
    design.templateId,
    design.borderSegments,
    design.ribbonBorderConfig,
    carrier
  );
  const items: RenderedDecorItem[] = design.decorItems.map((item) => {
    const def = ACCESSORY_REGISTRY[item.typeId];
    return {
      item,
      hitRadius: def.hitRadius,
      transform: buildDecorTransform(item),
      decorMarkup: def.renderDecor(item),
      shadowMarkup: def.renderShadow(item),
    };
  });

  return { borders, items };
}

/**
 * 序列化為兩張完整獨立的純淨 SVG 字串（decorSvg + shadowSvg），
 * 預設四周各外擴出血邊（bleed），確保超出載體卡框外緣的立體配件匯出 PNG 時完整保留。
 */
export function buildTwoLayerSvgStrings(
  design: CardDesignState,
  bleed?: number,
  carrierOverride?: CarrierGeometry
): TwoLayerSvgStrings {
  const carrier = carrierOverride ?? resolveCarrierGeometry(design.carrierId);
  const { borders, items } = buildTwoLayerRenderModel(design, carrier);
  const safeBleed = Math.max(0, Math.round(bleed ?? carrier.exportBleed));
  const width = carrier.viewBoxWidth + safeBleed * 2;
  const height = carrier.viewBoxHeight + safeBleed * 2;
  const viewBox =
    safeBleed === 0
      ? getCarrierViewBox(carrier)
      : `${-safeBleed} ${-safeBleed} ${width} ${height}`;

  const rawDecorBody = [
    ...borders.map(
      (seg) => `<g data-border-segment="${seg.id}">${seg.decorMarkup}</g>`
    ),
    ...items.map(
      (entry) =>
        `<g data-decor-item="${entry.item.instanceId}" transform="${entry.transform}">${entry.decorMarkup}</g>`
    ),
  ].join('\n');

  // 將所有緞帶花色 <defs> 提升合併至單一根層 <defs>，確保 iOS Safari / LINE WebView Canvas 100% 正常渲染
  const { defsBlock, body: decorBody } = hoistSvgDefs(rawDecorBody);

  const shadowBody = [
    ...borders.map(
      (seg) => `<g data-border-shadow="${seg.id}">${seg.shadowMarkup}</g>`
    ),
    ...items.map(
      (entry) =>
        `<g data-decor-shadow="${entry.item.instanceId}" transform="${entry.transform}">${entry.shadowMarkup}</g>`
    ),
  ].join('\n');

  const svgOpen = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" width="${width}" height="${height}">`;

  return {
    decorSvg: defsBlock
      ? `${svgOpen}\n${defsBlock}\n${decorBody}\n</svg>`
      : `${svgOpen}\n${decorBody}\n</svg>`,
    shadowSvg: `${svgOpen}\n${shadowBody}\n</svg>`,
    bleed: safeBleed,
    width,
    height,
  };
}
