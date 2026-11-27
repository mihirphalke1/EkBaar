# Seed data spec (all synthetic)

Write `public/seed/beneficiaries.json`, `public/seed/events.json`, `public/seed/claim_status.json`, `public/seed/settings.json`. All dates are stored RELATIVE to demo today as offsets (for example `"deliveryDate": "T-7"`) and resolved at seed time, so the demo always looks current. `lib/seed.ts` resolves `T±n` to ISO dates. Add a `?demoToday=YYYY-MM-DD` query param and a settings field to pin the date for recording the video.

Place: Jambhulpada village (fictional), Wada taluka, Palghar district, Maharashtra. Sub-centre: Jambhulpada SC (demo). PHC: "PHC (demo)". ASHA: Sunita Patil. ASHA facilitator (gat pravartak): Shobha Kadu. ANM: Vandana More. Area: rural.

Hamlets (pada): Patilpada, Kolipada, Thakurpada, Gavthan, Wadipada.

## Fixed beneficiaries (the demo and tests depend on these exactly)
| id | Name | Devanagari | Husband/parent | Hamlet | Category | Key data |
|---|---|---|---|---|---|---|
| b01 | Rekha Pawar | रेखा पवार | Ganesh Pawar | Patilpada | pregnant | LMP T-210; ANC 1,2,3 at T-150, T-100, T-45; EDD T+70 |
| b02 | Rekha Jadhav | रेखा जाधव | Santosh Jadhav | Kolipada | pregnant | LMP T-120; ANC 1,2 at T-80, T-20 (creates "two Rekha" ambiguity when no surname is spoken) |
| b03 | Meena Bhoir | मीना भोईर | Raju Bhoir | Gavthan | mother_newborn | deliveryDate T-7, institutional; child "Baby of Meena Bhoir"; HBNC day 3 recorded at T-4 |
| b04 | Kavita Dhodi | कविता धोडी | Mahesh Dhodi | Thakurpada | mother_newborn | deliveryDate T-45 institutional; ANC 1-4 done; JSY_DELIVERY done; HBNC all 6 done (days 3..42) |
| b05 | Aarav Pawar | आरव पवार | mother Sangita Pawar | Patilpada | child | childDob T-275 (9 months); HBYC 3 m and 6 m done earlier, 9 m done at T-3 |
| b06 | Siddhi Valvi | सिद्धी वळवी | mother Lata Valvi | Wadipada | child | childDob T-335 (11 months); FULL_IMMUNISATION recorded T-5 |
| b07 | Ravi Wagh | रवी वाघ | n/a | Kolipada | tb | tbStartDate T-190, tbExpectedEndDate T-7, nikshayNotifiedDate T-189, seeded T-180; no TB_COMPLETION event (drives "earned but not claimed") |
| b08 | Pooja Gharat | पूजा घरत | Vikas Gharat | Gavthan | pregnant | LMP T-60; ANC 1 at T-10; ANC 2 due today (appears in "Aaj kaun kaun baaki hai") |
| b09 | Savita Thakare | सविता ठाकरे | Anil Thakare | Thakurpada | mother_newborn | deliveryDate T-14 home; HBNC days 1,3,7 recorded; day 14 due today |
| b10 | Ishaan Valvi | इशान वळवी | mother Lata Valvi | Wadipada | child | childDob T-90 (3 months); HBYC 3 m due within 7 days |

Generate 30 more synthetic beneficiaries (b11 to b40) with common Maharashtra names from the region (for example Bhoir, Valvi, Dhodi, Gharat, Patil, Jadhav, Wagh, Thakare, Kadu, More, Raut, Mhatre), spread across the five hamlets and categories, with plausible dates. Do not reuse first-name plus surname pairs from the fixed list except the intentional two Rekhas. No phone numbers, no Aadhaar, no bank details. `mcpCardNo` may be a demo string like "MCP-DEMO-0123".

## Seed claim statuses (current month)
As in RULEBOOK.md "Demo scenario": Kavita lines approved with proof; Aarav HBYC submitted with proof; Siddhi immunisation submitted with proof MISSING. Proof blobs for seeded "attached" proofs: generate a simple placeholder image at seed time (canvas with the document name, for example "MCP card (demo)"), not real documents.

## Settings
language `hi`, role `asha`, area `rural`, ashaName "Sunita Patil", anmName "Vandana More", village "Jambhulpada", block/taluka "Wada", district "Palghar".

Generated beneficiaries must keep the demo numbers: no current-month line may be earned by seed events beyond the five stored lines (mothers delivered this month are home births; older institutional deliveries carry a JSY_DELIVERY event dated before the current month; no TB seeding event inside the current month). Meena (b03) is the one institutional mother without a JSY_DELIVERY event.
