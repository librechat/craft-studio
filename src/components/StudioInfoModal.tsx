'use client';

import { useEffect } from 'react';
import { ExternalLink, HelpCircle, Shield, ShieldCheck, X } from 'lucide-react';
import { EmphasizedText } from '@/components/EmphasizedText';
import { useI18n } from '@/i18n/I18nProvider';
import { getAboutPageContent, getPrivacyPageContent } from '@/i18n/infoPages';
import { resolveStaticRoute } from '@/lib/adsense';

export type StudioInfoModalMode = 'guide' | 'privacy';

interface StudioInfoModalProps {
  mode: StudioInfoModalMode | null;
  onClose: () => void;
}

/**
 * 工作室站內漸進增強（Progressive Enhancement）資訊彈窗：
 * - `mode === 'guide'`：簡易使用說明（四大步驟＋FAQ，由頂欄 `?` 或頁尾「關於與使用指南」開啟）
 * - `mode === 'privacy'`：隱私權政策（由頁尾「隱私權政策」開啟，不中斷畫布與 10 步復原歷史）
 * - 兩種模式皆與獨立靜態頁 `/about/`、`/privacy/` 共用單一四語文案來源，並附「獨立頁面開啟」連結供書籤或審核檢視。
 */
export function StudioInfoModal({ mode, onClose }: StudioInfoModalProps) {
  const { locale, messages } = useI18n();
  const aboutContent = getAboutPageContent(locale);
  const privacyContent = getPrivacyPageContent(locale);

  useEffect(() => {
    if (!mode) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [mode, onClose]);

  if (!mode) return null;

  const isGuide = mode === 'guide';
  const dialogTitle = isGuide
    ? messages.footer.quickGuideTitle
    : privacyContent.title;
  const closeAria = isGuide
    ? messages.footer.quickGuideCloseAria
    : messages.footer.privacyCloseAria;
  const standaloneHref = resolveStaticRoute(isGuide ? '/about/' : '/privacy/');

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={dialogTitle}
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/60 p-3 backdrop-blur-xs sm:p-5"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[86dvh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-[#f0e4e0] bg-[#fdf8f6] shadow-2xl"
      >
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[#efe2dd] bg-white px-4 py-3 sm:px-5 sm:py-3.5">
          <div className="flex min-w-0 items-center gap-2">
            <span
              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-xl ${
                isGuide
                  ? 'bg-rose-50 text-rose-600'
                  : 'bg-emerald-50 text-emerald-700'
              }`}
            >
              {isGuide ? (
                <HelpCircle className="h-4 w-4" />
              ) : (
                <Shield className="h-4 w-4" />
              )}
            </span>
            <h2 className="truncate text-sm font-bold text-zinc-900 sm:text-base">
              {dialogTitle}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={closeAria}
            className="shrink-0 cursor-pointer rounded-full p-1.5 text-zinc-500 transition hover:bg-zinc-100 hover:text-zinc-900"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-6">
          {isGuide ? (
            <div className="space-y-6">
              {/* 四大步驟 */}
              <section className="space-y-2.5">
                <h3 className="text-sm font-bold text-zinc-900">
                  {aboutContent.stepsHeading}
                </h3>
                <ol className="grid gap-2.5 sm:grid-cols-2">
                  {aboutContent.steps.map((step) => (
                    <li
                      key={step.title}
                      className="rounded-2xl border border-[#efe2de] bg-white p-3.5 shadow-2xs"
                    >
                      <p className="text-xs font-bold text-zinc-900">{step.title}</p>
                      <p className="mt-1 text-[11.5px] leading-relaxed text-zinc-600">
                        {step.body}
                      </p>
                    </li>
                  ))}
                </ol>
              </section>

              {/* 常見問題 */}
              <section className="rounded-2xl border border-[#efe2de] bg-white p-4 shadow-2xs sm:p-5">
                <h3 className="text-sm font-bold text-zinc-900">
                  {aboutContent.faqHeading}
                </h3>
                <dl className="mt-3 divide-y divide-[#f2e7e3]">
                  {aboutContent.faqs.map((faq) => (
                    <div key={faq.q} className="py-3 first:pt-1 last:pb-0">
                      <dt className="text-xs font-bold text-zinc-900">{faq.q}</dt>
                      <dd className="mt-1 text-[11.5px] leading-relaxed text-zinc-600">
                        <p>
                          <EmphasizedText text={faq.a} />
                        </p>
                        {faq.bullets && faq.bullets.length > 0 && (
                          <ul className="mt-1.5 list-disc space-y-1 pl-4">
                            {faq.bullets.map((bullet) => (
                              <li key={bullet}>
                                <EmphasizedText text={bullet} />
                              </li>
                            ))}
                          </ul>
                        )}
                      </dd>
                    </div>
                  ))}
                </dl>
              </section>
            </div>
          ) : (
            <div className="rounded-2xl border border-[#efe2de] bg-white p-4 shadow-2xs sm:p-6">
              <p className="text-[11px] font-medium text-zinc-500">
                {privacyContent.updatedLabel}
              </p>

              <div className="mt-3 flex items-start gap-2 rounded-2xl border border-emerald-200 bg-emerald-50/80 p-3.5 text-xs leading-relaxed font-medium text-emerald-900">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                <p>{privacyContent.summaryCallout}</p>
              </div>

              <div className="mt-5 space-y-5">
                {privacyContent.sections.map((section) => (
                  <section
                    key={section.id}
                    className="border-t border-[#f2e7e3] pt-4 first:border-t-0 first:pt-0"
                  >
                    <h3 className="text-sm font-bold text-zinc-900">
                      {section.title}
                    </h3>
                    <div className="mt-1.5 space-y-2 text-xs leading-relaxed text-zinc-600">
                      {section.paragraphs.map((p) => (
                        <p key={p}>
                          <EmphasizedText text={p} />
                        </p>
                      ))}
                    </div>
                    {section.bullets && section.bullets.length > 0 && (
                      <ul className="mt-2 list-disc space-y-1 pl-4 text-xs leading-relaxed text-zinc-600">
                        {section.bullets.map((b) => (
                          <li key={b}>
                            <EmphasizedText text={b} />
                          </li>
                        ))}
                      </ul>
                    )}
                    {section.links && section.links.length > 0 && (
                      <ul className="mt-2.5 space-y-1">
                        {section.links.map((link) => (
                          <li key={link.href}>
                            <a
                              href={link.href}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 underline decoration-rose-300 underline-offset-2 transition hover:text-rose-700"
                            >
                              <span>{link.label}</span>
                              <ExternalLink className="h-3 w-3 shrink-0" />
                            </a>
                          </li>
                        ))}
                      </ul>
                    )}
                  </section>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="flex shrink-0 items-center justify-end border-t border-[#efe2dd] bg-white px-4 py-2.5 sm:px-5">
          <a
            href={standaloneHref}
            className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-1 text-[11px] font-medium whitespace-nowrap text-zinc-600 transition hover:border-rose-300 hover:bg-rose-50 hover:text-rose-600"
          >
            <span>{messages.footer.openStandalonePage}</span>
            <ExternalLink className="h-3 w-3 shrink-0" />
          </a>
        </div>
      </div>
    </div>
  );
}
