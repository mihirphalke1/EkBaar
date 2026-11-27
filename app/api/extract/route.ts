import { NextResponse } from "next/server";

// Stub: Phase 3 adds Gemini with a rule fallback. Without a key the answer is always "rules".
export async function POST() {
  return NextResponse.json({ engine: "rules", kind: "empty" });
}
