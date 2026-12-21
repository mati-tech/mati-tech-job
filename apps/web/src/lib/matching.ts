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
    .replace(/[^\\p{L}\\p{N}+#.]+/gu, " ")
    .trim();
}

function includesAny(haystack: string, needles: string[]): boolean {
  const normalizedHaystack = ` ${normalizePhrase(haystack)} `;
  return needles.some((needle) => {
    const normalizedNeedle = normalizePhrase(needle);
    return normalizedNeedle.length > 0 && normalizedHaystack.includes(` ${normalizedNeedle} `);
  });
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
        : includesAny(title, roleTerms)
          ? "match"
          : "mismatch",
      !roleTerms.length
        ? "No target roles saved."
        : !title
          ? "The listing has no role title."
          : includesAny(title, roleTerms)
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
        : includesAny(title, seniority)
          ? "match"
          : "unknown",
      !seniority.length
        ? "No seniority preference saved."
        : !title
          ? "The listing has no role title."
          : includesAny(title, seniority)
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
