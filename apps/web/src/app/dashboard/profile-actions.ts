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
    .filter(Boolean);
}

export async function saveProfile(formData: FormData) {
  const { supabase, userId } = await getUserContext();
  const countryCode = field(formData, "country_code").toUpperCase();

  if (countryCode && !/^[A-Z]{2}$/.test(countryCode)) {
    redirect("/dashboard?error=country");
  }

  const displayName = field(formData, "display_name");
  const headline = field(formData, "headline");
  const summary = field(formData, "summary");
  const timezone = field(formData, "timezone");

  if (
    displayName.length > 120 ||
    headline.length > 180 ||
    summary.length > 4000 ||
    timezone.length > 80
  ) {
    redirect("/dashboard?error=profile");
  }

  // The signup trigger creates the profile row. Update only editable
  // columns: the RLS grant intentionally does not permit updating the id.
  const { error } = await supabase
    .from("user_profiles")
    .update({
      display_name: displayName || null,
      headline: headline || null,
      summary: summary || null,
      country_code: countryCode || null,
      timezone: timezone || null,
    })
    .eq("id", userId);

  if (error) redirect("/dashboard?error=profile");
  revalidatePath("/dashboard");
  redirect("/dashboard?saved=profile");
}

export async function savePreferences(formData: FormData) {
  const { supabase, userId } = await getUserContext();
  const targetRoles = listField(formData, "target_roles");
  const preferredCountries = listField(formData, "preferred_countries");
  const seniorityLevels = listField(formData, "seniority_levels");
  const employmentTypes = listField(formData, "employment_types");
  const preferredLanguages = listField(formData, "preferred_languages");
  const lists = [
    targetRoles,
    preferredCountries,
    seniorityLevels,
    employmentTypes,
    preferredLanguages,
  ];
  const workModes = formData.getAll("work_modes").filter(
    (value): value is string =>
      typeof value === "string" && ["remote", "hybrid", "onsite"].includes(value),
  );

  if (lists.some((items) => items.length > 40 || items.some((item) => item.length > 100))) {
    redirect("/dashboard?error=preferences");
  }

  const preferences = {
    target_roles: targetRoles,
    preferred_countries: preferredCountries,
    work_modes: workModes,
    seniority_levels: seniorityLevels,
    employment_types: employmentTypes,
    preferred_languages: preferredLanguages,
  };

  // user_id is intentionally immutable after insert. Avoid upsert because
  // PostgREST's conflict-update path can attempt to update that protected
  // column even though the user owns the row.
  const { data: existing, error: lookupError } = await supabase
    .from("user_preferences")
    .select("user_id")
    .eq("user_id", userId)
    .maybeSingle();

  if (lookupError) redirect("/dashboard?error=preferences");

  const { error } = existing
    ? await supabase
        .from("user_preferences")
        .update(preferences)
        .eq("user_id", userId)
    : await supabase
        .from("user_preferences")
        .insert({ user_id: userId, ...preferences });

  if (error) redirect("/dashboard?error=preferences");
  revalidatePath("/dashboard");
  redirect("/dashboard?saved=preferences");
}

export async function addProfileFact(formData: FormData) {
  const { supabase, userId } = await getUserContext();
  const factKey = field(formData, "fact_key");
  const rawValue = field(formData, "fact_value");

  const evidenceSource = field(formData, "evidence_source");
  if (
    !factKey ||
    factKey.length > 100 ||
    !rawValue ||
    rawValue.length > 4000 ||
    evidenceSource.length > 500
  ) {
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
    evidence_source: evidenceSource || null,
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
