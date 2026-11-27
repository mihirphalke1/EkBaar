# Research notes (summary of the research behind the kit, Nov 2026)

## Hackathon (Scaler x Wispr Flow, "India Runs on Voice / Build for Bharat")
- Round 2: 27 to 30 Nov 2026, submit once by 30 Nov 11:59 pm IST. Deliverables: public GitHub repo starting with `docker compose up` (no keys, no .env, app on a declared port), YouTube demo 3 minutes or less (public or unlisted), pitch deck PDF (text read only; problem and solution, addressable market, third-party dependencies with cost/availability risks, go-to-market), optional live link (small bonus). At least about 300 lines of own code written during the hackathon. Round 3 continues the same idea. Shortlist 2 Dec, finale 13 Dec on campus.
- Prize pool ₹30 lakh across 15 teams; winners get 12 months of Flow Pro.
- Sponsor expectation: voice is the main input; use Wispr Flow for submissions.

## Why this idea (decision record)
We tested about ten ideas (technician ledger, tailor register, chemist H1 register, construction worker 90-day record, CareRoute patient navigation, and others). Most "ledger for X" ideas already have apps (including voice billing and tailor apps with voice). ASHA voice registers also exist as prototypes, but none handle the money: turning a spoken visit into a correct, evidenced incentive claim. That gap, plus verified evidence (Furtado et al. 2025) and a clear government channel, made EkBaar the pick.

## Key facts (with sources in REFERENCES.md)
- More than 10.40 lakh ASHAs (R1); 70,267 in Maharashtra (R2).
- One name into five registers; more than ten registers; ₹150 to 200 per month on photocopies; manual recording, claiming, verification in Maharashtra (R3).
- NHM incentive amounts July 2025 (R4); fixed ₹3,500 per month (R5).
- Maharashtra ASHA unions: pending payments Nov 2025 to Mar 2026 (R8).

## Technical findings
- Claude Code: project subagents in `.claude/agents`, `attribution` setting with empty strings removes co-author lines, deny rules beat allow rules, Pro limits are shared and rolling, so run agents sequentially and checkpoint state.
- Wispr Flow app: Android floating bubble over any text field, Android 13+, needs internet, Hindi/Hinglish supported, Marathi not confirmed.
- Wispr Flow API: exclusive access; REST `POST https://platform-api.wisprflow.ai/api/v1/dash/api`, base64 16 kHz WAV, `language` list, `context.dictionary_context` for names and rare words; billed by usage tokens; no dashboard limits (R10). Details in WISPR_FLOW.md.
- Web Speech API: Chrome recognition is server-based by default; on-device packs exist per language; mic needs HTTPS (R12).
- Gemini: use `@google/genai` with JSON schema output; free-tier quotas are visible only in AI Studio; keep the model name in an env var.
- Hosting: browser-side data (Dexie) makes Docker, Vercel and Render behave the same; Render free sleeps after 15 minutes idle (R13).
- DPDP Rules 2025: most duties apply from May 2027; design to them anyway (R14).
- Real formats to imitate: Village Health Register and ASHA Diary (R6); HBNC recording format and HBYC card (R7).

## Open questions (do not claim these)
- Marathi support in the Wispr Flow app and API.
- Default hi-IN and mr-IN text-to-speech voices on Android phones.
- Exact Maharashtra claim form layout (we print a clearly labelled look-alike).
