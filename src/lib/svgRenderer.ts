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
import { isPathBrushType } from '@/lib/pathBrushRenderer';
import { hoistSvgDefs } from '@/lib/ribbonPatterns';
import type {
  CardDesignState,
  CarrierGeometry,
  CustomTextureRenderContext,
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
  /** 主體裝飾層完整 SVG（邊框＋配件，具體 Hex 色碼，無 foreignObject，含出血邊） */
  decorSvg: string;
  /** 光影立體層完整 SVG（邊框投影＋配件投影，相容既有呼叫端） */
  shadowSvg: string;
  /** 獨立底層邊框主體 SVG（繪於 borderShadowSvg 之上，確保 100% 精準顯色零灰霧） */
  borderDecorSvg: string;
  /** 獨立底層邊框投影 SVG（以 multiply 繪於 borderDecorSvg 下方） */
  borderShadowSvg: string;
  /** 獨立表層配件主體 SVG（繪於 itemShadowSvg 之上，確保 100% 精準顯色零灰霧） */
  itemDecorSvg: string;
  /** 獨立表層配件投影 SVG（以 multiply 繪於 borderDecorSvg 之上、itemDecorSvg 之下） */
  itemShadowSvg: string;
  /** 四周外擴出血量（B8 座標單位，供 M4 Canvas 精準對齊貼合用） */
  bleed: number;
  width: number;
  height: number;
}

/** 預設出血邊（90px）：確保位於卡緣且放大至 300% 的表層配件於 PNG 匯出時不被裁切 */
export const DEFAULT_EXPORT_BLEED = DEFAULT_CARRIER_GEOMETRY.exportBleed;

/** 計算單一配件的標準 SVG transform 字串（路徑筆刷僅平移中心，粗細與朝向由路徑引擎直接控制） */
export function buildDecorTransform(item: DecorItemInstance): string {
  if (isPathBrushType(item.typeId)) {
    return `translate(${item.x.toFixed(1)} ${item.y.toFixed(1)})`;
  }
  const def = ACCESSORY_REGISTRY[item.typeId];
  const flipX = Boolean(item.flipX) && !def?.disableFlip;
  const scaleExpr = flipX
    ? `scale(${(-item.scale).toFixed(2)} ${item.scale.toFixed(2)})`
    : `scale(${item.scale.toFixed(2)})`;
  return `translate(${item.x.toFixed(1)} ${item.y.toFixed(1)}) rotate(${item.rotation.toFixed(1)}) ${scaleExpr}`;
}

/**
 * 產生兩層式向量渲染模型（供 React 互動預覽與純 SVG 字串輸出共用單一資料來源）
 */
export function buildTwoLayerRenderModel(
  design: CardDesignState,
  carrierOverride?: CarrierGeometry,
  options?: { customTexture?: CustomTextureRenderContext | null }
): TwoLayerRenderModel {
  const carrier = carrierOverride ?? resolveCarrierGeometry(design.carrierId);
  const borders = renderTemplateBorderSegments(
    design.templateId,
    design.borderSegments,
    design.ribbonBorderConfig,
    carrier,
    options
  );
  const items: RenderedDecorItem[] = design.decorItems.flatMap((item) => {
    const def = ACCESSORY_REGISTRY[item.typeId];
    if (!def) return [];
    return [
      {
        item,
        hitRadius: def.hitRadius,
        transform: buildDecorTransform(item),
        decorMarkup: def.renderDecor(item, options),
        shadowMarkup: def.renderShadow(item),
      },
    ];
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
  carrierOverride?: CarrierGeometry,
  options?: { customTexture?: CustomTextureRenderContext | null }
): TwoLayerSvgStrings {
  const carrier = carrierOverride ?? resolveCarrierGeometry(design.carrierId);
  const { borders, items } = buildTwoLayerRenderModel(design, carrier, options);
  const safeBleed = Math.max(0, Math.round(bleed ?? carrier.exportBleed));
  const width = carrier.viewBoxWidth + safeBleed * 2;
  const height = carrier.viewBoxHeight + safeBleed * 2;
  const viewBox =
    safeBleed === 0
      ? getCarrierViewBox(carrier)
      : `${-safeBleed} ${-safeBleed} ${width} ${height}`;

  const rawBorderDecorBody = borders
    .map((seg) => `<g data-border-segment="${seg.id}">${seg.decorMarkup}</g>`)
    .join('\n');
  const rawItemDecorBody = items
    .map(
      (entry) =>
        `<g data-decor-item="${entry.item.instanceId}" transform="${entry.transform}">${entry.decorMarkup}</g>`
    )
    .join('\n');

  const rawDecorBody = [rawBorderDecorBody, rawItemDecorBody]
    .filter(Boolean)
    .join('\n');

  // 將所有緞帶花色 <defs> 提升合併至單一根層 <defs>，確保 iOS Safari / LINE WebView Canvas 100% 正常渲染
  const hoistedAll = hoistSvgDefs(rawDecorBody);
  const hoistedBorders = hoistSvgDefs(rawBorderDecorBody);
  const hoistedItems = hoistSvgDefs(rawItemDecorBody);

  const borderShadowBody = borders
    .map((seg) => `<g data-border-shadow="${seg.id}">${seg.shadowMarkup}</g>`)
    .join('\n');
  const itemShadowBody = items
    .map(
      (entry) =>
        `<g data-decor-shadow="${entry.item.instanceId}" transform="${entry.transform}">${entry.shadowMarkup}</g>`
    )
    .join('\n');
  const shadowBody = [borderShadowBody, itemShadowBody].filter(Boolean).join('\n');

  const svgOpen = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" width="${width}" height="${height}">`;
  const wrapSvg = (defsBlock: string, body: string) =>
    defsBlock
      ? `${svgOpen}\n${defsBlock}\n${body}\n</svg>`
      : `${svgOpen}\n${body}\n</svg>`;

  return {
    decorSvg: wrapSvg(hoistedAll.defsBlock, hoistedAll.body),
    shadowSvg: `${svgOpen}\n${shadowBody}\n</svg>`,
    borderDecorSvg: wrapSvg(hoistedBorders.defsBlock, hoistedBorders.body),
    borderShadowSvg: `${svgOpen}\n${borderShadowBody}\n</svg>`,
    itemDecorSvg: wrapSvg(hoistedItems.defsBlock, hoistedItems.body),
    itemShadowSvg: `${svgOpen}\n${itemShadowBody}\n</svg>`,
    bleed: safeBleed,
    width,
    height,
  };
}

export type CanvasDecorChunk =
  | { kind: 'svg'; svg: string }
  | { kind: 'custom_image'; item: DecorItemInstance };

/**
 * 依 design.decorItems 統一陣列順序切分「純向量 SVG 區塊」與「自定義圖片節點」，
 * 供 Native Canvas 2D 匯出（exportCard / stencilExport）以 100% 統一圖層 Z-Index 交錯繪製，
 * 且不在 SVG 字串中嵌入 blob: URL，確保 iOS Safari / LINE WebView 穩定匯出。
 */
export function buildOrderedCanvasItemChunks(
  design: CardDesignState,
  bleed?: number,
  carrierOverride?: CarrierGeometry,
  options?: { customTexture?: CustomTextureRenderContext | null }
): CanvasDecorChunk[] {
  const carrier = carrierOverride ?? resolveCarrierGeometry(design.carrierId);
  const { items } = buildTwoLayerRenderModel(design, carrier, options);
  const safeBleed = Math.max(0, Math.round(bleed ?? carrier.exportBleed));
  const width = carrier.viewBoxWidth + safeBleed * 2;
  const height = carrier.viewBoxHeight + safeBleed * 2;
  const viewBox =
    safeBleed === 0
      ? getCarrierViewBox(carrier)
      : `${-safeBleed} ${-safeBleed} ${width} ${height}`;
  const svgOpen = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" width="${width}" height="${height}">`;

  const chunks: CanvasDecorChunk[] = [];
  let svgBuffer: string[] = [];

  const flush = () => {
    if (svgBuffer.length === 0) return;
    const rawBody = svgBuffer.join('\n');
    const hoisted = hoistSvgDefs(rawBody);
    const svg = hoisted.defsBlock
      ? `${svgOpen}\n${hoisted.defsBlock}\n${hoisted.body}\n</svg>`
      : `${svgOpen}\n${hoisted.body}\n</svg>`;
    chunks.push({ kind: 'svg', svg });
    svgBuffer = [];
  };

  for (const entry of items) {
    if (entry.item.typeId === 'custom_image') {
      flush();
      chunks.push({ kind: 'custom_image', item: entry.item });
    } else {
      svgBuffer.push(
        `<g data-decor-item="${entry.item.instanceId}" transform="${entry.transform}">${entry.decorMarkup}</g>`
      );
    }
  }
  flush();

  return chunks;
}
