/**
 * 瀏覽器原生 EyeDropper 吸色管輔助模組（Chrome / Edge 安全網域原生支援，Safari / Firefox / 行動端安全降級）。
 */

interface NativeEyeDropperResult {
  sRGBHex?: string;
}

interface NativeEyeDropper {
  open: () => Promise<NativeEyeDropperResult>;
}

interface WindowWithEyeDropper extends Window {
  EyeDropper?: new () => NativeEyeDropper;
}

/** 檢查當前瀏覽器是否支援原生 EyeDropper API（須於事件處理器內呼叫以避免 SSR 水合差異） */
export function supportsNativeEyeDropper(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof (window as WindowWithEyeDropper).EyeDropper === 'function'
  );
}

/**
 * 立即啟動原生放大鏡吸色管，回傳標準化 `#RRGGBB`；使用者按 Esc 取消或不支援時回傳 `null`。
 */
export async function pickScreenColorHex(): Promise<string | null> {
  if (!supportsNativeEyeDropper()) return null;
  try {
    const EyeDropperCtor = (window as WindowWithEyeDropper).EyeDropper;
    if (!EyeDropperCtor) return null;
    const result = await new EyeDropperCtor().open();
    const raw = result?.sRGBHex?.trim().toUpperCase();
    return raw && /^#[0-9A-F]{6}$/.test(raw) ? raw : null;
  } catch {
    return null;
  }
}
