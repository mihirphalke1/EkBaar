"use client";
import { useRef, useState } from "react";
import { Camera, FileWarning, Loader2 } from "lucide-react";
import { useApp } from "@/components/app-provider";
import { Avatar } from "@/components/avatar";
import { showToast } from "@/components/toast";
import { getDb, type ClaimLine } from "@/lib/db";
import { attachProof } from "@/lib/claims";
import { inr, proofLabel, type Key } from "@/lib/i18n";

/** One missing-proof row: who, what is needed, and a big camera button (opens the rear camera on Android). */
export function ProofCapture({ line, missing }: { line: ClaimLine; missing: string[] }) {
  const { t, bens } = useApp();
  const ben = bens.find((b) => b.id === line.beneficiaryId);
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(false);

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    setBusy(true);
    setErr(false);
    try {
      await attachProof(getDb(), line, missing[0] ?? "photo", f);
      showToast({ title: t("pz.proof.saved") });
    } catch {
      setErr(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <li data-testid="missing-row" data-id={line.id} className="rounded-2xl border bg-card p-4" style={{ borderColor: "var(--eb-warning)" }}>
      <div className="flex items-start gap-3">
        <Avatar name={ben?.name ?? "?"} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-lg font-bold">{ben?.name ?? line.beneficiaryId}</p>
          <p className="text-sm text-muted-foreground">{t(`pz.item.${line.itemCode}` as Key)}</p>
        </div>
        <p className="text-xl font-bold">{inr(line.amount)}</p>
      </div>
      <p className="mt-2 flex items-center gap-2 text-base font-medium" style={{ color: "var(--eb-warning)" }}>
        <FileWarning className="size-5" aria-hidden />
        {t("pz.proof.need", { what: missing.map((m) => proofLabel(t, m)).join(", ") })}
      </p>
      <input ref={input} type="file" accept="image/*" capture="environment" className="sr-only" tabIndex={-1} data-testid="proof-input" aria-label={t("pz.proof.photo")} onChange={onFile} />
      <button
        type="button"
        disabled={busy}
        onClick={() => input.current?.click()}
        data-testid="photo-btn"
        className="mt-3 flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl border-2 border-primary bg-card text-lg font-bold text-primary disabled:opacity-60"
      >
        {busy ? <Loader2 className="size-6 animate-spin" aria-hidden /> : <Camera className="size-6" aria-hidden />}
        {busy ? t("pz.proof.saving") : t("pz.proof.photo")}
      </button>
      {err && <p role="alert" className="mt-2 text-base" style={{ color: "var(--eb-danger)" }}>{t("bolo.nothing")}</p>}
    </li>
  );
}
