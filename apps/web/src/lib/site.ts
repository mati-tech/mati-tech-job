/**
 * Canonical public base URL for the site, used by metadata, robots and sitemap.
 *
 * Prefers the configured NEXT_PUBLIC_SITE_URL and falls back to the current
 * deploy host. Any trailing slash is trimmed so callers can safely append paths.
 */

const FALLBACK = "https://mati-tech-jobs-web-4brd.onrender.com";

export const siteUrl: string = (process.env.NEXT_PUBLIC_SITE_URL || FALLBACK).replace(/\/+$/, "");

/** Build an absolute URL for a site-relative path (e.g. "/pricing"). */
export function absoluteUrl(path = "/"): string {
  return `${siteUrl}${path.startsWith("/") ? path : `/${path}`}`;
}
