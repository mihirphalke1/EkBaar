"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { CheckCheck, Printer } from "lucide-react";
import { useApp } from "@/components/app-provider";
import { Avatar } from "@/components/avatar";
import { LangToggle } from "@/components/lang-toggle";
import { RoleSwitch } from "@/components/role-switch";
import { SyncBadge } from "@/components/sync-badge";
import { Toaster, showToast } from "@/components/toast";
import { AnmLineRow } from "@/components/anm/line-row";
import { getDb, type ClaimLine } from "@/lib/db";
import { setLineStatus } from "@/lib/claims";
import { inr } from "@/lib/i18n";
import { isMissingProof } from "@/lib/rules";
import { cn } from "@/lib/utils";

type Filter = "all" | "missing" | "late";
const GROUPS = ["submitted", "ready", "query", "approved"] as const;
// Synthetic peers, display only. They have no lines in this prototype.
const PEERS = [
  { name: "Anita Gaikwad", hamlet: "Kolipada" },
  { name: "Mangal Raut", hamlet: "Wadipada" },
  { name: "Prerna Dongre", hamlet: "Gavthan" },
];

export default function AnmDashboard() {
  const { t, ready, settings, bens, events, lines, proofs, summary } = useApp();
  const [filter, setFilter] = useState<Filter>("all");

  const lateIds = useMemo(() => new Set(events.filter((e) => e.lateEntry).map((e) => e.id)), [events]);
  const isLate = (l: ClaimLine) => l.triggerEventIds.some((id) => lateIds.has(id));
  const missingN = lines.filter((l) => isMissingProof(l, proofs)).length;
  const lateN = lines.filter(isLate).length;

  const shown = lines.filter((l) => (filter === "missing" ? isMissingProof(l, proofs) : filter === "late" ? isLate(l) : true));
  const benName = (l: ClaimLine) => bens.find((b) => b.id === l.beneficiaryId)?.name ?? "";
  const byGroup = (s: string) => shown.filter((l) => l.status === s).sort((a, b) => benName(a).localeCompare(benName(b)));

  const bulkable = lines.filter((l) => l.status === "submitted" && !isMissingProof(l, proofs));
  const bulk = async () => {
    if (!bulkable.length) { showToast({ title: (t("anm.bulk.none")) }); return; }
    for (const l of bulkable) await setLineStatus(getDb(), l, "approved");
    showToast({ title: (t("anm.bulk.done", { n: bulkable.length })) });
  };

  const asha = settings?.ashaName ?? "Sunita Patil";
  const FILTERS: { id: Filter; label: string; n?: number }[] = [
    { id: "all", label: t("anm.filter.all") },
    { id: "missing", label: t("anm.filter.missing"), n: missingN },
    { id: "late", label: t("anm.filter.late"), n: lateN },
  ];

  return (
    <div data-testid="anm-page" className="min-h-dvh bg-background">
      <header className="border-b border-border bg-card px-4 py-3 sm:px-6">
        <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-3">
          <div className="flex items-baseline gap-3">
            <h1 className="text-2xl font-bold leading-none text-primary">EkBaar <span lang="hi" className="text-sm font-medium text-muted-foreground">एकबार</span></h1>
            <p className="text-base font-semibold">{t("anm.title")}</p>
            <p className="hidden text-sm text-muted-foreground sm:block">{t("anm.who", { name: settings?.anmName ?? "Vandana More" })}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <SyncBadge />
            <LangToggle />
            <RoleSwitch />
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-[1200px] px-4 py-4 sm:px-6">
        <p data-testid="anm-banner" className="rounded-xl px-4 py-2 text-sm" style={{ background: "var(--eb-info-50)", color: "var(--eb-info)" }}>{t("anm.banner")}</p>

        <div className="mt-4 grid gap-4 lg:grid-cols-[260px_minmax(0,1fr)]">
          <aside aria-label={t("anm.ashas")} className="space-y-2">
            <h2 className="text-sm font-semibold text-muted-foreground">{t("anm.ashas")}</h2>
            <div data-testid="asha-sunita" className="rounded-2xl border-2 bg-card p-3" style={{ borderColor: "var(--eb-primary)" }}>
              <div className="flex items-center gap-3">
                <Avatar name={asha} size={40} />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-bold">{asha}</p>
                  <p className="text-sm text-muted-foreground">{settings?.village ?? "Jambhulpada"}</p>
                </div>
                <p className="text-lg font-bold" data-testid="asha-total">{inr(summary.total)}</p>
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5 text-sm font-semibold">
                {missingN > 0 && <span className="rounded-full px-2.5 py-1" style={{ background: "var(--eb-warning-50)", color: "var(--eb-warning)" }}>{t("anm.badge.missing", { n: missingN })}</span>}
                {lateN > 0 && <span className="rounded-full px-2.5 py-1" style={{ background: "var(--eb-info-50)", color: "var(--eb-info)" }}>{t("anm.badge.late", { n: lateN })}</span>}
              </div>
            </div>
            {PEERS.map((p) => (
              <div key={p.name} className="flex items-center gap-3 rounded-2xl border border-border bg-card p-3 opacity-70">
                <Avatar name={p.name} size={40} />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{p.name}</p>
                  <p className="text-sm text-muted-foreground">{p.hamlet} · {t("anm.demoPeer")}</p>
                </div>
              </div>
            ))}
          </aside>

          <main className="min-w-0 space-y-4">
            <section aria-label={t("anm.monthTotal")} className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                ["total", t("anm.total"), summary.total, "var(--eb-ink)"],
                ["approved", t("money.approved"), summary.approved, "var(--eb-success)"],
                ["pending", t("money.pending"), summary.pending, "var(--eb-primary)"],
                ["missing", t("money.missing"), summary.missingProofAmount, "var(--eb-warning)"],
              ].map(([id, label, v, color]) => (
                <div key={id as string} className="rounded-2xl border border-border bg-card p-3">
                  <p className="text-sm text-muted-foreground">{label as string}</p>
                  <p data-testid={`anm-stat-${id}`} className="text-2xl font-bold" style={{ color: color as string }}>{inr(v as number)}</p>
                </div>
              ))}
            </section>

            <div className="flex flex-wrap items-center gap-2">
              <div role="group" aria-label={t("anm.filter.label")} className="flex flex-wrap gap-2">
                {FILTERS.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    data-testid={`filter-${f.id}`}
                    aria-pressed={filter === f.id}
                    onClick={() => setFilter(f.id)}
                    className={cn("min-h-11 rounded-full border px-4 text-base font-medium", filter === f.id ? "border-transparent text-white" : "border-border bg-card")}
                    style={filter === f.id ? { background: "var(--eb-primary)" } : undefined}
                  >
                    {f.label}{f.n !== undefined ? ` (${f.n})` : ""}
                  </button>
                ))}
              </div>
              <div className="ml-auto flex flex-wrap gap-2">
                <button type="button" data-testid="anm-bulk" onClick={() => void bulk()} className="flex min-h-11 items-center gap-2 rounded-xl border border-border bg-card px-4 text-base font-semibold">
                  <CheckCheck className="size-5" aria-hidden />
                  {t("anm.bulk")}
                </button>
                <Link href="/print/claim" data-testid="anm-print" className="flex min-h-11 items-center gap-2 rounded-xl border border-border bg-card px-4 text-base font-semibold">
                  <Printer className="size-5" aria-hidden />
                  {t("anm.printClaim")}
                </Link>
              </div>
            </div>

            {!ready ? null : !lines.length ? (
              <p className="rounded-2xl border border-border bg-card p-6 text-center text-muted-foreground">{t("anm.noLines")}</p>
            ) : !shown.length ? (
              <p className="rounded-2xl border border-border bg-card p-6 text-center text-muted-foreground">{t("anm.empty")}</p>
            ) : (
              GROUPS.map((g) => {
                const rows = byGroup(g);
                if (!rows.length) return null;
                return (
                  <section key={g} data-testid={`group-${g}`} aria-label={t(`anm.group.${g}`)}>
                    <h2 className="mb-2 flex items-baseline gap-2 text-lg font-bold">
                      {t(`anm.group.${g}`)}
                      <span className="text-sm font-medium text-muted-foreground">{t("anm.lines", { n: rows.length })}</span>
                    </h2>
                    <ul className="space-y-3">{rows.map((l) => <AnmLineRow key={l.id} line={l} />)}</ul>
                  </section>
                );
              })
            )}
          </main>
        </div>
      </div>
      <Toaster />
    </div>
  );
}
