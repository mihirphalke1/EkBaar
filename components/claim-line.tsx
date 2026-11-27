"use client";
import { useEffect, useState } from "react";
import { CheckCircle2, Clock, FileWarning, HelpCircle, Send, ImageIcon, ChevronDown } from "lucide-react";
import { useApp } from "@/components/app-provider";
import { Avatar } from "@/components/avatar";
import { dateShort, inr, proofLabel, type Key } from "@/lib/i18n";
import { lineState, type LineState } from "@/lib/rules";
import type { ClaimLine, Proof, VisitEvent } from "@/lib/db";

const PILL: Partial<Record<LineState, { key: Key; Icon: typeof Clock; fg: string; bg: string }>> = {
  ready: { key: "pz.status.ready", Icon: Clock, fg: "var(--eb-primary)", bg: "var(--eb-primary-50)" },
  submitted: { key: "pz.status.submitted", Icon: Send, fg: "var(--eb-primary)", bg: "var(--eb-primary-50)" },
  approved: { key: "pz.status.approved", Icon: CheckCircle2, fg: "var(--eb-success)", bg: "var(--eb-success-50)" },
  query: { key: "pz.status.query", Icon: HelpCircle, fg: "var(--eb-danger)", bg: "var(--eb-danger-50)" },
  missing_proof: { key: "pz.status.missing", Icon: FileWarning, fg: "var(--eb-warning)", bg: "var(--eb-warning-50)" },
};

export function StatusPill({ state }: { state: LineState }) {
  const { t } = useApp();
  const p = PILL[state] ?? PILL.ready!;
  return (
    <span data-testid="status-pill" data-state={state} className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-semibold" style={{ color: p.fg, background: p.bg }}>
      <p.Icon className="size-4" aria-hidden />
      {t(p.key)}
    </span>
  );
}

/** Photo thumbnail from a stored Blob. Revokes the object URL when it goes away. */
export function ProofThumb({ proof, alt }: { proof: Proof; alt: string }) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!proof.blob) return;
    const u = URL.createObjectURL(proof.blob);
    // Object URLs are a browser resource created in the effect and revoked on cleanup.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [proof.blob]);
  if (!url) return null;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={url} alt={alt} data-testid="proof-thumb" className="size-14 rounded-xl border border-border object-cover" />;
}

export function ClaimLineRow({ line }: { line: ClaimLine }) {
  const { t, lang, bens, events, proofs } = useApp();
  const [why, setWhy] = useState(false);
  const ben = bens.find((b) => b.id === line.beneficiaryId);
  const mine = proofs.filter((p) => p.claimLineId === line.id);
  const state = lineState(line, proofs);
  const trig: VisitEvent[] = events.filter((e) => line.triggerEventIds.includes(e.id));
  const last = trig.reduce<VisitEvent | undefined>((a, e) => (!a || e.date > a.date ? e : a), undefined);
  const quotes = trig.flatMap((e) => Object.values(e.sourceQuotes ?? {}));
  const kindLabel = t(`pz.item.${line.itemCode}` as Key);

  return (
    <li data-testid="claim-line" data-id={line.id} data-code={line.itemCode} data-state={state} className="rounded-2xl border border-border bg-card p-4">
      <div className="flex items-start gap-3">
        <Avatar name={ben?.name ?? "?"} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-lg font-bold text-foreground">{ben?.name ?? line.beneficiaryId}</p>
          <p className="text-sm text-muted-foreground">
            {kindLabel}
            {last ? ` · ${dateShort(last.date, lang)}` : ""}
          </p>
        </div>
        <p className="text-xl font-bold text-foreground" data-testid="line-amount">{inr(line.amount)}</p>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <StatusPill state={state} />
        {mine.some((p) => p.blob) ? (
          mine.filter((p) => p.blob).map((p) => <ProofThumb key={p.id} proof={p} alt={t("pz.proof.alt", { what: proofLabel(t, p.kind) })} />)
        ) : mine.length ? (
          <span className="inline-flex items-center gap-1.5 text-sm text-muted-foreground"><ImageIcon className="size-4" aria-hidden />{t("pz.proof.have")}</span>
        ) : null}
      </div>
      {line.anmRemark && (
        <p className="mt-3 rounded-xl px-3 py-2 text-base" style={{ background: "var(--eb-warning-50)", color: "var(--eb-warning)" }} data-testid="anm-remark">
          {t("pz.remark", { text: line.anmRemark })}
        </p>
      )}
      <button type="button" onClick={() => setWhy((w) => !w)} aria-expanded={why} data-testid="why-toggle" className="mt-2 flex min-h-12 items-center gap-1 text-base font-medium text-primary">
        {why ? t("pz.why.hide") : t("pz.why")}
        <ChevronDown className={`size-4 transition-transform ${why ? "rotate-180" : ""}`} aria-hidden />
      </button>
      {why && (
        <div className="rounded-xl bg-secondary px-3 py-2 text-base" data-testid="why-body">
          {trig.length ? (
            <>
              {trig.map((e) => e.rawText && <p key={e.id} className="italic">&ldquo;{e.rawText}&rdquo;</p>)}
              {!trig.some((e) => e.rawText) && quotes.length > 0 && <p className="italic">{quotes.map((q) => `"${q}"`).join(" ")}</p>}
              {trig.some((e) => e.lateEntry) && <p className="text-muted-foreground">{t("pz.why.late", { d: dateShort(trig.find((e) => e.lateEntry)!.date, lang) })}</p>}
            </>
          ) : (
            <p className="text-muted-foreground">{t("pz.why.none")}</p>
          )}
        </div>
      )}
    </li>
  );
}
