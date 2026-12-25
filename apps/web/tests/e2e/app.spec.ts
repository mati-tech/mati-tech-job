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
    // Auth-user deletion does not remove Storage objects; clean test CVs first.
    const { data: documents } = await admin
      .from("cv_documents")
      .select("storage_path")
      .eq("user_id", account.id);
    if (documents?.length) {
      await admin.storage.from("cv-documents").remove(
        documents.map((document) => document.storage_path),
      );
    }
    await admin.auth.admin.deleteUser(account.id);
  }
});

test("web responses include baseline browser security headers", async ({ page }) => {
  const response = await page.goto("/");
  expect(response).not.toBeNull();
  const headers = response!.headers();
  expect(headers["x-content-type-options"]).toBe("nosniff");
  expect(headers["x-frame-options"]).toBe("DENY");
  expect(headers["referrer-policy"]).toBe("strict-origin-when-cross-origin");
  expect(headers["permissions-policy"]).toBe("camera=(), microphone=(), geolocation=()");
  expect(headers["strict-transport-security"]).toBe("max-age=63072000; includeSubDomains");
  expect(headers["x-powered-by"]).toBeUndefined();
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
  const completeness = page.getByRole("progressbar", { name: "Profile completeness" });
  await expect(completeness).toHaveAttribute("aria-valuenow", "0");
  await page.getByLabel("Display name").fill("E2E Example User");
  await page.getByLabel("Professional headline").fill("Platform Engineer");
  await page.getByLabel("Professional summary").fill("E2E test summary with verified example experience.");
  await page.route("**/dashboard*", async (route) => {
    if (route.request().method() === "POST") {
      await new Promise((resolve) => setTimeout(resolve, 700));
    }
    await route.continue();
  });
  const saveProfileButton = page.getByRole("button", { name: "Save profile" });
  await saveProfileButton.click();
  // While the slowed save runs, the button shows its pending label and is
  // disabled. Locate it by the pending name, since its accessible name changes.
  const savingProfileButton = page.getByRole("button", { name: "Saving profile…" });
  await expect(savingProfileButton).toBeVisible();
  await expect(savingProfileButton).toBeDisabled();
  await expect(page.getByRole("status")).toContainText("Your profile details were saved.");
  await page.unroute("**/dashboard*");
  await expect(completeness).toHaveAttribute("aria-valuenow", "2");
  await expect(page.getByRole("link", { name: "Choose target roles" })).toBeVisible();

  // Preferences open in a read-only summary; open the editor, add a role
  // chip (type then Enter), and save.
  await page.getByRole("button", { name: /preferences$/ }).click();
  const targetRolesInput = page.getByLabel("Target roles");
  await targetRolesInput.fill("Backend Engineer");
  await targetRolesInput.press("Enter");
  await page.getByRole("button", { name: "Save preferences" }).click();
  await expect(page).toHaveURL(/saved=preferences/);
  await expect(page.getByRole("heading", { name: "Skills you want to build" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Backend Engineer" })).toBeVisible();
  await page.getByRole("button", { name: "Add skill goal: API design" }).click();
  await expect(page).toHaveURL(/saved=fact/);
  await expect(page.getByText("API design", { exact: true }).first()).toBeVisible();
  await expect(page.getByText("On your learning plan").first()).toBeVisible();

  await expect(page.getByRole("link", { name: "Export data" })).toBeVisible();
  const exportResponse = await page.request.get("/api/account/export");
  expect(exportResponse.status()).toBe(200);
  expect(exportResponse.headers()["content-type"]).toContain("application/json");
  expect(exportResponse.headers()["content-disposition"]).toContain("mati-tech-account-export-");
  const exported = await exportResponse.json() as {
    account: { email: string };
    profile: { display_name: string };
    cvDocuments: unknown[];
  };
  expect(exported.account.email).toBe(accounts[0].email);
  expect(exported.profile.display_name).toBe("E2E Example User");
  expect(Array.isArray(exported.cvDocuments)).toBeTruthy();

  await page.goto("/dashboard/jobs");
  await page.getByLabel("Job title *").fill("E2E Platform Engineer");
  await page.getByLabel("Company *").fill("Example Systems");
  await page.getByLabel("Original job URL *").fill("https://example.test/jobs/e2e-platform-engineer");
  await page.getByLabel("Paste vacancy text (optional)").fill(
    "For application questions, contact Hiring.Team@example.test."
  );
  await page.getByRole("radio", { name: /Hiring.Team@example.test/ }).check();
  await page.getByRole("button", { name: /save job/i }).click();
  await expect(page.getByRole("status")).toContainText("Job saved to your tracker.");
  await expect(page.getByRole("heading", { name: "E2E Platform Engineer" })).toBeVisible();

  const prepNotes = page.getByRole("textbox", { name: "Application preparation notes for E2E Platform Engineer at Example Systems" });
  await prepNotes.fill("Evidence: shipped a reliable API. Interview question: how is on-call handled?");
  await page.getByRole("button", { name: "Save preparation notes" }).click();
  await expect(page.getByRole("status")).toContainText("Your application preparation notes were saved.");
  await expect(page.getByRole("textbox", { name: "Application preparation notes for E2E Platform Engineer at Example Systems" })).toHaveValue(
    /Evidence: shipped a reliable API\. Interview question: how is on-call handled\?\n\nContact from pasted vacancy: Hiring\.Team@example\.test\nSource: For application questions, contact Hiring\.Team@example\.test\./
  );

  const nextAction = page.getByRole("textbox", { name: "Next action for E2E Platform Engineer at Example Systems" });
  const followUpDate = page.getByLabel("Follow-up date for E2E Platform Engineer at Example Systems");
  await nextAction.fill("Send a follow-up email to the hiring team");
  const followUpDay = new Date();
  followUpDay.setUTCDate(followUpDay.getUTCDate() + 3);
  const followUpDateValue = followUpDay.toISOString().slice(0, 10);
  await followUpDate.fill(followUpDateValue);
  await page.getByRole("button", { name: "Save follow-up plan" }).click();
  await expect(page.getByRole("status")).toContainText("Your next action and follow-up date were saved.");
  await expect(page.getByRole("textbox", { name: "Next action for E2E Platform Engineer at Example Systems" })).toHaveValue("Send a follow-up email to the hiring team");
  await expect(page.getByLabel("Follow-up date for E2E Platform Engineer at Example Systems")).toHaveValue(followUpDateValue);
  const dueSoonPanel = page.getByRole("region", { name: "Due in the next 7 days" });
  await expect(dueSoonPanel.getByRole("link", { name: "E2E Platform Engineer — Example Systems" })).toBeVisible();
  await expect(page.getByRole("region", { name: "Application overview" })).toContainText("Due in the next 7 days");

  // T-42: the contact selected while adding the job is stored as a structured
  // record, shown on the card, and can be confirmed. A second contact can be
  // added from the per-job paste-and-review form, and contacts can be removed.
  const contactsRegion = page.getByRole("region", { name: "Contacts for E2E Platform Engineer at Example Systems" });
  await expect(contactsRegion.getByRole("link", { name: "Hiring.Team@example.test" })).toBeVisible();
  await expect(contactsRegion.getByText("Selected", { exact: true })).toBeVisible();
  await contactsRegion.getByRole("button", { name: "Mark confirmed" }).click();
  await expect(page.getByRole("status")).toContainText("Contact marked as confirmed.");
  const contactsRegionAfter = page.getByRole("region", { name: "Contacts for E2E Platform Engineer at Example Systems" });
  await expect(contactsRegionAfter.getByText("Confirmed", { exact: true })).toBeVisible();

  // Add a second contact from the job's own paste-and-review form.
  await contactsRegionAfter.getByText("Add a contact from vacancy text").click();
  await contactsRegionAfter.getByLabel("Paste vacancy text (optional)").fill(
    "Recruiting lead: recruiting@example.test handles scheduling.",
  );
  await contactsRegionAfter.getByRole("radio", { name: /recruiting@example.test/ }).check();
  await contactsRegionAfter.getByRole("button", { name: "Save contact" }).click();
  await expect(page.getByRole("status")).toContainText("Contact saved to this job.");
  const contactsRegion2 = page.getByRole("region", { name: "Contacts for E2E Platform Engineer at Example Systems" });
  await expect(contactsRegion2.getByRole("link", { name: "recruiting@example.test" })).toBeVisible();

  // Contacts persist across reload.
  await page.reload();
  const contactsRegion3 = page.getByRole("region", { name: "Contacts for E2E Platform Engineer at Example Systems" });
  await expect(contactsRegion3.getByRole("link", { name: "Hiring.Team@example.test" })).toBeVisible();
  await expect(contactsRegion3.getByRole("link", { name: "recruiting@example.test" })).toBeVisible();

  // Remove the second contact.
  const recruitingItem = contactsRegion3.locator(".job-contact-item").filter({ hasText: "recruiting@example.test" });
  await recruitingItem.getByRole("button", { name: "Remove contact" }).click();
  await expect(page.getByRole("status")).toContainText("Contact removed.");
  await expect(
    page.getByRole("region", { name: "Contacts for E2E Platform Engineer at Example Systems" })
      .getByRole("link", { name: "recruiting@example.test" }),
  ).toHaveCount(0);

  await page.getByLabel("Job title *").fill("Duplicate Platform Engineer");
  await page.getByLabel("Company *").fill("Example Systems");
  await page.getByLabel("Original job URL *").fill("https://example.test/jobs/e2e-platform-engineer?utm_source=careers&gh_src=tracking#details");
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

  await jobCard.getByRole("button", { name: "Remove", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("Job removed from your tracker.");
  await expect(page.getByRole("heading", { name: "E2E Platform Engineer" })).toHaveCount(0);
});

test("an expired session with an unusable refresh token is rejected", async ({ page }) => {
  await signIn(page, accounts[0].email);

  const authCookie = (await page.context().cookies()).find((cookie) =>
    /^sb-.+-auth-token$/.test(cookie.name),
  );
  expect(authCookie, "Supabase auth cookie should exist after sign-in").toBeTruthy();

  const expiredSession = {
    access_token: "expired-access-token",
    refresh_token: "invalid-refresh-token",
    token_type: "bearer",
    expires_in: 3600,
    expires_at: 1,
  };
  await page.context().addCookies([{
    ...authCookie!,
    value: `base64-${Buffer.from(JSON.stringify(expiredSession)).toString("base64url")}`,
  }]);

  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/login(?:\?|$)/);
  await expect(page.getByRole("heading", { name: /sign in|welcome back/i })).toBeVisible();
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


test("CV upload rejects oversized files and mismatched file signatures", async ({ page }) => {
  await signIn(page, accounts[0].email);
  await page.goto("/dashboard/cv");

  await page.getByLabel("CV file").setInputFiles({
    name: "E2E-Fake-CV.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.from("not a PDF document"),
  });
  await page.getByRole("button", { name: "Upload CV" }).click();
  await expect(page).toHaveURL(/error=file/);
  await expect(page.locator('p.profile-alert[role="alert"]')).toContainText("Choose a valid PDF, DOC or DOCX file");
  await expect(page.locator(".cv-document-row")).toHaveCount(0);

  const oversizedPdf = Buffer.concat([
    Buffer.from("%PDF-1.4\n"),
    Buffer.alloc(5 * 1024 * 1024),
  ]);
  await page.getByLabel("CV file").setInputFiles({
    name: "E2E-Oversized-CV.pdf",
    mimeType: "application/pdf",
    buffer: oversizedPdf,
  });
  await page.getByRole("button", { name: "Upload CV" }).click();
  await expect(page).toHaveURL(/error=file/);
  await expect(page.locator('p.profile-alert[role="alert"]')).toContainText("Choose a valid PDF, DOC or DOCX file");
  await expect(page.locator(".cv-document-row")).toHaveCount(0);
});

test("CV library uploads, downloads, deletes and isolates private documents", async ({ browser }) => {
  const owner = await browser.newPage();
  const other = await browser.newPage();
  const fileName = "E2E-Private-CV.pdf";
  const pdfBytes = Buffer.from("%PDF-1.4\n% E2E-only test document\n%%EOF\n");

  await signIn(owner, accounts[0].email);
  await owner.goto("/dashboard/cv");
  await owner.getByLabel("CV file").setInputFiles({
    name: fileName,
    mimeType: "application/pdf",
    buffer: pdfBytes,
  });
  await owner.getByRole("button", { name: "Upload CV" }).click();
  await expect(owner).toHaveURL(/\/dashboard\/cv\?saved=upload/);
  await expect(owner.getByRole("status")).toContainText("Your CV was uploaded to private storage.");
  const documentRow = owner.locator(".cv-document-row").filter({ hasText: fileName });
  await expect(documentRow).toBeVisible();

  const downloadHref = await documentRow.getByRole("link", { name: "Download" }).getAttribute("href");
  expect(downloadHref).toMatch(/^\/api\/cv\/[0-9a-f-]+\/download$/i);
  const deniedForOtherUser = await (async () => {
    await signIn(other, accounts[1].email);
    await other.goto("/dashboard/cv");
    await expect(other.getByText("No CVs uploaded yet")).toBeVisible();
    const response = await other.request.get(new URL(downloadHref!, other.url()).toString(), {
      maxRedirects: 0,
    });
    return response.status();
  })();
  expect(deniedForOtherUser).toBe(404);

  const downloadResponse = await owner.request.get(new URL(downloadHref!, owner.url()).toString(), {
    maxRedirects: 0,
  });
  expect(downloadResponse.status()).toBe(302);
  const signedUrl = downloadResponse.headers().location;
  expect(signedUrl).toBeTruthy();
  const downloadedFile = await owner.request.get(signedUrl!);
  expect(downloadedFile.ok()).toBeTruthy();
  expect(Buffer.from(await downloadedFile.body()).subarray(0, 5).toString()).toBe("%PDF-");

  await owner.goto("/dashboard/cv");
  await documentRow.getByRole("button", { name: `Delete ${fileName}` }).click();
  await expect(owner).toHaveURL(/\/dashboard\/cv\?saved=delete/);
  await expect(owner.getByRole("status")).toContainText("The CV file and its metadata were deleted.");
  await expect(owner.locator(".cv-document-row")).toHaveCount(0);

  await owner.close();
  await other.close();
});


test("account deletion reauthenticates and removes private CV files before deleting the user", async ({ page }) => {
  const account = accounts[1];
  const fileName = "E2E-Account-Deletion.pdf";
  const pdfBytes = Buffer.from([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34, 0x0a, 0x25, 0x20, 0x45, 0x32, 0x45, 0x0a, 0x25, 0x25, 0x45, 0x4f, 0x46, 0x0a]);

  await signIn(page, account.email);
  await page.goto("/dashboard/cv");
  await page.getByLabel("CV file").setInputFiles({
    name: fileName,
    mimeType: "application/pdf",
    buffer: pdfBytes,
  });
  await page.getByRole("button", { name: "Upload CV" }).click();
  await expect(page).toHaveURL(/saved=upload/);

  const { data: storedBefore } = await admin.storage.from("cv-documents").list(account.id, {
    limit: 100,
    offset: 0,
  });
  expect(storedBefore?.some((entry) => entry.id === null)).toBeTruthy();

  await page.goto("/dashboard");
  await page.getByLabel("Current password").fill(`${password}-wrong`);
  await page.getByLabel("Type DELETE MY ACCOUNT to confirm").fill("DELETE MY ACCOUNT");
  await page.getByRole("button", { name: "Permanently delete account" }).click();
  await expect(page).toHaveURL(/accountError=reauth/);
  await expect(page.locator(".profile-alert.error[role=\"alert\"]")).toContainText("Your account is unchanged.");

  const nestedOrphanPath = `${account.id}/unexpected/level-one/level-two/level-three/orphan.pdf`;
  const { error: orphanUploadError } = await admin.storage.from("cv-documents").upload(
    nestedOrphanPath,
    pdfBytes,
    { contentType: "application/pdf", upsert: false },
  );
  expect(orphanUploadError).toBeNull();

  await page.getByLabel("Current password").fill(password);
  await page.getByLabel("Type DELETE MY ACCOUNT to confirm").fill("DELETE MY ACCOUNT");
  await page.getByRole("button", { name: "Permanently delete account" }).click();
  await expect(page).toHaveURL(/accountError=cleanup/);
  await expect(page.locator(".profile-alert.error[role=\"alert\"]")).toContainText("Your account was not deleted");
  const accountAfterCleanupFailure = await admin.auth.admin.getUserById(account.id);
  expect(accountAfterCleanupFailure.data.user?.id).toBe(account.id);

  const { error: orphanRemoveError } = await admin.storage.from("cv-documents").remove([nestedOrphanPath]);
  expect(orphanRemoveError).toBeNull();

  await page.getByLabel("Current password").fill(password);
  await page.getByLabel("Type DELETE MY ACCOUNT to confirm").fill("DELETE MY ACCOUNT");
  await page.getByRole("button", { name: "Permanently delete account" }).click();
  await expect(page).toHaveURL(/account-deleted/);
  await expect(page.getByRole("status")).toContainText("Your account and private CV files have been deleted.");

  const { data: storedAfter } = await admin.storage.from("cv-documents").list(account.id, {
    limit: 100,
    offset: 0,
  });
  expect(storedAfter ?? []).toHaveLength(0);
  const deletedAccount = await admin.auth.admin.getUserById(account.id);
  expect(deletedAccount.error).toBeTruthy();
});


test("Discover renders untrusted descriptions as text and fits mobile and tablet viewports", async ({ page }) => {
  const sourceProvider = `e2e-security-${randomUUID()}`;
  const externalJobId = `xss-${randomUUID()}`;
  const repostExternalJobId = `repost-${randomUUID()}`;
  const maliciousDescription = '<img src=x onerror="alert(1)"><script>alert("xss")</script>Platform Engineer TypeScript';

  const { data: source, error: sourceError } = await admin
    .from("job_sources")
    .insert({ provider: sourceProvider })
    .select("id")
    .single();
  expect(sourceError).toBeNull();
  expect(source?.id).toBeTruthy();

  let jobId: string | undefined;
  let repostJobId: string | undefined;
  let skillFactId: string | undefined;
  try {
    const { data: skillFact, error: skillFactError } = await admin
      .from("profile_facts")
      .insert({
        user_id: accounts[0].id,
        fact_key: "skill",
        fact_value: "TypeScript, Kubernetes",
      })
      .select("id")
      .single();
    expect(skillFactError).toBeNull();
    expect(skillFact?.id).toBeTruthy();
    skillFactId = skillFact!.id;

    const { data: job, error: jobError } = await admin
      .from("discovered_jobs")
      .insert({
        source_id: source!.id,
        external_job_id: externalJobId,
        title: "E2E Security Engineer",
        company_name: "Example Security Systems",
        location: "Remote",
        workplace_type: "remote",
        description: maliciousDescription,
        canonical_url: `https://example.test/jobs/${externalJobId}`,
        listing_status: "active",
        redistribution_allowed: true,
        is_published: true,
      })
      .select("id")
      .single();
    expect(jobError).toBeNull();
    expect(job?.id).toBeTruthy();
    jobId = job!.id;

    const { data: repostJob, error: repostError } = await admin
      .from("discovered_jobs")
      .insert({
        source_id: source!.id,
        external_job_id: repostExternalJobId,
        title: "E2E Security Engineer",
        company_name: "Example Security Systems",
        location: "Remote",
        workplace_type: "remote",
        remote_eligibility: "restricted",
        eligible_countries: ["DE", "NL"],
        excluded_countries: ["US"],
        eligibility_evidence_url: "https://example.test/eligibility",
        eligibility_checked_at: new Date().toISOString(),
        description: "A second listing with the same company, title and location.",
        canonical_url: `https://example.test/jobs/reposted/${repostExternalJobId}`,
        listing_status: "active",
        redistribution_allowed: true,
        is_published: true,
      })
      .select("id")
      .single();
    expect(repostError).toBeNull();
    expect(repostJob?.id).toBeTruthy();
    repostJobId = repostJob!.id;

    await page.setViewportSize({ width: 360, height: 800 });
    await signIn(page, accounts[0].email);
    await page.goto("/dashboard/discover");

    const repostCards = page.locator(".tracked-job-card").filter({ hasText: "E2E Security Engineer" });
    await expect(repostCards).toHaveCount(2);
    await expect(repostCards.locator(".tracked-job-repost")).toHaveCount(2);
    const card = repostCards.filter({ hasText: 'alert("xss")' });

    // Check the Discover filter and listing actions in their natural keyboard order.
    const searchField = page.getByRole("textbox", { name: "Search roles" });
    const sortField = page.getByRole("combobox", { name: "Sort by" });
    const careerPathField = page.getByRole("combobox", { name: "Career path" });
    const workModeField = page.getByRole("combobox", { name: "Work mode" });
    const filterButton = page.getByRole("button", { name: "Filter" });
    await searchField.focus();
    await expect(searchField).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(sortField).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(careerPathField).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(workModeField).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(filterButton).toBeFocused();

    const employerLink = card.getByRole("link", { name: "Open employer listing" });
    const saveButton = card.getByRole("button", { name: "Save to tracker" });
    await employerLink.focus();
    await expect(employerLink).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(saveButton).toBeFocused();
    await page.keyboard.press("Shift+Tab");
    await expect(employerLink).toBeFocused();
    await expect(card).toBeVisible();
    const description = card.locator(".tracked-job-notes");
    await expect(description).toContainText('alert("xss") Platform Engineer');
    await expect(description.locator("script, img")).toHaveCount(0);
    await expect(card).toContainText("Skills you listed mentioned in this listing:");
    await expect(card).toContainText("TypeScript");
    await expect(card).not.toContainText("Kubernetes");
    await expect(card).toContainText("no mention is not a skills-gap assessment");
    await expect(card).toContainText("Remote country eligibility: Unknown — remote does not mean worldwide");

    const restrictedCard = repostCards.filter({ hasText: "A second listing with the same company" });
    await expect(restrictedCard).toContainText("Restricted to: DE, NL");
    await expect(restrictedCard).toContainText("Excludes: US");
    await expect(restrictedCard.getByRole("link", { name: "Eligibility evidence" })).toHaveAttribute(
      "href",
      "https://example.test/eligibility",
    );

    // The native disclosure must be operable without a pointer.
    const explanation = card.locator("details");
    const explanationSummary = explanation.locator("summary");
    await explanationSummary.focus();
    await expect(explanationSummary).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(explanation).toHaveAttribute("open", "");
    await page.keyboard.press("Space");
    await expect(explanation).not.toHaveAttribute("open", "");
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBeTruthy();

    await page.setViewportSize({ width: 768, height: 900 });
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBeTruthy();

    await page.goto("/dashboard");
    await page.setViewportSize({ width: 360, height: 800 });
    await expect(page.getByRole("heading", { name: /build your career profile/i })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBeTruthy();
  } finally {
    if (repostJobId) {
      const { error } = await admin.from("discovered_jobs").delete().eq("id", repostJobId);
      expect(error).toBeNull();
    }
    if (skillFactId) {
      const { error } = await admin.from("profile_facts").delete().eq("id", skillFactId);
      expect(error).toBeNull();
    }
    if (jobId) {
      const { error } = await admin.from("discovered_jobs").delete().eq("id", jobId);
      expect(error).toBeNull();
    }
    const { error } = await admin.from("job_sources").delete().eq("id", source!.id);
    expect(error).toBeNull();
  }
});
