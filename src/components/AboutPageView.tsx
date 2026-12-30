'use client';

import { ArrowRight, HelpCircle, Sparkles } from 'lucide-react';
import { EmphasizedText } from '@/components/EmphasizedText';
import { InfoPageShell } from '@/components/InfoPageShell';
import { useI18n } from '@/i18n/I18nProvider';
import { getAboutPageContent } from '@/i18n/infoPages';
import { resolveStaticRoute } from '@/lib/adsense';

export function AboutPageView() {
  const { locale } = useI18n();
  const content = getAboutPageContent(locale);

  return (
    <InfoPageShell activePage="about" pageTitle={content.pageTitle}>
      <article className="space-y-7">
        {/* 簡潔介紹 */}
        <section className="rounded-3xl border border-[#efe2de] bg-white p-6 shadow-2xs sm:p-8">
          <p className="text-[11px] font-bold tracking-widest text-rose-500 uppercase">
            {content.eyebrow}
          </p>
          <h1 className="mt-2 text-2xl leading-tight font-extrabold tracking-tight text-zinc-900 sm:text-3xl">
            {content.title}
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-zinc-600 sm:text-base">
            {content.lead}
          </p>
          <div className="mt-5">
            <a
              href={resolveStaticRoute('/')}
              className="inline-flex items-center gap-2 rounded-2xl bg-rose-500 px-5 py-2.5 text-sm font-bold text-white shadow-xs transition hover:bg-rose-600 active:scale-[0.98]"
            >
              <Sparkles className="h-4 w-4" />
              <span>{content.ctaLabel}</span>
              <ArrowRight className="h-4 w-4" />
            </a>
          </div>
        </section>

        {/* 四大步驟 */}
        <section className="space-y-3.5">
          <h2 className="text-lg font-bold tracking-tight text-zinc-900 sm:text-xl">
            {content.stepsHeading}
          </h2>
          <ol className="grid gap-3.5 sm:grid-cols-2">
            {content.steps.map((step) => (
              <li
                key={step.title}
                className="rounded-2xl border border-[#efe2de] bg-white p-5 shadow-2xs"
              >
                <h3 className="text-sm font-bold text-zinc-900">{step.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-zinc-600 sm:text-sm">
                  {step.body}
                </p>
              </li>
            ))}
          </ol>
        </section>

        {/* 常見問題（含一句話特色與列印規格） */}
        <section className="rounded-3xl border border-[#efe2de] bg-white p-6 shadow-2xs sm:p-7">
          <div className="flex items-center gap-2">
            <HelpCircle className="h-5 w-5 text-rose-500" />
            <h2 className="text-lg font-bold tracking-tight text-zinc-900 sm:text-xl">
              {content.faqHeading}
            </h2>
          </div>
          <dl className="mt-4 divide-y divide-[#f2e7e3]">
            {content.faqs.map((faq) => (
              <div key={faq.q} className="py-4 first:pt-2 last:pb-0">
                <dt className="text-sm font-bold text-zinc-900">{faq.q}</dt>
                <dd className="mt-1.5 text-xs leading-relaxed text-zinc-600 sm:text-sm">
                  <p>
                    <EmphasizedText text={faq.a} />
                  </p>
                  {faq.bullets && faq.bullets.length > 0 && (
                    <ul className="mt-2 list-disc space-y-1 pl-5">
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
      </article>
    </InfoPageShell>
  );
}
