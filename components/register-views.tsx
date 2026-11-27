"use client";
import { useMemo } from "react";
import Link from "next/link";
import { AlertTriangle, Check, Printer } from "lucide-react";
import { useApp } from "@/components/app-provider";
import { Avatar } from "@/components/avatar";
import { Stepper, type Dot } from "@/components/hbnc-tracker";
import type { Beneficiary, VisitEvent } from "@/lib/db";
import { REFERRAL_HB_BELOW } from "@/lib/safety";
import { inr, dateShort } from "@/lib/i18n";
import {
  addDays, addMonths, ageInMonths, amountFor, HBYC_MONTHS, hbncRequiredDays, 
} from "@/lib/rules";

export type Tab = "anc" | "hbnc" | "hbyc" | "teeka" | "tb";

function useNameFilter(bens: Beneficiary[], q: string) {
  return useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return bens;
    return bens.filter((b) => b.name.toLowerCase().includes(s) || b.nameDevanagari.includes(q.trim()) || b.hamlet.toLowerCase().includes(s));
  }, [bens, q]);
}

function Row({ b, children, testid }: { b: Beneficiary; children: React.ReactNode; testid?: string }) {
  const { lang } = useApp();
  return (
    <li className="rounded-2xl border border-border bg-card p-4 shadow-sm" data-testid={testid ?? "reg-row"} data-name={b.name}>
      <div className="flex items-center gap-3">
        <Avatar name={b.name} size={44} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-xl font-bold leading-tight text-foreground">{lang === "mr" && b.nameDevanagari ? b.nameDevanagari : b.name}</p>
          <p className="text-sm text-muted-foreground">{[b.husbandOrParent, b.hamlet].filter(Boolean).join(" · ")}</p>
        </div>
      </div>
      <div className="mt-3">{children}</div>
    </li>
  );
}

export function PrintLink({ tab }: { tab: Tab }) {
  const { t } = useApp();
  return (
    <Link href={`/print/${tab}`} className="inline-flex min-h-12 items-center gap-2 rounded-xl border border-border bg-card px-4 text-base font-medium text-foreground">
      <Printer className="size-5" aria-hidden />
      {t("reg.print")}
    </Link>
  );
}

function List({ children, empty, q }: { children: React.ReactNode[]; empty: boolean; q: string }) {
  const { t } = useApp();
  if (empty) return <p className="rounded-2xl border border-dashed border-border p-6 text-center text-lg text-muted-foreground" data-testid="reg-empty">{q.trim() ? t("reg.noMatch") : t("reg.empty")}</p>;
  return <ul className="flex flex-col gap-3">{children}</ul>;
}

// ---------------------------------------------------------------- ANC
export function AncRegister({ q }: { q: string }) {
  const { bens, events, lang, t } = useApp();
  const list = useNameFilter(bens.filter((b) => b.category === "pregnant"), q);
  return (
    <List q={q} empty={list.length === 0}>
      {list.map((b) => {
        const anc = events.filter((e) => e.beneficiaryId === b.id && e.service === "ANC").sort((x, y) => x.date.localeCompare(y.date) || x.createdAt - y.createdAt);
        const byNo = new Map<number, VisitEvent>();
        let max = 0;
        for (const e of anc) {
          const n = e.visitNumber ?? max + 1;
          if (!byNo.has(n)) { byNo.set(n, e); max = Math.max(max, n); }
        }
        const withHb = [...anc].reverse().find((e) => e.readings.hb !== undefined);
        const hb = withHb?.readings.hb;
        return (
          <Row key={b.id} b={b} testid="anc-row">
            {b.edd && <p className="mb-2 text-sm text-muted-foreground">{t("reg.edd", { d: dateShort(b.edd, lang) })}</p>}
            <div className="grid grid-cols-4 gap-2">
              {[1, 2, 3, 4].map((n) => {
                const e = byNo.get(n);
                return (
                  <div
                    key={n}
                    data-testid={`anc-slot-${n}`}
                    data-done={e ? "yes" : "no"}
                    className="rounded-xl border-2 p-2 text-center"
                    style={e ? { background: "var(--eb-success-50)", borderColor: "var(--eb-success)" } : { borderColor: "var(--eb-border)", borderStyle: "dashed" }}
                  >
                    <span className="mx-auto flex size-5 items-center justify-center">
                      {e ? <Check className="size-5" strokeWidth={3} style={{ color: "var(--eb-success)" }} aria-hidden /> : <span className="size-4 rounded-full border-2 border-dashed" style={{ borderColor: "var(--eb-ink-muted)" }} aria-hidden />}
                    </span>
                    <p className="whitespace-nowrap text-sm font-bold" style={{ color: e ? "var(--eb-success)" : "var(--eb-ink-muted)" }}>ANC {n}</p>
                    {e ? (
                      <>
                        <p className="text-xs text-foreground">{dateShort(e.date, lang)}</p>
                        {e.readings.hb !== undefined && <p className="text-xs font-medium text-foreground">Hb {e.readings.hb}</p>}
                        {e.readings.bpSys !== undefined && <p className="text-xs font-medium text-foreground">{e.readings.bpSys}/{e.readings.bpDia}</p>}
                      </>
                    ) : (
                      <p className="text-xs text-muted-foreground">{t("reg.due")}</p>
                    )}
                  </div>
                );
              })}
            </div>
            {hb !== undefined && (
              <p className="mt-2 flex items-center gap-2 text-base font-medium text-foreground">
                {t("reg.latestHb")}: <b className="text-xl">{hb}</b>
                {hb < REFERRAL_HB_BELOW && (
                  <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-sm font-bold" style={{ background: "var(--eb-danger-50)", color: "var(--eb-danger)" }}>
                    <AlertTriangle className="size-4" aria-hidden />{t("reg.refer")}
                  </span>
                )}
              </p>
            )}
          </Row>
        );
      })}
    </List>
  );
}

// ---------------------------------------------------------------- HBNC
export function HbncRegister({ q }: { q: string }) {
  const { bens, events, today, lang, t, settings } = useApp();
  const list = useNameFilter(bens.filter((b) => b.deliveryDate), q);
  return (
    <List q={q} empty={list.length === 0}>
      {list.map((b) => {
        const days = hbncRequiredDays(b);
        const done = new Set<number>();
        for (const e of events) {
          if (e.beneficiaryId !== b.id || e.service !== "HBNC") continue;
          const d = e.visitDay ?? (e.visitNumber !== undefined ? days[e.visitNumber - 1] : undefined);
          if (d !== undefined && days.includes(d)) done.add(d);
        }
        const due = (d: number) => addDays(b.deliveryDate!, d);
        const dots: Dot[] = days.map((d) => ({
          label: t("reg.day", { n: d }),
          state: done.has(d) ? "done" : due(d) === today ? "today" : due(d) < today ? "late" : "future",
        }));
        const next = days.find((d) => !done.has(d));
        const summary = next === undefined
          ? t("reg.steps", { done: days.length, total: days.length })
          : t("reg.stepsNext", { done: done.size, total: days.length, day: next, date: dateShort(due(next), lang) });
        const complete = next === undefined;
        return (
          <Row key={b.id} b={b} testid="hbnc-row">
            <Stepper
              testid="hbnc-tracker"
              dots={dots}
              summary={summary}
              claimReady={complete ? t("reg.claimReady", { amt: inr(amountFor("HBNC", settings?.area)) }) : undefined}
            />
          </Row>
        );
      })}
    </List>
  );
}

// ---------------------------------------------------------------- HBYC
export function HbycRegister({ q }: { q: string }) {
  const { bens, events, today, lang, t, settings } = useApp();
  const list = useNameFilter(bens.filter((b) => b.childDob), q);
  return (
    <List q={q} empty={list.length === 0}>
      {list.map((b) => {
        const done = new Set<number>();
        for (const e of events) {
          if (e.beneficiaryId !== b.id || e.service !== "HBYC") continue;
          const a = e.childAgeMonths ?? ageInMonths(b.childDob!, e.date);
          if ((HBYC_MONTHS as readonly number[]).includes(a)) done.add(a);
        }
        const due = (m: number) => addMonths(b.childDob!, m);
        const dots: Dot[] = HBYC_MONTHS.map((m) => ({
          label: t("reg.month", { n: m }),
          state: done.has(m) ? "done" : due(m) === today ? "today" : due(m) < today ? "late" : "future",
        }));
        const next = HBYC_MONTHS.find((m) => !done.has(m));
        const summary = next === undefined
          ? t("reg.steps", { done: HBYC_MONTHS.length, total: HBYC_MONTHS.length })
          : t("reg.stepsNextM", { done: done.size, total: HBYC_MONTHS.length, day: next, date: dateShort(due(next), lang) });
        return (
          <Row key={b.id} b={b} testid="hbyc-row">
            <Stepper testid="hbyc-tracker" dots={dots} summary={summary} />
            <p className="mt-1 text-sm text-muted-foreground">{t("reg.perDot", { amt: inr(amountFor("HBYC_VISIT", settings?.area)) })}</p>
          </Row>
        );
      })}
    </List>
  );
}

// ---------------------------------------------------------------- Teeka
export function TeekaRegister({ q }: { q: string }) {
  const { bens, events, lang, t } = useApp();
  const list = useNameFilter(bens.filter((b) => events.some((e) => e.beneficiaryId === b.id && e.service === "IMMUNISATION")), q);
  return (
    <List q={q} empty={list.length === 0}>
      {list.map((b) => {
        const evs = events.filter((e) => e.beneficiaryId === b.id && e.service === "IMMUNISATION").sort((x, y) => y.date.localeCompare(x.date));
        return (
          <Row key={b.id} b={b} testid="teeka-row">
            <p className="text-base font-medium text-foreground">{t("reg.vaccines", { n: evs.length })}</p>
            <ul className="mt-1 text-base text-muted-foreground">
              {evs.map((e) => (
                <li key={e.id}>{dateShort(e.date, lang)}: {e.vaccine ?? t("svc.IMMUNISATION")}</li>
              ))}
            </ul>
          </Row>
        );
      })}
    </List>
  );
}

// ---------------------------------------------------------------- TB
export function TbRegister({ q }: { q: string }) {
  const { bens, events, lang, t } = useApp();
  const list = useNameFilter(bens.filter((b) => b.category === "tb"), q);
  return (
    <List q={q} empty={list.length === 0}>
      {list.map((b) => {
        const n = events.filter((e) => e.beneficiaryId === b.id && e.service === "TB_SUPPORT").length;
        const doneTb = events.some((e) => e.beneficiaryId === b.id && e.service === "TB_COMPLETION");
        return (
          <Row key={b.id} b={b} testid="tb-row">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-base text-foreground">
              {b.tbStartDate && <span>{t("reg.tbStart", { d: dateShort(b.tbStartDate, lang) })}</span>}
              {b.tbExpectedEndDate && <span>{t("reg.tbEnd", { d: dateShort(b.tbExpectedEndDate, lang) })}</span>}
              <span className="text-muted-foreground">{t("reg.tbVisits", { n })}</span>
              {doneTb && (
                <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-sm font-bold" style={{ background: "var(--eb-success-50)", color: "var(--eb-success)" }}>
                  <Check className="size-4" strokeWidth={3} aria-hidden />{t("svc.TB_COMPLETION")}
                </span>
              )}
            </div>
          </Row>
        );
      })}
    </List>
  );
}
