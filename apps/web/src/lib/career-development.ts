const SKILL_FACT_KEYS = new Set(["skill", "skills", "technical_skill"]);

function normalize(value: string): string {
  return value.trim().replace(/\s+/g, " ").toLocaleLowerCase();
}

function stringValues(value: unknown): string[] {
  if (typeof value === "string") return value.split(",").map((item) => item.trim()).filter(Boolean);
  if (Array.isArray(value)) return value.flatMap(stringValues);
  return [];
}

/**
 * Exact, transparent comparison against facts explicitly labelled as skills.
 * A false result means only "not found in these facts", never "the user lacks it".
 */
export function hasSkillEvidence(
  goal: string,
  facts: Array<{ fact_key: string; fact_value: unknown }>,
): boolean {
  const target = normalize(goal);
  if (!target) return false;

  return facts.some((fact) => {
    if (!SKILL_FACT_KEYS.has(fact.fact_key.trim().toLocaleLowerCase())) return false;
    return stringValues(fact.fact_value).some((skill) => normalize(skill) === target);
  });
}


export type SkillMentionComparison = {
  listedSkills: string[];
  mentionedSkills: string[];
};

function containsWholeSkill(text: string, skill: string): boolean {
  let index = text.indexOf(skill);
  while (index !== -1) {
    const before = index > 0 ? text[index - 1] : "";
    const afterIndex = index + skill.length;
    const after = afterIndex < text.length ? text[afterIndex] : "";
    const isWordCharacter = (character: string) => /[\\p{L}\\p{N}]/u.test(character);
    if (!isWordCharacter(before) && !isWordCharacter(after)) return true;
    index = text.indexOf(skill, index + skill.length);
  }
  return false;
}

/**
 * Compare only explicitly labelled user skill facts with the visible listing text.
 * Unmentioned skills are omitted; absence from a description is not a skills-gap verdict.
 */
export function compareProfileSkillsToListing(
  facts: Array<{ fact_key: string; fact_value: unknown }>,
  listingText: string,
): SkillMentionComparison {
  const skillMap = new Map<string, string>();
  for (const fact of facts) {
    if (!SKILL_FACT_KEYS.has(fact.fact_key.trim().toLocaleLowerCase())) continue;
    for (const value of stringValues(fact.fact_value)) {
      const key = normalize(value);
      if (key && !skillMap.has(key)) skillMap.set(key, value.trim());
    }
  }

  const listedSkills = [...skillMap.values()];
  const normalizedText = normalize(listingText);
  const mentionedSkills = listedSkills.filter((skill) =>
    containsWholeSkill(normalizedText, normalize(skill)),
  );
  return { listedSkills, mentionedSkills };
}


export type CareerSkillSuggestion = {
  role: string;
  areas: string[];
};

const ROLE_GUIDANCE: Array<{ matches: string[]; areas: string[] }> = [
  {
    matches: ["platform engineer", "devops", "site reliability", "sre", "infrastructure engineer"],
    areas: ["Linux and networking", "Containers", "CI/CD", "Infrastructure as code", "Observability", "Cloud security"],
  },
  {
    matches: ["backend engineer", "back-end engineer", "backend developer", "server-side engineer"],
    areas: ["API design", "Database design", "Automated testing", "Application security", "Cloud deployment"],
  },
  {
    matches: ["frontend engineer", "front-end engineer", "frontend developer", "web developer"],
    areas: ["TypeScript and JavaScript", "Component architecture", "Web accessibility", "Browser testing", "Web performance"],
  },
  {
    matches: ["data engineer", "analytics engineer"],
    areas: ["SQL", "Python", "Data modeling", "Workflow orchestration", "Data quality testing"],
  },
  {
    matches: ["cybersecurity", "security engineer", "application security"],
    areas: ["Identity and access management", "Threat modeling", "Security testing", "Incident response", "Security automation"],
  },
  {
    matches: ["cloud engineer", "cloud architect"],
    areas: ["Cloud networking", "Infrastructure as code", "Identity and access management", "Cost awareness", "Observability"],
  },
  {
    matches: ["software engineer", "software developer", "application developer"],
    areas: ["Software design", "Automated testing", "Data structures and algorithms", "Application security", "Delivery and collaboration"],
  },
];

export function getCareerSkillSuggestions(
  targetRoles: string[] | null | undefined,
): CareerSkillSuggestion[] {
  const seen = new Set<string>();

  return (targetRoles ?? [])
    .map((role) => role.trim())
    .filter((role) => {
      const key = normalize(role);
      if (!key || seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .slice(0, 5)
    .flatMap((role) => {
      const normalized = normalize(role);
      const guidance = ROLE_GUIDANCE.find((item) =>
        item.matches.some((term) => normalized.includes(term)),
      );
      return guidance ? [{ role, areas: guidance.areas }] : [];
    });
}
