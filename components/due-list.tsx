"use client";
import { dateShort } from "@/lib/i18n";
import { useMemo } from "react";
import { CalendarClock, Baby, Syringe, ChevronRight } from "lucide-react";
import { useApp } from "@/components/app-provider";
import { Avatar } from "@/components/avatar";
import { nextDueVisits,  } from "@/lib/rules";

/** Aaj ke kaam: HBNC and HBYC visits due today, tomorrow or late. Tap fills the Bolo box. */
export function DueList({ onPick }: { onPick: (prefill: string) => void }) {
  const { bens, events, settings, today, t, lang, ready } = useApp();
  const rows = useMemo(() => {
    return nextDueVisits(events, bens, today, settings)
      .filter((v) => v.service !== "ANC" && v.daysUntil !== undefined && v.daysUntil <= 1)
      .sort((a, b) => (a.daysUntil ?? 0) - (b.daysUntil ?? 0))
      .slice(0, 8)
      .map((v) => ({ v, ben: bens.find((b) => b.id === v.beneficiaryId) }))
      .filter((r) => r.ben);
  }, [events, bens, today, settings]);

  return (
    <section aria-labelledby="due-title" id="due-list" className="rounded-2xl border border-border bg-card p-4 shadow-sm" data-testid="due-list">
      <h2 id="due-title" className="flex items-center gap-2 text-xl font-bold text-foreground" lang="hi">
        <CalendarClock className="size-6 text-primary" aria-hidden />
        {t("today.title")}
      </h2>
      {!ready ? (
        <div className="mt-3 h-14 animate-pulse rounded-xl bg-secondary" />
      ) : rows.length === 0 ? (
        <p className="mt-3 text-lg text-muted-foreground">{t("today.empty")}</p>
      ) : (
        <ul className="mt-2 flex flex-col">
          {rows.map(({ v, ben }) => {
            const late = v.daysUntil! < 0;
            const badge = late ? t("today.badge.late", { n: -v.daysUntil! }) : v.daysUntil === 0 ? t("today.badge.today") : t("today.badge.tomorrow");
            const Icon = v.service === "HBNC" ? Baby : Syringe;
            const name = lang === "mr" && ben!.nameDevanagari ? ben!.nameDevanagari : ben!.name;
            const what = v.service === "HBNC" ? t("svc.HBNC", { n: v.number }) : t("svc.HBYC", { n: v.number });
            const prefill = v.service === "HBNC"
              ? t("today.prefillHbnc", { name: ben!.name, n: v.number })
              : t("today.prefillHbyc", { name: ben!.name, n: v.number });
            return (
              <li key={`${v.beneficiaryId}-${v.service}-${v.number}`} className="border-t border-border first:border-t-0">
                <button
                  type="button"
                  data-testid="due-row"
                  onClick={() => onPick(prefill)}
                  className="flex min-h-16 w-full items-center gap-3 py-2 text-left"
                >
                  <Avatar name={ben!.name} size={44} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-lg font-bold text-foreground">{name}</span>
                    <span className="flex items-center gap-1 text-sm text-muted-foreground">
                      <Icon className="size-4" aria-hidden />
                      {what} · {ben!.hamlet} · {v.dueDate ? dateShort(v.dueDate, lang) : ""}
                    </span>
                  </span>
                  <span
                    className="shrink-0 rounded-full px-3 py-1 text-sm font-bold"
                    style={late ? { background: "var(--eb-warning-50)", color: "var(--eb-warning)" } : { background: "var(--eb-accent-50)", color: "var(--eb-warning)" }}
                  >
                    {badge}
                  </span>
                  <ChevronRight className="size-5 shrink-0 text-muted-foreground" aria-hidden />
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
