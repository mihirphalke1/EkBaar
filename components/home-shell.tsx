"use client";
import { useEffect, useState } from "react";
import { getDb } from "@/lib/db";
import { ensureSeeded, resetDemoData } from "@/lib/seed";
import { Button } from "@/components/ui/button";

export function HomeShell() {
  const [count, setCount] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);

  async function refresh() {
    setCount(await getDb().beneficiaries.count());
  }
  useEffect(() => {
    const pin = new URLSearchParams(window.location.search).get("demoToday");
    ensureSeeded(getDb(), pin).then(refresh).catch(() => setCount(0));
  }, []);

  async function reset() {
    setBusy(true);
    const pin = new URLSearchParams(window.location.search).get("demoToday");
    await resetDemoData(getDb(), pin);
    await refresh();
    setBusy(false);
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col gap-6 px-5 py-8">
      <header>
        <h1 className="text-3xl font-bold text-primary">EkBaar</h1>
        <p className="text-muted-foreground">एक बार बोलिए, सब दर्ज हो जाएगा।</p>
      </header>
      <section className="rounded-xl border bg-card p-5" aria-live="polite">
        <p className="text-sm text-muted-foreground">आपके गाँव की लाभार्थी</p>
        <p className="text-4xl font-bold" data-testid="beneficiary-count">{count ?? "…"}</p>
        <p className="text-sm text-muted-foreground">Jambhulpada, Wada, Palghar (demo)</p>
      </section>
      <Button variant="outline" onClick={reset} disabled={busy} data-testid="reset-demo">
        Reset demo data
      </Button>
      <p className="text-xs text-muted-foreground">EkBaar prototype. Not an official government format.</p>
    </main>
  );
}
