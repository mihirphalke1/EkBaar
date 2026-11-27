# Demo video script (target 2:45, hard limit 3:00)

Upload to YouTube as Unlisted. Check the length and open the link in an incognito window before submitting. Vimeo and Drive links are rejected.

## Setup before recording
- Use the deployed HTTPS link (Vercel) on the phone so the mic works; or Docker on the laptop for the ANM part.
- Open `/?demoToday=<recording date>` once, then tap "Reset demo data" so the numbers match the script.
- Android phone (Android 13+) with Wispr Flow installed, bubble enabled, language Hindi/Hinglish. Laptop with Wispr Flow (Mac/Windows) for the ANM remark.
- Phone screen recording on; laptop screen recorder (OBS or QuickTime). Quiet room, but keep a little natural background noise for the "real life" feel.
- Narration: Mihir's voice, calm, short sentences. Optional on-screen captions.

## Shots
| Time | Screen | Action | Narration (suggested) |
|---|---|---|---|
| 0:00 to 0:15 | Title card, then a photo-free slide with the quote | Quote: "The entry of a single name has to be done in five registers." | "India's ASHA workers are paid per task. To get paid, one visit gets written into five registers. We built EkBaar so she can say it once." |
| 0:15 to 0:50 | Phone, Aaj screen | Tap the Bolo box, the Wispr Flow bubble appears, speak the golden sentence in Hinglish. Text lands in the box. Tap Samjho. | "She taps the box and speaks through Wispr Flow, in the way she actually talks." |
| 0:50 to 1:20 | Phone, confirm cards | Card 1 reads aloud "Rekha Pawar, chautha ANC, BP 110 by 70, Hb 9.8. Sahi hai?" Tap a value to show its source words. Say "haan". Card 2 for Meena's newborn, "haan". Toast with next due date, "+₹300" flies to the meter. | "Every number shows the words it came from. Nothing is saved until she says haan." |
| (inside 0:15 to 0:50, 8 s) | Phone, Aaj | Second visit via EkBaar's own mic button: "Pooja Gharat ka dusra ANC, BP 118 by 76"; the chip shows "Wispr Flow". | "Or she taps our mic. It runs on the Wispr Flow API and already knows the names in her village." |
| 1:20 to 1:40 | Phone, Register | ANC row filled; HBNC tracker shows 2 of 6 and the next date. | "One sentence filled the ANC register and the newborn tracker." |
| 1:40 to 2:10 | Phone, Paisa | Earned-but-not-claimed card: Ravi Wagh's TB course, ₹1,000. Tap "Haan, poora hua". Missing proof: take a photo of an MCP card (demo printout). Totals 2,300 / 850 / 1,450. Ask "Mera is mahine ka kitna bana?" and play the spoken summary. | "It finds money she earned but never claimed, and tells her which proof is missing before she submits." |
| 2:10 to 2:30 | Laptop, ANM dashboard | Lines with source quotes and proof; dictate a remark with Wispr Flow on the laptop; Approve. Open the printable claim. | "Her ANM checks each line with its proof, and dictates remarks with Wispr Flow." |
| 2:30 to 2:45 | Laptop terminal + phone in airplane mode | Show `docker compose up` and the app; airplane mode on the phone, a typed visit still parses. | "No keys needed, works offline, and the money is calculated by plain code from the NHM list. EkBaar. Say it once." |

## Backup plan
If Flow or the mic misbehaves during recording, use a Try chip (it inserts the same sentence) and say "or she can tap a saved sentence". Record the Flow segment separately and cut it in.
