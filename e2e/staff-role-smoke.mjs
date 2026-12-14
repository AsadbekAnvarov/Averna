/**
 * Read-only browser smoke test using the disposable, seeded CI database.
 * The Mock status is supplied by a browser fixture, not an actual sitting.
 */
import assert from "node:assert/strict";
import { chromium } from "playwright";

const base = new URL(process.env.BASE_URL ?? "http://localhost:3000");
if (process.env.AVERNA_ROLE_SMOKE !== "1" || base.protocol !== "http:" ||
    !["localhost", "127.0.0.1", "[::1]"].includes(base.hostname) ||
    base.username || base.password) {
  throw new Error("Staff smoke can only run against a disposable loopback environment.");
}
const url = (path) => new URL(path, base).href;

async function signIn(page, email, password, path) {
  await page.goto(url("/auth/signin"));
  await page.locator("#email").fill(email);
  await page.locator("#password").fill(password);
  await Promise.all([
    page.waitForURL((loc) => loc.origin === base.origin && loc.pathname === path, { timeout: 30_000 }),
    page.locator('button[type="submit"]').click(),
  ]);
}

async function assertRoleRedirect(page, path, expected) {
  // Check the actual middleware reply with the signed-in browser's cookies.
  // A page.url() immediately after a client sign-in can capture a competing
  // router refresh, which does not tell us whether the private URL was denied.
  const res = await page.request.get(url(path), { maxRedirects: 0 });
  const location = res.headers().location;
  const target = location ? new URL(location, base).pathname : "(no Location)";
  assert.ok([302, 303, 307, 308].includes(res.status()) && target === expected,
    path + " must redirect to " + expected + "; got HTTP " + res.status() + " and " + target);
}

const visit = async (page, path, title) => {
  const response = await page.goto(url(path));
  assert.equal(response?.ok(), true, `Could not load ${path}`);
  assert.equal(new URL(page.url()).pathname, path);
  await page.getByRole("heading", { name: title }).first().waitFor();
};

let stage = "Launch Chromium";
function reportFailure(error) {
  const detail = String(error?.message ?? error).split(/\r?\n/)[0];
  const safe = (value) => value.replace(/%/g, "%25").replace(/\r/g, "%0D").replace(/\n/g, "%0A");
  if (process.env.GITHUB_ACTIONS === "true") console.error('::error title=Browser smoke ' + stage + '::' + safe(detail));
}
const browser = await chromium.launch().catch((error) => { reportFailure(error); throw error; });
try {
  const student = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  try {
    const page = await student.newPage();
    stage = "Student sign-in";
    await signIn(page, "student1@averna.com", "student123", "/dashboard");
    stage = "Student role boundary";
    await assertRoleRedirect(page, "/teacher/toolkit", "/dashboard");
    let attemptId = "ci-smoke-placeholder";
    let unexpectedWrite = false;
    await page.route("**/api/mock/active", (route) => route.fulfill({ json: { attemptId } }));
    await page.route("**/api/mock/**", (route) => {
      if (route.request().method() === "GET") return route.fallback();
      unexpectedWrite = true;
      return route.abort();
    });
    stage = "Student Mock lock";
    await page.goto(url("/dashboard"));
    const dialog = page.getByRole("dialog", { name: "Your Mock is still running" });
    await dialog.waitFor();
    await page.locator("[data-mock-background][inert][aria-hidden=true]").waitFor({ state: "attached" });
    assert.equal(await dialog.getByRole("link", { name: "Return to Mock" }).getAttribute("href"), "/learning/mock-exam/ci-smoke-placeholder");

    stage = "Student Mock release";
    attemptId = null;
    await page.evaluate(() => window.dispatchEvent(new Event("averna:mock-check")));
    await dialog.waitFor({ state: "detached" });
    assert.equal(await page.locator("[data-mock-background][inert]").count(), 0);
    assert.equal(unexpectedWrite, false, "Opening or closing the guard should never submit or abandon a mock");
    console.log("Student: role boundary + Mock block and release in Chromium.");
  } finally { await student.close(); }

  const teacher = await browser.newContext();
  try {
    const page = await teacher.newPage();
    stage = "Teacher sign-in";
    await signIn(page, "teacher@averna.com", "teacher123", "/teacher/dashboard");
    stage = "Teacher lesson workshop";
    await visit(page, "/teacher/toolkit", "Teaching tools");
    await Promise.all([
      page.waitForURL(url("/teacher/lesson-workshop")),
      page.getByRole("link", { name: "Open: Lesson workshop" }).click(),
    ]);
    await page.getByRole("heading", { name: "Lesson workshop" }).first().waitFor();
    stage = "Teacher role boundary";
    await assertRoleRedirect(page, "/admin/toolkit", "/teacher/dashboard");
    console.log("Teacher: lesson workshop navigation + admin role boundary.");
  } finally { await teacher.close(); }

  const admin = await browser.newContext();
  try {
    const page = await admin.newPage();
    stage = "Admin sign-in";
    await signIn(page, "admin@averna.com", "admin123", "/admin/dashboard");
    stage = "Admin tools";
    await visit(page, "/admin/toolkit", "Markaz ish vositalari");
    stage = "Admin operations";
    await visit(page, "/admin/operations", "Bugungi ishlar");
    stage = "Admin change control";
    await visit(page, "/admin/change-control", /jurnali/i);
    console.log("Admin: operations and change-control open without writes.");
  } finally { await admin.close(); }
} catch (error) {
  reportFailure(error);
  throw error;
} finally {
  await browser.close();
}
