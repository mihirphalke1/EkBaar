# Printable reports (app/print/[view])

Black ink on white only: no app colours, no shadows, no icons, no emblem, logo, letterhead, seal or stamp graphics. It must look like a properly filled format, not an issued document. There is no prototype disclaimer line on the printouts. Values that carry "(demo)" keep it (MCP-DEMO card numbers, "Jambhulpada SC (demo)").

Page layout:
- Centred bilingual title block (Marathi, then English), then a ruled header grid of filled fields: Village, Sub-centre, PHC; Block-Taluka, District, Month; ASHA, ASHA Facilitator, ANM.
- Ruled table, S.No column, `table-layout: fixed`, word-wrap, header row repeated on every page, rows never split, subtotal and grand-total rows where money is shown, amount in words.
- Signature boxes (Signature of ASHA, Verified by ASHA Facilitator, Verified by ANM, Approved by Medical Officer, PHC) each with Name and Date lines; never split across pages.
- "Page X of Y" in the page footer (CSS page margin box; browsers without it just omit the number).
- A toolbar toggle "Khada / Aada" (Portrait / Landscape), hidden in print, stored in the URL (`?o=portrait|landscape`). The `@page` size follows it. Default landscape for anc and claim, portrait for hbnc, hbyc and immunisation. Margins 11 mm; font 9.5 pt portrait, 10.5 pt landscape (the 15-column ANC register is smaller in portrait). The screen preview is as wide as the chosen paper, centred. Each HBNC newborn block and each HBYC card starts a new page and repeats the title and header grid. Empty rows at the end of registers.
- A "Print / Save PDF" button (hidden in print).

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
