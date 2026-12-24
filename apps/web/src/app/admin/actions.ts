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

async function assertAdmin(): Promise<void> {
  const admin = await getAdminIdentity();
  if (!admin) {
    throw new Error("Not authorized");
  }
}

const FAR_FUTURE = "2999-12-31T00:00:00.000Z";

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
