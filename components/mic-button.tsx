"use client";
import { useEffect } from "react";
import { Mic, Square } from "lucide-react";
import { useApp } from "@/components/app-provider";
import { useVoice } from "@/components/use-voice";
import { speechLang } from "@/lib/i18n";

/** Round saffron mic (64 px). Pulsing ring and a small waveform while listening. Web Speech API only. */
export function MicButton({ onInterim, onFinal, onError, onStart, onListening }: { onInterim: (text: string) => void; onFinal: (text: string) => void; onError: (msg: string | null) => void; onStart?: () => void; onListening?: (on: boolean) => void }) {
  const { lang, t } = useApp();
  const { listening, error, start, stop } = useVoice(speechLang(lang), onFinal, onInterim);
  useEffect(() => { onError(error); }, [error]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { onListening?.(listening); }, [listening]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="flex flex-col items-center gap-1">
      <button
        type="button"
        data-testid="mic-button"
        aria-pressed={listening}
        aria-label={listening ? t("mic.stop") : t("mic.start")}
        onClick={listening ? stop : () => { onStart?.(); start(); }}
        className={`eb-press flex size-[72px] items-center justify-center rounded-full text-white shadow-md ${listening ? "eb-ring" : ""}`}
        style={{ background: "var(--eb-accent)" }}
      >
        {listening ? <Square className="size-7" fill="currentColor" aria-hidden /> : <Mic className="size-9" strokeWidth={2} aria-hidden />}
      </button>
      <span className="flex h-5 items-center gap-1 text-sm font-medium" style={{ color: "var(--eb-warning)" }} aria-live="polite">
        {listening ? (
          <>
            <span className="flex h-4 items-end gap-0.5" aria-hidden>
              {[0, 1, 2, 3].map((i) => (
                <span key={i} className="eb-bar w-1 rounded-full" style={{ height: 16, background: "var(--eb-accent)", animationDelay: `${i * 120}ms` }} />
              ))}
            </span>
            {t("mic.listening")}
          </>
        ) : (
          t("mic.start")
        )}
      </span>
    </div>
  );
}
