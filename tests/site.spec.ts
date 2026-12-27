import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const pages = [
  "/",
  "/about",
  "/workflow",
  "/privacy",
  "/security",
  "/pilot",
  "/sign-in",
  "/invitation",
  "/mfa",
  "/app",
];
async function openNav(page: Page) {
  const toggle = page.getByRole("button", { name: "Open menu" });
  if (await toggle.isVisible()) await toggle.click();
}
for (const width of [360, 768, 1440]) {
  test.describe(width + "px", () => {
    test.use({ viewport: { width, height: 900 }, reducedMotion: "reduce" });
    test("routes, accessibility and internal links", async ({ page }) => {
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(e.message));
      page.on("console", (m) => {
        if (m.type() === "error") errors.push(m.text());
      });
      page.on("response", (r) => {
        if (r.status() >= 400) errors.push(r.url());
      });
      const anchors = new Set<string>();
      const workflowIds = new Set<string>();
      for (const url of pages) {
        const response = await page.goto(url);
        expect(response?.status()).toBe(200);
        await expect(page.locator("h1")).toBeVisible();
        await page.evaluate(() => document.fonts.ready);
        expect(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
          url,
        ).toBe(true);
        if (url === "/") {
          await expect(page.locator(".page")).toHaveCSS(
            "animation-name",
            "none",
          );
          expect(
            await page.evaluate(() =>
              document.fonts.check("14px Telugu", "తెలుగు"),
            ),
          ).toBe(true);
        }
        for (const href of await page
          .locator("a")
          .evaluateAll((links) =>
            links.map((link) => link.getAttribute("href")!),
          )) {
          const [path, hash] = href.split("#");
          expect(pages).toContain(path || url);
          if (url === "/app" && hash) {
            expect([
              "main",
              "dashboard",
              "matters",
              "documents",
              "checklist",
              "team",
              "settings",
            ]).toContain(hash);
            continue;
          }
          if (hash && path === "/workflow") anchors.add(hash);
          else if (hash) await expect(page.locator("#" + hash)).toHaveCount(1);
        }
        if (url === "/workflow")
          for (const id of await page
            .locator("section[id]")
            .evaluateAll((nodes) => nodes.map((node) => node.id)))
            workflowIds.add(id);
        const { violations } = await new AxeBuilder({ page })
          .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
          .analyze();
        expect
          .soft(
            violations.map((v) => [v.id, v.nodes.map((n) => n.target)]),
            url,
          )
          .toEqual([]);
      }
      expect(anchors.size).toBe(6);
      expect(anchors).toEqual(workflowIds);
      expect(errors).toEqual([]);
    });

    test("keyboard walkthrough, closing, restarting and navigating", async ({
      page,
    }) => {
      await page.goto("/");
      const trigger = page.getByRole("button", { name: "See how it works" });
      await trigger.focus();
      await page.keyboard.press("Enter");
      const dialog = page.getByRole("dialog");
      await expect(dialog).toBeVisible();
      await expect(dialog.getByRole("button", { name: "Back" })).toBeDisabled();
      await dialog.getByText("Next", { exact: true }).click();
      await expect(dialog.getByText("Step 2 of 6")).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(trigger).toBeFocused();
      await trigger.click();
      for (let i = 1; i <= 6; i++) {
        await expect(dialog.getByText("Step " + i + " of 6")).toBeVisible();
        if (i < 6) await dialog.getByText("Next", { exact: true }).click();
      }
      await dialog.getByRole("link").click();
      await expect(page).toHaveURL(/\/pilot$/);
    });
    test("product navigation, local validation and disconnected account screens", async ({
      page,
    }) => {
      const writes: string[] = [];
      page.on("request", (req) => {
        if (req.method() !== "GET") writes.push(req.method());
      });
      await page.goto("/");
      await openNav(page);
      await page.getByRole("button", { name: "Product" }).click();
      await page.getByRole("link", { name: "Evidence", exact: true }).click();
      await expect(page).toHaveURL(/workflow#evidence$/);
      await expect(page.locator("#evidence")).toBeInViewport();
      await page
        .locator("main")
        .getByRole("link", { name: "Request access" })
        .click();
      const email = page.getByLabel("Professional email");
      await email.fill("invalid");
      await email.press("Tab");
      await expect(page.locator("#email-error")).toBeVisible();
      await page.keyboard.press("Shift+Tab");
      await expect(email).toBeFocused();
      await email.fill("test@example.org");
      await email.press("Tab");
      await expect(page.locator("#email-error")).toHaveCount(0);
      await expect(email).toHaveAttribute("aria-invalid", "false");
      await page.getByLabel("City").fill("Guntur");
      await expect(page.locator("form").getByRole("alert")).toHaveCount(0);
      await expect(
        page.getByRole("button", { name: "Request access" }),
      ).toBeDisabled();
      await openNav(page);
      await page.getByRole("link", { name: "Sign in", exact: true }).click();
      await expect(
        page.getByRole("heading", { name: "Sign in" }),
      ).toBeVisible();
      await expect(page.getByRole("textbox")).toBeDisabled();
      for (const label of [
        "Have an invitation?",
        "About two-step verification",
      ]) {
        await page.getByText(label, { exact: true }).click();
        await expect(page.getByText("Back to sign in")).toBeVisible();
        await expect(page.getByRole("textbox")).toBeDisabled();
        await expect(page.locator("main button")).toBeDisabled();
        await page.getByText("Back to sign in").click();
      }
      expect(writes).toEqual([]);
    });
  });
}
test("unknown addresses recover to home", async ({ page }) => {
  const result = await page.goto("/missing");
  expect(result?.status()).toBe(404);
  await page.getByText("Return home").click();
  await expect(page).toHaveURL("/");
});
test("navigation disclosures and skip link are keyboard accessible", async ({
  page,
}) => {
  await page.goto("/");
  await page.keyboard.press("Tab");
  await expect(page.getByText("Skip to content")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("main")).toBeFocused();
  const product = page.getByRole("button", { name: "Product" });
  await product.focus();
  await page.keyboard.press("Space");
  await page.keyboard.press("Tab");
  await expect(page.locator("#products a").first()).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(product).toBeFocused();
  await expect(page.locator("#products")).toBeHidden();
});
test("reflow at 200% zoom", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  for (const path of pages) {
    await page.goto(path);
    await page.evaluate(() => {
      document.documentElement.style.zoom = "2";
    });
    await page.evaluate(() => document.fonts.ready);
    const sizes = await page.evaluate(() => {
      const root = document.documentElement;
      // Measure both the layout viewport and the document in the same units.
      const width = root.clientWidth;
      const content = root.scrollWidth;
      const visual = document.body.getBoundingClientRect().width;
      const overflow = Array.from(document.querySelectorAll("body *"))
        .filter((node) => node.getBoundingClientRect().right > visual + 1)
        .slice(0, 5)
        .map((node) => [
          node.tagName,
          node.className,
          Math.round(node.getBoundingClientRect().right),
        ]);
      window.scrollTo({ left: root.scrollWidth, behavior: "instant" });
      return {
        width,
        content,
        visual,
        innerWidth,
        offset: window.scrollX,
        overflow,
      };
    });
    expect
      .soft(sizes.content, path + " " + JSON.stringify(sizes))
      .toBeLessThanOrEqual(sizes.width);
    expect.soft(sizes.offset, path + " horizontal scroll").toBe(0);
  }
});
