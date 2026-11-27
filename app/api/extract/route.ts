import { NextResponse } from "next/server";
import { z } from "zod";
import seed from "@/public/seed/beneficiaries.json";
import { parse, type BeneficiaryLite, type ParseResult } from "@/lib/parser";
import { aiToDrafts, callGemini, mergeAi } from "@/lib/parser/gemini";

export const runtime = "nodejs";

const Body = z.object({
  text: z.string().max(2000),
  today: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  beneficiaries: z
    .array(
      z.object({
        id: z.string().max(40),
        name: z.string().max(80),
        nameDevanagari: z.string().max(80).optional(),
        husbandOrParent: z.string().max(80),
        hamlet: z.string().max(80),
        category: z.enum(["pregnant", "mother_newborn", "child", "tb"]),
      }),
    )
    .max(500)
    .optional(),
});

const SEED = seed as unknown as BeneficiaryLite[];

/**
 * Rule parser first (always). With GEMINI_API_KEY set and a visit-like utterance, Gemini is asked to
 * read the same text; its output is validated, quote-checked and merged under the rules output.
 * Any error or more than 4 s returns the rules result. The answer always says which engine ran.
 */
export async function POST(req: Request) {
  let body: z.infer<typeof Body>;
  try {
    body = Body.parse(await req.json());
  } catch {
    return NextResponse.json({ engine: "rules", kind: "empty" }, { status: 400 });
  }
  const list = body.beneficiaries?.length ? (body.beneficiaries as BeneficiaryLite[]) : SEED;
  const today = body.today ?? new Date().toISOString().slice(0, 10);
  const rules = parse(body.text, list, { today });
  const key = process.env.GEMINI_API_KEY;
  if (!key || rules.kind === "intent" || rules.kind === "confirm" || !body.text.trim()) {
    return NextResponse.json(rules);
  }
  try {
    const ai = await callGemini(body.text, list, {
      apiKey: key,
      model: process.env.GEMINI_MODEL || "gemini-2.5-flash",
      timeoutMs: 4000,
    });
    const merged: ParseResult = mergeAi(rules, aiToDrafts(ai, body.text, list, today), body.text);
    return NextResponse.json(merged);
  } catch {
    return NextResponse.json(rules);
  }
}
