'use client';

import { Palette } from 'lucide-react';
import { getLocalizedCommonSwatch } from '@/i18n';
import { useI18n } from '@/i18n/I18nProvider';
import { DEFAULT_METALLIC_QUICK_HEXES } from '@/lib/quickSwatches';
import type { DecorColorChannel } from '@/types/canvas';

interface MobileQuickSwatchBarProps {
  targetLabel: string;
  activeColorHex: string | null;
  dualColor?: {
    primaryLabel: string;
    accentLabel: string;
    primaryHex: string;
    accentHex: string;
    activeChannel: DecorColorChannel;
  };
  recipeColors: string[];
  extraColors: string[];
  onChangeColorChannel: (channel: DecorColorChannel) => void;
  onPaintColor: (hex: string) => void;
  onOpenFullPalette: () => void;
}

const METALLIC_SET: ReadonlySet<string> = new Set(DEFAULT_METALLIC_QUICK_HEXES);

/**
 * 手機／窄版專屬「情境快選色條」：
 * 當畫布有選取中的配件／邊框／透明片且目前停留在非調色盤分頁時出現，
 * 提供「3 個應援配方色 ＋ 預設金／銀／玫金金屬色與最近使用色（上限 5 色，超過後優先汰換低頻金屬色）」。
 */
export function MobileQuickSwatchBar({
  targetLabel,
  activeColorHex,
  dualColor,
  recipeColors,
  extraColors,
  onChangeColorChannel,
  onPaintColor,
  onOpenFullPalette,
}: MobileQuickSwatchBarProps) {
  const { locale, messages, format } = useI18n();

  return (
    <div
      role="region"
      aria-label={messages.mobile.quickSwatchAria}
      data-quick-swatch-bar="true"
      className="flex shrink-0 items-center justify-between gap-2 border-b border-[#f0e4e0] bg-rose-50/55 px-2.5 py-1.5 lg:hidden"
    >
      {/* 左側：雙色物件提供主／輔通道切換；單色物件顯示簡潔目標名稱 */}
      {dualColor ? (
        <div
          role="group"
          aria-label={messages.palette.dualChannelGroupAria}
          className="inline-flex shrink-0 items-center overflow-hidden rounded-full border border-rose-200/90 bg-white p-0.5 text-[10px] font-bold shadow-2xs"
        >
          <button
            type="button"
            onClick={() => onChangeColorChannel('primary')}
            aria-pressed={dualColor.activeChannel === 'primary'}
            className={`inline-flex cursor-pointer items-center gap-1 rounded-full px-1.5 py-0.5 transition ${
              dualColor.activeChannel === 'primary'
                ? 'bg-rose-500 text-white'
                : 'text-zinc-600 hover:text-zinc-900'
            }`}
          >
            <span
              className="h-2.5 w-2.5 shrink-0 rounded-full border border-black/20"
              style={{ backgroundColor: dualColor.primaryHex }}
            />
            <span className="max-w-[42px] truncate">{dualColor.primaryLabel}</span>
          </button>
          <button
            type="button"
            onClick={() => onChangeColorChannel('accent')}
            aria-pressed={dualColor.activeChannel === 'accent'}
            className={`inline-flex cursor-pointer items-center gap-1 rounded-full px-1.5 py-0.5 transition ${
              dualColor.activeChannel === 'accent'
                ? 'bg-rose-500 text-white'
                : 'text-zinc-600 hover:text-zinc-900'
            }`}
          >
            <span
              className="h-2.5 w-2.5 shrink-0 rounded-full border border-black/20"
              style={{ backgroundColor: dualColor.accentHex }}
            />
            <span className="max-w-[42px] truncate">{dualColor.accentLabel}</span>
          </button>
        </div>
      ) : (
        <div className="flex min-w-0 max-w-[104px] shrink-0 items-center gap-1.5">
          {activeColorHex && (
            <span
              aria-hidden="true"
              className="h-3.5 w-3.5 shrink-0 rounded-full border border-black/20 shadow-2xs"
              style={{ backgroundColor: activeColorHex }}
            />
          )}
          <span className="truncate text-[11px] font-bold text-zinc-700">
            {targetLabel}
          </span>
        </div>
      )}

      {/* 中間：3 個應援配方色 ｜ 金／銀／玫金金屬色與最近使用色（最多 5 色，超寬時往右自然橫滑，3 配方色永不被左裁切） */}
      <div className="flex min-w-0 flex-1 items-center justify-start gap-1.5 overflow-x-auto py-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <div className="flex shrink-0 items-center gap-1" data-quick-group="recipe">
          {recipeColors.map((hex) => (
            <button
              key={`recipe-${hex}`}
              type="button"
              onClick={() => onPaintColor(hex)}
              title={format(messages.palette.applyRecipeColorTitle, { hex })}
              aria-label={format(messages.palette.applyRecipeColorTitle, { hex })}
              className="h-5 w-5 shrink-0 cursor-pointer rounded-full border border-black/20 shadow-2xs transition hover:scale-110 active:scale-90"
              style={{ backgroundColor: hex }}
            />
          ))}
        </div>

        {extraColors.length > 0 && (
          <>
            <span aria-hidden="true" className="h-4 w-px shrink-0 bg-zinc-300/80" />
            <div className="flex shrink-0 items-center gap-1" data-quick-group="extra">
              {extraColors.map((hex) => {
                const isMetallic = METALLIC_SET.has(hex);
                const label = isMetallic
                  ? format(messages.palette.applyCommonAria, {
                      name: getLocalizedCommonSwatch(hex, locale).name,
                      hex,
                    })
                  : format(messages.mobile.quickSwatchRecentTitle, { hex });
                return (
                  <button
                    key={`extra-${hex}`}
                    type="button"
                    onClick={() => onPaintColor(hex)}
                    title={label}
                    aria-label={label}
                    className="h-5 w-5 shrink-0 cursor-pointer rounded-full border border-black/20 shadow-2xs transition hover:scale-110 active:scale-90"
                    style={{ backgroundColor: hex }}
                  />
                );
              })}
            </div>
          </>
        )}
      </div>

      {/* 右側：前往完整調色盤（選花色、自訂色碼、更多色票） */}
      <button
        type="button"
        onClick={onOpenFullPalette}
        aria-label={messages.mobile.quickSwatchMoreAria}
        title={messages.mobile.quickSwatchMoreAria}
        className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-full border border-rose-200 bg-white px-2 py-0.5 text-[10.5px] font-bold whitespace-nowrap text-rose-600 shadow-2xs transition hover:bg-rose-50 active:scale-95"
      >
        <Palette className="h-3 w-3 shrink-0" />
        <span>{messages.mobile.quickSwatchMoreBtn}</span>
      </button>
    </div>
  );
}
