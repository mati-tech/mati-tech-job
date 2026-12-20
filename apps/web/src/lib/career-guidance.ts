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
      const key = role.toLocaleLowerCase();
      if (!key || seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .slice(0, 5)
    .flatMap((role) => {
      const normalized = role.toLocaleLowerCase();
      const guidance = ROLE_GUIDANCE.find((item) =>
        item.matches.some((term) => normalized.includes(term)),
      );
      return guidance ? [{ role, areas: guidance.areas }] : [];
    });
}
