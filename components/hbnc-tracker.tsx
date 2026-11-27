"use client";
import { Check, Clock, Circle, CircleDot } from "lucide-react";
import { useApp } from "@/components/app-provider";

export type DotState = "done" | "today" | "late" | "future";
export interface Dot { label: string; state: DotState }

const WORD = { done: "reg.dotDone", today: "reg.dotToday", late: "reg.dotLate", future: "reg.dotFuture" } as const;

/**
 * Horizontal stepper (6 or 7 dots for HBNC, 5 for HBYC). Done = filled green check, due today = saffron ring,
 * late = amber clock, later = grey outline. Each dot has an icon, a label and a word for screen readers.
 */
export function Stepper({ dots, summary, claimReady, testid }: { dots: Dot[]; summary: string; claimReady?: string; testid: string }) {
  const { t } = useApp();
  return (
    <div data-testid={testid}>
      <ol className="flex items-start justify-between gap-1" aria-label={summary}>
        {dots.map((d, i) => (
          <li key={i} className="flex min-w-0 flex-1 flex-col items-center gap-1" data-state={d.state}>
            <span
              className={`flex size-10 items-center justify-center rounded-full border-2 ${d.state === "today" ? "eb-ring" : ""}`}
              style={
                d.state === "done" ? { background: "var(--eb-success)", borderColor: "var(--eb-success)", color: "#fff" }
                : d.state === "today" ? { background: "var(--eb-accent-50)", borderColor: "var(--eb-accent)", color: "var(--eb-warning)" }
                : d.state === "late" ? { background: "var(--eb-warning-50)", borderColor: "var(--eb-warning)", color: "var(--eb-warning)" }
                : { background: "transparent", borderColor: "var(--eb-border)", color: "var(--eb-ink-muted)" }
              }
            >
              {d.state === "done" ? <Check className="size-5" strokeWidth={3} aria-hidden />
                : d.state === "late" ? <Clock className="size-5" aria-hidden />
                : d.state === "today" ? <CircleDot className="size-5" aria-hidden />
                : <Circle className="size-4" aria-hidden />}
            </span>
            <span className="text-center text-xs font-medium leading-tight text-foreground">{d.label}</span>
            <span className="sr-only">{t(WORD[d.state])}</span>
          </li>
        ))}
      </ol>
      <p className="mt-2 text-base font-medium text-foreground" data-testid={`${testid}-summary`}>{summary}</p>
      {claimReady && (
        <span
          className="mt-2 inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-base font-bold"
          style={{ background: "var(--eb-success-50)", color: "var(--eb-success)" }}
          data-testid={`${testid}-claim`}
        >
          <Check className="size-5" strokeWidth={3} aria-hidden />
          {claimReady}
        </span>
      )}
    </div>
  );
}
