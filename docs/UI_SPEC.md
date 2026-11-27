# UI spec (design authority)

Goal: a calm, finished, government-grade but friendly app that an ASHA in Palghar could use today on a low-end Android phone. Judges should feel "this is real", not "this is a template".

## 1. Design principles
1. **One screen, one job, one big button.** The primary action sits in the thumb zone, full width.
2. **Speak first, tap second, type last.** The Bolo box and mic are always the most prominent element on Aaj.
3. **Numbers first, then words.** Readings and rupees are large and bold; labels are small.
4. **Never colour alone.** Every status = icon + word + colour.
5. **Show the source.** Every extracted value shows the exact words it came from. Tapping a value highlights those words in the original text. This is the trust feature; make it delightful.
6. **Her language.** Hindi by default, Marathi toggle, English medical words stay in English (ANC, BP, Hb). No English-only error text on ASHA screens.
7. **Restraint.** No gradients, glassmorphism, 3D, parallax or neon on working screens. Motion is short (150 to 250 ms), purposeful, and off under `prefers-reduced-motion`.

## 2. Design tokens (`styles/tokens.css`, Tailwind theme)
- Background `#F7F6F2` (warm paper), surface `#FFFFFF`, surface-2 `#F1F0EA`, border `#E3E1D8`.
- Ink `#1C2230`, ink-muted `#5A6272`, ink-faint `#8A90A0`.
- Primary (deep teal) `#0B5D4B`, primary-600 `#0E6E59`, primary-50 `#E8F3EF`, on-primary `#FFFFFF`.
- Accent (saffron, used for "due" and the mic) `#E07A00`, accent-50 `#FFF3E0`.
- Success `#1E7F3C` / `#E7F5EC`; Warning (missing proof) `#A15C00` / `#FFF4E0`; Danger (referral, out of range) `#B42318` / `#FDECEA`; Info `#1D4E89` / `#E8F0FA`.
- Radius: cards 16 px, buttons 12 px, chips 999 px. Shadow: one soft level only (`0 1px 2px rgba(0,0,0,.06), 0 4px 12px rgba(0,0,0,.04)`).
- Type: Mukta (or Noto Sans Devanagari) for everything via `next/font`, weights 400/500/700. Scale: 14 (meta), 16 (body), 20 (card title), 24 (screen title), 32 (money), 40 (big number). Line height 1.45 for Devanagari.
- Spacing on an 8 px grid. Min tap target 48 x 48 px; primary buttons 56 px tall.
- Icons: lucide-react, 24 px, stroke 2, always beside a word.
- Currency: `₹2,300` with Indian grouping (`Intl.NumberFormat('en-IN')`).

## 3. App shell
- Mobile-first, max content width 480 px for ASHA screens, centred on desktop with the paper background around it. ANM screens use full width.
- **Header**: left "EkBaar" wordmark (Mukta 700, primary) with small Devanagari "एकबार"; right: sync badge, language toggle (हिंदी | मराठी), role switch (ASHA | ANM).
- **Bottom nav** (ASHA): Aaj (Mic icon), Register (BookOpen), Paisa (IndianRupee), with labels. Active tab = primary colour + filled pill.
- **Sync badge**: "Online" (green dot) / "Offline, 3 baaki" (amber cloud-off icon). Tapping shows the queue.
- `<html data-app="ekbaar" lang="hi">`.

## 4. Screens

### 4.1 Aaj (Today) `/`
Top to bottom:
1. Greeting: "Namaste, Sunita" + date in Hindi/Marathi + village. Small.
2. **Money meter card**: "Is mahine" with big `₹1,000` (animated count-up when it changes), a thin segmented bar (approved green, pending teal, missing-proof amber) and legend chips with icons. Tap -> Paisa tab.
3. **Bolo card** (hero):
   - Title "Visit ke baare mein boliye" / "भेटीबद्दल बोला".
   - Native `<textarea>` 4+ rows, 20 px font, placeholder in Hindi with an example, `autoFocus` on load, `inputMode="text"`, `lang` set from the language toggle.
   - Hint chip under it: "Wispr Flow se boliye: bubble dabaiye aur boliye" with a small keyboard-mic icon (text only, no Wispr logo).
   - Right of the hint: round **mic button** (saffron, 64 px). It uses only the browser Web Speech API (hi-IN or mr-IN from the language toggle). Show a small "Sun raha hai..." label while listening, with a pulsing ring; interim text appears in the textarea. If speech recognition is not supported or permission is denied, show: "Mic is phone par nahi chalta. Wispr Flow bubble se boliye ya keyboard se likhiye." Use an Aceternity moving-border or a simple CSS ring here.
   - "Samjho" (understand) primary button, full width. Parsing also auto-triggers about 800 ms after the last `input` event (debounced), so Wispr Flow dictation parses on its own after a short pause.
   - **Try chips** (for judges, dismissible, shown when there are no events today): 3 sample sentences from the demo (the golden sentence, a Marathi one, a query "Aaj kaun kaun baaki hai?"). Tapping inserts the text as if dictated, with a typewriter effect.
   - Two small chips after parsing: how the words arrived ("Phone mic" when our mic filled it, else "Wispr Flow / typed", since Flow types like a keyboard) and how they were understood ("Offline samajh" rules or "AI samajh" Gemini). If no key: tiny grey text "AI key set nahi hai, offline parser chal raha hai".
4. **Confirm sheet** (appears after parsing): a bottom sheet with a stack of cards, "1 / 2" indicator.
   - Card header: beneficiary avatar = initials in a coloured circle (no photos), name in big type, husband/parent + hamlet small, service pill ("ANC 4", "Navjat bhet: din 7").
   - Value chips: `BP 110/70`, `Hb 9.8`, `Wajan 2.9 kg`. Under each chip, faint italic source quote ("Hb 9.8"). Tapping a chip highlights the quote inside a collapsed "Aapne kaha" panel showing the full original text with the matched span marked in primary-50.
   - Flags: OUT_OF_RANGE -> danger banner "Yeh number sahi nahi lagta. Dobara boliye." with the field outlined; REFERRAL -> danger banner with the fixed referral text only.
   - Ambiguous name -> card shows two big choice buttons ("Rekha Pawar, Ganesh ki patni, Patilpada" / "Rekha Jadhav, Santosh ki patni, Kolipada"), and the read-back asks the same.
   - Unknown name -> "Yeh naam list mein nahi hai. Naya jodein?" with Add / Cancel.
   - Buttons: big green "Haan, sahi hai" with a Check icon and outline "Nahi, badlo". The card is also read aloud automatically (speechSynthesis) with a small speaker button to replay; voice yes/no works through the mic.
   - On "Nahi": the card turns editable; prompt "Kya galat hai?"; the user speaks or types only the fix; the changed chip animates.
   - On confirm: card slides away, toast "Save ho gaya. Rekha ka agla ANC: 20 Dec" with Undo (5 s). Haptic `navigator.vibrate(30)` if available. If a claim line was created: a small "+₹300" chip flies toward the money meter.
5. **Aaj ke kaam** (due today): list of due visits from `nextDueVisits` with service icon, name, hamlet, "Aaj" / "Kal" / "2 din late" badge. Tapping a row pre-fills the Bolo box with "<Name> ka <service> ".

### 4.2 Register `/registers`
- Segmented tabs: ANC | Navjat (HBNC) | Bal (HBYC) | Teeka | TB.
- Search box (also accepts Flow dictation).
- ANC: card list per woman: name, EDD, 4 small ANC slots (filled with date and Hb/BP when done, outlined when due), latest Hb with a referral icon if < 7.
- **HBNC tracker** (signature component): per newborn, a horizontal stepper of 6 dots for days 3, 7, 14, 21, 28, 42 (7 dots with day 1 for home delivery). Done = filled green with check, due today = saffron ring with pulse, overdue = amber with clock, future = grey outline. Under it: "6 mein se 2 hue. Agla: din 14, 5 Dec". When the last dot fills, a one-time confetti-free success state: the row gets a green "₹250 claim taiyaar" pill.
- HBYC: same stepper for months 3, 6, 9, 12, 15 with ₹50 per dot.
- Each tab has "Print" (opens `/print/<view>`).

### 4.3 Paisa (Claim) `/claim`
- Month switcher. Big total, approved, pending, missing proof (same meter as Aaj).
- **Earned but not claimed** card at the top if any (accent colour, IndianRupee icon): "₹1,000 aapka bana hai par claim nahi hua. Ravi Wagh ka TB course 20 Nov ko poora hona tha. Poora hua?" with "Haan, poora hua" and "Abhi nahi".
- **Missing proof** section: lines with amber "Praman baaki" pill and a big "Photo lijiye" button (`<input type=file accept="image/*" capture="environment">`), thumbnail after capture, line turns "Taiyaar".
- All lines list grouped by item, each with beneficiary, date, amount, status pill (Taiyaar / Bheja / Approve / Sawaal), proof thumbnail, and "Kahan se aaya" link that shows the source quote.
- Primary action: "ANM ko bhejein" (marks ready lines as submitted, adds to sync queue). Secondary: "Claim print karein".
- Voice: "Is mahine ka claim banao" from the Bolo box navigates here and reads the summary.

### 4.4 ANM `/anm` (desktop-first)
- Left: ASHA list (Sunita Patil + 3 synthetic peers with fewer lines) with month total and badges (missing proof, late entries).
- Main: claim table: item, beneficiary, date, amount, source quote (italic), proof thumbnail (click to zoom), flags (Late entry, Missing proof), actions Approve / Sawaal.
- Remark drawer: `<textarea>` with hint "Wispr Flow se dictate karein" (desktop Flow works here), Save.
- Top: month summary and "Sab approve (sirf jinke praman hain)" bulk action.
- Honest banner (small, info colour): "Prototype: ASHA aur ANM view isi device ke demo data ko padhte hain."

### 4.5 About `/about`
Simple story page for judges: problem in 3 short lines with the quote "Ek naam paanch register mein", how it works in 4 steps with screenshots, the Wispr Flow role, trust rules, references. One subtle Aceternity background is allowed here only.

### 4.6 First run
A 3-step coach card on Aaj (dismissible, stored in localStorage): 1) "Visit ke baad boliye" 2) "Sunkar haan boliye" 3) "Paisa apne aap judta hai". Plus a one-line consent/purpose note: "Yeh demo hai. Sab data aapke phone par rehta hai."

## 5. Copy (keep in lib/i18n; examples)
| key | hi | mr |
|---|---|---|
| bolo.title | Visit ke baare mein boliye | भेटीबद्दल बोला |
| bolo.cta | Samjho | समजून घ्या |
| confirm.yes | Haan, sahi hai | हो, बरोबर आहे |
| confirm.no | Nahi, badlo | नाही, बदला |
| confirm.whatWrong | Kya galat hai? | काय चुकलं? |
| saved | Save ho gaya | जतन झाले |
| claim.missingProof | Praman baaki | पुरावा बाकी |
| claim.unclaimed | Aapka bana hai, claim nahi hua | तुमचे झाले आहे, क्लेम झाला नाही |
| claim.send | ANM ko bhejein | ANM ला पाठवा |
| offline | Offline, sync baaki | ऑफलाइन, सिंक बाकी |
| ref.hb | Hb bahut kam hai. Turant ANM ya PHC ko refer karein. | Hb खूप कमी आहे. लगेच ANM किंवा PHC कडे पाठवा. |
Hindi copy may be in Roman (Hinglish) as above, matching how ASHAs text, or Devanagari; pick Devanagari for headings and Roman Hinglish for read-back sentences so the hi-IN voice reads naturally. Have consistent rules; document them in lib/i18n/README.md.

## 6. Interactions checklist (QA uses this, together with the Sunita test in DESIGN_FOR_SUNITA.md)
- [ ] Bolo textarea accepts Flow text; parse on pause and on button; never auto-saves.
- [ ] Mic shows a listening ring and interim text; friendly message when unsupported or denied.
- [ ] Every value shows its source quote; tap highlights it in the original text.
- [ ] Read-back speaks numbers first; replay button; text always visible.
- [ ] Voice and tap yes/no both work; correction changes only the named field.
- [ ] Ambiguous and unknown names handled with big choices.
- [ ] Out-of-range and referral banners exactly as specified.
- [ ] Toast with next due date and Undo; "+₹" chip animation; money meter count-up.
- [ ] HBNC/HBYC steppers update instantly.
- [ ] Earned-but-not-claimed card creates the line on confirm.
- [ ] Proof photo capture works on Android Chrome; thumbnail shown.
- [ ] Offline: parsing, saving, claim all work; badge shows pending count.
- [ ] Language toggle switches all visible ASHA strings.
- [ ] 48 px targets, WCAG AA contrast, no console errors, no layout shift.
- [ ] Print views look like paper registers.
- [ ] Drafts survive reload: Bolo text and unconfirmed cards come back.
- [ ] Input chip shows Phone mic or Wispr Flow / typed correctly; no-key fallback is silent and smooth.

## 7. Component sources
shadcn/ui: button, card, badge, tabs, drawer/sheet, dialog, progress, sonner (toast), table, input, textarea, toggle-group, skeleton. Aceternity (max two): moving-border (mic), background-beams or spotlight (/about only). 21st.dev: optional small components (for example a number ticker for the money meter) if they match tokens. Restyle everything to the tokens; never ship a component's default demo colours.
