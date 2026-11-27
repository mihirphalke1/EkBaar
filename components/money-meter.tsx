"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { CheckCircle2, Clock, FileWarning, ChevronRight } from "lucide-react";
import { useApp } from "@/components/app-provider";
import { inr } from "@/lib/i18n";

export const EARNED_EVENT = "ekbaar:earned";

/** Count-up that jumps straight to the number when reduced motion is on. */
function useCountUp(target: number): number {
  const [v, setV] = useState(target);
  const from = useRef(target);
  useEffect(() => {
    if (from.current === target) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // Reduced motion: jump to the number at once (external media query, not derived state).
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (reduce) { from.current = target; setV(target); return; }
    const start = performance.now();
    const a = from.current;
    let raf = 0;
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / 600);
      setV(Math.round(a + (target - a) * p));
      if (p < 1) raf = requestAnimationFrame(tick);
      else from.current = target;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target]);
  return v;
}

export function MoneyMeter() {
  const { summary, ready, t } = useApp();
  const total = useCountUp(summary.total);
  const [chip, setChip] = useState<{ amt: number; id: number } | null>(null);
  useEffect(() => {
    const on = (e: Event) => {
      const amt = (e as CustomEvent<number>).detail;
      if (amt > 0) {
        const id = Date.now();
        setChip({ amt, id });
        setTimeout(() => setChip((c) => (c?.id === id ? null : c)), 2600);
      }
    };
    window.addEventListener(EARNED_EVENT, on);
    return () => window.removeEventListener(EARNED_EVENT, on);
  }, []);

  const missing = summary.missingProofAmount;
  const pendingOnly = Math.max(0, summary.pending - missing);
  const sum = Math.max(1, summary.total);
  const pct = (n: number) => `${(n / sum) * 100}%`;

  return (
    <Link
      href="/claim"
      data-testid="money-meter"
      className="relative block rounded-2xl border border-border bg-card p-4 shadow-sm"
    >
      <div className="flex items-center justify-between">
        <span className="text-xl font-bold text-foreground" lang="hi">{t("money.title")}</span>
        <span className="flex items-center gap-1 text-sm font-medium text-primary">
          {t("money.open")} <ChevronRight className="size-4" aria-hidden />
        </span>
      </div>
      <p className="mt-1 text-[40px] font-bold leading-none tracking-tight text-foreground" data-testid="money-total" aria-live="polite">
        {ready ? inr(total) : "₹ ..."}
      </p>
      {chip && (
        <span
          key={chip.id}
          data-testid="earned-chip"
          className="eb-fly pointer-events-none absolute right-4 top-4 rounded-full px-3 py-1 text-lg font-bold"
          style={{ background: "var(--eb-success)", color: "#fff" }}
        >
          {t("money.added", { amt: inr(chip.amt) })}
        </span>
      )}
      <div className="mt-3 flex h-2.5 w-full overflow-hidden rounded-full bg-secondary" role="img" aria-label={`${t("money.approved")} ${inr(summary.approved)}, ${t("money.pending")} ${inr(pendingOnly)}, ${t("money.missing")} ${inr(missing)}`}>
        <span style={{ width: pct(summary.approved), background: "var(--eb-success)" }} />
        <span style={{ width: pct(pendingOnly), background: "var(--eb-primary)" }} />
        <span style={{ width: pct(missing), background: "var(--eb-accent)" }} />
      </div>
      <ul className="mt-3 flex flex-wrap gap-2 text-sm font-medium">
        <Legend Icon={CheckCircle2} label={t("money.approved")} amt={summary.approved} fg="var(--eb-success)" bg="var(--eb-success-50)" />
        <Legend Icon={Clock} label={t("money.pending")} amt={pendingOnly} fg="var(--eb-primary)" bg="var(--eb-primary-50)" />
        <Legend Icon={FileWarning} label={t("money.missing")} amt={missing} fg="var(--eb-warning)" bg="var(--eb-warning-50)" />
      </ul>
    </Link>
  );
}

function Legend({ Icon, label, amt, fg, bg }: { Icon: typeof Clock; label: string; amt: number; fg: string; bg: string }) {
  return (
    <li className="flex items-center gap-1.5 rounded-full px-3 py-1" style={{ color: fg, background: bg }}>
      <Icon className="size-4" aria-hidden />
      {label} {inr(amt)}
    </li>
  );
}
