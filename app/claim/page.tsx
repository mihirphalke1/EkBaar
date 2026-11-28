"use client";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { CheckCircle2, ChevronDown, ChevronUp, Printer, Send, Volume2 } from "lucide-react";
import { useApp } from "@/components/app-provider";
import { MoneyMeter } from "@/components/money-meter";
import { ClaimLineRow } from "@/components/claim-line";
import { ProofCapture } from "@/components/proof-capture";
import { UnclaimedCard } from "@/components/unclaimed-card";
import { showToast } from "@/components/toast";
import { getDb } from "@/lib/db";
import { sendToAnm } from "@/lib/claims";
import { inr } from "@/lib/i18n";
import { findMissingProof, findUnclaimed, lineState } from "@/lib/rules";
import { speakOrNote } from "@/components/use-speak";
import { spokenSummary } from "@/lib/speech-text";

const K_NO = "ekbaar.unclaimed.no";
const MONTHS_EN = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const MONTHS_HI = ["जनवरी", "फ़रवरी", "मार्च", "अप्रैल", "मई", "जून", "जुलाई", "अगस्त", "सितंबर", "अक्टूबर", "नवंबर", "दिसंबर"];
const MONTHS_MR = ["जानेवारी", "फेब्रुवारी", "मार्च", "एप्रिल", "मे", "जून", "जुलै", "ऑगस्ट", "सप्टेंबर", "ऑक्टोबर", "नोव्हेंबर", "डिसेंबर"];

export default function ClaimPage() {
  const { t, lang, ready, month, today, bens, events, lines, proofs, summary, settings, online } = useApp();
  const [dismissed, setDismissed] = useState<string[]>([]);
  const [sending, setSending] = useState(false);

  // Hydrate from localStorage after mount (not available during server render).
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    try { setDismissed(JSON.parse(localStorage.getItem(K_NO) ?? "[]")); } catch { /* ignore */ }
  }, []);

  const unclaimed = useMemo(
    () =>
      findUnclaimed(events, bens, today, settings)
        .filter((u) => !dismissed.includes(`${u.kind}:${u.beneficiaryId}:${u.dueDate}`))
        .sort((a, b) => b.amount - a.amount)
        .slice(0, 3),
    [events, bens, today, settings, dismissed],
  );
  const missing = useMemo(() => findMissingProof(lines, proofs), [lines, proofs]);
  const ready1 = lines.filter((l) => l.status === "ready");
  const readyMissing = ready1.filter((l) => lineState(l, proofs) === "missing_proof").length;

  const monthName = (() => {
    const [y, m] = month.split("-").map(Number);
    return `${(lang === "mr" ? MONTHS_MR : lang === "en" ? MONTHS_EN : MONTHS_HI)[m - 1]} ${y}`;
  })();

  const summaryText = t("pz.speech", {
    total: inr(summary.total).replace("₹", ""),
    approved: inr(summary.approved).replace("₹", ""),
    pending: inr(summary.pending).replace("₹", ""),
    n: summary.missingProofCount,
  });
  const say = () => void speakOrNote((vl) => spokenSummary(summary, vl), lang);

  // "Is mahine ka claim banao" from the Bolo box lands here with ?speak=1 and reads the summary once data is ready.
  useEffect(() => {
    if (!ready || !summary.lineCount) return;
    const url = new URL(window.location.href);
    if (url.searchParams.get("speak") !== "1") return;
    url.searchParams.delete("speak");
    window.history.replaceState(null, "", url.pathname + url.search);
    say();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, summary.lineCount]);

  // Approved lines are done work: folded away by default so the screen stays short.
  const [showApproved, setShowApproved] = useState(false);
  const approvedCount = useMemo(() => lines.filter((l) => lineState(l, proofs) === "approved").length, [lines, proofs]);
  const grouped = useMemo(() => {
    const m = new Map<string, typeof lines>();
    for (const l of lines) {
      if (!showApproved && lineState(l, proofs) === "approved") continue;
      m.set(l.itemCode, [...(m.get(l.itemCode) ?? []), l]);
    }
    return [...m.entries()];
  }, [lines, proofs, showApproved]);

  async function send() {
    setSending(true);
    try {
      const n = await sendToAnm(getDb(), lines);
      showToast({ title: t("pz.send.done", { n }), detail: online ? undefined : t("pz.send.offline") });
    } finally {
      setSending(false);
    }
  }

  if (!ready) return <p className="py-10 text-center text-lg text-muted-foreground" data-testid="claim-loading">{t("pz.loading")}</p>;

  return (
    <div className="flex flex-col gap-5" data-testid="claim-page">
      <div className="flex items-end justify-between gap-2">
        <h2 className="text-2xl font-bold text-foreground" lang="hi">{t("pz.title")}</h2>
        <p className="pb-0.5 text-base font-medium text-muted-foreground" data-testid="claim-month">{t("pz.month", { m: monthName })}</p>
      </div>

      <MoneyMeter />
      <dl className="grid grid-cols-3 gap-2 text-center" data-testid="claim-totals">
        <Stat label={t("pz.total")} value={summary.total} id="total" />
        <Stat label={t("pz.approved")} value={summary.approved} id="approved" />
        <Stat label={t("pz.pending")} value={summary.pending} id="pending" />
      </dl>
      <button type="button" onClick={say} data-testid="speak-summary" className="flex min-h-12 items-center justify-center gap-2 rounded-2xl border border-border bg-card text-base font-medium text-primary">
        <Volume2 className="size-5" aria-hidden />
        {t("pz.listen")}
      </button>
      <p className="sr-only" data-testid="summary-text">{summaryText}</p>

      {unclaimed.length > 0 && (
        <section aria-labelledby="h-unclaimed" className="flex flex-col gap-3">
          <h3 id="h-unclaimed" className="text-xl font-bold">{t("pz.unclaimed.title")}</h3>
          <ul className="flex flex-col gap-3">
            {unclaimed.map((u) => (
              <UnclaimedCard
                key={`${u.kind}:${u.beneficiaryId}:${u.dueDate}`}
                item={u}
                onDismiss={() => {
                  const next = [...dismissed, `${u.kind}:${u.beneficiaryId}:${u.dueDate}`];
                  setDismissed(next);
                  localStorage.setItem(K_NO, JSON.stringify(next));
                }}
              />
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="h-proof" className="flex flex-col gap-3">
        <h3 id="h-proof" className="text-xl font-bold">{t("pz.proof.title")} <span data-testid="missing-count" className="text-muted-foreground">({missing.length})</span></h3>
        {missing.length ? (
          <ul className="flex flex-col gap-3" data-testid="missing-list">
            {missing.map((m) => <ProofCapture key={m.line.id} line={m.line} missing={m.missing} />)}
          </ul>
        ) : (
          <p className="flex items-center gap-2 text-lg" style={{ color: "var(--eb-success)" }}>
            <CheckCircle2 className="size-6" aria-hidden />{t("pz.proof.none")}
          </p>
        )}
        <p className="text-sm text-muted-foreground">{t("pz.note")}</p>
      </section>

      <section aria-labelledby="h-lines" className="flex flex-col gap-3">
        <h3 id="h-lines" className="text-xl font-bold">{t("pz.lines.title")} <span className="text-muted-foreground">({lines.length})</span></h3>
        {lines.length === 0 && <p className="rounded-2xl border border-dashed border-border p-5 text-lg text-muted-foreground" data-testid="claim-empty">{t("pz.lines.empty")}</p>}
        {approvedCount > 0 && (
          <button
            type="button"
            data-testid="approved-toggle"
            aria-expanded={showApproved}
            onClick={() => setShowApproved((v) => !v)}
            className="flex min-h-12 items-center justify-center gap-2 rounded-2xl border border-border bg-card text-base font-medium text-foreground"
          >
            {showApproved ? <ChevronUp className="size-5" aria-hidden /> : <ChevronDown className="size-5" aria-hidden />}
            {showApproved ? t("pz.approved.hide") : t("pz.approved.show", { n: approvedCount })}
          </button>
        )}
        {grouped.map(([code, ls]) => (
          <ul key={code} className="flex flex-col gap-3" data-testid={`group-${code}`}>
            {ls.map((l) => <ClaimLineRow key={l.id} line={l} />)}
          </ul>
        ))}
      </section>

      <section className="flex flex-col gap-2 pb-2">
        {readyMissing > 0 && <p className="text-base" style={{ color: "var(--eb-warning)" }}>{t("pz.send.missingNote", { n: readyMissing })}</p>}
        <button
          type="button"
          disabled={!ready1.length || sending}
          onClick={send}
          data-testid="send-anm"
          className="flex min-h-16 items-center justify-center gap-2 rounded-2xl bg-primary text-xl font-bold text-primary-foreground disabled:opacity-50"
        >
          <Send className="size-6" aria-hidden />
          {t("pz.send")}{ready1.length ? ` (${ready1.length})` : ""}
        </button>
        {!ready1.length && <p className="text-center text-sm text-muted-foreground">{t("pz.send.none")}</p>}
        <Link href="/print/claim" data-testid="print-claim" className="flex min-h-12 items-center justify-center gap-2 rounded-2xl border border-border bg-card text-base font-medium text-foreground">
          <Printer className="size-5" aria-hidden />
          {t("pz.print")}
        </Link>
      </section>
    </div>
  );
}

function Stat({ label, value, id }: { label: string; value: number; id: string }) {
  return (
    <div className="rounded-2xl border border-border bg-card px-2 py-3">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="text-xl font-bold" data-testid={`stat-${id}`}>{inr(value)}</dd>
    </div>
  );
}
