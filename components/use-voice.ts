"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { listen, stopSpeaking, type ListenHandle } from "@/lib/speech";

/**
 * One tap, one utterance, through the browser Web Speech API only. onInterim gets live text,
 * onFinal gets the finished text. On failure `error` holds the friendly message (Wispr Flow bubble or typing).
 */
export function useVoice(lang: "hi" | "mr", onFinal: (text: string) => void, onInterim?: (text: string) => void) {
  const [listening, setListening] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const handle = useRef<ListenHandle | null>(null);
  const cbs = useRef({ onFinal, onInterim });
  useEffect(() => { cbs.current = { onFinal, onInterim }; });

  const stop = useCallback(() => handle.current?.stop(), []);
  const start = useCallback(() => {
    stopSpeaking();
    setError(null);
    setListening(true);
    const h = listen(lang, (text) => cbs.current.onInterim?.(text));
    handle.current = h;
    h.result.then((r) => {
      setListening(false);
      handle.current = null;
      if (r.ok) cbs.current.onFinal(r.text);
      else if (r.reason !== "aborted") setError(r.message);
    });
  }, [lang]);

  useEffect(() => () => handle.current?.stop(), []);
  return { listening, error, start, stop };
}
