# Demo video script (2:55, hard limit 3:00)

About 25 seconds of story, 2 minutes 10 seconds of live product, 20 seconds of close. Upload to YouTube as Unlisted. Check the length and open the link in an incognito window before submitting. Vimeo and Drive links are rejected.

## Setup before recording (10 minutes)
- Phone: Android with Chrome, open the deployed HTTPS link (the mic needs HTTPS). Wispr Flow installed, bubble on, language Hindi/Hinglish. Google Text-to-speech with the Hindi and Marathi voices downloaded (Settings, Google Text-to-speech, Install voice data). Volume up so the read-back is heard.
- Laptop: same link (or `docker compose up`, http://localhost:3000) for the ANM part, Wispr Flow desktop app on.
- On both: tap "Demo data wapas karein", then "Haan, naya karein". Totals must start at ₹1,000 (Approve ₹850, Baaki approval ₹150).
- Print one MCP card page (or any paper with "MCP card (demo)" written on it) for the proof photo.
- Do one full dry run, then reset again before the real take.
- Phone screen recording on; laptop recorder on (QuickTime or OBS). Quiet room.
- Narration: calm, short sentences, a small pause after every number.

## The script

| Time | Screen | What you do | What you say |
|---|---|---|---|
| **0:00 to 0:12** | Black screen, white text: the quote, then "R3, Health Policy and Planning, 2025" | Nothing. Let it sit. | "An ASHA worker in Maharashtra said this: 'The entry of a single name has to be done in five registers.'" |
| **0:12 to 0:25** | Slide 2 of the deck, or the Aaj screen with the money card | Slow zoom on ₹1,000 | "India has more than ten lakh ASHAs. They are paid per task, and every task needs paperwork. Miss one register and she loses money she already earned. This is EkBaar. She says it once." |
| **0:25 to 0:45** | Phone, Aaj | Tap the Bolo box. The Wispr Flow bubble appears. Speak: *"Aaj Rekha Pawar ka chautha ANC hua, BP 110 by 70, Hb 9.8. Meena ke bachche ka saatve din ka visit kiya."* Text lands in the box; after a short pause the card opens on its own. | "This is Sunita. After her visits she just talks, the way she sends a voice note. Hindi, Marathi, or a mix. Wispr Flow types it into EkBaar." |
| **0:45 to 1:05** | Phone, confirm card 1 of 2 | The phone reads it back in Hindi. Tap the **Hb 9.8** chip: the words "Hb 9.8" light up in "Aapne kaha". Tap **Haan, sahi hai**. | "EkBaar reads it back in her language. Every number shows the exact words it came from, so she can trust it. Nothing is saved until she says haan." |
| **1:05 to 1:15** | Phone, card 2 of 2 (Meena's newborn, day 7) | Let the read-back play, tap **Haan, sahi hai**. Toast "Save ho gaya" with the next visit date; "+₹300 jud gaye"; the meter goes to ₹1,300. | "Two visits, one sentence. Three hundred rupees added, and she knows exactly why." |
| **1:15 to 1:25** | Phone, Aaj | Tap the orange mic. Say: *"Pooja Gharat ka dusra ANC, BP 118 by 76."* Card shows the "Phone mic" chip. Tap **Haan, sahi hai**. | "No Wispr Flow on her phone? Our own mic works too. Same box, same checks." |
| **1:25 to 1:35** | Phone, Register tab, Navjat | Show Meena Bhoir's tracker: 2 of 6 dots filled, next visit date. | "That one sentence filled the ANC register and the newborn tracker. No copying tonight." |
| **1:35 to 1:55** | Phone, Paisa tab | Show the card "₹1,000 aapka bana hai par claim nahi hua" for Ravi Wagh's TB course. Tap **Haan, ho gaya**. (Do not touch Meena's delivery card below it.) Total jumps to ₹2,300. | "And this is the part that matters most to her. EkBaar found a thousand rupees she earned and never claimed. A TB course that finished last week." |
| **1:55 to 2:08** | Phone, Paisa, Rekha's line under "Praman baaki" | Tap **Photo lijiye**, photograph the MCP card page. The line turns ready. Tap **Hisaab suniye**: the phone says the month's total. Tap **ANM ko bhejein**. | "Missing proof is flagged before her ANM ever sees it. One photo, done. Two thousand three hundred rupees this month, and she can hear it." |
| **2:08 to 2:30** | Laptop, switch to ANM in the header | Click Sunita's line for Rekha: the source words "Hb 9.8" and the proof photo. Click the remark box and dictate with Wispr Flow on the laptop: *"MCP card dekha, sab theek hai."* Click **Approve**: Approve goes from ₹850 to ₹1,150. Click **Claim print karein**: the A4 claim opens. | "Her ANM, Vandana, checks every line against what Sunita actually said, with the proof beside it. She dictates her remark with Wispr Flow, approves, and prints the claim in the familiar NHM format layout." |
| **2:30 to 2:42** | Split: laptop terminal with `docker compose up`, phone in airplane mode | Phone: airplane mode on, type a short visit, the card still opens. | "Money is calculated by plain code from the NHM incentive list, never by AI. It works offline, installs as a phone app, and runs with one command and no keys." |
| **2:42 to 2:55** | Slide 1 of the deck ("Say it once.") | Hold. | "Sunita already does the work. EkBaar makes sure she gets paid for it. EkBaar. Say it once." |

Live product time: 0:25 to 2:42, about 2 minutes 17 seconds.

## Numbers that must appear on screen (check in the dry run)
- Start: ₹1,000 total, Approve ₹850, Baaki approval ₹150.
- After Rekha and Meena: ₹1,300.
- After Ravi's TB course: ₹2,300 total, Approve ₹850, Baaki approval ₹1,450.
- After the ANM approves Rekha's line: Approve ₹1,150.
- Pooja's second ANC earns no money, so it does not change the totals.

## Exact on-screen labels (Hindi mode)
- Aaj: "Samjho" (only if the card does not open on its own), "Haan, sahi hai", "Nahi, badlo", "Phir se sunein", chips "Phone mic" and "Wispr Flow / typed".
- Bottom nav: आज, रजिस्टर, पैसा.
- Paisa: "Haan, ho gaya" / "Abhi nahi", "Photo lijiye", "Hisaab suniye", "ANM ko bhejein", "Claim print karein".
- ANM: "Approve", "Sawaal", "Claim print karein". Print page: "Khada / Aada", "Print / Save PDF".
- Reset: "Demo data wapas karein", then "Haan, naya karein".

## If something goes wrong while recording
- Flow or the mic misbehaves: tap the first "Aazmaiye" chip (it inserts the same sentence) and say "or she can tap a saved sentence". Record the Flow segment separately and cut it in.
- The read-back is silent: tap "Phir se sunein". If the phone has no Hindi voice, a note says so; install the voice and retake.
- A number is wrong: tap "Demo data wapas karein", "Haan, naya karein", and restart the take.
- Over 3:00: cut the airplane-mode shot first (keep the narration line over slide 1), then shorten the Register shot.
