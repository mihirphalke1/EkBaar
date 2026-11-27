import { NextResponse } from "next/server";

// Demo acknowledgement: the server stores nothing, data lives in the browser.
export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as { items?: unknown[] };
  return NextResponse.json({ ok: true, acknowledged: Array.isArray(body.items) ? body.items.length : 0 });
}
