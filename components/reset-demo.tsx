"use client";
import { useState } from "react";
import { RotateCcw } from "lucide-react";
import { useApp } from "@/components/app-provider";

/** "Reset demo data", behind a confirm so a shared phone cannot wipe it by accident. */
export function ResetDemo() {
  const { reset, t } = useApp();
  const [ask, setAsk] = useState(false);
  const [busy, setBusy] = useState(false);
  if (ask) {
    return (
      <div className="rounded-2xl border border-border bg-card p-4 text-left" role="alertdialog" aria-label={t("reset.confirm")}>
        <p className="font-medium text-foreground">{t("reset.confirm")}</p>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <button
            type="button"
            data-testid="reset-demo-yes"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              await reset();
              window.location.reload();
            }}
            className="min-h-12 rounded-xl bg-primary px-3 font-medium text-primary-foreground"
          >
            {t("reset.yes")}
          </button>
          <button type="button" onClick={() => setAsk(false)} className="min-h-12 rounded-xl border border-border px-3 font-medium text-foreground">
            {t("confirm.cancel")}
          </button>
        </div>
      </div>
    );
  }
  return (
    <button
      type="button"
      data-testid="reset-demo"
      onClick={() => setAsk(true)}
      className="inline-flex min-h-12 items-center gap-2 rounded-xl border border-border px-4 font-medium text-foreground"
    >
      <RotateCcw className="size-5" aria-hidden />
      {t("reset")}
    </button>
  );
}
