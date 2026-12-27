// Run only against a disposable local PostgreSQL cluster after npm run build.
import { identityFixture } from "./test-identity.mjs";
import pg from "pg";
import { createHash, randomUUID, randomBytes } from "node:crypto";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { spawn } from "node:child_process";
import { setTimeout as delay } from "node:timers/promises";
import { chromium } from "playwright";
const url = new URL(process.env.TEST_ADMIN_URL);
assert.ok(["localhost", "127.0.0.1"].includes(url.hostname));
const admin = new pg.Client({ connectionString: url.href });
await admin.connect();
const suffix = randomBytes(8).toString("hex");
const database = "test_" + suffix;
const role = "runtime_" + suffix;
const password = randomBytes(24).toString("hex");
const local = "http://127.0.0.1:3159";
const identity = await identityFixture();
const { origin } = identity;
let server, client, browser;
try {
  await admin.query("create database " + database);
  url.pathname = "/" + database;
  client = new pg.Client({ connectionString: url.href });
  await client.connect();
  await client.query(
    (await readFile("db/001_foundation.sql", "utf8")).replaceAll(
      "vakil_runtime",
      role,
    ),
  );
  await admin.query(
    "alter role " + role + " login password '" + password + "'",
  );
  url.username = role;
  url.password = password;
  const env = { ...process.env, DATABASE_URL: url.href, ...identity.env };
  delete env.TEST_ADMIN_URL;
  server = spawn(
    process.execPath,
    [
      "node_modules/next/dist/bin/next",
      "start",
      "-H",
      "127.0.0.1",
      "-p",
      "3159",
    ],
    { env, stdio: "inherit" },
  );
  for (let i = 0; i < 80; i++) {
    if (await fetch(local).catch(() => null)) break;
    await delay(150);
  }
  const [a, b] = [randomUUID(), randomUUID()];
  await client.query("insert into vakil.firms values($1,'A'),($2,'B')", [a, b]);
  const sha = (s) => createHash("sha256").update(s).digest("hex");
  async function member(firm) {
    const subject = randomUUID(),
      token = randomUUID();
    await client.query(
      "insert into vakil.members(firm,id,issuer,subject,admin) values($1,$2,'test',$2::uuid::text,true)",
      [firm, subject],
    );
    await client.query("select vakil.sign_in('test',$1,$2)", [
      subject,
      sha(token),
    ]);
    return { token, subject };
  }
  const owner = await member(a),
    other = await member(b),
    colleague = await member(a);
  async function call(user, path, status, method = "GET", data, headers = {}) {
    const response = await fetch(local + "/api/v1/" + path, {
      method,
      headers: {
        origin,
        ...(user && { cookie: "__Host-vakil=" + user.token }),
        "Content-Type": "application/json",
        ...headers,
      },
      body: JSON.stringify(data),
    });
    const result = response.status === 204 ? null : await response.json();
    assert.equal(
      response.status,
      status,
      method + " " + path + " " + response.status + " " + result?.code,
    );
    assert.match(response.headers.get("cache-control"), /no-store/);
    return result;
  }
  await call(null, "matters", 401);
  await call(
    owner,
    "matters",
    403,
    "POST",
    {},
    { origin: "https://example.org" },
  );
  await call(other, "matters", 401, "GET", undefined, {
    "x-session-binding": sha("tab:" + owner.token),
  });
  assert.equal((await call(owner, "session", 200)).firmId, a);
  const key = { "Idempotency-Key": randomUUID() };
  const data = {
    name: "తెలుగు",
    court: "",
    notes: "",
    stage: "",
    hearing: "2028-02-29",
  };
  await call(owner, "matters", 400, "POST", { ...data, firm: b }, key);
  await call(
    owner,
    "matters",
    400,
    "POST",
    { ...data, hearing: "2027-02-29" },
    key,
  );
  const record = await call(owner, "matters", 201, "POST", data, key);
  assert.equal(record.hearing, data.hearing);
  assert.equal(
    (await call(owner, "matters", 200, "POST", data, key)).id,
    record.id,
  );
  await call(owner, "matters", 409, "POST", { ...data, name: "Changed" }, key);
  const path = "matters/" + record.id;
  const edit = { "If-Match": '"1"' };
  for (const user of [other, colleague]) {
    assert.deepEqual(
      (await call(user, "matters?q=" + encodeURIComponent(data.name), 200))
        .items,
      [],
    );
    await call(user, path, 404);
    await call(user, path, 404, "PATCH", { court: "Edit" }, edit);
  }
  await client.query("insert into vakil.grants values($1,$2,$3,'viewer')", [
    a,
    record.id,
    colleague.subject,
  ]);
  await call(colleague, path, 200);
  await call(colleague, path, 404, "PATCH", { court: "Edit" }, edit);
  await client.query("delete from vakil.grants where member=$1", [
    colleague.subject,
  ]);
  await call(colleague, path, 404);
  await call(owner, path, 200, "PATCH", { court: "Edit" }, edit);
  await call(owner, path, 409, "PATCH", { court: "Stale" }, edit);
  assert.equal((await call(owner, path, 200)).court, "Edit");
  assert.equal(
    (await client.query("select count(*) from vakil.audit")).rows[0].count,
    "2",
  );
  console.log(
    "Passed session, origin, RLS, grant revocation, duplicate writes, revisions and audit",
  );
  browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH,
  });
  const context = await browser.newContext({
    ignoreHTTPSErrors: true,
    viewport: { width: 360, height: 800 },
  });
  await client.query(
    "update vakil.members set issuer=$1,subject=$2 where id=$3",
    [identity.issuer, identity.account.subject, owner.subject],
  );
  const page = await context.newPage();
  page.setDefaultTimeout(10000);
  await page.goto(origin + "/sign-in");
  const login = () =>
    page.getByRole("button", { name: "Continue with firm account" }).click();
  await login();
  await page
    .getByText("We couldn’t verify your access", { exact: false })
    .waitFor();
  assert.ok(!(await context.cookies()).some((c) => c.name === "__Host-vakil"));
  identity.account.mfa = true;
  await login();
  await page.waitForURL(origin + "/firm");
  assert.equal(
    await page.getByRole("link", { name: "Sign in", exact: true }).count(),
    0,
  );
  const session = (await context.cookies()).find(
    (c) => c.name === "__Host-vakil",
  );
  assert.ok(session?.httpOnly && session.secure);
  console.log(
    "Passed OIDC redirect, PKCE, missing MFA rejection and signed MFA login",
  );
  await page.getByRole("button", { name: "New matter" }).click();
  await page.getByLabel("Matter name").fill("Browser persistence check");
  await page.getByText("Save matter").click();
  await page.getByText("Browser persistence check").waitFor();
  await page.reload();
  await page.getByText("Browser persistence check").click();
  await page.getByLabel("Court").fill("Updated court");
  await page.getByText("Save matter").click();
  await page.getByText("Updated court").waitFor();
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  await page.getByRole("button", { name: "Sign out" }).click();
  await page.waitForURL(origin + "/sign-in");
  await call({ token: session.value }, "session", 401);
  await client.query("update vakil.members set active=false where firm=$1", [
    b,
  ]);
  await call(other, "session", 401);
  console.log(
    "Passed mobile creation, reload, edit, logout and membership revocation",
  );
} finally {
  await browser?.close();
  server?.kill();
  await identity.close();
  await client?.end();
  await admin.query("drop database if exists " + database + " with (force)");
  await admin.query("drop role if exists " + role);
  await admin.end();
}
