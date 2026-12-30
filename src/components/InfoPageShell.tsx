'use client';

import { useEffect, type ReactNode } from 'react';
import { ArrowLeft, BookOpen, Shield, ShieldCheck, Sparkles } from 'lucide-react';
import { AdSenseSlot } from '@/components/AdSenseSlot';
import { LanguageSwitcher, useI18n } from '@/i18n/I18nProvider';
import { resolveStaticRoute } from '@/lib/adsense';

interface InfoPageShellProps {
  activePage: 'about' | 'privacy';
  pageTitle: string;
  children: ReactNode;
}

const CURRENT_YEAR = 2026;

/**
 * 關於指南（/about/）與隱私權政策（/privacy/）共用響應式版型：
 * - 頂欄附品牌回首頁連結、語系切換器與「返回工作室」主行動鈕
 * - 內容下方配置政策安全之 `<AdSenseSlot placement="content" />`（未設定環境變數時零佔位）
 */
export function InfoPageShell({
  activePage,
  pageTitle,
  children,
}: InfoPageShellProps) {
  const { messages, format } = useI18n();

  useEffect(() => {
    document.title = pageTitle;
  }, [pageTitle]);

  return (
    <div className="mx-auto flex min-h-dvh max-w-4xl flex-col px-4 py-4 sm:px-6 sm:py-6">
      <header className="mb-6 flex items-center justify-between gap-2 rounded-2xl border border-[#efe2de] bg-white/95 px-3 py-2.5 shadow-2xs backdrop-blur-xs sm:px-4">
        <a
          href={resolveStaticRoute('/')}
          className="flex min-w-0 items-center gap-2 transition hover:opacity-85"
        >
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-rose-500 text-white shadow-2xs">
            <Sparkles className="h-4 w-4" />
          </span>
          <span className="min-w-0">
            <span className="block truncate text-sm font-bold tracking-tight text-zinc-900">
              MiruDeck
            </span>
            <span className="hidden text-[11px] text-zinc-500 sm:block">
              {messages.meta.brandTitleCompact}
            </span>
          </span>
        </a>

        <div className="flex shrink-0 items-center gap-2">
          <LanguageSwitcher />
          <a
            href={resolveStaticRoute('/')}
            className="inline-flex items-center gap-1.5 rounded-xl bg-rose-500 px-3 py-1.5 text-xs font-bold text-white shadow-2xs transition hover:bg-rose-600 active:scale-[0.98]"
          >
            <ArrowLeft className="h-3.5 w-3.5 shrink-0" />
            <span>{messages.footer.backToStudio}</span>
          </a>
        </div>
      </header>

      <main className="flex-1">{children}</main>

      <div className="mt-8">
        <AdSenseSlot placement="content" />
      </div>

      <footer className="mt-8 flex flex-col items-center justify-between gap-3 border-t border-[#efe2de] pt-5 pb-4 text-xs text-zinc-500 sm:flex-row">
        <p className="inline-flex items-center gap-1.5 text-center sm:text-left">
          <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
          <span>{format(messages.footer.copyright, { year: CURRENT_YEAR })}</span>
        </p>

        <nav aria-label={messages.footer.siteInfoHeading} className="flex items-center gap-4">
          <a
            href={resolveStaticRoute('/')}
            className="font-medium text-zinc-600 transition hover:text-rose-600"
          >
            {messages.footer.backToStudio}
          </a>
          <a
            href={resolveStaticRoute('/about/')}
            aria-current={activePage === 'about' ? 'page' : undefined}
            className={`inline-flex items-center gap-1 font-medium transition ${
              activePage === 'about'
                ? 'font-bold text-rose-600'
                : 'text-zinc-600 hover:text-rose-600'
            }`}
          >
            <BookOpen className="h-3.5 w-3.5" />
            <span>{messages.footer.aboutGuide}</span>
          </a>
          <a
            href={resolveStaticRoute('/privacy/')}
            aria-current={activePage === 'privacy' ? 'page' : undefined}
            className={`inline-flex items-center gap-1 font-medium transition ${
              activePage === 'privacy'
                ? 'font-bold text-rose-600'
                : 'text-zinc-600 hover:text-rose-600'
            }`}
          >
            <Shield className="h-3.5 w-3.5" />
            <span>{messages.footer.privacyPolicy}</span>
          </a>
        </nav>
      </footer>
    </div>
  );
}
