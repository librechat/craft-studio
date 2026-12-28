/**
 * 向下相容匯出層：實際幾何規格與計算已抽離至通用載體登錄檔 `carrierGeometry.ts`。
 * 新程式碼請直接改由 `@/lib/carrierGeometry` 匯入並使用 `resolveCarrierGeometry(design.carrierId)`。
 */
import {
  CARRIER_REGISTRY,
  getCarrierInnerAspect,
  getCarrierViewBox,
} from '@/lib/carrierGeometry';

export {
  CARRIER_LIST,
  CARRIER_REGISTRY,
  clampOverlayZoom,
  clampPhotoZoom,
  computeCarrierA4DualLayout,
  computeObjectCoverCrop,
  computeOverlayLayout,
  computePhotoCoverLayout,
  DEFAULT_CARRIER_GEOMETRY,
  DEFAULT_CARRIER_ID,
  DEFAULT_OVERLAY_TRANSFORM,
  DEFAULT_PHOTO_TRANSFORM,
  getCarrierInnerAspect,
  getCarrierInnerSlotPercents,
  getCarrierSafeZoneRatio,
  getCarrierViewBox,
  resolveCarrierGeometry,
  type CarrierA4DualLayout,
  type CropRect,
  type OverlaySlotLayout,
  type PhotoCoverLayout,
} from '@/lib/carrierGeometry';

export const B8_GEOMETRY = CARRIER_REGISTRY.b8_toploader;
export const B8_VIEWBOX = getCarrierViewBox(B8_GEOMETRY);
export const B8_INNER_ASPECT = getCarrierInnerAspect(B8_GEOMETRY);
