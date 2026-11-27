"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { liveQuery } from "dexie";
import { getDb, type Beneficiary, type ClaimLine, type Proof, type Settings, type SyncItem, type VisitEvent } from "@/lib/db";
import { ensureSeeded, resetDemoData } from "@/lib/seed";
import { demoToday } from "@/lib/dates";
import { deriveClaimLines, mergeClaimLines, monthSummary, monthOf, type MonthSummary } from "@/lib/rules";
import { t as translate, type Key, type Lang } from "@/lib/i18n";

interface Ctx {
  ready: boolean;
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (key: Key, vars?: Record<string, string | number>) => string;
  today: string;
  month: string;
  settings?: Settings;
  bens: Beneficiary[];
  events: VisitEvent[];
  lines: ClaimLine[];
  proofs: Proof[];
  summary: MonthSummary;
  pendingSync: number;
  online: boolean;
  reset: () => Promise<void>;
}

const AppCtx = createContext<Ctx | null>(null);
export const useApp = () => {
  const c = useContext(AppCtx);
  if (!c) throw new Error("AppProvider missing");
  return c;
};

function useTable<T>(read: () => Promise<T>, initial: T, enabled: boolean): T {
  const [v, setV] = useState<T>(initial);
  useEffect(() => {
    if (!enabled) return;
    const sub = liveQuery(read).subscribe({ next: setV, error: () => {} });
    return () => sub.unsubscribe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled]);
  return v;
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [lang, setLangState] = useState<Lang>("hi");
  const [online, setOnline] = useState(true);
  const db = getDb();

  useEffect(() => {
    const stored = localStorage.getItem("ekbaar.lang");
    /* eslint-disable react-hooks/set-state-in-effect -- one-time hydration of language and online state after mount */
    if (stored === "hi" || stored === "mr" || stored === "en") setLangState(stored);
    const pin = new URLSearchParams(window.location.search).get("demoToday");
    ensureSeeded(db, pin).catch(() => {}).finally(() => setReady(true));
    const up = () => setOnline(navigator.onLine);
    up();
    /* eslint-enable react-hooks/set-state-in-effect */
    window.addEventListener("online", up);
    window.addEventListener("offline", up);
    return () => {
      window.removeEventListener("online", up);
      window.removeEventListener("offline", up);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang === "mr" ? "mr" : lang === "en" ? "en" : "hi";
  }, [lang]);

  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    localStorage.setItem("ekbaar.lang", l);
  }, []);

  const settings = useTable<Settings | undefined>(() => db.settings.get("main"), undefined, ready);
  const bens = useTable<Beneficiary[]>(() => db.beneficiaries.toArray(), [], ready);
  const events = useTable<VisitEvent[]>(() => db.events.toArray(), [], ready);
  const stored = useTable<ClaimLine[]>(() => db.claimLines.toArray(), [], ready);
  const proofs = useTable<Proof[]>(() => db.proofs.toArray(), [], ready);
  const queue = useTable<SyncItem[]>(() => db.syncQueue.toArray(), [], ready);

  const today = demoToday(settings?.demoToday);
  const month = monthOf(today);

  const { lines, summary } = useMemo(() => {
    const cur = stored.filter((l) => l.month === month);
    const merged = mergeClaimLines(cur, deriveClaimLines(events, bens, month, settings, cur));
    return { lines: merged, summary: monthSummary(merged, proofs, month) };
  }, [stored, events, bens, proofs, settings, month]);

  const pending = queue.filter((q) => !q.syncedAt);
  const syncing = useRef(false);
  useEffect(() => {
    if (!online || !pending.length || syncing.current) return;
    syncing.current = true;
    fetch("/api/sync", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ items: pending.map((p) => ({ id: p.id, type: p.type })) }) })
      .then((r) => (r.ok ? db.syncQueue.bulkPut(pending.map((p) => ({ ...p, syncedAt: Date.now() }))) : undefined))
      .catch(() => {})
      .finally(() => { syncing.current = false; });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [online, pending.length]);

  const reset = useCallback(async () => {
    const pin = new URLSearchParams(window.location.search).get("demoToday");
    await resetDemoData(db, pin);
    ["ekbaar.draft.text", "ekbaar.draft.cards", "ekbaar.coach", "ekbaar.try"].forEach((k) => localStorage.removeItem(k));
  }, [db]);

  const value: Ctx = {
    ready, lang, setLang,
    t: (key, vars) => translate(lang, key, vars),
    today, month, settings, bens, events, lines, proofs, summary,
    pendingSync: pending.length, online, reset,
  };
  return <AppCtx.Provider value={value}>{children}</AppCtx.Provider>;
}
