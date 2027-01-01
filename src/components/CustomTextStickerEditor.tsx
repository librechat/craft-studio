'use client';

import { Type } from 'lucide-react';
import { useI18n } from '@/i18n/I18nProvider';
import {
  CUSTOM_TEXT_FONT_LIST,
  CUSTOM_TEXT_FONT_SPECS,
  MAX_CUSTOM_TEXT_LENGTH,
} from '@/lib/customTextSticker';
import type { CustomTextFontId } from '@/types/canvas';

interface CustomTextStickerEditorProps {
  text: string;
  fontStyle: CustomTextFontId;
  onChange: (text: string, fontStyle?: CustomTextFontId) => void;
}

/**
 * 自訂文字貼紙共用的精簡編輯器（1..12 字輸入框 ＋ 圓體／黑體／明體三款字型切換）。
 * 同步呈現於「貼紙與應援文字」分類（桌機＆手機）與「單件換色」卡片頂部。
 */
export function CustomTextStickerEditor({
  text,
  fontStyle,
  onChange,
}: CustomTextStickerEditorProps) {
  const { messages } = useI18n();
  const pm = messages.palette;
  const charCount = Array.from(text).length;

  return (
    <div
      data-custom-text-editor="true"
      className="flex flex-col gap-1.5 rounded-lg bg-white/95 p-2 ring-1 ring-rose-200/80"
    >
      <div className="flex items-center gap-1.5">
        <Type className="h-3.5 w-3.5 shrink-0 text-rose-500" />
        <input
          type="text"
          value={text}
          maxLength={MAX_CUSTOM_TEXT_LENGTH}
          onChange={(e) => onChange(e.target.value, fontStyle)}
          aria-label={pm.customTextInputAria}
          placeholder="LOVE"
          className="h-7 min-w-0 flex-1 rounded-md border border-zinc-200 bg-zinc-50 px-2 text-xs font-bold text-zinc-900 focus:border-rose-400 focus:bg-white focus:outline-none"
        />
        <span className="shrink-0 font-mono text-[10px] text-zinc-400">
          {charCount}/{MAX_CUSTOM_TEXT_LENGTH}
        </span>
      </div>
      <div
        role="group"
        aria-label={pm.customTextFontGroupAria}
        className="grid grid-cols-3 gap-1"
      >
        {CUSTOM_TEXT_FONT_LIST.map((fontId) => {
          const active = fontStyle === fontId;
          const spec = CUSTOM_TEXT_FONT_SPECS[fontId];
          return (
            <button
              key={fontId}
              type="button"
              onClick={() => onChange(text, fontId)}
              aria-pressed={active}
              style={{
                fontFamily: spec.fontFamily,
                fontStyle: spec.fontStyle ?? 'normal',
              }}
              className={`cursor-pointer truncate rounded-md border py-1 text-[10.5px] font-bold transition ${
                active
                  ? 'border-rose-500 bg-rose-500 text-white'
                  : 'border-zinc-200 bg-zinc-50 text-zinc-700 hover:border-rose-300'
              }`}
            >
              {pm.customTextFonts[fontId]}
            </button>
          );
        })}
      </div>
    </div>
  );
}
