"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ClipboardCheck } from "lucide-react";
import { useApp } from "@/components/app-provider";
import { BoloBox } from "@/components/bolo-box";
import { MoneyMeter, EARNED_EVENT } from "@/components/money-meter";
import { ConfirmSheet } from "@/components/confirm-sheet";
import { DueList } from "@/components/due-list";
import { InstallCard } from "@/components/install-card";
import { BackgroundBeams } from "@/components/ui/background-beams";
import { CoachCard } from "@/components/coach-card";
import { showToast } from "@/components/toast";
import { extract } from "@/lib/extract";
import { getDb } from "@/lib/db";
import { speakOrNote } from "@/components/use-speak";
import { spokenDue, spokenMonthTotal, spokenSaved } from "@/lib/speech-text";
import { inr, dateShort } from "@/lib/i18n";
import { nextDueVisits,  } from "@/lib/rules";
import { applyFix } from "@/lib/card-utils";
import { cardsFromResult, saveCard, undoSave, type Card } from "@/lib/visits";

const K_TEXT = "ekbaar.draft.text";
const K_CARDS = "ekbaar.draft.cards";
const K_TRY = "ekbaar.try";

export default function TodayPage() {
  const app = useApp();
  const { t, lang, bens, settings, today, summary, ready } = app;
  const router = useRouter();
  const [text, setTextState] = useState("");
  const [via, setVia] = useState<"mic" | "typed">("typed");
  const [cards, setCards] = useState<Card[]>([]);
  const [open, setOpen] = useState(true);
  const [busy, setBusy] = useState(false);
  const [engine, setEngine] = useState<"rules" | "gemini" | undefined>();
  const [note, setNote] = useState<string | null>(null);
  const [showTry, setShowTry] = useState(true);
  const [restored, setRestored] = useState(false);
  const lastParsed = useRef("");
  const seq = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const live = useRef({ cards, bens, today, text, via, lang });
  live.current = { cards, bens, today, text, via, lang };

  // Drafts: Bolo text and unconfirmed cards survive reload and navigation.
  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect -- one-time hydration from localStorage after mount */
    try {
      const tx = localStorage.getItem(K_TEXT) ?? "";
      const cs = JSON.parse(localStorage.getItem(K_CARDS) ?? "[]") as Card[];
      if (tx || cs.length) {
        setTextState(tx);
        setCards(cs);
        lastParsed.current = tx;
        if (tx || cs.length) setNote(t("bolo.draftBack"));
      }
      setShowTry(localStorage.getItem(K_TRY) !== "hidden");
    } catch { /* ignore a bad draft */ }
    setRestored(true);
    /* eslint-enable react-hooks/set-state-in-effect */
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (!restored) return;
    localStorage.setItem(K_CARDS, JSON.stringify(cards));
  }, [cards, restored]);

  const run = useCallback(async (txt: string, explicit: boolean) => {
    const me = ++seq.current;
    if (!txt.trim()) { if (explicit) setNote(t("bolo.empty")); return; }
    setBusy(true);
    const { bens: b, today: td, cards: current } = live.current;
    const res = await extract(txt, b, { today: td });
    if (me !== seq.current) return; // newer text arrived while we were thinking
    setBusy(false);
    lastParsed.current = txt;
    setEngine(res.engine);
    if (res.kind === "events") {
      if (!res.events.length) { setNote(t("bolo.nothing")); return; }
      setNote(null);
      setCards(cardsFromResult(res, txt, live.current.via));
      setOpen(true);
    } else if (res.kind === "intent") {
      setNote(null);
      if (res.intent === "DUE_TODAY") {
        setNote(t("answer.due"));
        document.getElementById("due-list")?.scrollIntoView({ behavior: "smooth" });
        void speakOrNote((vl) => spokenDue(vl), live.current.lang);
      } else if (res.intent === "MONTH_TOTAL") {
        const msg = t("answer.month", { amt: inr(summaryRef.current) });
        setNote(msg);
        void speakOrNote((vl) => spokenMonthTotal(summaryRef.current, vl), live.current.lang);
      } else {
        router.push("/claim?speak=1");
      }
    } else if (res.kind === "confirm" && current.length) {
      // "haan" / "nahi" typed or dictated into the Bolo box answers the card on screen.
      const first = current[0];
      const source = first.rawText.split(" | ")[0];
      setTextState(source);
      lastParsed.current = source;
      if (res.value === "yes") void confirmCard(first);
      else {
        setOpen(true);
        if (res.correction) {
          const out = applyFix(first, txt, res);
          setCards((cs) => cs.map((c) => (c.id === first.id ? { ...out.card, editing: !out.changed.length } : c)));
        } else setCards((cs) => cs.map((c) => (c.id === first.id ? { ...c, editing: true } : c)));
      }
    } else {
      setNote(t("bolo.nothing"));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [router, t]);

  const summaryRef = useRef(summary.total);
  summaryRef.current = summary.total;

  /** Every path (Wispr Flow, phone mic, typing, sample chip) comes through here, then parses after 800 ms of quiet. */
  const setText = useCallback((v: string, how: "mic" | "typed") => {
    setTextState(v);
    setVia(how);
    setNote(null); // an old hint ("say something first", "not understood") must not outlive the text it was about
    localStorage.setItem(K_TEXT, v);
    if (timer.current) clearTimeout(timer.current);
    if (v.trim() && v !== lastParsed.current) {
      timer.current = setTimeout(() => void run(v, false), 800);
    }
  }, [run]);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  function clearDraft() {
    setTextState("");
    lastParsed.current = "";
    localStorage.setItem(K_TEXT, "");
  }

  async function confirmCard(card: Card) {
    const db = getDb();
    const out = await saveCard(db, card, settings);
    if (!out) return;
    setCards((cs) => {
      const rest = cs.filter((c) => c.id !== card.id);
      if (!rest.length) clearDraft();
      return rest;
    });
    navigator.vibrate?.(30);
    if (out.added > 0) window.dispatchEvent(new CustomEvent(EARNED_EVENT, { detail: out.added }));

    const [allEv, allBens] = await Promise.all([db.events.toArray(), db.beneficiaries.toArray()]);
    const ben = allBens.find((b) => b.id === out.event.beneficiaryId);
    const name = ben ? (lang === "mr" && ben.nameDevanagari ? ben.nameDevanagari : ben.name) : "";
    const due = nextDueVisits(allEv, allBens, today, settings).find((v) => v.beneficiaryId === out.event.beneficiaryId && v.service === out.event.service);
    let next = "";
    if (due?.service === "ANC") next = t("saved.nextAnc", { name, n: due.number });
    else if (due?.dueDate) {
      const what = due.service === "HBNC" ? t("reg.day", { n: due.number }) : `${due.number} ${lang === "en" ? "months" : lang === "mr" ? "महिने" : "mahine"}`;
      next = t("saved.next", { name, what, when: dateShort(due.dueDate, lang) });
    }
    const earned = out.added > 0 ? t("saved.earned", { amt: inr(out.added) }) : "";
    showToast({
      title: t("saved"),
      detail: [earned, next].filter(Boolean).join(". "),
      actionLabel: t("saved.undo"),
      onAction: async () => {
        await undoSave(db, out);
        setCards((cs) => [{ ...card }, ...cs]);
        setOpen(true);
        showToast({ title: t("saved.undone"), ms: 2500 });
      },
    });
    void speakOrNote((vl) => spokenSaved(out.added, vl), lang);
  }

  function prefill(s: string) {
    setText(s, "typed");
    window.scrollTo({ top: 0, behavior: "smooth" });
    document.querySelector<HTMLTextAreaElement>("[data-testid=bolo-input]")?.focus();
  }

  const date = (() => {
    const [y, m, d] = today.split("-").map(Number);
    return new Intl.DateTimeFormat(lang === "mr" ? "mr-IN" : lang === "en" ? "en-IN" : "hi-IN", { weekday: "long", day: "numeric", month: "long" }).format(new Date(y, m - 1, d));
  })();
  const first = (settings?.ashaName ?? "").split(" ")[0];

  return (
    <div className="flex flex-col gap-4">
      {/* Header band: Aceternity beams behind the greeting and money card only, never behind the Bolo box or cards. */}
      <div className="relative -mx-4 -mt-4 flex flex-col gap-4 px-4 pb-1 pt-4" data-testid="aaj-band">
      <div aria-hidden className="pointer-events-none absolute inset-0" style={{ maskImage: "linear-gradient(to bottom, #000 60%, transparent)", WebkitMaskImage: "linear-gradient(to bottom, #000 60%, transparent)" }}>
        <BackgroundBeams />
      </div>
      <section className="relative" aria-label={t("greet", { name: first })} data-testid="greeting">
        <p className="text-2xl font-bold text-foreground">{ready ? t("greet", { name: first }) : t("load")}</p>
        <p className="text-sm text-muted-foreground" suppressHydrationWarning>
          {date} · {settings ? t("greet.place", { village: settings.village, block: settings.block }) : ""} ·{" "}
          <span data-testid="beneficiary-count">{ready ? bens.length : ""}</span> {t("greet.count")}
        </p>
      </section>

      <div className="relative"><MoneyMeter /></div>
      </div>

      <BoloBox
        text={text}
        setText={setText}
        onSubmit={() => { if (timer.current) clearTimeout(timer.current); void run(text, true); }}
        busy={busy}
        via={via}
        engine={engine}
        note={note}
        pending={cards.length}
        showTry={showTry && cards.length === 0}
        onHideTry={() => { setShowTry(false); localStorage.setItem(K_TRY, "hidden"); }}
      />

      <CoachCard />
      <InstallCard />

      {cards.length > 0 && !open && (
        <button
          type="button"
          data-testid="pending-cards"
          onClick={() => setOpen(true)}
          className="flex min-h-14 items-center justify-center gap-2 rounded-xl border-2 border-primary bg-card px-4 text-lg font-bold text-primary"
        >
          <ClipboardCheck className="size-6" aria-hidden />
          {t("confirm.title")} ({cards.length})
        </button>
      )}

      <DueList onPick={prefill} />

      {cards.length > 0 && open && (
        <ConfirmSheet
          cards={cards}
          onClose={() => setOpen(false)}
          onChange={(id, patch) => setCards((cs) => cs.map((c) => (c.id === id ? { ...c, ...patch } : c)))}
          onConfirm={(c) => void confirmCard(c)}
          onDiscard={(id) => setCards((cs) => { const rest = cs.filter((c) => c.id !== id); if (!rest.length) clearDraft(); return rest; })}
        />
      )}
    </div>
  );
}
