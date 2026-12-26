export type MatchStatus = "match" | "mismatch" | "unknown";

export type MatchComponent = {
  key: "role" | "work_mode" | "country" | "seniority";
  label: string;
  status: MatchStatus;
  weight: number;
  reason: string;
};

export type MatchPreferences = {
  target_roles?: string[] | null;
  preferred_countries?: string[] | null;
  work_modes?: string[] | null;
  seniority_levels?: string[] | null;
};

export type MatchJob = {
  title?: string | null;
  location?: string | null;
  workplace_type?: string | null;
};

export type JobMatch = {
  score: number | null;
  components: MatchComponent[];
};

const WEIGHTS = { role: 40, work_mode: 25, country: 20, seniority: 15 } as const;

function values(input: string[] | null | undefined): string[] {
  return (input ?? []).map((value) => value.trim().toLocaleLowerCase()).filter(Boolean);
}

function normalizePhrase(input: string): string {
  return input
    .normalize("NFKC")
    .toLocaleLowerCase()
    .replace(/[^\p{L}\p{N}+#.]+/gu, " ")
    .trim();
}

function includesAny(haystack: string, needles: string[]): boolean {
  const normalizedHaystack = ` ${normalizePhrase(haystack)} `;
  return needles.some((needle) => {
    const normalizedNeedle = normalizePhrase(needle);
    return normalizedNeedle.length > 0 && normalizedHaystack.includes(` ${normalizedNeedle} `);
  });
}

// Treat interchangeable role wording as equal so a saved target role still
// matches an equivalent listing title: "Backend Developer" ≈ "Backend Engineer",
// "front end" ≈ "frontend". We canonicalise both sides, then do the same
// word-boundary containment check (so "Java" still never matches "JavaScript").
// Like normalizePhrase, but also treats "." as a separator (so "Jr." → "jr")
// and collapses whitespace, which keeps word-boundary containment reliable.
function canonBase(input: string): string {
  return normalizePhrase(input).replace(/\./g, " ").replace(/\s+/g, " ").trim();
}

function canonicalizeRole(input: string): string {
  return canonBase(input)
    .replace(/\bfront end\b/g, "frontend")
    .replace(/\bback end\b/g, "backend")
    .replace(/\bfull stack\b/g, "fullstack")
    .replace(/\b(?:developer|programmer|dev)\b/g, "engineer");
}

// Seniority wording varies a lot ("Jr", "Graduate", "Entry-level" all mean
// junior). Canonicalise to junior / mid / senior; leave lead/principal/staff
// untouched since those are genuinely distinct levels. Multi-word phrases are
// replaced before single words.
function canonicalizeSeniority(input: string): string {
  return canonBase(input)
    .replace(/\bentry level\b/g, "junior")
    .replace(/\bmid level\b/g, "mid")
    .replace(/\b(?:jr|graduate|grad|trainee)\b/g, "junior")
    .replace(/\bintermediate\b/g, "mid")
    .replace(/\bsr\b/g, "senior");
}

function wordIncludes(haystack: string, needle: string): boolean {
  return needle.length > 0 && ` ${haystack} `.includes(` ${needle} `);
}

function roleIncludes(title: string, terms: string[]): boolean {
  const haystack = canonicalizeRole(title);
  return terms.some((term) => wordIncludes(haystack, canonicalizeRole(term)));
}

function seniorityIncludes(title: string, terms: string[]): boolean {
  const haystack = canonicalizeSeniority(title);
  return terms.some((term) => wordIncludes(haystack, canonicalizeSeniority(term)));
}

function component(
  key: MatchComponent["key"],
  label: string,
  status: MatchStatus,
  reason: string,
): MatchComponent {
  return { key, label, status, weight: WEIGHTS[key], reason };
}

/**
 * Deterministic, explainable baseline ranking. Unknown inputs are excluded from
 * the denominator rather than treated as either a match or a mismatch.
 */
export function scoreJobMatch(preferences: MatchPreferences, job: MatchJob): JobMatch {
  const title = (job.title ?? "").trim().toLocaleLowerCase();
  const roleTerms = values(preferences.target_roles);
  const modes = values(preferences.work_modes);
  const countries = values(preferences.preferred_countries);
  const seniority = values(preferences.seniority_levels);
  const location = (job.location ?? "").trim().toLocaleLowerCase();
  const workplace = (job.workplace_type ?? "").trim().toLocaleLowerCase();
  const locationMatchesPreference = includesAny(location, countries);

  const components: MatchComponent[] = [
    component(
      "role",
      "Role",
      !roleTerms.length || !title
        ? "unknown"
        : roleIncludes(title, roleTerms)
          ? "match"
          : "mismatch",
      !roleTerms.length
        ? "No target roles saved."
        : !title
          ? "The listing has no role title."
          : roleIncludes(title, roleTerms)
            ? "The title contains one of your target role terms."
            : "The title does not contain your target role terms.",
    ),
    component(
      "work_mode",
      "Work mode",
      !modes.length || !workplace || workplace === "unspecified"
        ? "unknown"
        : modes.includes(workplace)
          ? "match"
          : "mismatch",
      !modes.length
        ? "No work-mode preference saved."
        : !workplace || workplace === "unspecified"
          ? "The listing does not specify a work mode."
          : modes.includes(workplace)
            ? "The work mode matches your preferences."
            : "The work mode is outside your preferences.",
    ),
    component(
      "country",
      "Location",
      !countries.length || !location
        ? "unknown"
        : locationMatchesPreference
          ? "match"
          : "unknown",
      !countries.length
        ? "No preferred countries saved."
        : !location
          ? "The listing does not specify a location."
          : locationMatchesPreference
            ? "The location contains a preferred country."
            : "The location does not identify a preferred country clearly enough to compare.",
    ),
    component(
      "seniority",
      "Seniority",
      !seniority.length || !title
        ? "unknown"
        : seniorityIncludes(title, seniority)
          ? "match"
          : "unknown",
      !seniority.length
        ? "No seniority preference saved."
        : !title
          ? "The listing has no role title."
          : seniorityIncludes(title, seniority)
            ? "The title contains a preferred seniority term."
            : "Seniority cannot be reliably inferred from the title.",
    ),
  ];

  const known = components.filter((item) => item.status !== "unknown");
  if (!known.length) return { score: null, components };

  const possibleWeight = known.reduce((total, item) => total + item.weight, 0);
  const earnedWeight = known.reduce(
    (total, item) => total + (item.status === "match" ? item.weight : 0),
    0,
  );
  return { score: Math.round((earnedWeight / possibleWeight) * 100), components };
}
