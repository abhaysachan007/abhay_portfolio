import { expect, test } from "@playwright/test";

// Motion off keeps entrance tweens from hiding content during assertions.
test.use({ extraHTTPHeaders: {} });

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

test("interrogation opens and answers from the local file", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /interrogate/i }).first().click();
  const dialog = page.locator("dialog.ir");
  await expect(dialog).toBeVisible();
  await dialog.locator("input").fill("Has he used FastAPI?");
  await dialog.locator("form").evaluate((f: HTMLFormElement) => f.requestSubmit());
  await expect(dialog.locator(".ir-file").last()).toContainText(/FastAPI/i, {
    timeout: 15_000,
  });
});

test("command palette filters and opens a case", async ({ page }) => {
  await page.goto("/");
  // Open via the real Menu button so Playwright waits for hydration; the Ctrl+K / "/"
  // shortcut fires the same path but synthetic key events are flaky in headless.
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
  // /case/[id] is Partial Prerender: the shell is 200 and notFound() streams in,
  // so assert on the rendered not-found content, not the HTTP status.
  await page.goto("/case/does-not-exist");
  await expect(page.getByText(/could not be found/i)).toBeVisible();
});
