"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

async function getUserContext() {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (error || typeof userId !== "string" || !userId) redirect("/login");
  return { supabase, userId };
}

export async function saveDiscoveredJob(formData: FormData) {
  const { supabase, userId } = await getUserContext();
  const rawId = formData.get("job_id");
  const id = typeof rawId === "string" ? rawId.trim() : "";
  if (!id || id.length > 64) redirect("/dashboard/discover?error=invalid");

  // RLS limits this lookup to listings that are published, active,
  // unexpired and explicitly approved for redistribution.
  const { data: listing, error: lookupError } = await supabase
    .from("discovered_jobs")
    .select("id, title, company_name, location, workplace_type, canonical_url")
    .eq("id", id)
    .maybeSingle();

  if (lookupError || !listing) redirect("/dashboard/discover?error=unavailable");

  let url: URL;
  try {
    url = new URL(listing.canonical_url);
  } catch {
    redirect("/dashboard/discover?error=invalid");
  }
  if (url.protocol !== "https:" || url.username || url.password) {
    redirect("/dashboard/discover?error=invalid");
  }

  const workMode =
    listing.workplace_type === "remote" ||
    listing.workplace_type === "hybrid" ||
    listing.workplace_type === "onsite"
      ? listing.workplace_type
      : null;

  const { error } = await supabase.from("tracked_jobs").insert({
    user_id: userId,
    discovered_job_id: listing.id,
    title: listing.title,
    company: listing.company_name,
    original_url: url.toString(),
    location: listing.location,
    work_mode: workMode,
    status: "saved",
  });

  if (error?.code === "23505") redirect("/dashboard/discover?error=duplicate");
  if (error) redirect("/dashboard/discover?error=save");
  revalidatePath("/dashboard/jobs");
  revalidatePath("/dashboard/discover");
  redirect("/dashboard/discover?saved=added");
}
