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

const visit = async (page, path, title) => {
  const response = await page.goto(url(path));
  assert.equal(response?.ok(), true, `Could not load ${path}`);
  assert.equal(new URL(page.url()).pathname, path);
  await page.getByRole("heading", { name: title }).first().waitFor();
};

const browser = await chromium.launch();
try {
  const student = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  try {
    const page = await student.newPage();
    await signIn(page, "student1@averna.com", "student123", "/dashboard");
    await page.goto(url("/teacher/toolkit"));
    assert.equal(new URL(page.url()).pathname, "/dashboard", "Student cannot access teacher tools");
    let attemptId = "ci-smoke-placeholder";
    let unexpectedWrite = false;
    await page.route("**/api/mock/active", (route) => route.fulfill({ json: { attemptId } }));
    await page.route("**/api/mock/**", (route) => {
      if (route.request().method() === "GET") return route.fallback();
      unexpectedWrite = true;
      return route.abort();
    });
    await page.goto(url("/dashboard"));
    const dialog = page.getByRole("dialog", { name: "Your Mock is still running" });
    await dialog.waitFor();
    await page.locator("[data-mock-background][inert][aria-hidden=true]").waitFor({ state: "attached" });
    assert.equal(await dialog.getByRole("link", { name: "Return to Mock" }).getAttribute("href"), "/learning/mock-exam/ci-smoke-placeholder");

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
    await signIn(page, "teacher@averna.com", "teacher123", "/teacher/dashboard");
    await visit(page, "/teacher/toolkit", "Teaching tools");
    await Promise.all([
      page.waitForURL(url("/teacher/lesson-workshop")),
      page.getByRole("link", { name: "Open: Lesson workshop" }).click(),
    ]);
    await page.getByRole("heading", { name: "Lesson workshop" }).first().waitFor();
    await page.goto(url("/admin/toolkit"));
    assert.equal(new URL(page.url()).pathname, "/teacher/dashboard", "Teacher cannot access admin tools");
    console.log("Teacher: lesson workshop navigation + admin role boundary.");
  } finally { await teacher.close(); }

  const admin = await browser.newContext();
  try {
    const page = await admin.newPage();
    await signIn(page, "admin@averna.com", "admin123", "/admin/dashboard");
    await visit(page, "/admin/toolkit", "Markaz ish vositalari");
    await visit(page, "/admin/operations", "Bugungi ishlar");
    await visit(page, "/admin/change-control", /jurnali/i);
    console.log("Admin: operations and change-control open without writes.");
  } finally { await admin.close(); }
} finally {
  await browser.close();
}
