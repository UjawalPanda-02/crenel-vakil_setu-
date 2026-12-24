import { test, expect, chromium, type Page } from "@playwright/test";
import { readFile } from "node:fs/promises";
import AxeBuilder from "@axe-core/playwright";

test.use({ reducedMotion: "reduce", trace: "off", actionTimeout: 7000 });
const name = "Vakil Setu · తెలుగు";
async function create(page: Page) {
  await page.goto("/app");
  await page.getByRole("button", { name: "New matter" }).click();
  await page.getByLabel("Matter name").fill(name);
  await page.getByLabel("Next hearing").fill("2027-03-12");
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Create matter" })
    .click();
  await expect(page.locator("h1")).toHaveText(name);
}
async function nav(page: Page, label: string) {
  const menu = page.getByLabel("Toggle navigation");
  if (await menu.isVisible()) await menu.click();
  await page
    .getByRole("navigation", { name: "Workspace" })
    .getByText(label, { exact: true })
    .click();
}
async function noOverflow(page: Page) {
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
}
async function accessible(page: Page) {
  const result = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(
    result.violations.map((v) => [v.id, v.nodes.map((n) => n.target)]),
  ).toEqual([]);
}
for (const width of [360, 768, 1440]) {
  test(
    "local matter, checklist, filters and preferences at " + width,
    async ({ page }) => {
      await page.setViewportSize({ width, height: 860 });
      await create(page);
      await noOverflow(page);
      await expect(page.getByText(/12 Mar 2027/)).toBeVisible();
      await page.getByRole("link", { name: "Checklist", exact: true }).click();
      await page.getByLabel("Document requested").fill("తెలుగు");
      await page.getByText("Add item").click();
      await page.getByRole("checkbox", { name: "తెలుగు" }).check();
      await expect(page.getByText("1 of 1 received")).toBeVisible();
      await page.getByLabel("Show outstanding only").check();
      await expect(page.getByRole("checkbox", { name: "తెలుగు" })).toHaveCount(
        0,
      );
      await noOverflow(page);
      await nav(page, "Matters");
      await page.getByLabel("Filter matters").selectOption("pending");
      await expect(page.getByText(/No matching matters/)).toBeVisible();
      await page.getByLabel("Filter matters").selectOption("scheduled");
      await page.getByLabel("Search matters").fill("తెలుగు");
      await page.getByText(name, { exact: true }).click();
      await page.getByRole("button", { name: "Edit matter" }).click();
      await page.getByLabel("Stage").fill("Review");
      await page.getByText("Apply changes").click();
      await expect(page.getByText("Review", { exact: true })).toBeVisible();
      await page.getByText("Activity", { exact: true }).click();
      await expect(page.getByText("Item received")).toBeVisible();
      await nav(page, "Team & access");
      await expect(page.getByText("Invite member")).toBeDisabled();
      await page
        .getByLabel("Planned role permissions")
        .selectOption("Reviewer");
      await expect(page.getByText(/Review submitted/)).toBeVisible();
      await nav(page, "Settings");
      await page.getByLabel("Compact lists").check();
      page.once("dialog", (d) => d.accept());
      await page.getByText("Clear local session").click();
      await expect(page.getByText("Your first matter")).toBeVisible();
      await noOverflow(page);
    },
  );
}

// Use an authorized multipage PDF, or print the real public workflow for CI.
async function publicPdf(baseURL: string) {
  if (process.env.PUBLIC_PDF) return readFile(process.env.PUBLIC_PDF);
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH,
  });
  try {
    const print = await browser.newPage();
    await print.goto(baseURL + "/workflow");
    await print.evaluate(() => document.fonts.ready);
    return await print.pdf({ width: "8in", height: "6in" });
  } finally {
    await browser.close();
  }
}
test("PDF navigation, area selection, version isolation, privacy and discard", async ({
  page,
  baseURL,
}) => {
  const pdf = await publicPdf(baseURL!);
  const errors: string[] = [];
  const unexpected: string[] = [];
  page.on("pageerror", (e) => errors.push(e.name));
  page.on("console", (m) => {
    if (m.type() === "error" || m.text().includes("private-marker"))
      errors.push(m.type());
  });
  page.on("request", (r) => {
    const url = new URL(r.url());
    if (
      r.method() !== "GET" ||
      url.origin !== baseURL ||
      url.href.includes("private-marker") ||
      r.postData()
    )
      unexpected.push(r.method());
  });
  await create(page);
  await page
    .getByRole("link", { name: "Documents", exact: true })
    .last()
    .click();
  await page.getByRole("button", { name: "Add document" }).click();
  const input = page.locator("input[type=file]");
  const open = page.getByRole("button", { name: "Open PDF" });
  await input.setInputFiles({
    name: "invalid.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.from("not a PDF"),
  });
  await open.click();
  await expect(page.getByText(/Cannot open this file/)).toBeVisible();
  const file = {
    name: "private-marker.pdf",
    mimeType: "application/pdf",
    buffer: pdf,
  };
  await input.setInputFiles(file);
  await open.click();
  await page.getByLabel("Next page").click();
  await page.getByLabel("Zoom in").click();
  await expect(page.getByLabel("Fit page width")).toHaveText("125%");
  const canvas = page.getByRole("img", { name: "PDF page 2" });
  await expect(canvas).toBeVisible();
  expect(
    await canvas.evaluate((el) => (el as HTMLCanvasElement).width),
  ).toBeGreaterThan(100);
  await page.getByText("Select area", { exact: true }).click();
  await canvas.evaluate((el) => el.scrollIntoView({ block: "start" }));
  const rect = (await canvas.boundingBox())!;
  await page.mouse.move(rect.x + 60, rect.y + 80);
  await page.mouse.down();
  await page.mouse.move(rect.x + 190, rect.y + 135);
  await page.mouse.up();
  await expect(page.locator(".ws-highlight")).toHaveCount(1);
  await page.setViewportSize({ width: 360, height: 820 });
  await expect(canvas).toBeVisible();
  await expect(page.getByLabel("Page number")).toHaveValue("2");
  await noOverflow(page);
  await accessible(page);
  await page.getByText("Mark page").click();
  await page.getByText("Add version").click();
  await input.setInputFiles({ ...file, name: "revision.pdf" });
  await open.click();
  await expect(page.getByText("Selections · 0")).toBeVisible();
  await page.getByLabel("Document version").selectOption({ index: 0 });
  await page.getByText("Area 1 · p. 2").click();
  await expect(canvas).toBeVisible();
  await expect(page.locator(".ws-highlight")).toHaveCount(1);
  await expect(page.getByText("Selections · 2")).toBeVisible();
  await nav(page, "Dashboard");
  await expect(page.getByText("Page selection added").first()).toBeVisible();
  expect(
    await page.evaluate(async () => [
      localStorage.length,
      sessionStorage.length,
      (await indexedDB.databases()).length,
      (await caches.keys()).length,
    ]),
  ).toEqual([0, 0, 0, 0]);
  expect(unexpected).toEqual([]);
  expect(errors).toEqual([]);
  const warning = page.waitForEvent("dialog");
  const reload = page.reload();
  const dialog = await warning;
  expect(dialog.type()).toBe("beforeunload");
  await dialog.accept();
  await reload;
  await expect(page.getByText("Your first matter")).toBeVisible();
});
