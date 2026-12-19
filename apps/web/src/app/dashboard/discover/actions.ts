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

function field(formData: FormData, name: string) {
  const value = formData.get(name);
  return typeof value === "string" ? value.trim() : "";
}

export async function saveDiscoveredJob(formData: FormData) {
  const { supabase, userId } = await getUserContext();
  const jobId = field(formData, "job_id");
  if (!jobId) redirect("/dashboard/discover?error=invalid");

  const { data: job, error: loadError } = await supabase
    .from("discovered_jobs")
    .select("title, company, original_url, location, work_mode")
    .eq("id", jobId)
    .eq("status", "active")
    .maybeSingle();

  if (loadError || !job) redirect("/dashboard/discover?error=unavailable");

  const { error } = await supabase.from("tracked_jobs").insert({
    user_id: userId,
    title: job.title,
    company: job.company,
    original_url: job.original_url,
    location: job.location,
    work_mode: job.work_mode,
    status: "saved",
  });

  if (error?.code === "23505") redirect("/dashboard/discover?error=duplicate");
  if (error) redirect("/dashboard/discover?error=save");
  revalidatePath("/dashboard/jobs");
  revalidatePath("/dashboard/discover");
  redirect("/dashboard/discover?saved=added");
}
