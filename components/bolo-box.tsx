"use client";
import { useEffect, useRef, useState } from "react";
import { Check, Keyboard, Loader2, Mic, Sparkles, X, Wand2 } from "lucide-react";
import { useApp } from "@/components/app-provider";
import { MicButton } from "@/components/mic-button";

export interface BoloBoxProps {
  text: string;
  setText: (v: string, via: "mic" | "typed") => void;
  onSubmit: () => void;
  busy: boolean;
  via: "mic" | "typed";
  engine?: "rules" | "gemini";
  note?: string | null;
  showTry: boolean;
  onHideTry: () => void;
  /** Unconfirmed cards waiting (state line says "card ready"). */
  pending?: number;
}

/** The hero card. A native textarea that Wispr Flow (the app) types into, plus our own Web Speech mic. */
export function BoloBox({ text, setText, onSubmit, busy, via, engine, note, showTry, onHideTry, pending = 0 }: BoloBoxProps) {
  const { t, lang } = useApp();
  const ref = useRef<HTMLTextAreaElement>(null);
  const [micError, setMicError] = useState<string | null>(null);
  const [listening, setListening] = useState(false);
  const base = useRef("");
  const typing = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => { ref.current?.focus({ preventScroll: true }); }, []);
  useEffect(() => () => { if (typing.current) clearInterval(typing.current); }, []);

  /** Sample chips type the sentence in as if it were dictated. */
  function typeIn(s: string) {
    if (typing.current) clearInterval(typing.current);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) { setText(s, "typed"); return; }
    let i = 0;
    setText("", "typed");
    typing.current = setInterval(() => {
      i = Math.min(s.length, i + 4);
      setText(s.slice(0, i), "typed");
      if (i >= s.length && typing.current) clearInterval(typing.current);
    }, 14);
  }

  const samples = [t("try.s1"), t("try.s2"), t("try.s3")];

  return (
    <section aria-labelledby="bolo-title" className="rounded-2xl border border-border bg-card p-4 shadow-sm" data-testid="bolo-card">
      <h2 id="bolo-title" className="text-xl font-bold text-foreground">{t("bolo.title")}</h2>
      <ol className="mt-2 flex flex-nowrap items-center gap-1 whitespace-nowrap text-sm font-bold" aria-label={t("bolo.steps").split("|").join(", ")} data-testid="bolo-steps">
        {[0, 1, 2].map((_, i) => (
          <li key={i} className="flex items-center gap-1">
            {i > 0 && <span aria-hidden className="text-muted-foreground">&rarr;</span>}
            <span className="flex items-center gap-1 rounded-full py-1 pl-1 pr-2.5" style={{ background: "var(--eb-primary-50)", color: "var(--eb-primary)" }}>
              <span className="flex size-5 items-center justify-center rounded-full bg-primary text-xs text-primary-foreground">{i + 1}</span>
              {t("bolo.steps").split("|")[i]}
            </span>
          </li>
        ))}
      </ol>
      <textarea
        ref={ref}
        data-testid="bolo-input"
        value={text}
        rows={5}
        autoFocus
        inputMode="text"
        lang={lang === "mr" ? "mr" : lang === "en" ? "en" : "hi"}
        aria-label={t("bolo.title")}
        placeholder={t("bolo.placeholder")}
        onChange={(e) => setText(e.target.value, "typed")}
        className="mt-3 block w-full resize-none rounded-xl border border-border bg-background p-3 text-xl leading-snug text-foreground placeholder:text-muted-foreground focus:border-primary"
        style={{ fontSize: 20 }}
      />
      <div className="mt-3 flex items-start justify-between gap-3">
        <p className="flex flex-1 items-start gap-2 rounded-xl px-3 py-2 text-sm font-medium" style={{ background: "var(--eb-info-50)", color: "var(--eb-info)" }} data-testid="flow-hint">
          <Keyboard className="mt-0.5 size-5 shrink-0" aria-hidden />
          {t("bolo.hint")}
        </p>
        <MicButton
          onListening={setListening}
          onError={setMicError}
          onStart={() => { base.current = text.trim(); }}
          onInterim={(txt) => {
            if (!base.current && !txt) return;
            setText((base.current ? base.current + " " : "") + txt, "mic");
          }}
          onFinal={(txt) => setText((base.current ? base.current + " " : "") + txt, "mic")}
        />
      </div>
      <p
        role="status"
        data-testid="bolo-state"
        data-state={listening ? "listening" : busy ? "thinking" : pending > 0 ? "ready" : "idle"}
        className="mt-3 flex min-h-8 items-center gap-2 text-base font-bold"
        style={{ color: listening ? "var(--eb-warning)" : busy ? "var(--eb-info)" : pending > 0 ? "var(--eb-success)" : "var(--eb-ink-muted)" }}
      >
        {listening ? <Mic className="size-5" aria-hidden /> : busy ? <Loader2 className="size-5 animate-spin" aria-hidden /> : pending > 0 ? <Check className="size-5" aria-hidden /> : <Keyboard className="size-5" aria-hidden />}
        {listening ? t("state.listening") : busy ? t("state.thinking") : pending > 0 ? t("state.ready") : t("state.idle")}
      </p>
      {micError && (
        <p role="alert" data-testid="mic-error" className="mt-3 flex items-start gap-2 rounded-xl p-3 text-base font-medium" style={{ background: "var(--eb-info-50)", color: "var(--eb-info)" }}>
          <Sparkles className="mt-0.5 size-5 shrink-0" aria-hidden />
          {micError}
        </p>
      )}
      <div className="mt-3 grid grid-cols-[1fr_auto] gap-2">
        <button
          type="button"
          data-testid="samjho"
          disabled={busy}
          onClick={() => { base.current = ""; onSubmit(); }}
          className="eb-press flex min-h-14 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-lg font-bold text-primary-foreground disabled:opacity-60"
        >
          <Wand2 className="size-6" aria-hidden />
          {busy ? t("bolo.working") : t("bolo.cta")}
        </button>
        {text && (
          <button
            type="button"
            aria-label={t("bolo.clear")}
            data-testid="bolo-clear"
            onClick={() => setText("", "typed")}
            className="flex min-h-14 min-w-14 items-center justify-center rounded-xl border border-border text-foreground"
          >
            <X className="size-6" aria-hidden />
          </button>
        )}
      </div>
      {(text || note) && (
        <div className="mt-3 flex flex-wrap items-center gap-2 text-sm" data-testid="chips">
          {text && (
            <span className="rounded-full px-3 py-1 font-medium" style={{ background: "var(--eb-surface-2)", color: "var(--eb-ink-muted)" }} data-testid="via-chip">
              {via === "mic" ? t("via.mic") : t("via.typed")}
            </span>
          )}
          {engine && (
            <span className="rounded-full px-3 py-1 font-medium" style={{ background: "var(--eb-primary-50)", color: "var(--eb-primary)" }} data-testid="engine-chip">
              {engine === "gemini" ? t("engine.gemini") : t("engine.rules")}
            </span>
          )}
          {engine === "rules" && <span className="text-sm" style={{ color: "var(--eb-ink-muted)" }}>{t("engine.note")}</span>}
          {note && <span role="status" data-testid="bolo-note" className="w-full text-base font-medium" style={{ color: "var(--eb-warning)" }}>{note}</span>}
          {note === t("bolo.nothing") && (
            <button
              type="button"
              data-testid="try-instead"
              onClick={() => typeIn(samples[0])}
              className="flex min-h-12 w-full items-center justify-between gap-3 rounded-xl border border-primary bg-background px-3 py-2 text-left text-base font-medium text-primary"
            >
              <span><span className="block text-sm text-muted-foreground">{t("bolo.tryThis")}</span>{samples[0]}</span>
              <span className="shrink-0 font-bold">{t("bolo.tryBtn")}</span>
            </button>
          )}
        </div>
      )}
      {showTry && (
        <div className="mt-4 border-t border-border pt-3" data-testid="try-chips">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-muted-foreground">{t("try.title")}</span>
            <button type="button" onClick={onHideTry} className="min-h-12 px-2 text-sm font-medium text-muted-foreground underline">
              {t("try.hide")}
            </button>
          </div>
          <ul className="flex flex-col gap-2">
            {samples.map((s, i) => (
              <li key={i}>
                <button
                  type="button"
                  data-testid={`try-${i + 1}`}
                  onClick={() => typeIn(s)}
                  className="min-h-12 w-full rounded-xl border border-border bg-background px-3 py-2 text-left text-base leading-snug text-foreground"
                >
                  {s}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
