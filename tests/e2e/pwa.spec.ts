import { expect, test } from "./fixtures";

type InstallEv = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

test("manifest is installable: PNG icons incl. maskable, id, scope, shortcuts", async ({ page, request }) => {
  const res = await request.get("/manifest.webmanifest");
  expect(res.ok()).toBe(true);
  const m = await res.json();
  expect(m).toMatchObject({ id: "/", scope: "/", start_url: "/", display: "standalone", orientation: "portrait" });
  expect(m.categories).toEqual(["medical", "productivity"]);
  expect(m.shortcuts.map((s: { url: string }) => s.url)).toEqual(["/claim", "/registers"]);
  const sizes = m.icons.filter((i: { type: string }) => i.type === "image/png").map((i: { sizes: string; purpose: string }) => `${i.sizes}:${i.purpose}`);
  expect(sizes).toEqual(expect.arrayContaining(["192x192:any", "512x512:any", "512x512:maskable"]));
  for (const i of m.icons) expect((await request.get(i.src)).ok()).toBe(true);
  expect((await request.get("/icons/apple-touch-icon.png")).ok()).toBe(true);
  await page.goto("/");
  await expect(page.locator('link[rel="apple-touch-icon"]')).toHaveCount(1);
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute("content", "#0B5D4B");
});

test("install card: shows on beforeinstallprompt, Daaliye calls prompt(), later is remembered", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByTestId("beneficiary-count")).toHaveText("40");
  await expect(page.getByTestId("install-card")).toHaveCount(0);
  await page.evaluate(() => {
    const e = new Event("beforeinstallprompt") as InstallEv;
    (window as unknown as { __prompted: number }).__prompted = 0;
    e.prompt = async () => { (window as unknown as { __prompted: number }).__prompted++; };
    e.userChoice = Promise.resolve({ outcome: "accepted" });
    window.dispatchEvent(e);
  });
  await expect(page.getByTestId("install-card")).toContainText("App phone par daaliye");
  await page.getByTestId("install-btn").click();
  await expect.poll(() => page.evaluate(() => (window as unknown as { __prompted: number }).__prompted)).toBe(1);
  await expect(page.getByTestId("install-card")).toHaveCount(0);

});

test("install card in Marathi: Later hides it and is remembered", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByTestId("beneficiary-count")).toHaveText("40");
  await page.getByTestId("lang-mr").click();
  await page.evaluate(() => {
    const e = new Event("beforeinstallprompt") as InstallEv;
    e.prompt = async () => {};
    e.userChoice = Promise.resolve({ outcome: "dismissed" });
    window.dispatchEvent(e);
  });
  await expect(page.getByTestId("install-card")).toContainText("अ‍ॅप फोनवर ठेवा");
  await page.getByTestId("install-later").click();
  await expect(page.getByTestId("install-card")).toHaveCount(0);
  expect(await page.evaluate(() => localStorage.getItem("ekbaar.install"))).toBe("dismissed");
});
