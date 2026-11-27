# Designing for Sunita (read before any UI or copy work)

EkBaar must feel like it was made by someone who sat with an ASHA for a day. Every screen, word and animation is judged by one question: **would this help Sunita at 8 pm, tired, with her phone at 15% battery, after six home visits?**

## Who she is (composite persona, synthetic; replace with real quotes when Mihir gets them)
Sunita Patil, 38, ASHA in Jambhulpada, Wada taluka, Palghar. Studied to class 10. Covers about 1,100 people across five padas. Speaks Marathi at home, Hindi with officials, and uses English words like ANC, BP, Hb, delivery, sugar. Uses a 3-year-old Android phone with a cracked corner, mostly for WhatsApp voice notes, calls and YouTube. Sends voice notes far more than typed messages. Her ANM, Vandana More, checks her claims once a month at the sub-centre.

What a day looks like:
- Morning: home visits on foot between padas. Network comes and goes.
- During a visit: she is holding a baby for weighing, reading an MCP card, or talking to a worried mother. Her hands are not free.
- Evening: copies the day's visits into several registers and her diary, by hand, often after cooking.
- Month end: rebuilds everything into a claim, photocopies proof, worries about what will be cut.
What she fears: losing money she earned, being scolded for a mistake in a register, technology that makes her look slow in front of others.
What she is proud of: knowing every family in her area, safe deliveries.

## What this means for the product
| Her reality | Design decision |
|---|---|
| Hands busy, eyes on the mother | Voice first; big targets; she can confirm by saying "haan" without looking |
| Sends voice notes, rarely types | Bolo box accepts the Wispr Flow bubble, the in-app mic (phone speech recognition), or typing; never a long form |
| Mixed Marathi, Hindi and English | Accept all three in one sentence; keep ANC/BP/Hb in English; UI in her chosen language |
| Class-10 reading level, tired at night | Short words, one idea per line, icons with words, numbers big |
| Afraid of mistakes and blame | Nothing saves without "haan"; easy "Nahi, badlo"; Undo for 5 seconds; errors say what to do, never "invalid" or "error" |
| Afraid of losing money | Money is visible on the first screen; "Aapka bana hai, claim nahi hua" finds earned money for her; missing proof shown before the ANM sees it |
| Patchy network, low battery | Works offline; no heavy animation; dark-on-light high contrast readable in sunlight; small bundle |
| Old phone, small screen, cracked corner | Primary actions in the middle and bottom; nothing critical in corners; 48 px or larger targets |
| Shared family phone sometimes | Name shown at the top; Reset only behind a confirm |
| Interrupted mid-entry by a child or a call | Bolo text and unconfirmed cards survive navigation and reload (save drafts to Dexie) |
| Respect | Greet her by name, celebrate earned money ("₹300 jud gaye"), never childish cartoons, never "Great job!" |

## Words to use and avoid
- Use: "Boliye", "Sahi hai?", "Badlo", "Save ho gaya", "Aapka bana hai", "Praman baaki", "Agla visit".
- Avoid: "Invalid input", "Error", "Failed", "Submit", "User", "Beneficiary" on ASHA screens (say the person's name, or "mahila", "bachcha"), any medical opinion.
- Error pattern: what happened + what to do. Example: "Awaaz saaf nahi aayi. Ek baar phir boliye, ya likh dijiye."

## The Sunita test (every UI change must pass; QA runs it)
1. Can she do it with one hand while standing?
2. Can she finish without reading more than one short line?
3. If she makes a mistake, is the fix one tap or one sentence?
4. Does she always know what was saved and what money it earned?
5. Does it still work with no network?
6. Is every word on the screen in her chosen language (except ANC/BP/Hb)?
7. Would she feel respected, not tested?

Log the result for each screen in LOGS.md under "For Sunita".

## Vandana (ANM) in one paragraph
She verifies 20 to 30 ASHAs' claims on a shared laptop, often at month end under pressure. She needs to trust each line fast: what was said, when, and the proof. Design: dense but calm table, source quote next to every amount, proof thumbnail that opens large, one-click approve, keyboard friendly, remarks she can dictate with Wispr Flow. She should feel EkBaar saves her time and protects her from approving wrong claims.

## Quick ways to get real user input (Mihir, if time allows)
- One 10-minute phone call with an ASHA or ANM (family, college health centre, a PHC). Ask: "Pichhle mahine ka claim banane mein kitna time laga? Kya kata?" Put the quote in README and deck.
- Show the confirm card screenshot to anyone over 50 who is not technical. If they hesitate, the card is too complex.
