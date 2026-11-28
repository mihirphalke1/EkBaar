"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { AlertTriangle, Check, Mic, PenLine, Quote, Square, Volume2, X, UserPlus } from "lucide-react";
import { useApp } from "@/components/app-provider";
import { Avatar } from "@/components/avatar";
import { useVoice } from "@/components/use-voice";
import { extract } from "@/lib/extract";
import { getDb, type Beneficiary } from "@/lib/db";
import { cancelSpeech } from "@/lib/speech";
import { speakOrNote } from "@/components/use-speak";
import { spokenReadBack } from "@/lib/speech-text";
import { REFERRAL_TEXT, RECHECK_TEXT } from "@/lib/safety";
import { speechLang, type Lang, dateShort } from "@/lib/i18n";
import {  } from "@/lib/rules";
import { addBeneficiary, toService, type Card } from "@/lib/visits";
import { applyFix, benName, safetyOf, serviceLabel, serviceQuote, valueChips, type FixField } from "@/lib/card-utils";

interface SheetProps {
  cards: Card[];
  onChange: (id: string, patch: Partial<Card> | Card) => void;
  onConfirm: (card: Card) => void;
  onDiscard: (id: string) => void;
  onClose: () => void;
}

/** Bottom sheet with one confirm card at a time. Nothing is saved until "Haan, sahi hai". */
export function ConfirmSheet({ cards, onChange, onConfirm, onDiscard, onClose }: SheetProps) {
  const { t } = useApp();
  const card = cards[0];
  const closeRef = useRef<HTMLButtonElement>(null);
  const onCloseRef = useRef(onClose);
  useEffect(() => { onCloseRef.current = onClose; });
  // Escape closes the sheet; focus moves into it on open and returns to where it was on close.
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    closeRef.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onCloseRef.current(); };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      if (before && document.contains(before)) before.focus({ preventScroll: true });
      else document.querySelector<HTMLElement>('[data-testid="pending-cards"], [data-testid="bolo-input"]')?.focus({ preventScroll: true });
    };
  }, []);
  if (!card) return null;
  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center" data-testid="confirm-sheet">
      <button type="button" aria-label={t("confirm.cancel")} onClick={onClose} className="eb-fade absolute inset-0" style={{ background: "rgba(28,34,48,.45)" }} />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t("confirm.title")}
        className="eb-sheet relative flex max-h-[92dvh] w-full max-w-[480px] flex-col rounded-t-3xl bg-background shadow-xl"
      >
        <div className="flex items-center justify-between px-4 pt-3">
          <span className="rounded-full bg-secondary px-3 py-1 text-sm font-bold text-foreground" data-testid="confirm-count">
            {t("confirm.count", { i: 1, n: cards.length })}
          </span>
          <button ref={closeRef} type="button" onClick={onClose} aria-label={t("bolo.clear")} className="flex min-h-12 min-w-12 items-center justify-center rounded-xl text-muted-foreground">
            <X className="size-6" aria-hidden />
          </button>
        </div>
        <div className="overflow-y-auto px-4 pb-4">
          <ConfirmCard key={card.id} card={card} onChange={onChange} onConfirm={onConfirm} onDiscard={onDiscard} />
        </div>
      </div>
    </div>
  );
}

function Highlighted({ text, quote }: { text: string; quote: string | null }) {
  const i = quote ? text.indexOf(quote) : -1;
  if (!quote || i < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, i)}
      <mark data-testid="quote-mark" className="rounded px-0.5 font-bold" style={{ background: "var(--eb-accent-50)", color: "var(--eb-ink)", boxShadow: "inset 0 -3px 0 var(--eb-accent)" }}>{quote}</mark>
      {text.slice(i + quote.length)}
    </>
  );
}

function ConfirmCard({ card, onChange, onConfirm, onDiscard }: {
  card: Card;
  onChange: SheetProps["onChange"];
  onConfirm: SheetProps["onConfirm"];
  onDiscard: SheetProps["onDiscard"];
}) {
  const { t, lang, bens, settings, today } = useApp();
  const ben: Beneficiary | undefined = bens.find((b) => b.id === card.benId);
  const d = card.draft;
  const safety = safetyOf(card);
  const chips = valueChips(card);
  const [hl, setHl] = useState<string | null>(null);
  const [fix, setFix] = useState("");
  const [note, setNote] = useState<string | null>(null);
  const [heard, setHeard] = useState<string | null>(null);
  const [changed, setChanged] = useState<string | null>(null);
  const sLang = speechLang(lang);
  const text = useMemo(() => spokenReadBack(card, ben, lang), [card, ben, lang]);
  const noService = toService(d.service) === null;
  const canConfirm = !!card.benId && !noService && safety.outOfRange.length === 0 && !card.editing;

  // Read the card aloud once when it appears (numbers first). Replay with the speaker button.
  // Queued, so "Save ho gaya" for the last card finishes before this card starts. Cleanup stops only
  // this card's own speech, never newer speech.
  const spoken = useRef("");
  const speechId = useRef<number | null>(null);
  const say = (queue: boolean) => void speakOrNote((vl) => spokenReadBack(card, ben, vl), lang, { queue, onId: (id) => { speechId.current = id; } });
  useEffect(() => {
    if (!card.benId || spoken.current === text) return;
    spoken.current = text;
    say(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text, card.benId, lang]);
  // Reset `spoken` on unmount too, so a development double-mount reads the card again instead of staying silent.
  useEffect(() => () => { cancelSpeech(speechId.current); spoken.current = ""; }, []);

  function bareFix(text2: string) {
    return extract(text2, bens, { today });
  }

  async function runFix(raw: string) {
    const res = await bareFix(raw);
    const out = applyFix(card, raw, res);
    if (out.needField) { setNote(t("confirm.noField")); return; }
    if (!out.changed.length) { setNote(t("confirm.noField")); return; }
    setNote(null);
    setFix("");
    setChanged(out.changed.join(", "));
    onChange(card.id, out.card);
    setTimeout(() => setChanged(null), 2500);
  }

  const answer = useVoice(sLang, async (said) => {
    setHeard(said);
    const res = await extract(said, bens, { today });
    if (res.kind === "confirm") {
      if (res.value === "yes" && canConfirm) onConfirm(card);
      else if (res.value === "no") {
        onChange(card.id, { editing: true });
        if (res.correction) await runFix(said);
      }
    }
  });
  const fixVoice = useVoice(sLang, (said) => { setFix(said); void runFix(said); });

  const ambiguous = d.beneficiary.match === "ambiguous" && !card.benId;
  const unknown = d.beneficiary.match === "unknown" && !card.benId;

  return (
    <article className="mt-2" data-testid="confirm-card">
      {/* who + what */}
      <div className="flex items-start gap-3">
        <Avatar name={ben?.name ?? (d.beneficiary.spoken || "?")} />
        <div className="min-w-0 flex-1">
          <h3 className="text-2xl font-bold leading-tight text-foreground" data-testid="card-name">
            {ambiguous || unknown ? d.beneficiary.spoken || "?" : benName(ben, card, lang)}
          </h3>
          {ben && (ben.husbandOrParent || ben.hamlet) && (
            <p className="text-sm text-muted-foreground">{[ben.husbandOrParent, ben.hamlet].filter(Boolean).join(" · ")}</p>
          )}
          {d.beneficiary.match === "fuzzy" && (
            <p className="text-sm font-medium" style={{ color: "var(--eb-warning)" }}>{t("who.spoken", { name: d.beneficiary.spoken })}</p>
          )}
          {d.sourceQuotes.beneficiary && <Q quote={d.sourceQuotes.beneficiary} onTap={setHl} />}
        </div>
      </div>

      {ambiguous && (
        <div className="mt-3" data-testid="ambiguous">
          <p className="mb-2 text-lg font-bold">{t("who.pick")}</p>
          <div className="flex flex-col gap-2">
            {(d.beneficiary.candidates ?? []).map((id) => {
              const c = bens.find((b) => b.id === id);
              if (!c) return null;
              return (
                <button
                  key={id}
                  type="button"
                  data-testid={`pick-${id}`}
                  onClick={() => onChange(card.id, { benId: id })}
                  className="min-h-14 rounded-xl border-2 border-primary bg-card px-4 py-2 text-left text-lg font-bold text-foreground"
                >
                  {benName(c, card, lang)}
                  <span className="block text-sm font-normal text-muted-foreground">{[c.husbandOrParent, c.hamlet].filter(Boolean).join(" · ")}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {unknown && (
        <div className="mt-3 rounded-xl p-3" style={{ background: "var(--eb-warning-50)" }} data-testid="unknown-name">
          <p className="text-lg font-bold" style={{ color: "var(--eb-warning)" }}>{t("who.unknown")}</p>
          {d.beneficiary.spoken && <p className="text-base">{t("who.spoken", { name: d.beneficiary.spoken })}</p>}
          <div className="mt-2 grid grid-cols-2 gap-2">
            <button
              type="button"
              data-testid="unknown-add"
              disabled={!d.beneficiary.spoken}
              onClick={async () => {
                const b = await addBeneficiary(getDb(), d.beneficiary.spoken, d.service, settings?.area ?? "rural");
                setNote(t("who.added", { name: b.name }));
                onChange(card.id, { benId: b.id });
              }}
              className="flex min-h-14 items-center justify-center gap-2 rounded-xl bg-primary px-3 text-lg font-bold text-primary-foreground disabled:opacity-50"
            >
              <UserPlus className="size-5" aria-hidden />
              {t("who.add")}
            </button>
            <button type="button" onClick={() => onDiscard(card.id)} className="min-h-14 rounded-xl border border-border bg-card px-3 text-lg font-bold">
              {t("who.cancel")}
            </button>
          </div>
        </div>
      )}

      {/* service + values, each with the words it came from */}
      <div className="mt-3 flex flex-wrap items-start gap-2">
        <div className="flex flex-col">
          <span className="rounded-full px-4 py-1.5 text-lg font-bold" style={{ background: "var(--eb-primary-50)", color: "var(--eb-primary)" }} data-testid="service-pill">
            {serviceLabel(card, lang)}
          </span>
          {serviceQuote(card) && <Q quote={serviceQuote(card)!} onTap={setHl} />}
        </div>
        {d.flags.includes("LATE_ENTRY") && (
          <span className="rounded-full px-3 py-1.5 text-sm font-medium" style={{ background: "var(--eb-warning-50)", color: "var(--eb-warning)" }}>
            {t("flag.late")}: {dateShort(d.date, lang)}
          </span>
        )}
      </div>

      {chips.length > 0 && (
        <ul className="mt-3 grid grid-cols-2 gap-2" data-testid="value-chips">
          {chips.map((c) => {
            const picked = card.editing && card.fixField === c.id;
            return (
              <li key={c.id} className={changed && picked ? "eb-flash rounded-xl" : ""}>
                <button
                  type="button"
                  data-testid={`chip-${c.id}`}
                  onClick={() => (card.editing ? onChange(card.id, { fixField: c.id as FixField }) : setHl(c.quote ?? null))}
                  className="w-full rounded-xl border-2 bg-card p-2 text-left"
                  style={{ borderColor: c.bad ? "var(--eb-danger)" : picked ? "var(--eb-primary)" : "var(--eb-border)" }}
                >
                  <span className="block text-sm text-muted-foreground">{t(c.labelKey)}</span>
                  <span className="block text-3xl font-bold leading-none text-foreground" data-testid={`val-${c.id}`}>{c.value}</span>
                  {c.quote && <span className="mt-1 block text-sm italic text-muted-foreground" data-testid={`quote-${c.id}`}>&ldquo;{c.quote}&rdquo;</span>}
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {changed && <p role="status" className="mt-2 text-base font-medium" style={{ color: "var(--eb-success)" }}>{t("confirm.fixed", { field: changed })}</p>}

      {/* what she said, with the picked quote marked */}
      <details open={hl !== null} className="mt-3 rounded-xl border border-border bg-card p-3" data-testid="said-panel">
        <summary className="flex min-h-12 cursor-pointer items-center gap-2 text-base font-medium text-foreground">
          <Quote className="size-5" aria-hidden />
          {t("confirm.said")}
        </summary>
        <p className="mt-1 text-lg leading-snug" lang="hi"><Highlighted text={card.rawText} quote={hl} /></p>
      </details>

      {/* safety, fixed text only */}
      {safety.outOfRange.length > 0 && (
        <Banner testid="range-banner">{lang === "mr" ? RECHECK_TEXT.mr : t("flag.range")}</Banner>
      )}
      {safety.referral && <Banner testid="referral-banner">{lang === "mr" ? REFERRAL_TEXT.mr : REFERRAL_TEXT.hi}</Banner>}
      {noService && <Banner testid="no-service">{t("confirm.noService")}</Banner>}
      {note && <p role="status" className="mt-2 text-base font-medium" style={{ color: "var(--eb-warning)" }}>{note}</p>}

      {/* actions */}
      {!card.editing ? (
        <div className="mt-4 flex flex-col gap-2">
          <button
            type="button"
            data-testid="confirm-yes"
            disabled={!canConfirm}
            onClick={() => onConfirm(card)}
            className="flex min-h-14 w-full items-center justify-center gap-2 rounded-xl px-4 text-xl font-bold text-white disabled:opacity-40"
            style={{ background: "var(--eb-success)" }}
          >
            <Check className="size-6" strokeWidth={3} aria-hidden />
            {t("confirm.yes")}
          </button>
          <button
            type="button"
            data-testid="confirm-no"
            onClick={() => onChange(card.id, { editing: true })}
            className="flex min-h-14 w-full items-center justify-center gap-2 rounded-xl border-2 border-primary bg-card px-4 text-xl font-bold text-primary"
          >
            <PenLine className="size-6" aria-hidden />
            {t("confirm.no")}
          </button>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              data-testid="replay"
              onClick={() => say(false)}
              className="flex min-h-12 items-center justify-center gap-2 rounded-xl border border-border bg-card px-2 text-base font-medium"
            >
              <Volume2 className="size-5" aria-hidden />
              {t("confirm.replay")}
            </button>
            <button
              type="button"
              data-testid="voice-answer"
              onClick={answer.listening ? answer.stop : answer.start}
              className="flex min-h-12 items-center justify-center gap-2 rounded-xl border border-border bg-card px-2 text-base font-medium"
            >
              {answer.listening ? <Square className="size-5" fill="currentColor" aria-hidden /> : <Mic className="size-5" aria-hidden />}
              {answer.listening ? t("mic.listening") : t("confirm.voiceAnswer")}
            </button>
          </div>
          {heard && <p className="text-sm text-muted-foreground">{t("confirm.voiceHeard", { text: heard })}</p>}
          {answer.error && <p role="alert" className="rounded-xl p-3 text-base font-medium" style={{ background: "var(--eb-info-50)", color: "var(--eb-info)" }}>{answer.error}</p>}
          <button type="button" onClick={() => onDiscard(card.id)} className="min-h-12 text-base font-medium text-muted-foreground underline" data-testid="discard">
            {t("confirm.discard")}
          </button>
        </div>
      ) : (
        <div className="mt-4 rounded-xl border-2 border-primary bg-card p-3" data-testid="fix-panel">
          <p className="text-lg font-bold">{t("confirm.whatWrong")}</p>
          <div className="mt-2 flex gap-2">
            <input
              data-testid="fix-input"
              value={fix}
              lang={lang === "mr" ? "mr" : "hi"}
              onChange={(e) => setFix(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter" && fix.trim()) void runFix(fix); }}
              placeholder={t("confirm.fixPlaceholder")}
              autoFocus
              className="min-h-14 min-w-0 flex-1 rounded-xl border border-border bg-background px-3 text-xl"
            />
            <button
              type="button"
              aria-label={fixVoice.listening ? t("mic.stop") : t("mic.start")}
              onClick={fixVoice.listening ? fixVoice.stop : fixVoice.start}
              className="flex min-h-14 min-w-14 items-center justify-center rounded-full text-white"
              style={{ background: "var(--eb-accent)" }}
            >
              {fixVoice.listening ? <Square className="size-6" fill="currentColor" aria-hidden /> : <Mic className="size-6" aria-hidden />}
            </button>
          </div>
          {fixVoice.error && <p role="alert" className="mt-2 text-base font-medium" style={{ color: "var(--eb-info)" }}>{fixVoice.error}</p>}
          <div className="mt-3 grid grid-cols-2 gap-2">
            <button
              type="button"
              data-testid="fix-apply"
              disabled={!fix.trim()}
              onClick={() => void runFix(fix)}
              className="min-h-14 rounded-xl bg-primary px-3 text-lg font-bold text-primary-foreground disabled:opacity-50"
            >
              {t("confirm.apply")}
            </button>
            <button type="button" data-testid="fix-cancel" onClick={() => { setNote(null); onChange(card.id, { editing: false, fixField: undefined }); }} className="min-h-14 rounded-xl border border-border bg-card px-3 text-lg font-bold">
              {t("confirm.cancel")}
            </button>
          </div>
        </div>
      )}
    </article>
  );
}

/** Faint italic source quote. Tapping it marks the words inside the "Aapne kaha" panel. */
function Q({ quote, onTap }: { quote: string; onTap: (q: string) => void }) {
  return (
    <button type="button" onClick={() => onTap(quote)} className="min-h-6 text-left text-sm italic text-muted-foreground" data-testid="quote">
      &ldquo;{quote}&rdquo;
    </button>
  );
}

function Banner({ children, testid }: { children: React.ReactNode; testid: string }) {
  return (
    <p
      role="alert"
      data-testid={testid}
      className="mt-3 flex items-start gap-2 rounded-xl border-2 p-3 text-lg font-bold"
      style={{ background: "var(--eb-danger-50)", color: "var(--eb-danger)", borderColor: "var(--eb-danger)" }}
    >
      <AlertTriangle className="mt-0.5 size-6 shrink-0" aria-hidden />
      {children}
    </p>
  );
}

export type { Lang };
