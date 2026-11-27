# Pitch deck spec: exactly 5 slides

The judges' system reads only the TEXT in the PDF, never images. So every key point must be real HTML text. Screenshots are a bonus for human readers only. Required coverage (from the Round 2 brief): problem and solution; who it is for and how many; third-party dependencies with cost or availability risks and what happens if they fail; launch plan. Plus references.

## Visual style (inspired by Mihir's Singapore India Hackathon deck, adapted)
- 1600 x 900, white background. A solid band 36 px tall at the bottom in primary teal `#0B5D4B` with the slide number centred in white and "EkBaar · India Runs on Voice 2026" on the left.
- Slide title: centred, uppercase, serif (Georgia / "Times New Roman"), 44 px, ink `#1C2230`.
- One-line "headline sentence" under the title in a rounded pill with a thin border, bold key phrase.
- Content in rounded panels (radius 24, 1.5 px border): peach `#FDEBDD` for problem, mint `#E3F1EC` for solution, light blue `#E8F0FA` for info, cream `#FFF4E0` for risks. Panel headings in sans (Mukta) 24 px bold with a lucide-style line icon (inline SVG).
- Stat tiles: big number in colour (teal / saffron / blue) 56 px, caption 16 px to the right, white tile with light border.
- Body text 17 to 19 px. Small "Sources: R3, R4" line at the bottom-right of each panel (11 px, grey) mapping to the references on slide 5.
- No gradients, no emoji, no stock photos. One phone screenshot on slide 3 is allowed (from docs/screenshots).

## Slide 1: EKBAAR: SAY IT ONCE (problem and solution)
Top-left small: "Track: Healthcare access · Team: Mihir's team · Mihir Mahesh Phalke, K. J. Somaiya College of Engineering, Mumbai".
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
- "Market": serviceable first market = Maharashtra's 70,267 ASHAs and their ANMs; then other states with the same NHM incentive list (R4). Free for ASHAs; the state health mission or a CSR partner pays per active ASHA (pricing to be tested in pilot). Also reusable for Anganwadi workers and TB treatment supporters (new rulebook, same engine).

## Slide 3: HOW IT WORKS AND WHY IT IS SAFE
Headline pill: "**Speech in, checked record out.** The AI only listens; plain code decides money and safety."
Left: flow diagram drawn with HTML boxes and arrows (text in boxes): Wispr Flow app bubble / in-app mic via Wispr Flow API (with her names as context) / keyboard -> Bolo box -> Understand (Gemini if key, offline rule parser always) -> Read-back and "haan" -> Registers (ANC, HBNC, HBYC, immunisation, TB) -> Claim (NHM rulebook) -> ANM verifies -> Print formats.
Right: phone screenshot of the confirm card (image) plus caption text.
Bottom panel "Trust rules": source quote for every value · nothing saved without confirmation · range checks (Hb 3 to 20, BP 60 to 250) · very low Hb shows only a fixed referral line, no medical advice · no Aadhaar, synthetic data, data stays on the device · designed for DPDP Rules 2025 duties that start in 2027 (R14).
Small text: "Built with Next.js, Dexie (on-device storage), Wispr Flow API, Google Gemini (optional), Web Speech API, Docker. Runs with `docker compose up`, no keys needed."

## Slide 4: WHAT WE DEPEND ON
Headline pill: "**Every outside service has a fallback.** If all of them fail, EkBaar still works offline by typing."
Table (real HTML table):
| Dependency | Used for | Cost today | Risk | If it fails or gets costly |
| Wispr Flow app | Dictation into the Bolo and remark boxes | Free tier with weekly word limit; Pro about $12 to $15 a month, lower India pricing | Needs internet; Marathi support not confirmed | In-app mic or typing; same parser |
| Wispr Flow API | In-app mic: audio to text with her names and medical words as context | Billed by usage tokens; no built-in limits (R10) | Access is by approval; cost grows with use; needs internet | App caps clips at 60 s and limits daily use; falls back to phone speech recognition, then typing |
| Google Gemini | Understanding free-form speech | Free tier with daily limits; paid Flash-Lite is low cost | Quotas, model renames, free-tier data use | Offline rule parser runs automatically; model name is a setting |
| Browser speech (Web Speech API) | Fallback mic and read-back voice | Free | Needs HTTPS; voices and on-device packs vary by phone (R12) | Wispr Flow or typing; read-back text always on screen |
| Hosting (Vercel / Render free) | Live demo link | Free | Render sleeps after 15 minutes idle (R13) | Data lives on the phone; run locally with Docker |
| NHM incentive rules | Claim amounts | Free (public PDF) | Rates and state top-ups change | Rules are one data file; update without code changes |
Below: "Real deployment: Wispr Flow enterprise or Privacy Mode, a paid Gemini tier with no training on data, state-hosted server for sync."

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
