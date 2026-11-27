"use client";
import { useState } from "react";
import { Check, IndianRupee, Loader2 } from "lucide-react";
import { useApp } from "@/components/app-provider";
import { showToast } from "@/components/toast";
import { EARNED_EVENT } from "@/components/money-meter";
import { getDb } from "@/lib/db";
import { confirmUnclaimed } from "@/lib/claims";
import { inr } from "@/lib/i18n";
import type { Unclaimed } from "@/lib/rules";

/** "Earned but not claimed": one prompt, two big buttons. Confirming saves a late-entry event and its claim line. */
export function UnclaimedCard({ item, onDismiss }: { item: Unclaimed; onDismiss: () => void }) {
  const { t, lang, settings } = useApp();
  const [busy, setBusy] = useState(false);
  async function yes() {
    setBusy(true);
    try {
      const out = await confirmUnclaimed(getDb(), item, settings);
      if (out.added > 0) {
        window.dispatchEvent(new CustomEvent(EARNED_EVENT, { detail: out.added }));
        showToast({ title: t("pz.unclaimed.added", { amt: inr(out.added) }) });
      }
    } finally {
      setBusy(false);
    }
  }
  return (
    <li data-testid="unclaimed-card" data-kind={item.kind} data-ben={item.beneficiaryId} className="rounded-2xl border-2 p-4" style={{ borderColor: "var(--eb-accent)", background: "var(--eb-accent-50)" }}>
      <p className="flex items-center gap-2 text-xl font-bold text-foreground">
        <IndianRupee className="size-6" style={{ color: "var(--eb-accent)" }} aria-hidden />
        {t("pz.unclaimed.amt", { amt: inr(item.amount) })}
      </p>
      <p className="mt-2 text-lg text-foreground" lang={lang === "mr" ? "mr" : lang === "en" ? "en" : "hi"} data-testid="unclaimed-prompt">{item.prompt[lang]}</p>
      <p className="mt-1 text-sm text-muted-foreground">{t("pz.unclaimed.late")}</p>
      <div className="mt-3 grid gap-2">
        <button type="button" disabled={busy} onClick={yes} data-testid="unclaimed-yes" className="flex min-h-14 items-center justify-center gap-2 rounded-2xl text-lg font-bold text-white disabled:opacity-60" style={{ background: "var(--eb-success)" }}>
          {busy ? <Loader2 className="size-6 animate-spin" aria-hidden /> : <Check className="size-6" aria-hidden />}
          {t("pz.unclaimed.yes")}
        </button>
        <button type="button" onClick={onDismiss} data-testid="unclaimed-no" className="min-h-12 rounded-2xl border border-border bg-card text-base font-medium text-foreground">
          {t("pz.unclaimed.no")}
        </button>
      </div>
    </li>
  );
}
