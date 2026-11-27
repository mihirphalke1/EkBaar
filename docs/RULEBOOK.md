# Incentive rulebook (source of truth for lib/rules)

Source: NHM "ASHA Incentives" list, July 2025 (https://nhm.gov.in/New-update-2024-25/ASHA/ASHA-Incentives-July-2025.pdf). Proof requirements below are prototype assumptions (state rules vary) and must be labelled as such in the UI ("Praman: prototype niyam").

All amounts are integer rupees. `area` comes from the ASHA settings (default `rural`).

| Code | Item (label as in NHM list) | Amount | Trigger and completion rule | Proof required (prototype) |
|---|---|---|---|---|
| `JSY_ANC` | Ensuring antenatal care for the woman (JSY) | 300 rural / 200 urban | Once per pregnancy, when ANC visit 4 is recorded (`ancVisitsRequired = 4`, configurable) | MCP card ANC page photo |
| `JSY_DELIVERY` | Facilitating institutional delivery (JSY) | 300 rural / 200 urban | Once per pregnancy, when a JSY_DELIVERY event is recorded | Discharge slip photo |
| `HBNC` | Home-based newborn care visits | 250 | Institutional delivery: all six visits on days 3, 7, 14, 21, 28, 42 recorded. Home delivery: seven visits, days 1, 3, 7, 14, 21, 28, 42. No partial payment. | HBNC format signed by ANM (EkBaar prints it) |
| `HBYC_VISIT` | Home-based young child care visit | 50 per visit (max 5) | One line per visit at child age 3, 6, 9, 12, 15 months | HBYC card photo |
| `FULL_IMMUNISATION` | Full immunisation of child under one year | 100 | Once per child, when "full immunisation" / "sab teeke poore" is recorded before age 12 months | MCP card immunisation page photo |
| `COMPLETE_IMMUNISATION_1_2` | Complete immunisation between 1 and 2 years | 75 | Once per child, age 12 to 24 months | MCP card immunisation page photo |
| `TB_COMPLETION` | Honorarium to treatment supporter, drug-susceptible TB, on completion or cure | 1,000 | Once per patient, when TB_COMPLETION recorded | Nikshay outcome screenshot or treatment card photo |
| `NIKSHAY_SEEDING` | Bank details seeded in Nikshay within 15 days of treatment start | 50 | Once per patient, only if seeding date minus tbStartDate is 15 days or less | None |
| `PPIUCD_ESCORT` | Escorting for PPIUCD or PAIUCD insertion | 300 | Once per case | Facility record photo |

State top-ups and fixed monthly items (Rs 3,500 routine incentive, Maharashtra top-ups) are shown as a grey note "State and fixed items not modelled in this prototype".

## Derived states
- **In progress**: a completion rule has started but is not met (for example HBNC 2 of 6). Shown on the tracker, never as money.
- **Ready**: rule met, line created, all proof attached.
- **Missing proof**: rule met, line created, a required proof is not attached. Counted in the total but flagged.
- **Earned but not claimed**: the register data shows the service should be complete but no completing event exists. Rules:
  - TB: `tbExpectedEndDate` is in the past and no TB_COMPLETION event: prompt "Ravi Wagh ka TB course 20 Nov ko poora hona tha. Poora hua?"
  - HBNC: day 42 has passed, all earlier visits recorded, day 42 missing: prompt to record day 42.
  - HBYC: child crossed a due month (3/6/9/12/15) by more than 7 days with no visit: prompt.
  - JSY_DELIVERY: beneficiary has deliveryDate and deliveryPlace `institutional` but no JSY_DELIVERY event.
  Confirming a prompt creates the event (lateEntry true) and the line appears.
- **Late entry**: event date earlier than created date by more than 2 days. ANM sees a "Late entry" badge.

## Claim month
A line belongs to the month of the event that completed the rule. Month summary: `total = sum(lines)`, `approved = sum(status approved)`, `pending = total - approved`, `missingProofAmount = sum(lines missing proof)`.

## Demo scenario (tests must reproduce these exact numbers)
Let `T` = demo today. Seed (see SEED_SPEC.md) already contains, for the current month:
| Beneficiary | Line | Amount | Status | Proof |
|---|---|---|---|---|
| Kavita Dhodi | JSY_ANC | 300 | approved | attached |
| Kavita Dhodi | JSY_DELIVERY | 300 | approved | attached |
| Baby of Kavita Dhodi | HBNC (6 of 6 done) | 250 | approved | attached |
| Aarav Pawar (9 months) | HBYC_VISIT (9 m) | 50 | submitted | attached |
| Siddhi Valvi (11 months) | FULL_IMMUNISATION | 100 | submitted | MISSING |

Before the demo: total 1,000, approved 850, pending 150, missing proof 100.

Demo actions:
1. Speak "Aaj Rekha Pawar ka chautha ANC hua, BP 110 by 70, Hb 9.8. Meena ke bachche ka saatve din ka visit kiya." Confirm both.
   - Rekha Pawar ANC 4 recorded: JSY_ANC line 300 created, proof MISSING.
   - Meena Bhoir's newborn HBNC day 7: tracker 2 of 6, no money.
2. Open claim. Earned-but-not-claimed shows Ravi Wagh TB course. Confirm: TB_COMPLETION line 1,000, proof MISSING.
3. Attach MCP card photo to Rekha's JSY_ANC line.

After step 3: total 2,300, approved 850, pending 1,450, missing proof 1,100 (Siddhi 100 + Ravi 1,000).
Spoken summary after step 3: "Is mahine 2,300 rupaye bane. 850 approve hue, 1,450 baaki. 2 praman baaki hain."
