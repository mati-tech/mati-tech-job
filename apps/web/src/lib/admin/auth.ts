import "server-only";

import { createClient } from "@/lib/supabase/server";

import { isAdminEmail } from "./allowlist.ts";

/**
 * Server-only admin gate.
 *
 * Resolves the logged-in identity from the session JWT and checks it against
 * the `ADMIN_EMAILS` allowlist. Returns the identity for an admin, or null for
 * everyone else (not signed in, not an admin, or no allowlist configured).
 * Callers MUST treat null as "deny": the layout renders 404 and every mutating
 * action re-checks here, so authorization never relies on UI alone.
 */

export interface AdminIdentity {
  userId: string;
  email: string;
}

export async function getAdminIdentity(): Promise<AdminIdentity | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  if (error || !data) {
    return null;
  }

  const claims = data.claims as { sub?: unknown; email?: unknown } | undefined;
  const userId = typeof claims?.sub === "string" ? claims.sub : null;
  const email = typeof claims?.email === "string" ? claims.email : null;

  if (!userId || !isAdminEmail(email)) {
    return null;
  }
  return { userId, email: email as string };
}
