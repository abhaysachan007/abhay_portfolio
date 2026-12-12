import { expect, test } from "@playwright/test";

// Motion off keeps entrance tweens from hiding content during assertions.
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("motion", "off"));
});

test("home renders the hero and no console errors", async ({ page }) => {
  const errors: string[] = [];
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Sachan");
  expect(errors).toEqual([]);
});

test("interrogation opens and answers from the local file", async ({
  page,
}) => {
  await page.goto("/");
  await page
    .getByRole("button", { name: /interrogate/i })
    .first()
    .click();
  const dialog = page.locator("dialog.ir");
  await expect(dialog).toBeVisible();
  await dialog.locator("input").fill("Has he used FastAPI?");
  await dialog
    .locator("form")
    .evaluate((f: HTMLFormElement) => f.requestSubmit());
  await expect(dialog.locator(".ir-file").last()).toContainText(/FastAPI/i, {
    timeout: 15_000,
  });
});

test("command palette filters and opens a case", async ({ page }) => {
  await page.goto("/");
  // a shortcut pressed before hydration is lost, and clicking the menu waits for it
  await page.getByRole("button", { name: "Menu" }).click();
  await page.getByRole("button", { name: /search the whole file/i }).click();
  const cmdk = page.locator("dialog.cmdk");
  await expect(cmdk).toBeVisible();
  await cmdk.locator("input").fill("valiron");
  await expect(cmdk.locator(".cmdk-item")).toHaveCount(1);
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/case\/valiron/);
});

test("brief page loads and a case page returns 200", async ({ page }) => {
  await page.goto("/brief");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  const res = await page.goto("/case/lus");
  expect(res?.status()).toBe(200);
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    /Lung Ultrasound/i,
  );
  const missing = await page.goto("/case/does-not-exist");
  expect(missing?.status()).toBe(404);
  await expect(page.getByText(/could not be found/i)).toBeVisible();
});

test.describe("with motion on", () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem("motion", "on"));
  });

  test("the evidence film pins and ends on the recall figure", async ({
    page,
  }) => {
    await page.goto("/");
    await page.waitForFunction(() => window.__preloaded && window.__lenis);
    await page.evaluate(() => {
      const lab = document.querySelector<HTMLElement>(".lab");
      if (!lab) throw new Error("no lab");
      const end =
        lab.getBoundingClientRect().bottom + window.scrollY - innerHeight;
      window.__lenis?.scrollTo(end, { immediate: true, force: true });
    });
    await expect(page.locator(".lab-fly")).toHaveCSS("opacity", "1");
    await expect(page.locator(".lab-fly")).toBeInViewport();
  });

  test("the card ring lands in a grid that still flips", async ({ page }) => {
    await page.goto("/");
    await page.waitForFunction(() => window.__preloaded && window.__lenis);
    await page.evaluate(() => {
      const run = document.querySelector<HTMLElement>(".deck-run");
      if (!run) throw new Error("no deck");
      const end =
        run.getBoundingClientRect().bottom + window.scrollY - innerHeight;
      window.__lenis?.scrollTo(end, { immediate: true, force: true });
    });
    await expect(page.locator(".pcard").last()).toHaveAttribute(
      "style",
      /translate3d\(0px, 0px, 0px\) rotateY\(0deg\)/,
    );
    const card = page.locator(".pcard-inner").nth(5);
    await card.click();
    await expect(card).toHaveAttribute("aria-pressed", "true");
  });

  test("on a phone the cover opens and the file can be tapped", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    await page.waitForFunction(() => window.__preloaded && window.__lenis);
    await page.evaluate(() => {
      const file = document.querySelector(".dossier");
      if (!file) throw new Error("no dossier");
      const top = file.getBoundingClientRect().top + window.scrollY - 60;
      window.__lenis?.scrollTo(top, { immediate: true, force: true });
    });
    await expect(page.locator(".dossier-cover")).toBeHidden();
    // a real click, so anything lying over the button fails the test
    await page.locator(".dossier-page .case-open").click();
    await expect(page.locator("dialog[open]")).toBeVisible();
  });
});
