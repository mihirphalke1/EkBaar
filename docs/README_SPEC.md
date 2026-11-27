# README spec

Audience: hackathon judges skimming in 2 minutes, and anyone who wants to run it. Tone: plain, warm, specific. Short sentences. A 12-year-old should understand the problem section. No hype words, no em dashes, no mention of AI coding tools. Numbers only from docs/REFERENCES.md, each linked.

## Structure (in this order)
1. **Title and one line**: "# EkBaar (एकबार): say it once" then "ASHA workers speak a home visit once. EkBaar fills every register and builds her monthly claim." Badges are not needed. One hero screenshot (phone frame) from docs/screenshots.
2. **The problem, in simple words** (5 to 7 short lines):
   - Who ASHAs are (one sentence: women health workers in every village who visit mothers and babies).
   - How they are paid (per task, examples with rupee amounts, R4).
   - What it costs them today: "One ASHA told researchers: 'The entry of a single name has to be done in five registers.'" Photocopies Rs 150 to 200 a month (R3).
   - What goes wrong: money she earned gets missed, claims get cut for missing proof, evenings go into copying.
3. **What EkBaar does** (4 numbered steps with small screenshots side by side): Speak, Check, Done everywhere, Get paid. Mention Wispr Flow in step 1: "She taps the box and speaks through Wispr Flow's voice bubble (or the mic button)."
4. **Try it in one minute**:
   ```
   git clone <repo>
   cd ekbaar
   docker compose up
   ```
   Open http://localhost:3000. No keys needed. Tap a sample sentence, or type/dictate: `Aaj Rekha Pawar ka chautha ANC hua, BP 110 by 70, Hb 9.8. Meena ke bachche ka saatve din ka visit kiya.` Then press Haan. Open Paisa, then switch to ANM.
   Optional: copy `.env.example` to `.env` and add `GEMINI_API_KEY` for the AI parser; without it the offline parser runs.
5. **Why voice** (4 bullets): hands busy, mixed language, one sentence replaces many entries, hearing it back builds trust.
6. **How Wispr Flow fits** (two layers, per docs/WISPR_FLOW.md): (a) the Flow app types into EkBaar's Bolo box on her phone and the remark box on the ANM's laptop; (b) EkBaar's own mic button sends audio to the Wispr Flow API with her beneficiary names and medical words as context, so names like "Rekha Pawar" and terms like "Hb" come out right. EkBaar then does the understanding, matching, checking and money. Without a key or internet, the phone's speech recognition or typing feeds the same parser.
7. **How the money is worked out**: short table of the rulebook (R4) and one sentence: "AI never decides money. Plain code does, from the NHM list."
8. **Trust and safety**: source quotes, confirm before save, range checks, fixed referral text for very low Hb, no Aadhaar, synthetic data, data stays on the device, DPDP-ready design (R14).
9. **Under the hood** (short): stack list, folder map, how the parser falls back, tests (`npm test`, `npm run e2e`, `bash scripts/verify.sh`).
10. **Deploy your own**: link to docs/DEPLOY.md (Vercel and Render).
11. **Honest limits**: prototype; ASHA and ANM views share on-device demo data; state top-ups not modelled; Marathi read-back depends on the phone's voices; Flow needs internet.
12. **References**: numbered list R1 to R14 with links.
13. **Team**: Mihir Mahesh Phalke, K. J. Somaiya College of Engineering, Mumbai. (Ask Mihir to add teammate names if he wants.)
