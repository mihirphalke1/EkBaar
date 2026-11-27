# EkBaar product brief

## One line
ASHA workers say a home visit once, out loud, in their own language. EkBaar fills every register that visit belongs to and builds her monthly incentive claim, with missing proof and earned-but-unclaimed money flagged before she submits.

## The problem (verified facts only; sources in REFERENCES.md)
- India has more than 10.40 lakh ASHAs (government factsheet reported by IANS, 20 Sep 2026). Maharashtra has 70,267 (NHSRC state table).
- ASHAs are paid mostly per task: Rs 250 for a full set of newborn home visits, Rs 100 for a child's full immunisation, Rs 300 for facilitating an institutional delivery (NHM ASHA Incentives, July 2025), plus a fixed monthly amount revised to Rs 3,500 (Lok Sabha reply, Aug 2025).
- A 2025 peer-reviewed study in Maharashtra and Assam (Furtado, Mehndiratta et al., Health Policy and Planning) found:
  - an ASHA maintains more than ten registers;
  - "The entry of a single name has to be done in five registers." (ASHA, Maharashtra);
  - "In Xerox, we spend Rs.150-200 per month for the proof we give them." About 5% of her average monthly payment;
  - recording, claim submission and verification were manual in both states; Maharashtra's claim software had been discontinued;
  - ambiguous proof requirements caused deductions and delays.
- In 2026, Maharashtra ASHA unions protested months of pending payments (Nashik memorandum, Mar 2026).

What EkBaar fixes: duplicate writing, earned items missing from claims, claims cut for missing proof, photocopy spend, slow manual verification. What it does not fix: funds that are not released, incentive amounts set by policy.

## Users
1. ASHA (primary). Woman health worker in a village or urban slum, about 1,000 people. Low-end Android phone, patchy network. Speaks Marathi or Hindi, often mixed, with English medical words (ANC, BP, Hb, delivery). Not comfortable typing. Persona for the demo: **Sunita Patil**, ASHA, Jambhulpada village, Wada taluka, Palghar district (synthetic).
2. ANM (secondary). Verifies claims at the sub-centre or PHC. Uses a laptop or tablet. Persona: **Vandana More**, ANM (synthetic).
3. Block accounts staff (future). Receives verified claims.

## Core flows
1. **Speak a visit.** On the Aaj (Today) screen she taps the Bolo box and speaks through Wispr Flow's voice bubble, or taps EkBaar's mic (phone speech recognition), or types: "Aaj Rekha Pawar ka chautha ANC hua, BP 110 by 70, Hb 9.8. Meena ke bachche ka saatve din ka visit kiya."
2. **Understand.** Parser splits into events, matches names to her list, extracts readings with source quotes.
3. **Confirm.** One card per event, read aloud numbers first: "Rekha Pawar, chautha ANC. BP 110 by 70. Hb 9.8. Sahi hai?" She says or taps Haan / Nahi. On Nahi: "Kya galat hai?" and she speaks only the fix.
4. **Fill everything.** A confirmed event updates every register it belongs to (ANC register, HBNC tracker, due list) and the claim engine recomputes lines.
5. **Ask.** "Aaj kaun kaun baaki hai?" lists due visits. "Mera is mahine ka kitna bana?" speaks total, approved, pending.
6. **Claim.** "Is mahine ka claim banao" opens the claim: each line with amount and proof status, a Missing proof section, and an Earned but not claimed section (for example a TB course whose end date has passed). She photographs proof once per line.
7. **Verify.** ANM opens the dashboard, sees each line with the words it came from, date and proof photo, approves or queries, dictates a remark with Wispr Flow.
8. **Print.** Any register or the monthly claim prints in a paper-like layout.

## Data model (Dexie tables)
- `beneficiaries`: id, name, nameDevanagari, husbandOrParent, hamlet, category (`pregnant` | `mother_newborn` | `child` | `tb`), area (`rural` | `urban`), lmp?, edd?, ancDates[]?, deliveryDate?, deliveryPlace? (`institutional` | `home`), childName?, childDob?, mcpCardNo? (demo string), tbStartDate?, tbExpectedEndDate?, nikshayNotifiedDate?, notes?
- `events`: id, beneficiaryId, service (`ANC` | `HBNC` | `HBYC` | `IMMUNISATION` | `JSY_DELIVERY` | `TB_SUPPORT` | `TB_COMPLETION` | `NIKSHAY_SEEDING` | `PPIUCD`), visitNumber?, visitDay?, childAgeMonths?, vaccine?, readings {bpSys?, bpDia?, hb?, weightKg?}, date, rawText, sourceQuotes {field: quote}, engine (`rules` | `gemini` | `seed`), lateEntry (bool), createdAt
- `claimLines` (derived by lib/rules, persisted for status): id, itemCode, beneficiaryId, month (YYYY-MM), amount, triggerEventIds[], proofRequired[], status (`ready` | `submitted` | `approved` | `query`), anmRemark?, updatedAt
- `proofs`: id, claimLineId, kind, blob, takenAt
- `syncQueue`: id, type, payload, createdAt, syncedAt?
- `settings`: language (`hi` | `mr`), role (`asha` | `anm`), area, ashaName, demoToday?

## Principles
- AI listens and drafts; code decides. Money, eligibility, ranges, safety text are deterministic.
- Never save without confirmation. Never delete history; corrections create new events.
- Works with no network and no keys (rule parser, local data). Sync is a demo stub.
- Synthetic data only. No Aadhaar, bank or phone numbers.
- Wispr Flow as the app: the Flow bubble on her phone and the desktop app on the ANM laptop type into EkBaar (docs/WISPR_FLOW.md). EkBaar's mic uses the browser Web Speech API. Everything still works with typing alone.
