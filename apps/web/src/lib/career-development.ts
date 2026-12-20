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
