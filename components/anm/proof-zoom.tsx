"use client";
import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { useApp } from "@/components/app-provider";
import type { Proof } from "@/lib/db";

function useBlobUrl(blob?: Blob) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!blob) return;
    const u = URL.createObjectURL(blob);
    setUrl(u); // eslint-disable-line react-hooks/set-state-in-effect -- object URL is an external resource created from the blob
    return () => URL.revokeObjectURL(u);
  }, [blob]);
  return url;
}

/** Small proof photo; click opens it large so the ANM can read the document. */
export function ProofZoom({ proof }: { proof: Proof }) {
  const { t } = useApp();
  const [open, setOpen] = useState(false);
  const url = useBlobUrl(proof.blob);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);
  if (!url) {
    return <span className="rounded-lg bg-secondary px-2 py-1 text-sm text-muted-foreground">{proof.kind}</span>;
  }
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} aria-label={`${t("anm.proof.zoom")}: ${proof.kind}`} data-testid="anm-proof-thumb" className="rounded-lg">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={url} alt={proof.kind} className="size-14 rounded-lg border border-border object-cover" />
      </button>
      {open && (
        <div role="dialog" aria-modal="true" aria-label={proof.kind} data-testid="proof-dialog" className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" onClick={() => setOpen(false)}>
          <div className="relative max-h-full max-w-3xl rounded-2xl bg-card p-3" onClick={(e) => e.stopPropagation()}>
            <button type="button" autoFocus onClick={() => setOpen(false)} className="absolute right-2 top-2 flex min-h-11 items-center gap-1 rounded-xl bg-card px-3 text-sm font-medium shadow">
              <X className="size-4" aria-hidden />
              {t("anm.proof.close")}
            </button>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={url} alt={proof.kind} className="max-h-[80vh] max-w-full rounded-xl object-contain" />
            <p className="mt-2 text-center text-sm text-muted-foreground">{proof.kind}</p>
          </div>
        </div>
      )}
    </>
  );
}
