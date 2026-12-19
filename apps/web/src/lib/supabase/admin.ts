import { createClient as createSupabaseClient } from "@supabase/supabase-js";

// Server-only module: import only from authenticated Server Actions or route handlers.
// Keep the service-role key out of client components and NEXT_PUBLIC_* variables.
if (typeof window !== "undefined") {
  throw new Error("The Supabase admin client is server-only.");
}

export function createAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceRoleKey) {
    throw new Error(
      "Private CV storage is not configured. Set the server-only SUPABASE_SERVICE_ROLE_KEY.",
    );
  }

  return createSupabaseClient(url, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
      detectSessionInUrl: false,
    },
  });
}
