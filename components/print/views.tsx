"use client";
import { useApp } from "@/components/app-provider";
import { BlankRows, Cols, PaperHeader, PrintFrame, Signatures, fmt, fmtShort, useOrientation, type PrintTitle } from "@/components/print/frame";
import type { Beneficiary, ClaimLine, VisitEvent } from "@/lib/db";
import { inr } from "@/lib/i18n";
import { CATALOG, HBNC_DAYS_HOME, HBNC_DAYS_INSTITUTIONAL, HBYC_MONTHS, STATE_ITEMS_NOTE, addDays, addMonths, ageInMonths, isMissingProof, type ItemCode } from "@/lib/rules";
import { REFERRAL_TEXT } from "@/lib/safety";

export const VIEWS = ["anc", "hbnc", "hbyc", "immunisation", "claim"] as const;
export type ViewId = (typeof VIEWS)[number];

export const TITLES: Record<ViewId, PrintTitle> = {
  anc: { mr: "गर्भवती नोंदवही", en: "ANC register" },
  hbnc: { mr: "नवजात गृहभेट नोंद", en: "HBNC recording format" },
  hbyc: { mr: "बाल गृहभेट कार्ड", en: "HBYC card" },
  immunisation: { mr: "लसीकरण यादी", en: "Immunisation due list" },
  claim: { mr: "आशा मासिक मोबदला दावा", en: "ASHA monthly incentive claim" },
};

const quotesOf = (e?: VisitEvent) => Object.values(e?.sourceQuotes ?? {}).join(", ");
const byDate = (a: VisitEvent, b: VisitEvent) => a.date.localeCompare(b.date);
const eventsOf = (events: VisitEvent[], id: string, service: VisitEvent["service"]) => events.filter((e) => e.beneficiaryId === id && e.service === service).sort(byDate);

/** Four ANC date slots: stored dates first, then events (by visit number when known, else in order). */
function ancSlots(b: Beneficiary, evs: VisitEvent[]): (string | undefined)[] {
  const slots: (string | undefined)[] = [0, 1, 2, 3].map((i) => b.ancDates?.[i]);
  let next = 0;
  for (const e of evs) {
    const i = e.visitNumber ? e.visitNumber - 1 : next;
    if (i >= 0 && i < 4) slots[i] = e.date;
    next = i + 1;
  }
  return slots;
}

function latest<T>(evs: VisitEvent[], pick: (e: VisitEvent) => T | undefined): T | undefined {
  for (let i = evs.length - 1; i >= 0; i--) { const v = pick(evs[i]); if (v !== undefined) return v; }
  return undefined;
}

const ANC_WIDTHS: Record<"portrait" | "landscape", number[]> = {
  portrait: [5, 10.5, 8, 8.5, 8, 6.5, 6.5, 6.5, 6.5, 6.5, 6.5, 5, 4.5, 5, 6.5],
  landscape: [4, 11, 9, 8, 8.5, 6.5, 6.5, 6.5, 6.5, 6.5, 6.5, 5.5, 4.5, 5.5, 5],
};

function AncTable() {
  const orient = useOrientation();
  const { bens, events } = useApp();
  const women = bens.filter((b) => b.category === "pregnant" || events.some((e) => e.beneficiaryId === b.id && e.service === "ANC"));
  const head = ["S.No", "Name of woman", "Husband's name", "Hamlet", "MCP card no. (demo)", "LMP", "EDD", "ANC 1", "ANC 2", "ANC 3", "ANC 4", "BP (last)", "Hb (last)", "Weight (last)", "Remarks"];
  return (
    <>
      <table className="wide" data-testid="print-table">
        <Cols widths={ANC_WIDTHS[orient]} />
        <thead><tr>{head.map((h) => <th key={h}>{h}</th>)}</tr></thead>
        <tbody>
          {women.map((b, i) => {
            const evs = eventsOf(events, b.id, "ANC");
            const slots = ancSlots(b, evs);
            const sys = latest(evs, (e) => e.readings.bpSys);
            const dia = latest(evs, (e) => e.readings.bpDia);
            const hb = latest(evs, (e) => e.readings.hb);
            const wt = latest(evs, (e) => e.readings.weightKg);
            return (
              <tr key={b.id} data-testid="print-row">
                <td className="c">{i + 1}</td>
                <td>{b.name}<br /><span lang="mr">{b.nameDevanagari}</span></td>
                <td>{b.husbandOrParent}</td>
                <td>{b.hamlet}</td>
                <td>{b.mcpCardNo ?? ""}</td>
                <td>{fmtShort(b.lmp)}</td>
                <td>{fmtShort(b.edd)}</td>
                {slots.map((d, k) => <td key={k}>{fmtShort(d)}</td>)}
                <td>{sys && dia ? `${sys}/${dia}` : ""}</td>
                <td>{hb ?? ""}</td>
                <td>{wt ? `${wt} kg` : ""}</td>
                <td>{hb !== undefined && hb < 7 ? REFERRAL_TEXT.hi : ""}</td>
              </tr>
            );
          })}
          <BlankRows cols={head.length} count={10 - women.length} />
        </tbody>
      </table>
      <div className="keep"><p className="note"><b>Total women in register / एकूण: {women.length}</b></p><Signatures /></div>
    </>
  );
}

export function AncView() {
  return <PrintFrame title={TITLES.anc} defaultOrientation="landscape"><AncTable /></PrintFrame>;
}

export function HbncView() {
  const { bens, events } = useApp();
  const babies = bens.filter((b) => b.category === "mother_newborn" && b.deliveryDate).sort((a, b) => (b.deliveryDate ?? "").localeCompare(a.deliveryDate ?? ""));
  return (
    <PrintFrame title={TITLES.hbnc} defaultOrientation="portrait" repeatHeader>
      {babies.map((b) => {
        const days: readonly number[] = b.deliveryPlace === "home" ? HBNC_DAYS_HOME : HBNC_DAYS_INSTITUTIONAL;
        const evs = eventsOf(events, b.id, "HBNC");
        const doneFor = (day: number, idx: number) => evs.find((e) => (e.visitDay ?? days[(e.visitNumber ?? 0) - 1]) === day) ?? (evs[idx] && !evs[idx].visitDay && !evs[idx].visitNumber ? evs[idx] : undefined);
        return (
          <section key={b.id} className="block" data-testid="hbnc-block">
            <PaperHeader title={TITLES.hbnc} />
            <table className="mb-2">
              <Cols widths={[18, 32, 18, 32]} />
              <tbody>
                <tr><th>Mother&apos;s name</th><td>{b.name} <span lang="mr">({b.nameDevanagari})</span></td><th>Father&apos;s name</th><td>{b.husbandOrParent}</td></tr>
                <tr><th>Date of delivery</th><td>{fmt(b.deliveryDate)}</td><th>Place of delivery</th><td>{b.deliveryPlace === "home" ? "Home" : "Institution (Public / Private: tick)"}</td></tr>
                <tr><th>Date of discharge</th><td>&nbsp;</td><th>Birth weight</th><td>&nbsp;</td></tr>
                <tr><th>Sex of baby</th><td>&nbsp;</td><th>MCTS/RCH ID (demo)</th><td>{b.mcpCardNo}</td></tr>
              </tbody>
            </table>
            <table>
              <Cols widths={[8, 12, 16, 16, 12, 36]} />
              <thead><tr><th>Visit</th><th>Planned day</th><th>Planned date</th><th>Done on</th><th>Weight</th><th>Notes (from source quote)</th></tr></thead>
              <tbody>
                {days.map((d, i) => {
                  const e = doneFor(d, i);
                  return (
                    <tr key={d} data-testid="print-row">
                      <td className="c">{i + 1}</td>
                      <td>Day {d}</td>
                      <td>{fmt(addDays(b.deliveryDate!, d))}</td>
                      <td>{fmt(e?.date)}</td>
                      <td>{e?.readings.weightKg ? `${e.readings.weightKg} kg` : ""}</td>
                      <td>{quotesOf(e)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <Signatures labels={["Name and Signature of ASHA with Date of completion", "Name and Signature of ASHA Facilitator or ANM with Date of verification", "Amount of incentive paid to ASHA and date of payment"]} />
          </section>
        );
      })}
      {!babies.length && <p>No newborns on the list.</p>}
    </PrintFrame>
  );
}

export function HbycView() {
  const { bens, events, today } = useApp();
  const kids = bens.filter((b) => b.category === "child" && b.childDob).sort((a, b) => (b.childDob ?? "").localeCompare(a.childDob ?? ""));
  return (
    <PrintFrame title={TITLES.hbyc} defaultOrientation="portrait" repeatHeader>
      {kids.map((b) => {
        const evs = eventsOf(events, b.id, "HBYC");
        return (
          <section key={b.id} className="block" data-testid="hbyc-block">
            <PaperHeader title={TITLES.hbyc} />
            <table className="mb-2">
              <Cols widths={[18, 32, 18, 32]} />
              <tbody>
                <tr><th>Name of child</th><td>{b.name} <span lang="mr">({b.nameDevanagari})</span></td><th>Date of birth</th><td>{fmt(b.childDob)} ({ageInMonths(b.childDob!, today)} months)</td></tr>
                <tr><th>Mother&apos;s name</th><td>{b.husbandOrParent}</td><th>Father&apos;s name</th><td>&nbsp;</td></tr>
              </tbody>
            </table>
            <table>
              <Cols widths={[22, 26, 26, 26]} />
              <thead><tr><th>Visit (months)</th><th>Planned date</th><th>Done on</th><th>Weight</th></tr></thead>
              <tbody>
                {HBYC_MONTHS.map((m) => {
                  const e = evs.find((x) => x.childAgeMonths === m);
                  return (
                    <tr key={m} data-testid="print-row">
                      <td>{m} months</td>
                      <td>{fmt(addMonths(b.childDob!, m))}</td>
                      <td>{fmt(e?.date)}</td>
                      <td>{e?.readings.weightKg ? `${e.readings.weightKg} kg` : ""}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <p className="note">Date of submission of HBYC card to ASHA Facilitator or ANM: ____ / ____ / ________</p>
            <Signatures labels={["Signature of ASHA", "Verified by ASHA Facilitator", "Verified by ANM"]} />
          </section>
        );
      })}
      {!kids.length && <p>No children on the list.</p>}
    </PrintFrame>
  );
}

export function ImmunisationView() {
  const { bens, events, today } = useApp();
  const kids = bens
    .filter((b) => (b.category === "child" || b.category === "mother_newborn") && b.childDob && ageInMonths(b.childDob, today) < 24)
    .sort((a, b) => (a.childDob ?? "").localeCompare(b.childDob ?? ""));
  const head = ["S.No", "Child", "Mother", "Hamlet", "DOB", "Due vaccine", "Due date", "Given on", "Remarks"];
  return (
    <PrintFrame title={TITLES.immunisation} defaultOrientation="portrait">
      <table data-testid="print-table">
        <Cols widths={[5, 13, 13, 10, 11, 20, 10, 9, 9]} />
        <thead><tr>{head.map((h) => <th key={h}>{h}</th>)}</tr></thead>
        <tbody>
          {kids.map((b, i) => {
            const age = ageInMonths(b.childDob!, today);
            const given = eventsOf(events, b.id, "IMMUNISATION");
            const first = age < 12;
            const dueMonths = first ? 12 : 24;
            return (
              <tr key={b.id} data-testid="print-row">
                <td className="c">{i + 1}</td>
                <td>{b.childName ?? b.name}</td>
                <td>{b.category === "child" ? b.husbandOrParent : b.name}</td>
                <td>{b.hamlet}</td>
                <td>{fmt(b.childDob)}</td>
                <td>{first ? "Full immunisation (check MCP card)" : "Complete immunisation, 1 to 2 years (check MCP card)"}</td>
                <td>by {fmt(addMonths(b.childDob!, dueMonths))}</td>
                <td>{given.map((g) => fmt(g.date)).join(", ")}</td>
                <td>{given.length ? (given[given.length - 1].vaccine ?? "") : ""}</td>
              </tr>
            );
          })}
          <BlankRows cols={head.length} count={10 - kids.length} />
        </tbody>
      </table>
      <div className="keep"><p className="note"><b>Total children on list / एकूण: {kids.length}</b></p><Signatures /></div>
    </PrintFrame>
  );
}

const WORDS_ONES = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"];
const WORDS_TENS = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];
function below100(n: number) { return n < 20 ? WORDS_ONES[n] : `${WORDS_TENS[Math.floor(n / 10)]}${n % 10 ? " " + WORDS_ONES[n % 10] : ""}`; }
/** Rupees in words with Indian grouping (thousand, lakh, crore). */
export function rupeesInWords(n: number): string {
  if (n === 0) return "Zero rupees only";
  const parts: string[] = [];
  const crore = Math.floor(n / 1e7), lakh = Math.floor((n % 1e7) / 1e5), thou = Math.floor((n % 1e5) / 1e3), hun = Math.floor((n % 1e3) / 100), rest = n % 100;
  if (crore) parts.push(`${below100(crore)} Crore`);
  if (lakh) parts.push(`${below100(lakh)} Lakh`);
  if (thou) parts.push(`${below100(thou)} Thousand`);
  if (hun) parts.push(`${WORDS_ONES[hun]} Hundred`);
  if (rest) parts.push(below100(rest));
  return `${parts.join(" ")} rupees only`;
}

const STATUS_LABEL: Record<ClaimLine["status"], string> = { ready: "Not yet sent", submitted: "Sent, awaiting ANM", approved: "Approved", query: "Query" };

const SERVICE_OF: Record<string, string[]> = {
  JSY_ANC: ["ANC"], JSY_DELIVERY: ["JSY_DELIVERY"], HBNC: ["HBNC"], HBYC_VISIT: ["HBYC"],
  FULL_IMMUNISATION: ["FULL_IMMUNISATION", "IMMUNISATION"], COMPLETE_IMMUNISATION_1_2: ["FULL_IMMUNISATION", "IMMUNISATION"],
  TB_COMPLETION: ["TB_COMPLETION"], NIKSHAY_SEEDING: ["NIKSHAY_SEEDING"], PPIUCD_ESCORT: ["PPIUCD"],
};

export function ClaimView() {
  const { lines, proofs, bens, events, summary } = useApp();
  const order = (Object.keys(CATALOG) as ItemCode[]).filter((c) => lines.some((l) => l.itemCode === c));
  const sorted = order.flatMap((c) => lines.filter((l) => l.itemCode === c));
  const missing = lines.filter((l) => isMissingProof(l, proofs)).length;
  const head = ["S.No", "Activity (NHM wording)", "Beneficiary", "Date of service", "Evidence (proof type)", "Amount (₹)", "ANM status"];
  return (
    <PrintFrame title={TITLES.claim} defaultOrientation="landscape">
      <p className="note" style={{ marginBottom: "2mm" }}>Claim month / दावा महिना: {summary.month} &nbsp;|&nbsp; ASHA bank details: as on record (not stored in EkBaar)</p>
      <table data-testid="print-table">
        <Cols widths={[5, 25, 15, 11, 22, 10, 12]} />
        <thead><tr>{head.map((h) => <th key={h} className={h.startsWith("Amount") ? "num" : ""}>{h}</th>)}</tr></thead>
        <tbody>
          {sorted.map((l, i) => {
            const b = bens.find((x) => x.id === l.beneficiaryId);
            // Seeded lines have no trigger ids: fall back to her latest matching visit, then the line date.
            const last = events.filter((e) => l.triggerEventIds.includes(e.id)).sort(byDate).pop()
              ?? events.filter((e) => e.beneficiaryId === l.beneficiaryId && (SERVICE_OF[l.itemCode] ?? []).includes(e.service)).sort(byDate).pop();
            const serviceDate = last?.date ?? (l.updatedAt ? new Date(l.updatedAt).toISOString().slice(0, 10) : undefined);
            const have = proofs.filter((p) => p.claimLineId === l.id);
            const miss = isMissingProof(l, proofs);
            return (
              <tr key={l.id} data-testid="print-row">
                <td className="c">{i + 1}</td>
                <td>{CATALOG[l.itemCode as ItemCode].label.en}</td>
                <td>{b?.name ?? l.beneficiaryId}</td>
                <td>{fmt(serviceDate)}</td>
                <td>{l.proofRequired.join(", ") || "None"}: <b>{miss ? `Missing (${have.length}/${l.proofRequired.length})` : "Attached"}</b></td>
                <td className="num">{inr(l.amount)}</td>
                <td>{STATUS_LABEL[l.status]}{l.anmRemark ? `: ${l.anmRemark}` : ""}</td>
              </tr>
            );
          })}
          <BlankRows cols={head.length} count={0} />
        </tbody>
        <tfoot>
          {order.map((c) => (
            <tr key={c}>
              <td colSpan={5} className="num">Subtotal: {CATALOG[c].label.en}</td>
              <td className="num">{inr(lines.filter((l) => l.itemCode === c).reduce((a, l) => a + l.amount, 0))}</td>
              <td />
            </tr>
          ))}
          <tr>
            <th colSpan={5} className="num">Grand total / एकूण</th>
            <th className="num" data-testid="print-grand">{inr(summary.total)}</th>
            <th />
          </tr>
        </tfoot>
      </table>
      <p className="note" data-testid="print-words">In words: {rupeesInWords(summary.total)}. Lines with proof missing: <b data-testid="print-missing">{missing}</b>.</p>
      <p className="note">{STATE_ITEMS_NOTE.en}. {STATE_ITEMS_NOTE.mr}.</p>
      <Signatures />
    </PrintFrame>
  );
}

export const VIEW_COMPONENTS: Record<ViewId, () => React.ReactElement> = {
  anc: AncView, hbnc: HbncView, hbyc: HbycView, immunisation: ImmunisationView, claim: ClaimView,
};
