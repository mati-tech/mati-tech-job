/**
 * Admin allowlist (pure, environment-driven).
 *
 * Who is an admin is controlled entirely by the server-only `ADMIN_EMAILS`
 * environment variable — a comma-separated list of email addresses. This is
 * deliberately NOT a client-visible flag and never a database row a user could
 * influence. It FAILS CLOSED: if the variable is empty or unset, nobody is an
 * admin, so the admin area is inaccessible until the owner explicitly opts in.
 *
 * These helpers are pure so they can be unit-tested; the server-only gate that
 * reads the logged-in identity lives in ./auth.ts.
 */

export function getAdminEmails(raw: string | undefined = process.env.ADMIN_EMAILS): string[] {
  if (!raw) {
    return [];
  }
  return raw
    .split(",")
    .map((entry) => entry.trim().toLowerCase())
    .filter((entry) => entry.length > 0);
}

export function isAdminEmail(
  email: string | null | undefined,
  raw: string | undefined = process.env.ADMIN_EMAILS,
): boolean {
  if (!email) {
    return false;
  }
  const allow = getAdminEmails(raw);
  if (allow.length === 0) {
    return false; // Fail closed: no allowlist means no admins.
  }
  return allow.includes(email.trim().toLowerCase());
}
