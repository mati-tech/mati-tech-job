export type RepostCandidate = {
  id: string;
  title: string | null;
  company_name: string | null;
  location: string | null;
  canonical_url: string | null;
};

function normalizeLabel(value: string | null): string {
  let normalized = (value ?? "")
    .normalize("NFKC")
    .replaceAll("\\t", " ")
    .replaceAll("\\n", " ")
    .replaceAll("\\r", " ")
    .trim()
    .toLocaleLowerCase();
  while (normalized.includes("  ")) normalized = normalized.replaceAll("  ", " ");
  return normalized;
}

function normalizeJobUrl(value: string | null): string {
  if (!value) return "";
  try {
    const url = new URL(value);
    url.hash = "";
    for (const key of [...url.searchParams.keys()]) {
      const normalizedKey = key.toLocaleLowerCase();
      if (
        normalizedKey.startsWith("utm_") ||
        ["gh_src", "lever-source", "lever_source", "source"].includes(normalizedKey)
      ) {
        url.searchParams.delete(key);
      }
    }
    while (url.pathname.length > 1 && url.pathname.endsWith("/")) {
      url.pathname = url.pathname.slice(0, -1);
    }
    return url.toString();
  } catch {
    return value.trim();
  }
}

/**
 * Flag, but never merge or hide, listings with the same explicit company/title/location
 * and distinct canonical URLs. This is a conservative review hint, not duplicate proof.
 */
export function getPossibleRepostIds(jobs: RepostCandidate[]): Set<string> {
  const groups = new Map<string, Array<{ id: string; url: string }>>();
  for (const job of jobs) {
    const company = normalizeLabel(job.company_name);
    const title = normalizeLabel(job.title);
    const location = normalizeLabel(job.location);
    const url = normalizeJobUrl(job.canonical_url);
    if (!company || !title || !location || !url) continue;

    const key = JSON.stringify([company, title, location]);
    const group = groups.get(key) ?? [];
    group.push({ id: job.id, url });
    groups.set(key, group);
  }

  const possibleReposts = new Set<string>();
  for (const group of groups.values()) {
    if (new Set(group.map((item) => item.url)).size < 2) continue;
    for (const item of group) possibleReposts.add(item.id);
  }
  return possibleReposts;
}
