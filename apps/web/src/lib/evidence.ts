import { CAREER_PATHS, type CareerPath } from "./career-paths";

export const ROLE_FAMILIES = [
  "it_support",
  "networking",
  "cloud_platform",
  "software_engineering",
  "application_development",
  "quality_engineering",
  "data_engineering",
  "ai_machine_learning",
  "cybersecurity",
  "hardware_embedded",
  "industry_technology",
  "product_management",
] as const;

export type RoleFamily = (typeof ROLE_FAMILIES)[number];
export type EvidenceReviewStatus = "pending_confirmation" | "confirmed" | "declined";

const ROLE_FAMILY_BY_AREA: Record<string, RoleFamily> = {
  "IT support and administration": "it_support",
  Networking: "networking",
  "Cloud, DevOps and infrastructure": "cloud_platform",
  "Software development": "software_engineering",
  "Mobile, desktop and games": "application_development",
  "Quality and performance": "quality_engineering",
  "Data and databases": "data_engineering",
  "AI and machine learning": "ai_machine_learning",
  Cybersecurity: "cybersecurity",
  "Hardware, embedded and emerging tech": "hardware_embedded",
  "Industry specialisms": "industry_technology",
  "Product, management and leadership": "product_management",
};

export type EvidenceRecord = {
  id: string;
  title: string;
  sourceReference: string;
  sourceUrl?: string;
  summary: string;
  skills: string[];
  roleFamilies: RoleFamily[];
  provenance: "checked_public_repository_artifact" | "user_confirmed_fact" | "verified_academy_record";
  reviewStatus: EvidenceReviewStatus;
  contributionConfirmed: boolean;
};

const PROJECT_REVIEW_PENDING = {
  provenance: "checked_public_repository_artifact" as const,
  reviewStatus: "pending_confirmation" as const,
  contributionConfirmed: false,
};

/**
 * Public artefacts checked in docs/cv-evidence-inventory.md.
 * They are candidate evidence only: repository visibility does not prove
 * authorship or personal contribution, so none is CV-claim eligible yet.
 */
export const INITIAL_PROJECT_EVIDENCE: EvidenceRecord[] = [
  {
    id: "voice-command-parser",
    title: "Voice command parser",
    sourceReference: "github:Programming-with-Mati/voice-command-parser",
    sourceUrl: "https://github.com/Programming-with-Mati/voice-command-parser",
    summary: "Java Kafka Streams topology with confidence-based routing and TopologyTestDriver tests; external speech and translation clients are mocked.",
    skills: ["Java", "Kafka Streams", "event processing", "JUnit 5", "Mockito"],
    roleFamilies: ["software_engineering", "quality_engineering", "data_engineering"],
    ...PROJECT_REVIEW_PENDING,
  },
  {
    id: "bank-transactions",
    title: "Bank transactions stream processing",
    sourceReference: "github:Programming-with-Mati/bank-transactions",
    sourceUrl: "https://github.com/Programming-with-Mati/bank-transactions",
    summary: "Java Kafka Streams stateful aggregation, materialized state store and automated topology tests.",
    skills: ["Java", "Kafka Streams", "stateful stream processing", "aggregation", "JUnit 5"],
    roleFamilies: ["software_engineering", "data_engineering", "quality_engineering"],
    ...PROJECT_REVIEW_PENDING,
  },
  {
    id: "kafka-streams-word-count",
    title: "Kafka Streams word count",
    sourceReference: "github:Programming-with-Mati/kafka-streams-word-count",
    sourceUrl: "https://github.com/Programming-with-Mati/kafka-streams-word-count",
    summary: "Java Kafka Streams pipeline that tokenizes input, groups by token, maintains counts and writes updates to an output topic.",
    skills: ["Java", "Kafka Streams", "stream processing", "state stores"],
    roleFamilies: ["software_engineering", "data_engineering"],
    ...PROJECT_REVIEW_PENDING,
  },
  {
    id: "restaurants-spring-data",
    title: "Restaurants Spring application",
    sourceReference: "github:Programming-with-Mati/restaurants-spring-data",
    sourceUrl: "https://github.com/Programming-with-Mati/restaurants-spring-data",
    summary: "Spring Boot application scaffold with a JUnit 5 context-load test; deeper persistence and API behavior are not established by the inspected files.",
    skills: ["Java", "Spring Boot", "JUnit 5"],
    roleFamilies: ["software_engineering", "quality_engineering"],
    ...PROJECT_REVIEW_PENDING,
  },
];

export type RoleEvidenceAssessment = {
  path: CareerPath;
  roleFamily: RoleFamily | null;
  candidateEvidence: EvidenceRecord[];
  confirmedEvidence: EvidenceRecord[];
  status: "confirmed_evidence_available" | "needs_user_confirmation" | "not_enough_evidence";
};

/** Returns null for the general orientation path, which is not a job role. */
export function getRoleFamily(path: CareerPath): RoleFamily | null {
  return ROLE_FAMILY_BY_AREA[path.area] ?? null;
}

/**
 * Public repository artefacts become usable in first-person CV claims only
 * after the user confirms both the contribution and the evidence record.
 */
export function canUseEvidenceForCvClaim(evidence: EvidenceRecord): boolean {
  return Boolean(evidence.sourceReference.trim()) &&
    evidence.reviewStatus === "confirmed" &&
    evidence.contributionConfirmed;
}

export function assessRoleEvidence(
  path: CareerPath,
  evidence: EvidenceRecord[] = INITIAL_PROJECT_EVIDENCE,
): RoleEvidenceAssessment {
  const roleFamily = getRoleFamily(path);
  const candidateEvidence = roleFamily
    ? evidence.filter((item) => item.roleFamilies.includes(roleFamily))
    : [];
  const confirmedEvidence = candidateEvidence.filter(canUseEvidenceForCvClaim);

  return {
    path,
    roleFamily,
    candidateEvidence,
    confirmedEvidence,
    status: confirmedEvidence.length
      ? "confirmed_evidence_available"
      : candidateEvidence.length
        ? "needs_user_confirmation"
        : "not_enough_evidence",
  };
}

export function assessAllRolePaths(
  evidence: EvidenceRecord[] = INITIAL_PROJECT_EVIDENCE,
): RoleEvidenceAssessment[] {
  return CAREER_PATHS
    .filter((path) => path.slug !== "start-in-tech")
    .map((path) => assessRoleEvidence(path, evidence));
}
