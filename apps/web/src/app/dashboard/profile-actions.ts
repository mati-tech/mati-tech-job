"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

async function getUserContext() {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;

  if (error || typeof userId !== "string" || !userId) {
    redirect("/login");
  }

  return { supabase, userId };
}

function field(formData: FormData, name: string) {
  const value = formData.get(name);
  return typeof value === "string" ? value.trim() : "";
}

function listField(formData: FormData, name: string) {
  return field(formData, name)
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean)
    .slice(0, 40);
}

export async function saveProfile(formData: FormData) {
  const { supabase, userId } = await getUserContext();
  const countryCode = field(formData, "country_code").toUpperCase();

  if (countryCode && !/^[A-Z]{2}$/.test(countryCode)) {
    redirect("/dashboard?error=country");
  }

  const { error } = await supabase.from("user_profiles").upsert(
    {
      id: userId,
      display_name: field(formData, "display_name") || null,
      headline: field(formData, "headline") || null,
      summary: field(formData, "summary") || null,
      country_code: countryCode || null,
      timezone: field(formData, "timezone") || null,
    },
    { onConflict: "id" },
  );

  if (error) redirect("/dashboard?error=profile");
  revalidatePath("/dashboard");
  redirect("/dashboard?saved=profile");
}

export async function savePreferences(formData: FormData) {
  const { supabase, userId } = await getUserContext();
  const workModes = formData.getAll("work_modes").filter(
    (value): value is string =>
      typeof value === "string" && ["remote", "hybrid", "onsite"].includes(value),
  );

  const { error } = await supabase.from("user_preferences").upsert(
    {
      user_id: userId,
      target_roles: listField(formData, "target_roles"),
      preferred_countries: listField(formData, "preferred_countries"),
      work_modes: workModes,
      seniority_levels: listField(formData, "seniority_levels"),
      employment_types: listField(formData, "employment_types"),
      preferred_languages: listField(formData, "preferred_languages"),
    },
    { onConflict: "user_id" },
  );

  if (error) redirect("/dashboard?error=preferences");
  revalidatePath("/dashboard");
  redirect("/dashboard?saved=preferences");
}

export async function addProfileFact(formData: FormData) {
  const { supabase, userId } = await getUserContext();
  const factKey = field(formData, "fact_key");
  const rawValue = field(formData, "fact_value");

  if (!factKey || factKey.length > 100 || !rawValue || rawValue.length > 4000) {
    redirect("/dashboard?error=fact");
  }

  let factValue: unknown;
  try {
    factValue = JSON.parse(rawValue);
  } catch {
    factValue = rawValue;
  }

  const { error } = await supabase.from("profile_facts").insert({
    user_id: userId,
    fact_key: factKey,
    fact_value: factValue,
    evidence_source: field(formData, "evidence_source") || null,
  });

  if (error) redirect("/dashboard?error=fact");
  revalidatePath("/dashboard");
  redirect("/dashboard?saved=fact");
}

export async function deleteProfileFact(formData: FormData) {
  const { supabase, userId } = await getUserContext();
  const factId = field(formData, "fact_id");

  if (!factId) redirect("/dashboard?error=fact");

  const { error } = await supabase
    .from("profile_facts")
    .delete()
    .eq("id", factId)
    .eq("user_id", userId);

  if (error) redirect("/dashboard?error=fact");
  revalidatePath("/dashboard");
  redirect("/dashboard?saved=deleted");
}
