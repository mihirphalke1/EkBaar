"use client";
import Link from "next/link";
import { Printer } from "lucide-react";
import { useApp } from "@/components/app-provider";

export const DISCLAIMER = "EkBaar prototype. Not an official government format.";

export interface PrintTitle { mr: string; en: string }

/** Print/Save PDF toolbar, paper header, and the @media print rules shared by every view. */
export function PrintFrame({ title, landscape, children }: { title: PrintTitle; landscape?: boolean; children: React.ReactNode }) {
  const { t, settings, month } = useApp();
  const s = settings;
  const [y, m] = month.split("-").map(Number);
  const monthLabel = `${["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"][m - 1]} ${y}`;
  return (
    <div className="min-h-dvh bg-[#ECEAE2] px-2 py-4 print:bg-white print:p-0">
      <style>{`
        @page { size: A4 ${landscape ? "landscape" : "portrait"}; margin: 12mm; }
        .pp { font-size: 11.5pt; color: #1c2230; }
        .pp table { width: 100%; border-collapse: collapse; }
        .pp th, .pp td { border: 1px solid #1c2230; padding: 3px 5px; vertical-align: top; text-align: left; }
        .pp th { background: #F1F0EA; font-weight: 700; font-size: 10.5pt; }
        .pp td.num, .pp th.num { text-align: right; }
        .pp tr { break-inside: avoid; }
        .pp .blank td { height: 24px; }
        .pp .sig { border: 1px solid #1c2230; min-height: 70px; padding: 4px 6px; font-size: 10pt; }
        .pp .block { break-after: page; }
        .pp .block:last-child { break-after: auto; }
        @media print {
          .no-print { display: none !important; }
          .paper { box-shadow: none !important; margin: 0 !important; width: auto !important; max-width: none !important; padding: 0 !important; }
        }
      `}</style>
      <div className="no-print mx-auto mb-3 flex max-w-[297mm] flex-wrap items-center justify-between gap-2">
        <Link href="/claim" className="flex min-h-12 items-center rounded-xl border border-border bg-card px-4 text-base font-medium">{t("print.back")}</Link>
        <button type="button" data-testid="print-button" onClick={() => window.print()} className="flex min-h-12 items-center gap-2 rounded-xl px-5 text-base font-semibold text-white" style={{ background: "var(--eb-primary)" }}>
          <Printer className="size-5" aria-hidden />
          {t("print.button")}
        </button>
      </div>
      <main><article tabIndex={0} aria-label={title.en} className="paper pp mx-auto overflow-x-auto bg-white p-5 shadow-md" style={{ width: landscape ? "297mm" : "210mm", maxWidth: "100%" }}>
        <header className="mb-3 flex items-start justify-between gap-4">
          <div>
            <h1 lang="mr" data-testid="print-title-mr" className="text-[17pt] font-bold leading-tight">{title.mr}</h1>
            <p data-testid="print-title" className="text-[13pt] font-semibold">{title.en}</p>
          </div>
          <p data-testid="print-disclaimer" className="text-right text-[9pt] text-[#5a6272]">{DISCLAIMER}</p>
        </header>
        <p className="mb-3 text-[10.5pt]" data-testid="print-meta">
          Village / गाव: {s?.village ?? "Jambhulpada"} &nbsp;|&nbsp; Sub-centre / उपकेंद्र: {s?.subCentre ?? "Jambhulpada SC (demo)"} &nbsp;|&nbsp; Taluka / तालुका: {s?.block ?? "Wada"} &nbsp;|&nbsp; District / जिल्हा: {s?.district ?? "Palghar"} &nbsp;|&nbsp; ASHA / आशा: {s?.ashaName ?? "Sunita Patil"} &nbsp;|&nbsp; Month / महिना: {monthLabel}
        </p>
        {children}
        <footer className="mt-4 text-[9pt] text-[#5a6272]">{DISCLAIMER} Synthetic demo data.</footer>
      </article></main>
    </div>
  );
}

/** Empty ruled rows so a short register still looks like a paper page. */
export function BlankRows({ cols, count }: { cols: number; count: number }) {
  return (
    <>
      {Array.from({ length: Math.max(0, count) }, (_, i) => (
        <tr key={`blank-${i}`} className="blank" aria-hidden>
          {Array.from({ length: cols }, (_, c) => <td key={c} />)}
        </tr>
      ))}
    </>
  );
}

export function SignatureBox({ label, wide }: { label: string; wide?: boolean }) {
  return (
    <div className={`sig ${wide ? "col-span-2" : ""}`}>
      <p className="font-semibold">{label}</p>
    </div>
  );
}

/** "27-11-2026" style, unambiguous on paper. */
export function fmt(iso?: string): string {
  if (!iso) return "";
  const [y, m, d] = iso.split("-");
  return `${d}-${m}-${y}`;
}
