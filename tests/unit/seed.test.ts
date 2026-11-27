import "fake-indexeddb/auto";
import { readFileSync } from "node:fs";
import path from "node:path";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { EkBaarDB } from "@/lib/db";
import { resolveOffset } from "@/lib/dates";
import { ensureSeeded, resetDemoData } from "@/lib/seed";

beforeAll(() => {
  vi.stubGlobal("fetch", async (url: string) => {
    const file = path.join(process.cwd(), "public", url);
    return { ok: true, json: async () => JSON.parse(readFileSync(file, "utf8")) };
  });
});

describe("dates", () => {
  it("resolves offsets", () => {
    expect(resolveOffset("T-7", "2026-11-27")).toBe("2026-11-20");
    expect(resolveOffset("T+70", "2026-11-27")).toBe("2027-02-05");
    expect(resolveOffset("T", "2026-11-27")).toBe("2026-11-27");
  });
});

describe("seed", () => {
  it("seeds 40 beneficiaries once, then resets", async () => {
    const db = new EkBaarDB("test-seed");
    expect(await ensureSeeded(db, "2026-11-27")).toBe(true);
    expect(await ensureSeeded(db, "2026-11-27")).toBe(false);
    expect(await db.beneficiaries.count()).toBe(40);
    expect((await db.beneficiaries.get("b03"))?.deliveryDate).toBe("2026-11-20");
    await db.beneficiaries.delete("b10");
    expect(await resetDemoData(db, "2026-11-27")).toBe(40);
    expect(await db.beneficiaries.count()).toBe(40);
  });
});
