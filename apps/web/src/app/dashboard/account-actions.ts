"use server";

import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { redirect } from "next/navigation";

import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

const BUCKET = "cv-documents";
const PAGE_SIZE = 100;
const DELETE_CONFIRMATION = "DELETE MY ACCOUNT";

function field(formData: FormData, name: string) {
  const value = formData.get(name);
  return typeof value === "string" ? value.trim() : "";
}

async function collectObjectPaths(
  admin: ReturnType<typeof createAdminClient>,
  path: string,
  depth = 0,
): Promise<string[]> {
  if (depth > 3) {
    throw new Error("Unexpectedly deep Storage folder structure.");
  }

  const paths: string[] = [];
  let offset = 0;

  while (true) {
    const { data, error } = await admin.storage.from(BUCKET).list(path, {
      limit: PAGE_SIZE,
      offset,
      sortBy: { column: "name", order: "asc" },
    });

    if (error) throw new Error("Could not enumerate private CV files.");

    const entries = data ?? [];
    for (const entry of entries) {
      if (!entry.name || entry.name === "." || entry.name === ".." || entry.name.includes("/")) {
        throw new Error("Storage returned an invalid object name.");
      }

      const entryPath = path ? `${path}/${entry.name}` : entry.name;
      if (entry.id === null) {
        paths.push(...(await collectObjectPaths(admin, entryPath, depth + 1)));
      } else {
        paths.push(entryPath);
      }
    }

    if (entries.length < PAGE_SIZE) break;
    offset += PAGE_SIZE;
  }

  return paths;
}

async function removeAndVerifyCvFiles(
  admin: ReturnType<typeof createAdminClient>,
  userId: string,
) {
  const objectPaths = await collectObjectPaths(admin, userId);

  for (let index = 0; index < objectPaths.length; index += 100) {
    const batch = objectPaths.slice(index, index + 100);
    const { error } = await admin.storage.from(BUCKET).remove(batch);
    if (error) throw new Error("Could not remove all private CV files.");
  }

  const remaining = await collectObjectPaths(admin, userId);
  if (remaining.length > 0) {
    throw new Error("Private CV file cleanup could not be verified.");
  }
}

export async function deleteAccount(formData: FormData) {
  const supabase = await createClient();
  const { data: claimsData, error: claimsError } = await supabase.auth.getClaims();
  const userId = claimsData?.claims?.sub;

  if (claimsError || typeof userId !== "string" || !userId) {
    redirect("/login");
  }

  if (field(formData, "confirmation") !== DELETE_CONFIRMATION) {
    redirect("/dashboard?accountError=confirmation");
  }

  const passwordValue = formData.get("password");
  const password = typeof passwordValue === "string" ? passwordValue : "";
  if (password.length < 10 || password.length > 128) {
    redirect("/dashboard?accountError=reauth");
  }

  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError || !userData.user?.email || userData.user.id !== userId) {
    redirect("/dashboard?accountError=reauth");
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !publishableKey) {
    redirect("/dashboard?accountError=configuration");
  }

  const reauthClient = createSupabaseClient(url, publishableKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
      detectSessionInUrl: false,
    },
  });
  const { data: reauthData, error: reauthError } =
    await reauthClient.auth.signInWithPassword({
      email: userData.user.email,
      password,
    });

  if (reauthError || reauthData.user?.id !== userId) {
    redirect("/dashboard?accountError=reauth");
  }

  let admin: ReturnType<typeof createAdminClient>;
  try {
    admin = createAdminClient();
  } catch {
    redirect("/dashboard?accountError=configuration");
  }

  try {
    await removeAndVerifyCvFiles(admin, userId);
  } catch {
    // Fail closed: never delete the Auth user if private-file cleanup failed.
    redirect("/dashboard?accountError=cleanup");
  }

  // Revoke refresh tokens across devices and clear the current server session.
  // Supabase access JWTs remain valid until their normal expiry.
  const { error: signOutError } = await supabase.auth.signOut({ scope: "global" });
  if (signOutError) {
    redirect("/login?error=account-delete");
  }

  const { error: deleteError } = await admin.auth.admin.deleteUser(userId);
  if (deleteError) {
    // The user can sign in again and retry; CV objects have already been removed.
    redirect("/login?error=account-delete");
  }

  redirect("/login?message=account-deleted");
}
