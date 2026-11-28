# Pitch deck spec: exactly 5 slides

The judges' system reads only the TEXT in the PDF, never images. So every key point must be real HTML text. Screenshots are a bonus for human readers only. Required coverage (from the Round 2 brief): problem and solution; who it is for and how many; third-party dependencies with cost or availability risks and what happens if they fail; launch plan. Plus references.

## Visual style (redesign 2, 2026-11-28)
- 1600 x 900, warm cream background with soft saffron and teal gradients; teal `#0B5D4B` hero, saffron `#E07A00` accent, ink `#1C2230`. Fraunces 800 for titles and big numbers, Mukta for body, fonts embedded from deck/fonts. Brand mark top-left, kicker above each title, page number bottom-right, white rounded cards, inline icon sprite.
- Fewer, larger visuals. Screenshots are real app captures from `node scripts/capture-deck-shots.mjs` against `npx next dev -p 3100` (stop it afterwards): phone 390x844 at 3x (1170x2532), ANM 1024x768 at 3x, demo date `?demoToday=2026-11-27`, fresh data, no install card or toast. Tight crops (confirm card with "Hb 9.8" highlighted, HBNC 2 of 6, unclaimed card, ANM totals and Rekha's line with her words) are shot as clips, not shrunken full screens. PNG, shown at about 1x or larger of the CSS size so text stays sharp. Text stays text in the PDF.
- Slide 1: one hero phone (confirm card) on a teal rail, two callout pills, before/after cards (paper vs EkBaar) under the title and the R3 quote.
- Slide 3: 8-step chain, three aligned crops (steps 2 to 4, 5 to 6, 7 to 8), trust rules strip, proof-of-work tile (379 unit tests, 40 end-to-end tests, docker compose with no keys, PWA, offline).
- `node scripts/preview-deck.mjs` writes deck/preview/slide-1..5.png for checking.

## Slide 1: EKBAAR: SAY IT ONCE (problem and solution)
Top-left small: "Track: Healthcare access · Team: Mihir Mahesh Phalke (K. J. Somaiya College of Engineering, Mumbai) and Aakanksha Singh"; slide 5 footer also names the team.
Headline pill: "**ASHA workers write one visit into five registers to get paid.** EkBaar lets her say it once, and fills the registers and her claim for her."
Left panel (peach) "The problem":
- "The entry of a single name has to be done in five registers." (ASHA, Maharashtra, R3)
- An ASHA keeps more than ten registers (R3).
- Rs 150 to 200 a month on photocopies for proof, about 5% of her pay (R3).
- In Maharashtra, recording, claiming and verification are still manual (R3).
- Result: earned money missed, claims cut for missing proof, evenings spent copying.
Right panel (mint) "The solution: EkBaar", numbered pills:
1. She speaks the visit in Hindi, Marathi or Hinglish through Wispr Flow
2. EkBaar splits it into visits and matches names to her list
3. It reads the visit back; she says "haan"
4. Every register updates, and the claim line is added at the NHM rate
5. Month end: claim with missing proof and earned-but-unclaimed money flagged; ANM verifies
Small box "What makes it different": "Digitises the money, not just the register" · "Every value shows the words it came from" · "AI never decides money; code does" · "Works offline and with no keys".

## Slide 2: WHO IT IS FOR
Headline pill: "**10.40 lakh ASHAs** are paid per task, and every task needs paperwork."
Stat tiles: "10.40 lakh · ASHAs in India (R1)", "70,267 · ASHAs in Maharashtra, our first state (R2)", "₹250 · for six newborn home visits, paid only if all six are recorded (R4)", "5 · registers one name goes into (R3)".
Panels:
- "Who uses it": ASHA (speaks, confirms, claims) · ANM / ASHA facilitator (gat pravartak) (verifies) · Block accounts (receives clean claims).
- "Why now": Wispr Flow brought Hindi and Hinglish dictation to Android phones in 2026 (R10); Maharashtra still processes claims by hand (R3); ASHA unions in Maharashtra protested pending payments in 2026 (R8).
- "Market": serviceable first market = Maharashtra's 70,267 ASHAs and their ANMs; then other states with the same NHM incentive list (R4). Free for ASHAs; the state health mission or a CSR partner pays per active ASHA (pricing to be tested in pilot). Also reusable for Anganwadi workers and TB course supporters (new rulebook, same engine).

## Slide 3: HOW IT WORKS AND WHY IT IS SAFE
Headline pill: "**Speech in, checked record out.** The AI only listens; plain code decides money and safety."
Left: ONE numbered chain of 8 steps drawn with HTML boxes and arrows (real text): 1 Speak (Wispr Flow bubble, in-app phone mic, or typing) -> 2 Bolo box parses after a short pause (Gemini if key, offline rules always) -> 3 Read-back in Hindi or Marathi voice, one sentence at a time -> 4 She says or taps "haan" ("nahi, Hb 8.9" fixes one field) -> 5 Registers update (ANC, HBNC, HBYC, immunisation, TB) -> 6 Claim line at the NHM rate -> 7 ANM verifies with the source words and proof -> 8 Print.
Under the chain, a "Works end to end" box: the whole chain is covered by automated end-to-end tests (voice, typing and offline), runs with `docker compose up` and no keys, installs as a phone app (PWA) and works offline.
Right: three overlapping phone screenshots (confirm card, Paisa unclaimed card, ANM verify), retaken with `node scripts/capture-deck-shots.mjs` (390x844 at 2x, `?demoToday=2026-11-27`, fresh data, no install card or toast in frame).
Bottom panel "Trust rules": source quote for every value · nothing saved without confirmation · range checks (Hb 3 to 20, BP 60 to 250) · very low Hb shows only a fixed referral line, no medical advice · no Aadhaar, synthetic data, data stays on the device · designed for DPDP Rules 2025 duties that start in 2027 (R14).
Small text: "Built with Next.js, Dexie (on-device storage), Wispr Flow app, Google Gemini (optional), Web Speech API, Docker. Local-first, no keys needed."

## Slide 4: WHAT WE DEPEND ON
Headline pill: "**Every outside service has a fallback.** If all of them fail, EkBaar still works offline by typing."
Table (real HTML table):
| Dependency | Used for | Cost today | Risk | If it fails or gets costly |
| Wispr Flow app | Dictation into the Bolo and remark boxes | Free tier with a weekly word limit; paid Pro plan | Needs internet; Marathi support not confirmed | In-app mic or typing; same parser |
| Google Gemini | Understanding free-form speech | Free tier with daily limits; paid Flash-Lite is low cost | Quotas, model renames, free-tier data use | Offline rule parser runs automatically; model name is a setting |
| Browser speech (Web Speech API) | In-app mic and read-back voice | Free | Needs HTTPS; voices and on-device packs vary by phone (R12) | Wispr Flow or typing; read-back text always on screen |
| Hosting (Vercel / Render free) | Live demo link | Free | Render sleeps after 15 minutes idle (R13) | Data lives on the phone; run locally with Docker |
| NHM incentive rules | Claim amounts | Free (public PDF) | Rates and state top-ups change | Rules are one data file; update without code changes |
Below: "Real deployment: Wispr Flow enterprise or Privacy Mode, a paid Gemini tier with no training on data, state-hosted server for sync."
Future work line: "Future work: a Wispr Flow API integration is possible, so our own mic could use Flow too."

## Slide 5: LAUNCH PLAN AND REFERENCES
Left half "Launch plan" as a 4-step timeline:
1. Weeks 1 to 4: one PHC in Wada taluka, Palghar; about 20 ASHAs with their ANM and gat pravartak. Training at the monthly PHC meeting.
2. Measure against last quarter's paper claims: entries per visit, proof gaps caught before submission, unclaimed rupees surfaced, ANM minutes per claim, accuracy per language.
3. Months 2 to 4: whole block; agree with the taluka health officer that EkBaar claims and photo proof are accepted.
4. Then NHM Maharashtra; rulebooks for other states; same engine for Anganwadi workers.
Main risk line: "If supervisors still demand paper, ASHAs do double work. So we start only where the block accepts EkBaar claims, and EkBaar prints the existing formats."
Right half "References" (all as text, 12 to 13 px): R1 to R14 from docs/REFERENCES.md with short titles and URLs.

## Export
`npm run deck` -> deck/EkBaar_Deck.pdf, 5 pages, < 10 MB. Verify with `pdftotext deck/EkBaar_Deck.pdf - | head -100`.
