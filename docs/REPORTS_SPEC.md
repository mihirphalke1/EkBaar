# Printable reports (app/print/[view])

Every page header: "EkBaar prototype. Not an official government format." (small, grey, top right) and, top left, the bilingual title. Under the title: Village Jambhulpada, Sub-centre Jambhulpada SC, Taluka Wada, District Palghar, ASHA Sunita Patil, Month. Use a ruled table look: 1 px dark borders, light header fill (`#F1F0EA`), 11 to 12 pt body, Devanagari-friendly font, `@page { size: A4 landscape; margin: 12mm }` for registers and claim, portrait for HBYC card. A "Print / Save PDF" button (hidden in print). Empty rows at the end to look like a register page.

Basis: NHSRC ASHA Induction Module (Village Health Register and ASHA Diary), HBNC Recording Format (Annexure-1, HBNC/HBYC handbook), HBYC card fields. Field names below follow those documents.

## /print/anc  "ANC register / गर्भवती नोंदवही"
Columns: S.No | Name of woman | Husband's name | Hamlet | MCP card no. (demo) | LMP | EDD | ANC 1 date | ANC 2 date | ANC 3 date | ANC 4 date | BP (last) | Hb (last) | Weight (last) | Remarks (referral text if Hb < 7).

## /print/hbnc  "HBNC recording format / नवजात गृहभेट नोंद"
One block per newborn:
- Village, Sub-Health Centre, Block, ASHA's name, Mother's name, Father's name, Date of delivery, Place of delivery (Public / Private / Home), Date of discharge, Birth weight, Sex of baby (if recorded), MCTS/RCH ID (demo)
- Visit table: Visit | Planned day | Planned date | Done on | Weight | Notes (from source quote)
- Footer boxes: "Name and Signature of ASHA with Date of completion", "Name and Signature of ASHA Facilitator or ANM with Date of verification", "Amount of incentive paid to ASHA and date of payment".

## /print/hbyc  "HBYC card / बाल गृहभेट कार्ड"
Village/Slum, Block, District, Sub-Health Centre, Name of child, Mother's name, Father's name, Date of birth; visit table for 3, 6, 9, 12, 15 months (planned date, done date, weight); "Date of submission of HBYC card to ASHA Facilitator or ANM".

## /print/immunisation  "Immunisation due list / लसीकरण यादी"
S.No | Child | Mother | Hamlet | DOB | Due vaccine | Due date | Given on | Remarks.

## /print/claim  "ASHA monthly incentive claim / आशा मासिक मोबदला दावा"
- Header block as above plus "Claim month", "ASHA bank details: as on record (not stored in EkBaar)".
- Table: S.No | Activity (NHM wording) | Beneficiary | Date of service | Evidence (proof type, Attached / Missing) | Amount (₹) | ANM status.
- Section subtotals by activity, grand total in words and figures (Indian grouping), count of missing proof lines.
- "State and fixed monthly items are not modelled in this prototype."
- Signature boxes: ASHA, ASHA Facilitator (Gat Pravartak), ANM, PHC Medical Officer (verification).
- Optional Marathi labels next to English: "आशा", "गट प्रवर्तक", "आरोग्य उपकेंद्र", "प्राथमिक आरोग्य केंद्र". Mark in lib/i18n/README.md that a native speaker should review Marathi terms.

No Aadhaar, bank account or phone fields anywhere.
