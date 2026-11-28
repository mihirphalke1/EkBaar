# EkBaar (एकबार): say it once

ASHA workers speak a home visit once. EkBaar fills every register and builds her monthly claim.

<p align="center"><img src="docs/screenshots/readme/hero.png" alt="Three EkBaar screens: the Aaj screen with the Bolo box, the confirm card for Rekha Pawar, and the Paisa screen" width="860"></p>

<p align="center"><b>Speak</b> &nbsp;→&nbsp; <b>Check</b> &nbsp;→&nbsp; <b>Done everywhere</b> &nbsp;→&nbsp; <b>Get paid</b> &nbsp;→&nbsp; <b>ANM verifies</b></p>

## The problem, in simple words

- ASHAs are women health workers. There is one in almost every village. They visit mothers and babies at home. India has more than 10.40 lakh of them, and Maharashtra has 70,267 ([R1](https://www.newkerala.com/news/a/over-1040-lakh-ashas-1058-lakh-anganwadi-workers-427.htm), [R2](https://nhsrcindia.org/asha-map-table)).
- They are paid mostly per task. A full set of newborn home visits pays Rs 250. A full immunisation pays Rs 100. Helping a mother deliver in a hospital pays Rs 300 ([R4](https://nhm.gov.in/New-update-2024-25/ASHA/ASHA-Incentives-July-2025.pdf)).
- To get paid, she must write each visit down by hand, again and again. A study in Maharashtra and Assam found that an ASHA keeps more than ten registers. One ASHA said: "The entry of a single name has to be done in five registers." ([R3](https://chwcentral.org/wp-content/uploads/Community-health-worker-payment-processes-a-qualitative-assessment-of-experience-in-two-Indian-states.pdf))
- She also pays for photocopies of her proof. Another ASHA said: "In Xerox, we spend Rs.150-200 per month for the proof we give them." ([R3](https://chwcentral.org/wp-content/uploads/Community-health-worker-payment-processes-a-qualitative-assessment-of-experience-in-two-Indian-states.pdf))
- So things go wrong. Money she earned gets missed. Claims get cut when a proof is missing. Her evenings go into copying.

EkBaar helps with the paperwork. It does not release funds that are late, and it does not change the amounts set by policy.

## What EkBaar does

### 1. She speaks the visit once

<img src="docs/screenshots/readme/speak.png" align="right" width="230" alt="Aaj screen: money this month, the Bolo box and the mic">

After a home visit, Sunita taps the Bolo box and speaks, the way she sends a voice note:

> *"Aaj Rekha Pawar ka chautha ANC hua, BP 110 by 70, Hb 9.8. Meena ke bachche ka saatve din ka visit kiya."*

- She can speak through the **Wispr Flow** bubble, tap EkBaar's own mic, or just type.
- Hindi, Marathi or Hinglish, even mixed in one sentence.
- The box understands it after a short pause. Her money for the month is right on top.

<br clear="right">

### 2. EkBaar reads it back, she says "haan"

<img src="docs/screenshots/readme/confirm.png" align="left" width="230" alt="Confirm card for Rekha Pawar: ANC 4, BP 110/70, Hb 9.8, with the words each value came from">

- One card per visit: who, which visit, and every reading.
- **Each number shows the exact words it came from**, so she can trust it at a glance.
- The card is read aloud in her language. She says or taps **Haan** to save, or **Nahi** and speaks only the fix ("nahi, Hb 8.9").
- Nothing is saved before she says yes.

<br clear="left">

### 3. Every register fills itself

<img src="docs/screenshots/readme/registers.png" align="right" width="230" alt="Register screen: Meena Bhoir newborn tracker at 2 of 6 visits, Kavita Dhodi 6 of 6">

- That one sentence updates the ANC register, the newborn visit tracker and the due list.
- The newborn tracker shows "6 mein se 2 hue" and the next visit date.
- When all six visits are done, the row says the claim is ready.

<br clear="right">

### 4. Her claim builds itself, and finds money she missed

<img src="docs/screenshots/readme/paisa.png" align="left" width="230" alt="Paisa screen: this month's total, approved and pending, and the earned but not claimed card for Ravi Wagh">

- Every line is worked out by plain code from the NHM incentive list, never by AI.
- **"Aapka bana hai, claim nahi hua"**: it finds money she earned but never claimed, like Ravi Wagh's finished TB course (₹1,000).
- Missing proof is flagged before she sends the claim. She takes one photo per line.

<br clear="left">

### 5. Her ANM verifies with the source words

<p align="center"><img src="docs/screenshots/readme/anm.png" alt="ANM dashboard: month totals and each claim line with the words it came from, proof photo, Approve and Sawaal" width="820"></p>

Vandana, the ANM, sees every line with what Sunita actually said, the date and the proof photo. She approves in one click, or asks a question with a remark she can dictate with Wispr Flow on her laptop.

### 6. Print in the formats they already use

<p align="center"><img src="docs/screenshots/readme/print-claim.png" alt="Printed ASHA monthly incentive claim in A4 landscape, with header grid, subtotals, grand total and signature boxes" width="820"></p>

Registers and the monthly claim print on A4, portrait or landscape, in the layout of the public NHM and NHSRC formats, with totals, amount in words and signature boxes.

## Try it in one minute

```
git clone https://github.com/mihirphalke1/EkBaar.git
cd EkBaar
docker compose up
```

Open http://localhost:3000. It needs no `.env` file and no keys.

1. Tap a sample sentence, or type or dictate this one: `Aaj Rekha Pawar ka chautha ANC hua, BP 110 by 70, Hb 9.8. Meena ke bachche ka saatve din ka visit kiya.`
2. Press Samjho. Two cards appear. Press Haan on each.
3. Open Paisa to see the claim. Earned but not claimed shows Ravi Wagh's TB course (Rs 1,000, [R4](https://nhm.gov.in/New-update-2024-25/ASHA/ASHA-Incentives-July-2025.pdf)). Confirm it.
4. Switch the role to ANM. Check each line, add a remark, approve, and open the printable claim.

Optional: copy `.env.example` to `.env` and add `GEMINI_API_KEY` to turn on the Gemini parser. The app runs fully on the built-in rule parser without it. The Gemini path has not been tested live with a key.

## Why voice

- Her hands are busy and her phone is basic.
- She speaks in a mix of languages, with English words like ANC, BP and Hb.
- One spoken sentence replaces many written entries.
- Hearing the visit read back builds trust.

## How Wispr Flow fits

Wispr Flow is the dictation layer. EkBaar uses the Wispr Flow app the way an ASHA or ANM would use it.

- On her phone, the Wispr Flow floating bubble types into EkBaar's Bolo box ([R10](https://wisprflow.ai/android)).
- On the ANM's laptop, the Wispr Flow desktop app types into the remark box.
- Both boxes are plain text boxes. EkBaar waits for a short pause after the last typing, then parses.
- EkBaar's own mic button uses the phone browser's speech recognition (Hindi and Marathi) ([R12](https://developer.mozilla.org/en-US/docs/Web/API/Web_Speech_API/Using_the_Web_Speech_API)). If it is not available, the app points her to the Wispr Flow bubble or the keyboard.
- Typing always works. All three ways feed the same parser.
- Wispr Flow needs internet. EkBaar does the understanding, matching, checking and money.

## How the money is worked out

Plain code reads the NHM incentive list ([R4](https://nhm.gov.in/New-update-2024-25/ASHA/ASHA-Incentives-July-2025.pdf)). Gemini, if turned on, only helps read the words. It never decides money.

| Item | Amount |
|---|---|
| Newborn home visits (6 visits, days 3, 7, 14, 21, 28, 42) | Rs 250 |
| Child home visit (HBYC), per visit | Rs 50 |
| Full immunisation | Rs 100 |
| JSY delivery and ANC, rural | Rs 300 each |
| TB treatment completion | Rs 1,000 |
| Nikshay seeding | Rs 50 |
| PPIUCD escort | Rs 300 |

The fixed monthly amount (revised to Rs 3,500, [R5](https://eparlib.sansad.in/bitstream/123456789/2994026/2/AU2280_hwKryr_hindi.pdf)) and state top-ups are not modelled. The full rules are in [docs/RULEBOOK.md](docs/RULEBOOK.md).

## Trust and safety

- Money comes only from the rules code in `lib/rules`.
- Every value read from speech must come with the exact words it was taken from. If it cannot, it is dropped. The ANM sees those words too.
- Nothing is saved until she confirms.
- Range checks: Hb 3 to 20, systolic BP 60 to 250, diastolic BP 30 to 150, newborn weight 0.8 to 6 kg. Anything outside asks her to check again.
- A very low Hb shows only a fixed referral message. No diagnosis, no treatment advice.
- No Aadhaar, bank or phone numbers. All demo people are synthetic.
- Data stays in the browser on the device. The server keeps nothing. A real rollout needs a data agreement and terms that follow India's DPDP Rules ([R14](https://www.pib.gov.in/PressReleasePage.aspx?PRID=2190014)).
- Printouts follow the layout and field names of the public NHM / NHSRC formats (ANC register, HBNC recording format, HBYC card, immunisation list, monthly claim), on A4 portrait or landscape. No logos or emblems; demo values stay marked "(demo)".

## Under the hood

- Next.js (App Router, TypeScript), React, Tailwind CSS, Dexie (IndexedDB), zod, Vitest, Playwright. Docker uses Node 22 alpine.
- `app/` screens and two small API routes (`/api/extract`, `/api/sync`). `components/` UI. `lib/parser/` the rule parser. `lib/rules/` the incentive rules. `lib/safety.ts` ranges and referral text. `lib/i18n/` Hindi, Marathi and English text. `public/seed/` the demo data.
- Parsing: the rule parser always runs. If a Gemini key is set, the app asks Gemini first with a 4 second limit, and falls back to the rule parser on any failure ([R11](https://ai.google.dev/api/generate-content)).
- Tests: `npm test` (unit), `npm run e2e` (browser), `bash scripts/verify.sh` (full check, prints `VERIFY_OK`).

## Deploy your own

See [docs/DEPLOY.md](docs/DEPLOY.md) for Docker, Vercel and Render. Render's free tier sleeps when idle ([R13](https://render.com/docs/free)).

## Honest limits

- This is a prototype, not an official government tool.
- The ASHA and ANM views share the same on-device demo data.
- State top-ups are not modelled.
- Marathi read-back depends on the voices installed on the phone.
- Wispr Flow needs internet.
- The Gemini path is optional and has not been tested live with a key.

## References

1. R1: [More than 10.40 lakh ASHAs, IANS, 20 Sep 2026](https://www.newkerala.com/news/a/over-1040-lakh-ashas-1058-lakh-anganwadi-workers-427.htm)
2. R2: [NHSRC ASHA state table (70,267 in Maharashtra)](https://nhsrcindia.org/asha-map-table)
3. R3: [Furtado, Mehndiratta et al., Health Policy and Planning 2025, doi:10.1093/heapol/czaf010](https://chwcentral.org/wp-content/uploads/Community-health-worker-payment-processes-a-qualitative-assessment-of-experience-in-two-Indian-states.pdf)
4. R4: [NHM, ASHA Incentives, July 2025](https://nhm.gov.in/New-update-2024-25/ASHA/ASHA-Incentives-July-2025.pdf)
5. R5: [Lok Sabha unstarred question 2280, 1 Aug 2025](https://eparlib.sansad.in/bitstream/123456789/2994026/2/AU2280_hwKryr_hindi.pdf)
6. R6: [NHSRC Induction Training Module for ASHA](https://nhsrcindia.org/sites/default/files/2021-02/Induction-Training-Module-for-ASHA-English_0.pdf)
7. R7: [NHM HBNC and HBYC handbook](https://nhm.gov.in/New-Update-2022-24/CH-Programmes/HBNC-&-HBYC-Resource-%20Material/HBYC-Handbook-for-Asha-Facilator-Book.pdf)
8. R8: [Navbharat Live, Nashik, Mar 2026 (pending honorarium)](https://navbharatlive.com/maharashtra/nashik/nashik-asha-workers-memorandum-pending-honorarium-demands-1601335.html)
9. R9: [NHM Maharashtra, ASHA scheme page](https://nhm.maharashtra.gov.in/en/scheme/accredited-social-health-activist-asha/)
10. R10: [Wispr Flow on Android](https://wisprflow.ai/android)
11. R11: [Gemini structured output](https://ai.google.dev/api/generate-content)
12. R12: [Web Speech API, MDN](https://developer.mozilla.org/en-US/docs/Web/API/Web_Speech_API/Using_the_Web_Speech_API)
13. R13: [Render free tier](https://render.com/docs/free)
14. R14: [DPDP Rules 2025, PIB](https://www.pib.gov.in/PressReleasePage.aspx?PRID=2190014)

## Team

- Mihir Mahesh Phalke
- Aakanksha Singh

Both from K. J. Somaiya College of Engineering (KJSCE), Mumbai.
