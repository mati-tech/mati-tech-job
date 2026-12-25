"use server";

import { revalidatePath } from "next/cache";

import { getAdminIdentity } from "@/lib/admin/auth";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Admin server actions.
 *
 * SECURITY: every action re-verifies admin status with getAdminIdentity()
 * before touching the service-role client. Authorization is never assumed from
 * the layout or the UI. All writes go through the service role (which bypasses
 * RLS), so this gate is the only guard — it must run first, every time.
 */

async function assertAdmin(): Promise<string> {
  const admin = await getAdminIdentity();
  if (!admin) {
    throw new Error("Not authorized");
  }
  return admin.email;
}

const FAR_FUTURE = "2999-12-31T00:00:00.000Z";

const PROVIDERS = ["greenhouse", "lever", "ashby", "smartrecruiters", "personio"] as const;
type Provider = (typeof PROVIDERS)[number];
const IDENTIFIER_RE = /^[A-Za-z0-9._-]{1,120}$/;
const REGIONS = ["global", "eu", "us", "uk", "dach", "apac"];

// A public evidence/careers URL pattern per provider, from the board identifier.
function evidenceUrl(provider: Provider, id: string): string {
  switch (provider) {
    case "greenhouse":
      return `https://boards.greenhouse.io/${id}`;
    case "lever":
      return `https://jobs.lever.co/${id}`;
    case "ashby":
      return `https://jobs.ashbyhq.com/${id}`;
    case "smartrecruiters":
      return `https://careers.smartrecruiters.com/${id}`;
    case "personio":
      return `https://${id}.jobs.personio.de`;
  }
}

export async function setUserPlan(formData: FormData): Promise<void> {
  await assertAdmin();
  const userId = String(formData.get("userId") ?? "");
  const plan = String(formData.get("plan") ?? "");
  if (!userId || (plan !== "free" && plan !== "pro")) {
    throw new Error("Invalid input");
  }

  const admin = createAdminClient();
  // A manual Pro grant (comp/support) is marked active with a far-future
  // period so the resolver treats it as entitled; Free resets to inactive.
  const row: {
    user_id: string;
    plan: string;
    status: string;
    current_period_end: string | null;
  } =
    plan === "pro"
      ? { user_id: userId, plan, status: "active", current_period_end: FAR_FUTURE }
      : { user_id: userId, plan, status: "inactive", current_period_end: null };

  const { error } = await admin.from("user_subscriptions").upsert(row, { onConflict: "user_id" });
  if (error) {
    throw new Error(`Could not update plan: ${error.message}`);
  }
  revalidatePath("/admin/users");
}

export async function setBoardEnabled(formData: FormData): Promise<void> {
  await assertAdmin();
  const boardId = String(formData.get("boardId") ?? "");
  const enabled = String(formData.get("enabled") ?? "") === "true";
  if (!boardId) {
    throw new Error("Invalid input");
  }

  const admin = createAdminClient();
  const { error } = await admin
    .from("employer_boards")
    .update({ enabled, updated_at: new Date().toISOString() })
    .eq("id", boardId);
  if (error) {
    throw new Error(`Could not update board: ${error.message}`);
  }
  revalidatePath("/admin/boards");
}

export async function setListingPublished(formData: FormData): Promise<void> {
  await assertAdmin();
  const jobId = String(formData.get("jobId") ?? "");
  const isPublished = String(formData.get("isPublished") ?? "") === "true";
  if (!jobId) {
    throw new Error("Invalid input");
  }

  const admin = createAdminClient();
  const { error } = await admin
    .from("discovered_jobs")
    .update({ is_published: isPublished, updated_at: new Date().toISOString() })
    .eq("id", jobId);
  if (error) {
    throw new Error(`Could not update listing: ${error.message}`);
  }
  revalidatePath("/admin/listings");
}

export async function createBoard(formData: FormData): Promise<void> {
  const reviewer = await assertAdmin();
  const provider = String(formData.get("provider") ?? "") as Provider;
  const identifier = String(formData.get("identifier") ?? "").trim();
  const companyName = String(formData.get("companyName") ?? "").trim();
  const region = String(formData.get("region") ?? "global").trim() || "global";

  if (!PROVIDERS.includes(provider)) {
    throw new Error("Unknown provider");
  }
  if (!IDENTIFIER_RE.test(identifier)) {
    throw new Error("Identifier must be the board token (letters, numbers, . _ - only)");
  }
  if (!companyName) {
    throw new Error("Company name is required");
  }
  if (!REGIONS.includes(region)) {
    throw new Error("Unknown region");
  }

  const admin = createAdminClient();

  // Find the approved provider source to attach this board to.
  const { data: source, error: sourceError } = await admin
    .from("job_sources")
    .select("id")
    .eq("provider", provider)
    .maybeSingle();
  if (sourceError || !source) {
    throw new Error(`No '${provider}' source is configured. Add it first.`);
  }

  const url = evidenceUrl(provider, identifier);
  const now = new Date().toISOString();
  const { error } = await admin.from("employer_boards").insert({
    source_id: (source as { id: string }).id,
    identifier,
    company_name: companyName,
    official_careers_url: url,
    evidence_url: url,
    discovery_method: "manual",
    access_review: "approved",
    access_reviewed_at: now,
    reviewer: `admin:${reviewer}`,
    enabled: true,
    region,
    last_verified_at: now,
  });
  if (error) {
    if (error.code === "23505") {
      throw new Error("That board (provider + identifier) already exists.");
    }
    throw new Error(`Could not add board: ${error.message}`);
  }
  revalidatePath("/admin/boards");
}

export async function setSourceEnabled(formData: FormData): Promise<void> {
  await assertAdmin();
  const sourceId = String(formData.get("sourceId") ?? "");
  const enabled = String(formData.get("enabled") ?? "") === "true";
  if (!sourceId) {
    throw new Error("Invalid input");
  }
  const admin = createAdminClient();
  const { error } = await admin
    .from("job_sources")
    .update({ enabled, updated_at: new Date().toISOString() })
    .eq("id", sourceId);
  if (error) {
    throw new Error(`Could not update source: ${error.message}`);
  }
  revalidatePath("/admin/sources");
  revalidatePath("/admin/boards");
}
