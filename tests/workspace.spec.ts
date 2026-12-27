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
  const area = page.getByRole("button", { name: "Area 1 · p. 2", exact: true });
  await expect(area).toBeVisible();
  const viewer = page.getByRole("region", { name: "PDF page viewer" });
  const height = await viewer.evaluate((node) => node.clientHeight);
  await area.click();
  await expect(page.getByLabel("Page number")).toHaveValue("2");
  await expect(canvas).toBeVisible();
  expect(await viewer.evaluate((node) => node.clientHeight)).toBe(height);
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

test("source to hearing, immutable revisions, replacement and source loss", async ({
  page,
  baseURL,
}) => {
  const pdf = await publicPdf(baseURL!);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.name));
  page.on("console", (msg) => {
    if (msg.type() === "error" || msg.text().includes("private-marker"))
      errors.push(msg.type());
  });
  page.on("request", (r) => {
    if (
      r.method() !== "GET" ||
      r.url().includes("private-marker") ||
      r.postData()
    )
      errors.push("unexpected request");
  });
  const tab = (text: string) =>
    page.locator(".ws-tabs").getByText(text, { exact: true }).click();
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  const dialog = page.getByRole("dialog");
  const upload = async (name: string) => {
    await dialog
      .locator("input[type=file]")
      .setInputFiles({ name, mimeType: "application/pdf", buffer: pdf });
    await button("Open PDF").click();
    await expect(page.locator("canvas")).toBeVisible();
  };
  await create(page);
  await tab("Documents");
  await button("Add document").click();
  await upload("private-marker.pdf");
  await button("Next page").click();
  await button("Mark page").click();
  await tab("Chronology");
  await button("Add event").click();
  await dialog.getByLabel("Whose account").fill("Advocate");
  await dialog.getByLabel("Fact or allegation").fill("Original account");
  await dialog.getByLabel("PDF version").selectOption({ index: 1 });
  await dialog.getByLabel("Saved selection").selectOption({ index: 1 });
  await dialog.getByLabel("Bundle label").fill("A");
  await button("Apply event").click();
  await expect(page.getByText("Uncertain dates")).toBeVisible();
  await tab("Hearings");
  await page.getByLabel("Relief sought").fill("Draft relief");
  await button("Add paragraph").click();
  await dialog.getByLabel("From chronology").selectOption({ index: 1 });
  await button("Insert paragraph").click();
  const text = page.getByLabel("Paragraph 1", { exact: true });
  await expect(text).toHaveValue("Original account");
  await expect(
    page.getByText("Account by Advocate · Date uncertain"),
  ).toBeVisible();
  await button("Capture revision").click();
  await page.getByLabel("Comment", { exact: true }).fill("Check the page");
  await button("Add note").click();
  await expect(page.getByText("Check the page")).toBeVisible();
  await button("Back to draft").click();
  const draft = "Uncommitted edits\n".repeat(14);
  await text.fill(draft);
  const citation = page.getByRole("button", {
    name: /private-marker.pdf · v1 · p. 2/,
  });
  for (const width of [1440, 768, 360]) {
    await page.setViewportSize({ width, height: 850 });
    await text.evaluate((el) => {
      el.scrollIntoView({ block: "center" });
      el.scrollTop = 30;
    });
    const before = await text.evaluate((el) => [scrollY, el.scrollTop]);
    await citation.click();
    await expect(dialog.getByRole("img", { name: "PDF page 2" })).toBeVisible();
    await expect(dialog.getByText(draft.trim())).toBeVisible();
    await noOverflow(page);
    if (width === 360) await accessible(page);
    await button("Return to text").click();
    await expect(text).toBeFocused();
    await expect(text).toHaveValue(draft);
    expect(await text.evaluate((el) => [scrollY, el.scrollTop])).toEqual(
      before,
    );
  }
  await page.getByRole("button", { name: /Revision 1/ }).click();
  await expect(page.getByText("Original account")).toBeVisible();
  await expect(page.getByText("Check the page")).toBeVisible();
  await button("Back to draft").click();
  await tab("Documents");
  await page.getByText("private-marker.pdf", { exact: true }).click();
  await button("Add version").click();
  await upload("replacement.pdf");
  await tab("Hearings");
  await expect(text).toHaveValue(draft);
  await expect(page.getByText("Newer version available")).toBeVisible();
  await citation.click();
  await expect(dialog.getByRole("img", { name: "PDF page 2" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(text).toBeFocused();
  await tab("Documents");
  await page.getByText("replacement.pdf", { exact: true }).click();
  page.once("dialog", (d) => d.accept());
  await button("Remove document").click();
  await tab("Hearings");
  await expect(page.getByText(/A cited source is unavailable/)).toBeVisible();
  await expect(button("Approve")).toBeDisabled();
  await button("Record outcome").click();
  await dialog.getByLabel("Outcome and directions").fill("Court directions");
  await dialog.getByLabel("Next hearing date").fill("2027-05-04");
  await dialog.getByRole("checkbox").check();
  await dialog.getByLabel("Follow-up", { exact: true }).fill("Collect order");
  await dialog.getByLabel("Responsible person").fill("Advocate");
  await button("Close hearing").click();
  await expect(page.getByText("Court directions")).toBeVisible();
  await button("Open current hearing").click();
  await expect(page.getByLabel("Relief sought")).toHaveValue("");
  await tab("Evidence");
  await expect(page.getByText("Collect order")).toBeVisible();
  await tab("Overview");
  await expect(page.getByText(/4 May 2027/)).toBeVisible();
  expect(errors).toEqual([]);
});

test("disputes, follow-ups, research and manually cited arguments", async ({
  page,
  baseURL,
}) => {
  const pdf = await publicPdf(baseURL!);
  const tab = (text: string) =>
    page.locator(".ws-tabs").getByText(text, { exact: true }).click();
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  const dialog = page.getByRole("dialog");
  await create(page);
  await tab("Documents");
  await button("Add document").click();
  await dialog.locator("input[type=file]").setInputFiles({
    name: "source.pdf",
    mimeType: "application/pdf",
    buffer: pdf,
  });
  await button("Open PDF").click();
  await expect(page.locator("canvas")).toBeVisible();
  await tab("Evidence");
  await button("Add issue").click();
  await dialog.getByLabel("Issue type").selectOption("dispute");
  await dialog.getByLabel("Open question").fill("Which record is complete?");
  await dialog.getByLabel("First account").fill("First statement");
  await dialog.getByLabel("Competing account").fill("Second statement");
  for (const select of await dialog.getByLabel("PDF version").all())
    await select.selectOption({ index: 1 });
  await dialog.getByLabel("PDF page").last().fill("2");
  await dialog.getByLabel("Follow-up").fill("Check document");
  await dialog.getByLabel("Responsible person").fill("Advocate");
  await button("Apply issue").click();
  await expect(page.getByText("First statement")).toBeVisible();
  await expect(page.getByText("Second statement")).toBeVisible();
  await page.getByLabel("Check document").check();
  await expect(page.getByText("Completed · Advocate")).toBeVisible();
  await tab("Research");
  await button("Add authority").click();
  await dialog.getByLabel("Authority name").fill("Constitution of India");
  await dialog.getByLabel("Citation").fill("Part III");
  await dialog.getByLabel("Pinpoint reference").fill("Article 14");
  await dialog.getByLabel("Research notes").fill("Review equality before law");
  await button("Apply authority").click();
  await page.getByLabel("Search research").fill("article 14");
  await expect(page.getByText("Review equality before law")).toBeVisible();
  await tab("Hearings");
  await button("Add paragraph").click();
  await dialog.getByLabel("Paragraph type").selectOption("Argument");
  await dialog.getByLabel("From research").selectOption({ index: 1 });
  await button("Insert paragraph").click();
  await expect(page.getByLabel("Paragraph 1")).toHaveValue(
    "Review equality before law",
  );
  await expect(
    page.getByText(/Constitution of India · Part III · Article 14/),
  ).toBeVisible();
  await accessible(page);
});

test("gaps and drafts stay scoped to the selected matter", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await create(page);
  const dialog = page.getByRole("dialog");
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  const tab = (name: string) =>
    page.locator(".ws-tabs").getByText(name, { exact: true }).click();
  await tab("Evidence");
  await button("Add issue").click();
  await dialog.getByLabel("Open question").fill("Is the order available?");
  await dialog.getByLabel("Follow-up").fill("Request the order");
  await dialog.getByLabel("Responsible person").fill("Associate");
  await button("Apply issue").click();
  await expect(page.getByText("Missing evidence")).toBeVisible();
  await noOverflow(page);
  await tab("Hearings");
  await button("Add paragraph").click();
  await dialog.getByLabel("Paragraph text").fill("Unverified statement");
  await button("Insert paragraph").click();
  await expect(page.getByText("Link a source to each fact.")).toBeVisible();
  await expect(button("Approve")).toBeDisabled();
  await noOverflow(page);
  await nav(page, "Matters");
  await button("New matter").click();
  await dialog.getByLabel("Matter name").fill("Second matter");
  await dialog.getByText("Create matter").click();
  await expect(page.locator("h1")).toHaveText("Second matter");
  await tab("Evidence");
  await expect(page.getByText("No evidence issues recorded.")).toBeVisible();
  await tab("Hearings");
  await expect(page.getByLabel("Paragraph 1")).toHaveCount(0);
  await expect(page.getByText("Add a paragraph.")).toBeVisible();
});
