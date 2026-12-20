import { CAREER_PATHS, type CareerPath } from "./career-paths.ts";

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
 * Public artefacts checked in the linked mati-tech account. The commit
 * histories show commits authored by the mati-tech GitHub login, but that
 * does not establish the user's exact contribution, scope or outcomes.
 */
export const INITIAL_PROJECT_EVIDENCE: EvidenceRecord[] = [
  {
    id: "bitcollector-android",
    title: "BitCollector Android DCA tracker",
    sourceReference: "github:mati-tech/BitCollector",
    sourceUrl: "https://github.com/mati-tech/BitCollector",
    summary: "Native Android crypto-position tracker with buy/sell trade history, average-cost and profit/loss calculations, MEXC price lookup, account flows and local Room persistence; README describes an accompanying Kotlin backend.",
    skills: ["Kotlin", "Android", "MVVM", "Room", "Retrofit", "REST APIs", "financial calculations"],
    roleFamilies: ["software_engineering", "application_development", "data_engineering"],
    ...PROJECT_REVIEW_PENDING,
  },
  {
    id: "bitcollector-ktor-backend",
    title: "BitCollector Ktor backend",
    sourceReference: "github:mati-tech/BitCollectorServer",
    sourceUrl: "https://github.com/mati-tech/BitCollectorServer",
    summary: "Ktor backend with user registration/login, JWT-authenticated routes, position and position-detail CRUD, repository/DAO layers, PostgreSQL/Exposed configuration and Docker packaging.",
    skills: ["Kotlin", "Ktor", "JWT", "BCrypt", "PostgreSQL", "Exposed", "Docker", "REST APIs"],
    roleFamilies: ["software_engineering", "cloud_platform", "data_engineering"],
    ...PROJECT_REVIEW_PENDING,
  },
  {
    id: "storely-android",
    title: "Storely Android applications",
    sourceReference: "github:mati-tech/Storely",
    sourceUrl: "https://github.com/mati-tech/Storely",
    summary: "Repository contains Android application and Jetpack Compose application modules alongside a Kotlin server and database project; the commit history includes iterative UI, theme and app integration work.",
    skills: ["Kotlin", "Android", "Jetpack Compose", "Android UI", "application architecture"],
    roleFamilies: ["software_engineering", "application_development"],
    ...PROJECT_REVIEW_PENDING,
  },
  {
    id: "storely-ktor-backend",
    title: "Storely Ktor e-commerce backend",
    sourceReference: "github:mati-tech/storely_ktor_server",
    sourceUrl: "https://github.com/mati-tech/storely_ktor_server",
    summary: "Ktor server with PostgreSQL/Exposed integration and repository layers for products, users, baskets, favourites, orders, order items and payments; application wiring configures JWT authentication.",
    skills: ["Kotlin", "Ktor", "PostgreSQL", "Exposed", "JWT", "REST APIs", "repository pattern", "Docker"],
    roleFamilies: ["software_engineering", "data_engineering", "cloud_platform"],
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
