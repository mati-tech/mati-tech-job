/**
 * Pure helpers for first-party, privacy-friendly analytics.
 *
 * Shared by the client tracker and the server collect route. Everything here is
 * pure and dependency-free so it is safe to import in a client component and is
 * easy to unit-test. The rules here are the privacy contract: a fixed event
 * allowlist, paths with query/hash stripped, host-only referrers, and an
 * anonymous visitor id format — nothing that identifies a person.
 */

// The only events we ever record. The collect route rejects anything else, so
// the browser cannot write arbitrary rows even though it drives the beacon.
export const ALLOWED_EVENTS = [
  "page_view",
  "signup",
  "cv_upload",
  "discover_view",
  "job_saved",
  "job_search",
] as const;

export type AnalyticsEvent = (typeof ALLOWED_EVENTS)[number];

const ALLOWED = new Set<string>(ALLOWED_EVENTS);

export function sanitizeEvent(value: unknown): AnalyticsEvent | null {
  if (typeof value !== "string") return null;
  const v = value.trim().toLowerCase();
  return ALLOWED.has(v) ? (v as AnalyticsEvent) : null;
}

/** Keep only the path: drop query string and hash, require a leading slash, cap length. */
export function sanitizePath(value: unknown): string | null {
  if (typeof value !== "string") return null;
  let p = value.trim();
  const cut = p.search(/[?#]/);
  if (cut >= 0) p = p.slice(0, cut);
  if (!p.startsWith("/")) return null;
  if (p.length > 255) p = p.slice(0, 255);
  return p;
}

/** Anonymous visitor id: 8–64 url-safe chars, or null. Identifies nobody. */
export function sanitizeVisitorId(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const v = value.trim();
  return /^[A-Za-z0-9_-]{8,64}$/.test(v) ? v : null;
}

/** Referrer HOST only (never a full URL), lowercased, or null. */
export function sanitizeHost(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const v = value.trim().toLowerCase();
  if (!v || v.length > 255) return null;
  return /^[a-z0-9.-]+$/.test(v) ? v : null;
}
