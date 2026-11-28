import { test as base, expect } from "@playwright/test";

/** The seed uses relative dates, so the demo numbers only hold on one day. Pin "today" for every test. */
export const DEMO_TODAY = "2026-11-27";

export const test = base.extend({
  page: async ({ page }, run) => {
    const goto = page.goto.bind(page);
    page.goto = ((url: string, opts?: Parameters<typeof goto>[1]) =>
      goto(url + (url.includes("?") ? "&" : "?") + `demoToday=${DEMO_TODAY}`, opts)) as typeof page.goto;
    await run(page);
  },
});
export { expect };
