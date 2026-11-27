// Generates public/seed/*.json (all synthetic). Dates are offsets like "T-7" resolved by lib/seed.ts.
import { writeFileSync } from "node:fs";

const H = ["Patilpada", "Kolipada", "Thakurpada", "Gavthan", "Wadipada"];
const T = (n) => (n < 0 ? `T${n}` : `T+${n}`);
const B = [];
const E = [];
let ev = 0;
const event = (beneficiaryId, service, date, extra = {}) =>
  E.push({ id: `e${String(++ev).padStart(3, "0")}`, beneficiaryId, service, date, readings: {}, rawText: "", sourceQuotes: {}, engine: "seed", lateEntry: false, ...extra });

const add = (b, events = []) => { B.push({ area: "rural", ...b }); events.forEach(([s, d, x]) => event(b.id, s, d, x)); };

add({ id: "b01", name: "Rekha Pawar", nameDevanagari: "रेखा पवार", husbandOrParent: "Ganesh Pawar", hamlet: "Patilpada", category: "pregnant", lmp: "T-210", edd: "T+70", mcpCardNo: "MCP-DEMO-0101" },
  [["ANC", "T-150", { visitNumber: 1 }], ["ANC", "T-100", { visitNumber: 2 }], ["ANC", "T-45", { visitNumber: 3 }]]);
add({ id: "b02", name: "Rekha Jadhav", nameDevanagari: "रेखा जाधव", husbandOrParent: "Santosh Jadhav", hamlet: "Kolipada", category: "pregnant", lmp: "T-120", edd: "T+160", mcpCardNo: "MCP-DEMO-0102" },
  [["ANC", "T-80", { visitNumber: 1 }], ["ANC", "T-20", { visitNumber: 2 }]]);
add({ id: "b03", name: "Meena Bhoir", nameDevanagari: "मीना भोईर", husbandOrParent: "Raju Bhoir", hamlet: "Gavthan", category: "mother_newborn", deliveryDate: "T-7", deliveryPlace: "institutional", childName: "Baby of Meena Bhoir", childDob: "T-7", mcpCardNo: "MCP-DEMO-0103" },
  [["HBNC", "T-4", { visitNumber: 1, visitDay: 3 }]]);
add({ id: "b04", name: "Kavita Dhodi", nameDevanagari: "कविता धोडी", husbandOrParent: "Mahesh Dhodi", hamlet: "Thakurpada", category: "mother_newborn", deliveryDate: "T-45", deliveryPlace: "institutional", childName: "Baby of Kavita Dhodi", childDob: "T-45", mcpCardNo: "MCP-DEMO-0104" },
  [["ANC", "T-300", { visitNumber: 1 }], ["ANC", "T-250", { visitNumber: 2 }], ["ANC", "T-190", { visitNumber: 3 }], ["ANC", "T-120", { visitNumber: 4 }], ["JSY_DELIVERY", "T-45"],
   ...[3, 7, 14, 21, 28, 42].map((d, i) => ["HBNC", T(-45 + d), { visitNumber: i + 1, visitDay: d }])]);
add({ id: "b05", name: "Aarav Pawar", nameDevanagari: "आरव पवार", husbandOrParent: "Sangita Pawar", hamlet: "Patilpada", category: "child", childName: "Aarav Pawar", childDob: "T-275", mcpCardNo: "MCP-DEMO-0105" },
  [["HBYC", "T-185", { childAgeMonths: 3 }], ["HBYC", "T-95", { childAgeMonths: 6 }], ["HBYC", "T-3", { childAgeMonths: 9 }]]);
add({ id: "b06", name: "Siddhi Valvi", nameDevanagari: "सिद्धी वळवी", husbandOrParent: "Lata Valvi", hamlet: "Wadipada", category: "child", childName: "Siddhi Valvi", childDob: "T-335", mcpCardNo: "MCP-DEMO-0106" },
  [["HBYC", "T-245", { childAgeMonths: 3 }], ["HBYC", "T-155", { childAgeMonths: 6 }], ["HBYC", "T-65", { childAgeMonths: 9 }], ["IMMUNISATION", "T-5", { vaccine: "full" }]]);
add({ id: "b07", name: "Ravi Wagh", nameDevanagari: "रवी वाघ", husbandOrParent: "n/a", hamlet: "Kolipada", category: "tb", tbStartDate: "T-190", tbExpectedEndDate: "T-7", nikshayNotifiedDate: "T-189" },
  [["NIKSHAY_SEEDING", "T-180"]]);
add({ id: "b08", name: "Pooja Gharat", nameDevanagari: "पूजा घरत", husbandOrParent: "Vikas Gharat", hamlet: "Gavthan", category: "pregnant", lmp: "T-60", edd: "T+220", mcpCardNo: "MCP-DEMO-0108" },
  [["ANC", "T-10", { visitNumber: 1 }]]);
add({ id: "b09", name: "Savita Thakare", nameDevanagari: "सविता ठाकरे", husbandOrParent: "Anil Thakare", hamlet: "Thakurpada", category: "mother_newborn", deliveryDate: "T-14", deliveryPlace: "home", childName: "Baby of Savita Thakare", childDob: "T-14", mcpCardNo: "MCP-DEMO-0109" },
  [["HBNC", "T-13", { visitNumber: 1, visitDay: 1 }], ["HBNC", "T-11", { visitNumber: 2, visitDay: 3 }], ["HBNC", "T-7", { visitNumber: 3, visitDay: 7 }]]);
add({ id: "b10", name: "Ishaan Valvi", nameDevanagari: "इशान वळवी", husbandOrParent: "Lata Valvi", hamlet: "Wadipada", category: "child", childName: "Ishaan Valvi", childDob: "T-90", mcpCardNo: "MCP-DEMO-0110" }, []);

const women = [["Anita", "अनिता", "Bhoir", "भोईर"], ["Sunanda", "सुनंदा", "Valvi", "वळवी"], ["Geeta", "गीता", "Dhodi", "धोडी"], ["Lalita", "ललिता", "Gharat", "घरत"], ["Mangal", "मंगल", "Patil", "पाटील"],
  ["Sharda", "शारदा", "Wagh", "वाघ"], ["Kalpana", "कल्पना", "Kadu", "कडू"], ["Vandana", "वंदना", "Raut", "राऊत"], ["Sushma", "सुषमा", "Mhatre", "म्हात्रे"], ["Jayashri", "जयश्री", "Thakare", "ठाकरे"],
  ["Nanda", "नंदा", "More", "मोरे"], ["Usha", "उषा", "Jadhav", "जाधव"], ["Pramila", "प्रमिला", "Pawar", "पवार"], ["Seema", "सीमा", "Bhoir", "भोईर"], ["Shalini", "शालिनी", "Valvi", "वळवी"],
  ["Rohini", "रोहिणी", "Dhodi", "धोडी"], ["Archana", "अर्चना", "Gharat", "घरत"], ["Manisha", "मनीषा", "Patil", "पाटील"], ["Varsha", "वर्षा", "Wagh", "वाघ"], ["Sangeeta", "संगीता", "Kadu", "कडू"],
  ["Priya", "प्रिया", "Raut", "राऊत"], ["Reshma", "रेश्मा", "Mhatre", "म्हात्रे"], ["Dipali", "दीपाली", "Thakare", "ठाकरे"], ["Yogita", "योगिता", "More", "मोरे"], ["Komal", "कोमल", "Jadhav", "जाधव"]];
const men = [["Dinesh", "दिनेश", "Bhoir", "भोईर"], ["Sachin", "सचिन", "Gharat", "घरत"], ["Prakash", "प्रकाश", "Mhatre", "म्हात्रे"], ["Ramesh", "रमेश", "Kadu", "कडू"], ["Bhaskar", "भास्कर", "Wagh", "वाघ"]];
const husb = ["Ajay", "Vijay", "Nitin", "Sanjay", "Umesh", "Hemant", "Kishor", "Rakesh"];

let n = 11;
const id = () => `b${n++}`;
// 10 pregnant, 8 mother_newborn, 8 child, 4 tb (indices into women/men)
for (let i = 0; i < 25; i++) {
  const [f, fd, s, sd] = women[i];
  const base = { id: id(), name: `${f} ${s}`, nameDevanagari: `${fd} ${sd}`, husbandOrParent: `${husb[i % 8]} ${s}`, hamlet: H[i % 5], mcpCardNo: `MCP-DEMO-${String(100 + n).padStart(4, "0")}` };
  if (i < 10) {
    const lmp = -(40 + i * 22);
    const ancs = Math.min(4, Math.floor((-lmp - 30) / 55));
    add({ ...base, category: "pregnant", lmp: T(lmp), edd: T(lmp + 280) }, Array.from({ length: Math.max(ancs, 0) }, (_, k) => ["ANC", T(lmp + 60 + k * 55), { visitNumber: k + 1 }]));
  } else if (i < 18) {
    // i=17 is T-40 (not T-45) so day 42 is still ahead and HBNC is not complete this month.
    // The anchor day is 15..31 of the month, so month start is T-14..T-30: an institutional mother's
    // JSY_DELIVERY (dated at delivery) must be at or before T-31 to stay out of the current month (b25 is T-31).
    const dd = i === 17 ? -40 : i === 14 ? -31 : -(3 + (i - 10) * 6);
    // Recent mothers (delivered this month) are home births so no JSY_DELIVERY is owed; older
    // institutional mothers have their JSY_DELIVERY recorded in an earlier month (not in this claim).
    const inst = dd <= -27;
    const days = inst ? [3, 7, 14, 21, 28, 42] : [1, 3, 7, 14, 21, 28, 42];
    add({ ...base, category: "mother_newborn", deliveryDate: T(dd), deliveryPlace: inst ? "institutional" : "home", childName: `Baby of ${f} ${s}`, childDob: T(dd) },
      [...(inst ? [["JSY_DELIVERY", T(dd)]] : []), ...days.filter((d) => dd + d <= -1).map((d, k) => ["HBNC", T(dd + d), { visitNumber: k + 1, visitDay: d }])]);
  } else {
    const months = [4, 5, 7, 8, 10, 13, 14][i - 18];
    add({ ...base, name: `Baby ${f} ${s}`, nameDevanagari: `बाळ ${fd} ${sd}`, husbandOrParent: `${f} ${s}`, category: "child", childName: `Baby of ${f} ${s}`, childDob: T(-months * 30 - 3) },
      [3, 6, 9, 12].filter((m) => m < months).map((m) => ["HBYC", T(-(months - m) * 30 - 1), { childAgeMonths: m }]));
  }
}
for (let i = 0; i < 5; i++) {
  const [f, fd, s, sd] = men[i];
  const start = -(20 + i * 35);
  add({ id: id(), name: `${f} ${s}`, nameDevanagari: `${fd} ${sd}`, husbandOrParent: "n/a", hamlet: H[(i + 2) % 5], category: "tb", tbStartDate: T(start), tbExpectedEndDate: T(start + 180), nikshayNotifiedDate: T(start + 2) },
    i % 2 === 0 && i > 0 ? [["NIKSHAY_SEEDING", T(start + 6)]] : []);
}
if (n !== 41) throw new Error(`expected b11..b40, got up to b${n - 1}`);

const claim = {
  month: "current",
  lines: [
    { id: "cl01", itemCode: "JSY_ANC", beneficiaryId: "b04", amount: 300, triggerEventIds: [], proofRequired: ["MCP card ANC page"], status: "approved", proofs: ["MCP card (demo)"] },
    { id: "cl02", itemCode: "JSY_DELIVERY", beneficiaryId: "b04", amount: 300, triggerEventIds: [], proofRequired: ["Discharge slip"], status: "approved", proofs: ["Discharge slip (demo)"] },
    { id: "cl03", itemCode: "HBNC", beneficiaryId: "b04", amount: 250, triggerEventIds: [], proofRequired: ["HBNC format signed by ANM"], status: "approved", proofs: ["HBNC format (demo)"] },
    { id: "cl04", itemCode: "HBYC_VISIT", beneficiaryId: "b05", amount: 50, triggerEventIds: [], proofRequired: ["HBYC card"], status: "submitted", proofs: ["HBYC card (demo)"] },
    { id: "cl05", itemCode: "FULL_IMMUNISATION", beneficiaryId: "b06", amount: 100, triggerEventIds: [], proofRequired: ["MCP card immunisation page"], status: "submitted", proofs: [] },
  ],
};
const settings = { language: "hi", role: "asha", area: "rural", ashaName: "Sunita Patil", anmName: "Vandana More", ashaFacilitator: "Shobha Kadu", village: "Jambhulpada", block: "Wada", district: "Palghar", subCentre: "Jambhulpada SC (demo)", phc: "PHC (demo)" };
const w = (f, d) => writeFileSync(`public/seed/${f}.json`, JSON.stringify(d, null, 1) + "\n");
w("beneficiaries", B); w("events", E); w("claim_status", claim); w("settings", settings);
console.log(B.length, "beneficiaries,", E.length, "events");
