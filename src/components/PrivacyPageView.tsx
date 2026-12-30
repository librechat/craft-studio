'use client';

import { ExternalLink, ShieldCheck } from 'lucide-react';
import { EmphasizedText } from '@/components/EmphasizedText';
import { InfoPageShell } from '@/components/InfoPageShell';
import { useI18n } from '@/i18n/I18nProvider';
import { getPrivacyPageContent } from '@/i18n/infoPages';

export function PrivacyPageView() {
  const { locale } = useI18n();
  const content = getPrivacyPageContent(locale);

  return (
    <InfoPageShell activePage="privacy" pageTitle={content.pageTitle}>
      <article className="rounded-3xl border border-[#efe2de] bg-white p-6 shadow-2xs sm:p-8">
        <p className="text-[11px] font-bold tracking-widest text-rose-500 uppercase">
          {content.eyebrow}
        </p>
        <h1 className="mt-2 text-2xl leading-tight font-extrabold tracking-tight text-zinc-900 sm:text-3xl">
          {content.title}
        </h1>
        <p className="mt-1.5 text-xs font-medium text-zinc-500">
          {content.updatedLabel}
        </p>

        <div className="mt-5 flex items-start gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50/80 p-4 text-xs leading-relaxed font-medium text-emerald-900 sm:text-sm">
          <ShieldCheck className="mt-0.5 h-4.5 w-4.5 shrink-0 text-emerald-600" />
          <p>{content.summaryCallout}</p>
        </div>

        <div className="mt-7 space-y-6">
          {content.sections.map((section) => (
            <section
              key={section.id}
              id={section.id}
              className="border-t border-[#f2e7e3] pt-5 first:border-t-0 first:pt-0"
            >
              <h2 className="text-base font-bold text-zinc-900 sm:text-lg">
                {section.title}
              </h2>
              <div className="mt-2 space-y-2.5 text-xs leading-relaxed text-zinc-600 sm:text-sm">
                {section.paragraphs.map((p) => (
                  <p key={p}>
                    <EmphasizedText text={p} />
                  </p>
                ))}
              </div>
              {section.bullets && section.bullets.length > 0 && (
                <ul className="mt-2.5 list-disc space-y-1.5 pl-5 text-xs leading-relaxed text-zinc-600 sm:text-sm">
                  {section.bullets.map((b) => (
                    <li key={b}>
                      <EmphasizedText text={b} />
                    </li>
                  ))}
                </ul>
              )}
              {section.links && section.links.length > 0 && (
                <ul className="mt-3 space-y-1.5">
                  {section.links.map((link) => (
                    <li key={link.href}>
                      <a
                        href={link.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 underline decoration-rose-300 underline-offset-2 transition hover:text-rose-700 sm:text-sm"
                      >
                        <span>{link.label}</span>
                        <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                      </a>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ))}
        </div>
      </article>
    </InfoPageShell>
  );
}
