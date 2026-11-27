"use client";
import { useEffect, useState } from "react";
import { CheckCircle2 } from "lucide-react";

export interface ToastSpec {
  title: string;
  detail?: string;
  actionLabel?: string;
  onAction?: () => void;
  ms?: number;
}
type Shown = ToastSpec & { id: number };
let listener: ((t: Shown | null) => void) | null = null;
let seq = 0;

/** Show a toast (5 s by default, with an optional Undo). Works from anywhere on the client. */
export function showToast(spec: ToastSpec) {
  listener?.({ ...spec, id: ++seq });
}

export function Toaster() {
  const [toast, setToast] = useState<Shown | null>(null);
  useEffect(() => {
    listener = setToast;
    return () => { listener = null; };
  }, []);
  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(null), toast.ms ?? 5000);
    return () => clearTimeout(id);
  }, [toast]);
  if (!toast) return null;
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-24 z-50 mx-auto flex max-w-[480px] justify-center px-4">
      <div
        role="status"
        aria-live="polite"
        data-testid="toast"
        className="eb-rise pointer-events-auto flex w-full items-center gap-3 rounded-2xl bg-foreground p-3 pl-4 text-background shadow-lg"
      >
        <CheckCircle2 className="size-6 shrink-0" style={{ color: "#7fe0a4" }} aria-hidden />
        <div className="min-w-0 flex-1">
          <p className="text-base font-bold leading-tight">{toast.title}</p>
          {toast.detail && <p className="text-sm leading-snug opacity-90">{toast.detail}</p>}
        </div>
        {toast.actionLabel && (
          <button
            type="button"
            data-testid="toast-undo"
            onClick={() => { toast.onAction?.(); setToast(null); }}
            className="min-h-12 shrink-0 rounded-xl px-4 text-base font-bold underline"
          >
            {toast.actionLabel}
          </button>
        )}
      </div>
    </div>
  );
}
