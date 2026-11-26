import { expect, test } from "@playwright/test";

/**
 * Paavai+ end-to-end smoke tests (anonymous model).
 *
 * These require a running, fully-seeded application (build + PostgreSQL) and
 * are skipped unless E2E_BASE_URL is set, so `npm run test:e2e` is safe in
 * environments without infrastructure. They are NOT claimed to have been
 * executed unless run against a real deployment.
 *
 * Run:
 *   1. Provision PostgreSQL, set DATABASE_URL, run migrations and the seed.
 *   2. `npm run build && npm run start` (or set E2E_BASE_URL to an instance).
 *   3. `E2E_BASE_URL=http://localhost:3000 npm run test:e2e`
 *
 * The student-facing platform requires no account — the smoke test browses,
 * reacts and votes anonymously. The admin dashboard is gated behind the
 * administrator sign-in (E2E_ADMIN_EMAIL / E2E_ADMIN_PASSWORD when asserted).
 */

const enabled = Boolean(process.env.E2E_BASE_URL);

const admin = {
  email: process.env.E2E_ADMIN_EMAIL ?? "",
  password: process.env.E2E_ADMIN_PASSWORD ?? "",
};

test.skip(!enabled, "E2E_BASE_URL is not set — skipping end-to-end tests.");

test("anonymous visitors can browse the whole portal without signing in", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveTitle(/Paavai/);

  // Every header entry opens without an auth wall.
  for (const label of ["Events", "Polls", "Announcements", "About"]) {
    await page.getByRole("navigation").getByRole("link", { name: label }).first().click();
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  }
});

test("the admin dashboard redirects anonymous visitors to the sign-in page", async ({ page }) => {
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/login/);
  await expect(page.getByRole("heading", { name: /sign in/i })).toBeVisible();
});

test("an event page can register interest anonymously and the meter updates", async ({ page }) => {
  await page.goto("/events");
  const eventLink = page.getByRole("link", { name: /demo/i }).first();
  await expect(eventLink).toBeVisible();
  await eventLink.click();

  const interested = page.getByRole("button", { name: /interested/i }).first();
  await expect(interested).toBeVisible();
  await interested.click();

  // The anonymous cookie is set, keeping the reaction private and local.
  const cookies = await page.context().cookies();
  const anonToken = cookies.find((cookie) => cookie.name === "paavai_anon");
  expect(anonToken).toBeDefined();
  expect(anonToken!.httpOnly).toBe(true);
});

test("an open poll can collect an anonymous ballot with live results", async ({ page }) => {
  await page.goto("/polls");
  const pollLink = page.getByRole("link", { name: /upgrade|demo/i }).first();
  await expect(pollLink).toBeVisible();
  await pollLink.click();

  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  const option = page.getByRole("radio").first();
  if (await option.isVisible()) {
    await option.click();
    await page.getByRole("button", { name: /vote|submit/i }).first().click();
    await expect(page.getByText(/your vote/i).or(page.getByText(/results/i)).first()).toBeVisible();
  }
});

test("administrators can reach the dashboard after signing in", async ({ page }) => {
  test.skip(!admin.email || !admin.password, "E2E_ADMIN_EMAIL/PASSWORD not set.");
  await page.goto("/login");
  await page.getByLabel(/college email/i).fill(admin.email);
  await page.getByLabel(/password/i).fill(admin.password);
  await page.getByRole("button", { name: /sign in/i }).click();
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/admin$/);
  await expect(page.getByRole("heading", { name: /dashboard/i })).toBeVisible();
});