"use client";
import { useState } from "react";
import { Check, CornerUpLeft, MessageSquareText } from "lucide-react";
import { useApp } from "@/components/app-provider";
import { Avatar } from "@/components/avatar";
import { StatusPill } from "@/components/claim-line";
import { ProofZoom } from "@/components/anm/proof-zoom";
import { getDb, type ClaimLine, type VisitEvent } from "@/lib/db";
import { setLineStatus } from "@/lib/claims";
import { dateShort, inr, type Key } from "@/lib/i18n";
import { isMissingProof, lineState } from "@/lib/rules";
import { showToast } from "@/components/toast";

/** Wraps each source quote found inside the spoken text in <mark>, so Vandana sees the exact words. */
function Spoken({ text, quotes }: { text: string; quotes: string[] }) {
  const hits = quotes.filter((q) => q && text.includes(q));
  if (!hits.length) return <>{text}</>;
  const re = new RegExp(`(${hits.map((q) => q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})`, "g");
  return (
    <>
      {text.split(re).map((part, i) =>
        hits.includes(part) ? <mark key={i} className="rounded px-0.5" style={{ background: "var(--eb-primary-50)", color: "var(--eb-primary)" }}>{part}</mark> : <span key={i}>{part}</span>,
      )}
    </>
  );
}

export function AnmLineRow({ line }: { line: ClaimLine }) {
  const { t, lang, bens, events, proofs } = useApp();
  const [open, setOpen] = useState(false);
  const [remark, setRemark] = useState(line.anmRemark ?? "");
  const [busy, setBusy] = useState(false);
  const ben = bens.find((b) => b.id === line.beneficiaryId);
  const mine = proofs.filter((p) => p.claimLineId === line.id);
  const missing = isMissingProof(line, proofs);
  const trig: VisitEvent[] = events.filter((e) => line.triggerEventIds.includes(e.id));
  const late = trig.some((e) => e.lateEntry);
  const last = trig.reduce<VisitEvent | undefined>((a, e) => (!a || e.date > a.date ? e : a), undefined);
  const quotes = trig.flatMap((e) => Object.values(e.sourceQuotes ?? {}));
  const spoken = trig.find((e) => e.rawText)?.rawText ?? "";
  const notSent = line.status === "ready";
  const approved = line.status === "approved";

  const run = async (status: "approved" | "query") => {
    if (status === "query" && !remark.trim()) { setOpen(true); showToast({ title: (t("anm.remark.needed")) }); return; }
    setBusy(true);
    try {
      await setLineStatus(getDb(), line, status, remark.trim() || undefined);
      showToast({ title: status === "approved" ? t("anm.approved") : t("anm.queried") });
      setOpen(false);
    } finally { setBusy(false); }
  };

  return (
    <li data-testid="anm-line" data-id={line.id} data-code={line.itemCode} data-status={line.status} className="rounded-2xl border border-border bg-card p-4">
      <div className="grid gap-3 lg:grid-cols-[minmax(0,1.3fr)_88px_minmax(0,2fr)_minmax(0,1fr)] lg:items-start">
        <div className="flex items-start gap-3">
          <Avatar name={ben?.name ?? "?"} size={40} />
          <div className="min-w-0">
            <p className="truncate text-base font-bold" data-testid="anm-ben">{ben?.name ?? line.beneficiaryId}</p>
            <p className="text-sm text-muted-foreground">
              {t(`pz.item.${line.itemCode}` as Key)}
              {last ? ` · ${dateShort(last.date, lang)}` : ""}
              {ben ? ` · ${ben.hamlet}` : ""}
            </p>
            <div className="mt-1 flex flex-wrap gap-1.5">
              <StatusPill state={lineState(line, proofs)} />
              {late && <Flag tone="warning">{t("anm.flag.late")}</Flag>}
              {missing && <Flag tone="danger">{t("anm.flag.missing")}</Flag>}
              {notSent && <Flag tone="info">{t("anm.flag.notSent")}</Flag>}
            </div>
          </div>
        </div>
        <p className="text-xl font-bold lg:text-right" data-testid="anm-amount">{inr(line.amount)}</p>
        <div data-testid="source-quote" className="min-w-0 text-base italic text-foreground">
          {spoken ? (
            <p>&ldquo;<Spoken text={spoken} quotes={quotes} />&rdquo;</p>
          ) : quotes.length ? (
            <p>{quotes.map((q) => `"${q}"`).join(" ")}</p>
          ) : (
            <p className="not-italic text-muted-foreground">{t("anm.quote.none")}</p>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {mine.length ? mine.map((p) => <ProofZoom key={p.id} proof={p} />) : <span className="text-sm text-muted-foreground">{t("anm.proof.none")}</span>}
        </div>
      </div>

      {line.anmRemark && !open && (
        <p className="mt-3 rounded-xl px-3 py-2 text-base" style={{ background: "var(--eb-warning-50)", color: "var(--eb-warning)" }} data-testid="anm-saved-remark">{line.anmRemark}</p>
      )}

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          data-testid="anm-approve"
          disabled={busy || approved || missing}
          title={missing ? t("anm.approveBlocked") : undefined}
          onClick={() => void run("approved")}
          className="flex min-h-12 items-center gap-2 rounded-xl px-5 text-base font-semibold text-white disabled:opacity-50"
          style={{ background: "var(--eb-success)" }}
        >
          <Check className="size-5" aria-hidden />
          {approved ? t("anm.approved") : t("anm.approve")}
        </button>
        <button
          type="button"
          data-testid="anm-query"
          disabled={busy}
          aria-expanded={open}
          onClick={() => setOpen((o) => !o)}
          className="flex min-h-12 items-center gap-2 rounded-xl border border-border bg-card px-5 text-base font-semibold"
        >
          <MessageSquareText className="size-5" aria-hidden />
          {t("anm.query")}
        </button>
        {missing && <span className="text-sm" style={{ color: "var(--eb-warning)" }}>{t("anm.approveBlocked")}</span>}
      </div>

      {open && (
        <div className="mt-3 rounded-xl bg-secondary p-3" data-testid="remark-panel">
          <label htmlFor={`remark-${line.id}`} className="text-sm font-semibold">{t("anm.remark.label")}</label>
          <textarea
            id={`remark-${line.id}`}
            data-testid="remark-input"
            rows={3}
            lang={lang === "mr" ? "mr" : lang === "en" ? "en" : "hi"}
            value={remark}
            onChange={(e) => setRemark(e.target.value)}
            placeholder={t("anm.remark.placeholder")}
            className="mt-1 w-full rounded-xl border border-border bg-card p-3 text-lg"
          />
          <p data-testid="remark-hint" className="mt-1 text-sm text-muted-foreground">{t("anm.remark.hint")}</p>
          <button
            type="button"
            data-testid="anm-query-send"
            disabled={busy}
            onClick={() => void run("query")}
            className="mt-2 flex min-h-12 items-center gap-2 rounded-xl px-5 text-base font-semibold"
            style={{ background: "var(--eb-danger-50)", color: "var(--eb-danger)" }}
          >
            <CornerUpLeft className="size-5" aria-hidden />
            {t("anm.query.send")}
          </button>
        </div>
      )}
    </li>
  );
}

function Flag({ tone, children }: { tone: "warning" | "danger" | "info"; children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center rounded-full px-2.5 py-1 text-sm font-semibold" style={{ color: `var(--eb-${tone})`, background: `var(--eb-${tone}-50)` }}>
      {children}
    </span>
  );
}
