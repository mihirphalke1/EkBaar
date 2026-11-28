"use client";
import Link from "next/link";
import { createContext, useContext, useState } from "react";
import { Printer } from "lucide-react";
import { useApp } from "@/components/app-provider";

export interface PrintTitle { mr: string; en: string }
export type Orientation = "portrait" | "landscape";

const OrientationContext = createContext<Orientation>("portrait");
export const useOrientation = () => useContext(OrientationContext);

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/** Centred bilingual title and the ruled grid of filled header fields. */
export function PaperHeader({ title }: { title: PrintTitle }) {
  const { settings: s, month } = useApp();
  const [y, m] = month.split("-").map(Number);
  const monthLabel = `${MONTHS[m - 1]} ${y}`;
  const rows: [string, string | undefined, string, string | undefined, string, string | undefined][] = [
    ["Village / गाव", s?.village ?? "Jambhulpada", "Sub-centre / उपकेंद्र", s?.subCentre ?? "Jambhulpada SC (demo)", "PHC / प्रा. आ. केंद्र", s?.phc ?? "PHC (demo)"],
    ["Block-Taluka / तालुका", s?.block ?? "Wada", "District / जिल्हा", s?.district ?? "Palghar", "Month / महिना", monthLabel],
    ["ASHA / आशा", s?.ashaName ?? "Sunita Patil", "ASHA Facilitator / गट प्रवर्तक", s?.ashaFacilitator ?? "Shobha Kadu", "ANM / ए.एन.एम.", s?.anmName ?? "Vandana More"],
  ];
  return (
    <header className="paper-head">
      <h1 lang="mr" data-testid="print-title-mr">{title.mr}</h1>
      <p className="en" data-testid="print-title">{title.en}</p>
      <table className="hdr" data-testid="print-meta">
        <colgroup><col style={{ width: "14%" }} /><col style={{ width: "19.3%" }} /><col style={{ width: "14%" }} /><col style={{ width: "19.3%" }} /><col style={{ width: "14%" }} /><col style={{ width: "19.4%" }} /></colgroup>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              <th>{r[0]}</th><td>{r[1]}</td><th>{r[2]}</th><td>{r[3]}</td><th>{r[4]}</th><td>{r[5]}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </header>
  );
}

export function Cols({ widths }: { widths: number[] }) {
  return <colgroup>{widths.map((w, i) => <col key={i} style={{ width: `${w}%` }} />)}</colgroup>;
}

const SIGNERS = ["Signature of ASHA", "Verified by ASHA Facilitator", "Verified by ANM", "Approved by Medical Officer, PHC"];
/** Four signature, name and date boxes that never split across pages. */
export function Signatures({ labels = SIGNERS }: { labels?: string[] }) {
  return (
    <div className="sigs" style={{ gridTemplateColumns: `repeat(${labels.length}, minmax(0, 1fr))` }} data-testid="print-signatures">
      {labels.map((l) => (
        <div key={l} className="sig">
          <p className="sig-label">{l}</p>
          <p className="sig-line">Name:</p>
          <p className="sig-line">Date:</p>
        </div>
      ))}
    </div>
  );
}

/** Toolbar (hidden in print), paper sheet and the @media print rules shared by every view. */
export function PrintFrame({ title, defaultOrientation, repeatHeader, children }: { title: PrintTitle; defaultOrientation: Orientation; repeatHeader?: boolean; children: React.ReactNode }) {
  const { t } = useApp();
  // Only rendered after the client has loaded, so reading the URL here is safe.
  const [orientation, setOrientation] = useState<Orientation>(() => {
    const o = typeof window === "undefined" ? null : new URLSearchParams(window.location.search).get("o");
    return o === "portrait" || o === "landscape" ? o : defaultOrientation;
  });
  const choose = (o: Orientation) => {
    setOrientation(o);
    const u = new URL(window.location.href);
    u.searchParams.set("o", o);
    window.history.replaceState(null, "", u);
  };
  const land = orientation === "landscape";
  const paperW = land ? 297 : 210;
  return (
    <OrientationContext.Provider value={orientation}>
      <div className="print-root min-h-dvh bg-[#ECEAE2] px-2 py-4">
        <style>{`
          @page { size: A4 ${orientation}; margin: 11mm 11mm 14mm 11mm; @bottom-right { content: "Page " counter(page) " of " counter(pages); font: 8pt sans-serif; color: #000; } }
          .pp { color: #000; background: #fff; font-size: ${land ? "10.5pt" : "9.5pt"}; line-height: 1.3; box-sizing: border-box; }
          .pp * { box-shadow: none; }
          .pp table { width: 100%; table-layout: fixed; border-collapse: collapse; }
          .pp th, .pp td { border: 1px solid #000; padding: 2px 4px; vertical-align: top; text-align: left; overflow-wrap: anywhere; word-break: break-word; }
          .pp th { font-weight: 700; font-size: ${land ? "9.5pt" : "8.5pt"}; background: #fff; }
          .pp table.wide th, .pp table.wide td { padding: 2px 2px; }
          .pp table.wide { font-size: ${land ? "9.5pt" : "7.5pt"}; }
          .pp table.wide th { font-size: ${land ? "8.5pt" : "7pt"}; }
          .pp thead { display: table-header-group; }
          .pp tfoot { display: table-row-group; }
          .pp tr, .pp .keep, .pp .sigs, .pp .sig { break-inside: avoid; page-break-inside: avoid; }
          .pp td.num, .pp th.num { text-align: right; }
          .pp td.c, .pp th.c { text-align: center; }
          .pp .blank td { height: 7mm; }
          .pp .paper-head { margin-bottom: 3mm; text-align: center; }
          .pp .paper-head h1 { font-size: ${land ? "16pt" : "14pt"}; font-weight: 700; margin: 0; }
          .pp .paper-head .en { font-size: ${land ? "12pt" : "11pt"}; font-weight: 600; margin: 0 0 2mm; }
          .pp table.hdr { font-size: ${land ? "9.5pt" : "8.5pt"}; text-align: left; }
          .pp table.hdr th { background: #fff; font-size: inherit; }
          .pp .sigs { display: grid; gap: 4mm; margin-top: 4mm; }
          .pp .sig { border: 1px solid #000; min-height: 21mm; min-width: 0; box-sizing: border-box; padding: 2mm; display: flex; flex-direction: column; }
          .pp .sig-label { font-weight: 700; margin: 0 0 4mm; }
          .pp .sig-line { margin: 1.5mm 0 0; border-bottom: 1px solid #000; }
          .pp .note { margin: 2mm 0 0; }
          .pp .block { break-before: page; }
          .pp .block:first-of-type { break-before: auto; }
          .pp .block-body > * { break-inside: avoid; }
          .pp h2.sec { font-size: 1.05em; margin: 3mm 0 1mm; font-weight: 700; }
          .paper { width: ${paperW}mm; max-width: none; padding: 11mm; margin: 0 auto; box-shadow: 0 1px 6px rgba(0,0,0,.2); }
          .paper-scroll { overflow-x: auto; }
          @media print {
            html, body, .print-root { background: #fff !important; }
            .print-root { padding: 0 !important; min-height: 0 !important; }
            .no-print { display: none !important; }
            .paper-scroll { overflow: visible !important; }
            .paper { box-shadow: none !important; margin: 0 !important; width: auto !important; padding: 0 !important; }
          }
        `}</style>
        <div className="no-print mx-auto mb-3 flex flex-wrap items-center justify-between gap-2" style={{ maxWidth: `${paperW}mm` }}>
          <Link href="/claim" className="flex min-h-12 items-center rounded-xl border border-border bg-card px-4 text-base font-medium">{t("print.back")}</Link>
          <div role="group" aria-label={t("print.orientation")} className="flex items-center gap-1 rounded-xl border border-border bg-card p-1" data-testid="print-orientation">
            {(["portrait", "landscape"] as const).map((o) => (
              <button key={o} type="button" data-testid={`orient-${o}`} aria-pressed={orientation === o} onClick={() => choose(o)}
                className={`min-h-10 rounded-lg px-4 text-base font-medium ${orientation === o ? "text-white" : ""}`} style={orientation === o ? { background: "var(--eb-primary)" } : undefined}>
                {t(`print.${o}`)}
              </button>
            ))}
          </div>
          <button type="button" data-testid="print-button" onClick={() => window.print()} className="flex min-h-12 items-center gap-2 rounded-xl px-5 text-base font-semibold text-white" style={{ background: "var(--eb-primary)" }}>
            <Printer className="size-5" aria-hidden />
            {t("print.button")}
          </button>
        </div>
        <main className="paper-scroll"><article tabIndex={0} aria-label={title.en} data-orientation={orientation} data-testid="print-paper" className="paper pp">
          {!repeatHeader && <PaperHeader title={title} />}
          {children}
        </article></main>
      </div>
    </OrientationContext.Provider>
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

/** "27-11-2026" style, unambiguous on paper. */
export function fmt(iso?: string): string {
  if (!iso) return "";
  const [y, m, d] = iso.split("-");
  return `${d}-${m}-${y}`;
}

/** Short date for wide registers: "27-11-26". */
export function fmtShort(iso?: string): string {
  if (!iso) return "";
  const [y, m, d] = iso.split("-");
  return `${d}-${m}-${y.slice(2)}`;
}
