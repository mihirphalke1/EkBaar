"use client";
import Link from "next/link";
import { useApp } from "@/components/app-provider";
import { BackgroundBeams } from "@/components/ui/background-beams";
import { LangToggle } from "@/components/lang-toggle";
import type { Key } from "@/lib/i18n";

const STEPS = [
  { n: 1, img: "/about/aaj.png" },
  { n: 2, img: "/about/confirm-sheet.png" },
  { n: 3, img: "/about/registers.png" },
  { n: 4, img: "/about/paisa.png" },
] as const;

const REFS = [
  { key: "about.refs.1", href: "https://doi.org/10.1093/heapol/czaf010" },
  { key: "about.refs.2", href: "https://nhm.gov.in/New-update-2024-25/ASHA/ASHA-Incentives-July-2025.pdf" },
  { key: "about.refs.3", href: "https://nhsrcindia.org/sites/default/files/2021-02/Induction-Training-Module-for-ASHA-English_0.pdf" },
  { key: "about.refs.4", href: "https://nhm.gov.in/New-Update-2022-24/CH-Programmes/HBNC-&-HBYC-Resource-%20Material/HBYC-Handbook-for-Asha-Facilator-Book.pdf" },
  { key: "about.refs.5", href: "https://wisprflow.ai/android" },
] as const;

export default function AboutPage() {
  const { t } = useApp();
  return (
    <div data-testid="about-page" className="relative min-h-dvh overflow-hidden bg-background">
      {/* Aceternity Background Beams, restyled to our tokens, hero only. */}
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-[460px]" style={{ maskImage: "linear-gradient(to bottom, #000 55%, transparent)", WebkitMaskImage: "linear-gradient(to bottom, #000 55%, transparent)" }}>
        <BackgroundBeams />
      </div>
      <div className="relative mx-auto max-w-[720px] px-4 pb-16 pt-4">
        <header className="flex items-center justify-between gap-2">
          <Link href="/" className="flex min-h-12 items-center text-2xl font-bold text-primary">EkBaar <span lang="hi" className="ml-2 text-sm font-medium text-muted-foreground">एकबार</span></Link>
          <LangToggle />
        </header>
        <main>

        <h1 className="mt-8 text-3xl font-bold leading-tight">{t("about.title")}</h1>
        <p className="mt-3 text-xl">{t("about.lead")}</p>

        <section className="mt-8" aria-labelledby="ab-problem">
          <h2 id="ab-problem" className="text-xl font-bold">{t("about.problem.h")}</h2>
          <ul className="mt-2 space-y-2 text-lg">
            {(["about.problem.1", "about.problem.2", "about.problem.3"] as Key[]).map((k) => <li key={k}>{t(k)}</li>)}
          </ul>
          <blockquote className="mt-4 rounded-2xl border-l-4 bg-card p-4 text-lg italic" style={{ borderColor: "var(--eb-accent)" }}>{t("about.quote")}</blockquote>
        </section>

        <section className="mt-8" aria-labelledby="ab-how">
          <h2 id="ab-how" className="text-xl font-bold">{t("about.how.h")}</h2>
          <ol className="mt-3 space-y-4">
            {STEPS.map((s) => (
              <li key={s.n} data-testid="about-step" className="flex gap-4 rounded-2xl border border-border bg-card p-4">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-full text-lg font-bold text-white" style={{ background: "var(--eb-primary)" }}>{s.n}</span>
                <div className="min-w-0 flex-1">
                  <h3 className="text-lg font-bold">{t(`about.how.${s.n}.h` as Key)}</h3>
                  <p className="text-base">{t(`about.how.${s.n}` as Key)}</p>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={s.img} alt="" loading="lazy" width={390} className="mt-3 max-h-64 w-auto rounded-xl border border-border object-cover object-top" />
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section className="mt-8" aria-labelledby="ab-flow">
          <h2 id="ab-flow" className="text-xl font-bold">{t("about.flow.h")}</h2>
          <ul className="mt-2 space-y-2 text-lg">
            {(["about.flow.1", "about.flow.2", "about.flow.3"] as Key[]).map((k) => <li key={k}>{t(k)}</li>)}
          </ul>
        </section>

        <section className="mt-8" aria-labelledby="ab-trust">
          <h2 id="ab-trust" className="text-xl font-bold">{t("about.trust.h")}</h2>
          <ul className="mt-2 space-y-2 text-lg">
            {(["about.trust.1", "about.trust.2", "about.trust.3", "about.trust.4"] as Key[]).map((k) => <li key={k}>{t(k)}</li>)}
          </ul>
        </section>

        <section className="mt-8" aria-labelledby="ab-refs">
          <h2 id="ab-refs" className="text-xl font-bold">{t("about.refs.h")}</h2>
          <ul className="mt-2 space-y-2 text-base">
            {REFS.map((r) => (
              <li key={r.key}><a href={r.href} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center py-2 text-primary underline">{t(r.key)}</a></li>
            ))}
          </ul>
        </section>

        <Link href="/" className="mt-10 flex min-h-14 items-center justify-center rounded-2xl text-lg font-semibold text-white" style={{ background: "var(--eb-primary)" }}>{t("about.open")}</Link>
        </main>
        <footer className="mt-4 text-center text-sm text-muted-foreground">{t("footer")}</footer>
      </div>
    </div>
  );
}
