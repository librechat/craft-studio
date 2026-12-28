'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { Check, ChevronDown, Globe } from 'lucide-react';
import {
  DEFAULT_LOCALE,
  detectInitialLocale,
  extractLocaleFromSearch,
  formatMessage,
  getMessages,
  LANG_QUERY_PARAM,
  LOCALE_META,
  LOCALE_STORAGE_KEY,
  SUPPORTED_LOCALES,
  type Locale,
  type Messages,
} from '@/i18n';

interface I18nContextValue {
  locale: Locale;
  messages: Messages;
  setLocale: (next: Locale) => void;
  format: typeof formatMessage;
}

const I18nContext = createContext<I18nContextValue>({
  locale: DEFAULT_LOCALE,
  messages: getMessages(DEFAULT_LOCALE),
  setLocale: () => {},
  format: formatMessage,
});

export function I18nProvider({ children }: { children: ReactNode }) {
  // 靜態預渲染一律使用預設語系以避免 SSR/Hydration 不一致，掛載後立即依 ?lang= → localStorage → 瀏覽器語系切換
  const [locale, setLocaleState] = useState<Locale>(DEFAULT_LOCALE);

  useEffect(() => {
    const detected = detectInitialLocale();
    if (detected !== DEFAULT_LOCALE) {
      setLocaleState(detected);
    }
  }, []);

  useEffect(() => {
    const meta = LOCALE_META[locale];
    const msg = getMessages(locale);
    document.documentElement.lang = meta.htmlLang;
    document.title = msg.meta.pageTitle;
  }, [locale]);

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next);
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(LOCALE_STORAGE_KEY, next);
    } catch {
      // ignore private mode restriction
    }
    // 若網址原本已帶 ?lang=，同步更新參數保持分享網址一致；未帶則維持網址簡潔
    if (extractLocaleFromSearch(window.location.search)) {
      try {
        const url = new URL(window.location.href);
        url.searchParams.set(LANG_QUERY_PARAM, next);
        window.history.replaceState(null, '', url.toString());
      } catch {
        // ignore
      }
    }
  }, []);

  const value = useMemo<I18nContextValue>(
    () => ({
      locale,
      messages: getMessages(locale),
      setLocale,
      format: formatMessage,
    }),
    [locale, setLocale]
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  return useContext(I18nContext);
}

/**
 * 頂欄極精簡語系切換器（360px 手機不換行，點擊展開 4 語選單：繁中 / 日本語 / 한국어 / English）
 */
export function LanguageSwitcher() {
  const { locale, messages, setLocale } = useI18n();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (event: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const currentMeta = LOCALE_META[locale];

  return (
    <div ref={rootRef} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={messages.header.languageAria}
        title={messages.header.languageAria}
        className="inline-flex h-7.5 cursor-pointer items-center gap-0.5 rounded-xl border border-zinc-200 bg-zinc-50 px-1.5 text-[11px] font-bold text-zinc-700 transition hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700 sm:h-8 sm:gap-1 sm:px-2 sm:text-xs"
      >
        <Globe className="h-3.5 w-3.5 shrink-0 text-zinc-500" />
        <span className="max-[409px]:hidden">{currentMeta.shortLabel}</span>
        <span className="min-[410px]:hidden">
          {locale === 'zh-TW' ? '繁' : locale === 'ja' ? '日' : locale === 'ko' ? '한' : 'EN'}
        </span>
        <ChevronDown
          className={`h-3 w-3 transition-transform max-[409px]:hidden ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {open && (
        <div
          role="menu"
          aria-label={messages.header.languageAria}
          className="absolute right-0 mt-1.5 w-36 origin-top-right rounded-2xl border border-[#efe2de] bg-white p-1.5 shadow-xl ring-1 ring-black/5"
        >
          {SUPPORTED_LOCALES.map((code) => {
            const meta = LOCALE_META[code];
            const active = code === locale;
            return (
              <button
                key={code}
                type="button"
                role="menuitemradio"
                aria-checked={active}
                onClick={() => {
                  setLocale(code);
                  setOpen(false);
                }}
                className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left text-xs font-semibold transition ${
                  active
                    ? 'bg-rose-50 text-rose-700'
                    : 'text-zinc-700 hover:bg-zinc-50'
                }`}
              >
                <span>{meta.nativeName}</span>
                {active && <Check className="h-3.5 w-3.5 shrink-0 text-rose-600" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
