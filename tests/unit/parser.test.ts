import { describe, expect, it } from "vitest";
import { checkFixture, FIXTURES } from "./parser-harness";

describe("parser fixtures", () => {
  it("has at least 60 fixtures", () => {
    expect(FIXTURES.length).toBeGreaterThanOrEqual(60);
  });

  const core = FIXTURES.filter((f) => f.core);
  it.each(core.map((f) => [f.input.slice(0, 70) || "(empty)", f] as const))("core: %s", (_n, fx) => {
    const r = checkFixture(fx);
    expect(r.failures).toEqual([]);
  });

  it("field accuracy per language is printed and overall >= 90%", () => {
    const by: Record<string, { total: number; ok: number; n: number; perfect: number }> = {};
    const failed: string[] = [];
    for (const fx of FIXTURES) {
      const r = checkFixture(fx);
      const row = (by[fx.lang] ??= { total: 0, ok: 0, n: 0, perfect: 0 });
      row.total += r.total; row.ok += r.ok; row.n++;
      if (r.ok === r.total) row.perfect++;
      else failed.push(`[${fx.lang}] ${fx.input}\n    ${r.failures.join("\n    ")}`);
    }
    const lines = ["", "lang        fixtures  perfect  fields  correct  accuracy"];
    let T = 0, O = 0;
    for (const [lang, v] of Object.entries(by).sort()) {
      T += v.total; O += v.ok;
      lines.push(`${lang.padEnd(11)} ${String(v.n).padStart(8)}  ${String(v.perfect).padStart(7)}  ${String(v.total).padStart(6)}  ${String(v.ok).padStart(7)}  ${((100 * v.ok) / v.total).toFixed(1)}%`);
    }
    lines.push(`${"ALL".padEnd(11)} ${String(FIXTURES.length).padStart(8)}  ${String(Object.values(by).reduce((s, v) => s + v.perfect, 0)).padStart(7)}  ${String(T).padStart(6)}  ${String(O).padStart(7)}  ${((100 * O) / T).toFixed(1)}%`);
    if (failed.length) lines.push("", "Not fully matched:", ...failed);
    console.log(lines.join("\n"));
    expect(O / T).toBeGreaterThanOrEqual(0.9);
    for (const [lang, v] of Object.entries(by)) expect(v.ok / v.total, lang).toBeGreaterThanOrEqual(0.9);
  });
});
