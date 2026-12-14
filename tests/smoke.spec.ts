import { expect, type Page, test } from "@playwright/test";

const ready = (page: Page) =>
  page.waitForFunction(() => window.__preloaded && window.__lenis);

// a trial click does every check of a real one, including that nothing covers the link,
// without launching a mail app
const emailIsReachable = async (page: Page) => {
  // the finale sits pinned behind the vault, so it can be in view and still shut away
  await expect(page.locator(".bank")).toBeHidden();
  const email = page.locator("a.finale-email");
  await expect(email).toBeInViewport();
  await email.click({ trial: true, timeout: 8000 });
};

const jumpToEnd = (page: Page, selector: string) =>
  page.evaluate((s) => {
    const run = document.querySelector<HTMLElement>(s);
    if (!run) throw new Error(s);
    const end = run.getBoundingClientRect().bottom + scrollY - innerHeight;
    window.__lenis?.scrollTo(end, { immediate: true, force: true });
  }, selector);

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

test("with motion off the email and the letter need no scroll scene", async ({
  page,
}) => {
  await page.goto("/");
  await page.locator("a.finale-email").scrollIntoViewIfNeeded();
  await emailIsReachable(page);
  await page.getByRole("button", { name: /press the seal/i }).click();
  await expect(page.locator("dialog.letter")).toBeVisible();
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

  for (const [name, width, height] of [
    ["desktop", 1440, 900],
    ["phone", 390, 844],
    ["short phone", 375, 667],
  ] as const)
    test(`the map jumps to The Offer with the vault open: ${name}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height });
      await page.goto("/");
      await ready(page);
      const map = page.getByRole("navigation", { name: "Case map" });
      if (width < 1024) await map.getByRole("button").click();
      await map.getByRole("link", { name: /the offer/i }).click();
      await emailIsReachable(page);
    });

  test("tabbing to the email behind the vault opens it", async ({ page }) => {
    await page.goto("/");
    await ready(page);
    await page.evaluate(() => {
      const run = document.querySelector<HTMLElement>(".bank-run");
      if (!run) throw new Error("no vault");
      window.__lenis?.scrollTo(run.getBoundingClientRect().top + scrollY, {
        immediate: true,
        force: true,
      });
    });
    await expect(page.locator(".bank")).toBeVisible();
    await page.locator("a.finale-email").focus();
    await emailIsReachable(page);
  });

  test("a link straight to #contact lands past the vault", async ({ page }) => {
    await page.goto("/#contact");
    await ready(page);
    await emailIsReachable(page);
  });

  test("the shut vault blocks the links behind it", async ({ page }) => {
    await page.goto("/");
    await ready(page);
    await page.evaluate(() => {
      const run = document.querySelector<HTMLElement>(".bank-run");
      if (!run) throw new Error("no vault");
      window.__lenis?.scrollTo(run.getBoundingClientRect().top + scrollY, {
        immediate: true,
        force: true,
      });
    });
    await expect(page.locator(".bank")).toBeInViewport({ ratio: 0.9 });
    const hit = await page.locator("a.finale-email").evaluate((el) => {
      const r = el.getBoundingClientRect();
      return document
        .elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)
        ?.closest(".bank, a.finale-email")?.className;
    });
    expect(hit).toBe("bank");
  });

  test("hovering the email never changes the page height", async ({ page }) => {
    await page.goto("/");
    await ready(page);
    await page.locator(".nav-links").getByText("Offer").click();
    await emailIsReachable(page);
    await page.mouse.move(2, 2);
    await page.waitForTimeout(1000);
    const heights = await page.evaluate(async () => {
      const email = document.querySelector(".finale-email");
      const seen = new Set([document.documentElement.scrollHeight]);
      email?.dispatchEvent(new MouseEvent("mouseenter"));
      for (let i = 0; i < 60; i++) {
        await new Promise(requestAnimationFrame);
        seen.add(document.documentElement.scrollHeight);
      }
      return seen.size;
    });
    expect(heights).toBe(1);
  });

  test("a quick tap on the wax seal opens the letter", async ({ page }) => {
    await page.goto("/");
    await ready(page);
    await page.locator(".nav-links").getByText("Offer").click();
    await emailIsReachable(page);
    await page.getByRole("button", { name: /press the seal/i }).click();
    const letter = page.locator("dialog.letter");
    await expect(letter).toBeVisible();
    await expect(
      letter.getByRole("link", { name: /write back/i }),
    ).toHaveAttribute("href", /^mailto:/);
    await page.keyboard.press("Escape");
    await expect(letter).toBeHidden();
  });

  test("every file on the evidence wall opens and closes", async ({ page }) => {
    test.slow();
    await page.goto("/");
    await ready(page);
    await page.evaluate(() => {
      const run = document.querySelector<HTMLElement>(".wall-run");
      if (!run) throw new Error("no wall");
      const end =
        run.getBoundingClientRect().bottom + window.scrollY - innerHeight;
      window.__lenis?.scrollTo(end, { immediate: true, force: true });
    });
    await expect(page.locator(".wall-title")).toHaveCSS("opacity", "1");
    const buttons = page.locator(".wall-card .case-open");
    await expect(buttons).toHaveCount(7);
    for (const button of await buttons.all()) {
      await button.click();
      const dialog = page.locator("dialog.case-dialog");
      await expect(dialog).toBeVisible();
      await dialog.getByRole("button", { name: "Close file" }).click();
      await expect(dialog).toBeHidden();
    }
  });

  for (const [run, part, end] of [
    [".wall-run", ".wall-world", /scale\(1\)/],
    [".deck-run", ".pcard:nth-of-type(6)", /rotateY\(0deg\)/],
  ] as const)
    test(`${run} still finishes after a resize further down`, async ({
      page,
    }) => {
      await page.goto("/");
      await ready(page);
      const jump = (selector: string) =>
        page.evaluate((s) => {
          const el = document.querySelector<HTMLElement>(s);
          if (!el) throw new Error(s);
          const y = el.getBoundingClientRect().bottom + scrollY - innerHeight;
          window.__lenis?.scrollTo(y, { immediate: true, force: true });
        }, selector);
      await jump("body");
      await expect(page.locator(".bank")).toBeHidden();
      await page.setViewportSize({ width: 1024, height: 700 });
      await page.waitForTimeout(1200);
      // on a busy machine the page can still be re-measuring when the first jump lands
      await expect(async () => {
        await jump(run);
        await expect(page.locator(part)).toHaveAttribute("style", end, {
          timeout: 3000,
        });
      }).toPass({ timeout: 12_000 });
    });

  for (const [run, part, css, value] of [
    [".lamp-run", ".lamp-stage", "--open", "1"],
    [".domino-run", ".domino-title", "clip-path", "inset(-10% 0% -10% 0px)"],
  ] as const)
    test(`${run} ends with its title showing`, async ({ page }) => {
      await page.goto("/");
      await ready(page);
      await jumpToEnd(page, run);
      await expect(page.locator(part)).toHaveCSS(css, value);
    });

  test("the getaway car drives off and leaves the title clear", async ({
    page,
  }) => {
    await page.goto("/");
    await ready(page);
    await page.locator(".nav-links").getByText("Arsenal").click();
    await expect(page.locator("#arsenal .chapter-title")).toBeInViewport();
    await expect(async () => {
      const left = await page
        .locator(".drive-car")
        .evaluate((el) => el.getBoundingClientRect().left);
      expect(left).toBeGreaterThanOrEqual(1280);
    }).toPass({ timeout: 8000 });
  });

  test("a pulled card springs back and opens nothing", async ({ page }) => {
    await page.goto("/");
    await ready(page);
    await jumpToEnd(page, ".wall-run");
    await expect(page.locator(".wall-run")).toHaveAttribute("data-loose", "");
    const card = page.locator(".wall-card").nth(3);
    const open = card.locator(".case-open");
    const box = await open.boundingBox();
    if (!box) throw new Error("no button");
    const x = box.x + box.width / 2;
    const y = box.y + box.height / 2;
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + 120, y - 80, { steps: 8 });
    await expect(card).toHaveCSS("--dx", "120.00px");
    await page.mouse.up();
    await expect(page.locator("dialog[open]")).toHaveCount(0);
    await expect(card).toHaveCSS("--dx", "", { timeout: 12_000 });
    await open.click();
    await expect(page.locator("dialog.case-dialog")).toBeVisible();
  });

  test("the mouse wheel reads an open file to its end", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 700 });
    await page.goto("/");
    await ready(page);
    await page.evaluate(() => {
      const run = document.querySelector<HTMLElement>(".wall-run");
      if (!run) throw new Error("no wall");
      const end = run.getBoundingClientRect().bottom + scrollY - innerHeight;
      window.__lenis?.scrollTo(end, { immediate: true, force: true });
    });
    await expect(page.locator(".wall-title")).toHaveCSS("opacity", "1");
    await page.locator(".wall-card .case-open").first().click();
    const last = page.locator(".cd-sheet .case-link").last();
    await expect(last).not.toBeInViewport();
    await page.mouse.move(700, 350);
    await expect(async () => {
      await page.mouse.wheel(0, 400);
      await expect(last).toBeInViewport({ ratio: 1, timeout: 300 });
    }).toPass({ timeout: 6000 });
  });
});

const withMotion = async (page: Page) => {
  await page.addInitScript(() => localStorage.setItem("motion", "on"));
  await page.goto("/");
  await ready(page);
};

test("a chapter link lands past its film, on the content", async ({ page }) => {
  test.setTimeout(90_000);
  await withMotion(page);
  for (const [id, run] of [
    ["job", ".heist-run"],
    ["operations", ".burn-run"],
    ["record", ".train-run"],
  ]) {
    await page.evaluate((to) => {
      const a = document.createElement("a");
      a.href = `#${to}`;
      document.body.append(a);
      a.click();
      a.remove();
    }, id);
    // the stage is at the end of its run, not the start
    await expect
      .poll(
        () =>
          page.evaluate((s) => {
            const r = document.querySelector(s)?.getBoundingClientRect();
            return r ? Math.abs(r.bottom - innerHeight) < 4 : false;
          }, run),
        { timeout: 15_000 },
      )
      .toBe(true);
    await expect(page.locator(`${run} .chapter-title`)).toBeInViewport();
  }
});

test("the glass breaks straight into the first newspaper", async ({ page }) => {
  test.setTimeout(60_000);
  await withMotion(page);
  await jumpToEnd(page, ".sniper-run");
  await page.mouse.wheel(0, 60);
  // the pane covers the street, and the chapter never shows its title a second time
  await expect(page.locator(".glass-run")).toHaveAttribute("data-live", "");
  const title = await page.locator("#headlines .chapter-title").boundingBox();
  expect(title?.width).toBeLessThan(4);
  await jumpToEnd(page, ".glass-run");
  await expect(page.locator(".paper").first()).toBeVisible();
  await expect(page.locator(".paper").first()).toBeInViewport();
  const gone = await page
    .locator(".sniper-run")
    .evaluate((e) => getComputedStyle(e).visibility);
  expect(gone).toBe("hidden");
});

test("every film draws, and the poured name ends as real text", async ({
  page,
}) => {
  test.setTimeout(150_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  await withMotion(page);
  await expect(page.locator(".hero-pour")).toHaveCount(0, { timeout: 40_000 });
  for (const word of await page.locator(".hero-word").all())
    await expect(word).toHaveCSS("opacity", "1");
  for (const run of ["heist", "burn", "flight", "sniper", "train", "money"]) {
    await jumpToEnd(page, `.${run}-run`);
    // three stamps its canvas once a renderer is attached
    await expect(page.locator(`.${run}-stage canvas[data-engine]`)).toBeVisible(
      { timeout: 20_000 },
    );
  }
  expect(errors).toEqual([]);
});

test("motion off shows every chapter title and no film", async ({ page }) => {
  await page.goto("/");
  for (const title of await page.locator(".chapter-title").all())
    expect((await title.boundingBox())?.height).toBeGreaterThan(20);
  for (const run of ["sniper", "glass", "flight", "money"])
    await expect(page.locator(`.${run}-run`)).toBeHidden();
  for (const run of ["heist", "burn", "train"])
    await expect(page.locator(`.${run}-stage canvas`)).toBeHidden();
});
