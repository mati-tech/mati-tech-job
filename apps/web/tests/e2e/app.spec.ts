import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { expect, test, type Page } from "@playwright/test";
import { randomUUID } from "node:crypto";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const inboxUrl = process.env.E2E_INBOX_URL ?? "http://127.0.0.1:54324";

if (!supabaseUrl || !serviceRoleKey) {
  throw new Error("E2E requires NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.");
}

const admin: SupabaseClient = createClient(supabaseUrl, serviceRoleKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const password = "E2E-only-password-42!";
const accounts: Array<{ email: string; id: string }> = [];

async function createConfirmedAccount() {
  const email = `e2e-${randomUUID()}@example.test`;
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });
  if (error || !data.user) throw error ?? new Error("Could not create E2E account.");
  accounts.push({ email, id: data.user.id });
  return email;
}

async function signIn(page: Page, email: string) {
  await page.goto("/login");
  const form = page.locator("form").filter({ has: page.getByLabel("Password") }).first();
  await form.getByLabel("Email address").fill(email);
  await form.getByLabel("Password").fill(password);
  await form.getByRole("button", { name: /sign in/i }).click();
  await expect(page).toHaveURL(/\/dashboard(?:\?|$)/);
}

test.describe.configure({ mode: "serial" });

test.beforeAll(async () => {
  await createConfirmedAccount();
  await createConfirmedAccount();
});

test.afterAll(async () => {
  for (const account of accounts) {
    await admin.auth.admin.deleteUser(account.id);
  }
});

test("unauthenticated dashboard access redirects to login", async ({ page }) => {
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/login/);
});

test("signup sends a local confirmation email and confirmation opens the workspace", async ({ page, request }) => {
  const email = `signup-${randomUUID()}@example.test`;
  await page.goto("/login");
  const signupForm = page.locator("form").filter({ has: page.getByLabel("Create password") });
  await signupForm.getByLabel("Email address").fill(email);
  await signupForm.getByLabel("Create password").fill(password);
  await signupForm.getByRole("button", { name: /create account/i }).click();

  await expect(page.getByRole("status")).toContainText("Check your email");

  let confirmationUrl = "";
  await expect.poll(async () => {
    // Supabase local email is served by Mailpit, which has a different API from Inbucket.
    const response = await request.get(`${inboxUrl}/api/v1/messages`);
    if (!response.ok()) return "";
    const payload = await response.json() as {
      messages?: Array<{ ID?: string; To?: Array<{ Address?: string }> }>;
    };
    const latest = payload.messages?.find((item) =>
      item.To?.some((recipient) => recipient.Address?.toLowerCase() === email.toLowerCase()),
    );
    if (!latest?.ID) return "";
    const detailResponse = await request.get(
      `${inboxUrl}/api/v1/message/${encodeURIComponent(latest.ID)}`,
    );
    if (!detailResponse.ok()) return "";
    const message = await detailResponse.json() as { HTML?: string; Text?: string };
    const body = `${message.HTML ?? ""} ${message.Text ?? ""}`;
    const match = body.match(/https?:[^\s"\x27<>]+/);
    confirmationUrl = match?.[0]?.replaceAll("&amp;", "&").replaceAll("\\/", "/") ?? "";
    return confirmationUrl;
  }, { timeout: 20_000 }).not.toBe("");

  await page.goto(confirmationUrl);
  await expect(page).toHaveURL(/\/dashboard(?:\?|$)/);
  const { data: users } = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 });
  const createdUser = users.users.find((user) => user.email === email);
  if (createdUser) accounts.push({ email, id: createdUser.id });
  await expect(page.getByRole("heading", { name: /build your career profile/i })).toBeVisible();
});

test("profile can be saved and tracker supports add, duplicate, filter, status and delete", async ({ page }) => {
  await signIn(page, accounts[0].email);
  await page.getByLabel("Display name").fill("E2E Example User");
  await page.getByRole("button", { name: "Save profile" }).click();
  await expect(page.getByRole("status")).toContainText("Your profile details were saved.");

  await page.goto("/dashboard/jobs");
  await page.getByLabel("Job title *").fill("E2E Platform Engineer");
  await page.getByLabel("Company *").fill("Example Systems");
  await page.getByLabel("Original job URL *").fill("https://example.test/jobs/e2e-platform-engineer");
  await page.getByRole("button", { name: /save job/i }).click();
  await expect(page.getByRole("status")).toContainText("Job saved to your tracker.");
  await expect(page.getByRole("heading", { name: "E2E Platform Engineer" })).toBeVisible();

  await page.getByLabel("Job title *").fill("Duplicate Platform Engineer");
  await page.getByLabel("Company *").fill("Example Systems");
  await page.getByLabel("Original job URL *").fill("https://example.test/jobs/e2e-platform-engineer#details");
  await page.getByRole("button", { name: /save job/i }).click();
  await expect(page.locator(".profile-alert.error")).toContainText("That job link is already in your tracker.");

  await page.getByLabel("Search", { exact: true }).fill("E2E Platform");
  await page.getByRole("button", { name: "Filter" }).click();
  await expect(page.getByRole("heading", { name: "E2E Platform Engineer" })).toBeVisible();

  const jobCard = page.locator(".tracked-job-card").filter({ hasText: "E2E Platform Engineer" });
  await jobCard.getByLabel("Update status").selectOption("interviewing");
  await jobCard.getByRole("button", { name: "Update" }).click();
  await expect(page.getByRole("status")).toContainText("Application status updated.");
  await expect(jobCard.locator(".tracked-job-status")).toHaveText("Interviewing");
  await page.locator(".jobs-filter-form select[name=\"status\"]").selectOption("interviewing");
  await page.getByRole("button", { name: "Filter" }).click();
  await expect(page.getByRole("heading", { name: "E2E Platform Engineer" })).toBeVisible();

  await jobCard.getByRole("button", { name: "Remove" }).click();
  await expect(page.getByRole("status")).toContainText("Job removed from your tracker.");
  await expect(page.getByRole("heading", { name: "E2E Platform Engineer" })).toHaveCount(0);
});

test("sign out ends the session and protects the dashboard", async ({ page }) => {
  await signIn(page, accounts[0].email);
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/login/);
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/login/);
});

test("one account cannot see another account's tracked jobs", async ({ browser }) => {
  const first = await browser.newPage();
  const second = await browser.newPage();
  const privateTitle = `Private Role ${randomUUID()}`;

  await signIn(first, accounts[0].email);
  await first.goto("/dashboard/jobs");
  await first.getByLabel("Job title *").fill(privateTitle);
  await first.getByLabel("Company *").fill("Private Example Ltd");
  await first.getByLabel("Original job URL *").fill(`https://example.test/jobs/${randomUUID()}`);
  await first.getByRole("button", { name: /save job/i }).click();
  await expect(first.getByRole("heading", { name: privateTitle })).toBeVisible();

  await signIn(second, accounts[1].email);
  await second.goto("/dashboard");
  await expect(second.getByLabel("Display name")).not.toHaveValue("E2E Example User");
  await second.goto("/dashboard/jobs");
  await expect(second.getByRole("heading", { name: privateTitle })).toHaveCount(0);

  await first.close();
  await second.close();
});
