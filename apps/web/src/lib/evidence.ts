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
  provenance: "checked_repository_artifact" | "user_confirmed_fact" | "verified_academy_record";
  reviewStatus: EvidenceReviewStatus;
  contributionConfirmed: boolean;
};

const PROJECT_REVIEW_PENDING = {
  provenance: "checked_repository_artifact" as const,
  reviewStatus: "pending_confirmation" as const,
  contributionConfirmed: false,
};

/**
 * Repository artefacts checked in the linked mati-tech account. The commit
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
  {
    id: "mati-tech-job-platform",
    title: "Mati Tech Job Intelligence platform",
    sourceReference: "github:mati-tech/mati-tech-job",
    sourceUrl: "https://github.com/mati-tech/mati-tech-job",
    summary: "Career-focused job-discovery platform with a Next.js web app, FastAPI service, Supabase authentication and PostgreSQL, private application tracking, deterministic role matching and a 77-path Academy taxonomy. Live employer ingestion remains disabled because the source registry is empty.",
    skills: ["TypeScript", "Next.js", "React", "Python", "FastAPI", "PostgreSQL", "Supabase", "Playwright", "GitHub Actions"],
    roleFamilies: ["software_engineering", "application_development", "data_engineering", "cloud_platform"],
    ...PROJECT_REVIEW_PENDING,
  },
  {
    id: "mati-tech-academy-platform",
    title: "Mati-Tech Academy learning platform",
    sourceReference: "github:mati-tech/mati-tech-academy",
    sourceUrl: "https://github.com/mati-tech/mati-tech-academy",
    summary: "Course platform where teachers create courses, lessons, quizzes and homework and students enroll, learn, submit work and receive feedback; includes course roles, curriculum import, progress tracking and a modular Python backend with a JavaScript frontend.",
    skills: ["Python", "JavaScript", "SQL", "SQLite", "PostgreSQL", "Pydantic", "web application development", "role-based access control"],
    roleFamilies: ["software_engineering", "application_development", "data_engineering", "product_management"],
    ...PROJECT_REVIEW_PENDING,
  },
  {
    id: "mati-tech-text-humanizer",
    title: "Mati-Tech Text Humanizer foundation",
    sourceReference: "github:mati-tech/mati-tech-text-humanizer",
    sourceUrl: "https://github.com/mati-tech/mati-tech-text-humanizer",
    summary: "Multilingual text-product foundation with a Next.js/React frontend, FastAPI/Pydantic API, Supabase authentication and automated web/API checks; the transformation engine and production deployment are not implemented.",
    skills: ["TypeScript", "Next.js", "React", "Python", "FastAPI", "Pydantic", "Supabase", "Vitest", "Playwright", "Pytest"],
    roleFamilies: ["software_engineering", "application_development"],
    ...PROJECT_REVIEW_PENDING,
  },
  {
    id: "nova-market",
    title: "Nova Market grocery storefront",
    sourceReference: "github:mati-tech/nova_store",
    sourceUrl: "https://github.com/mati-tech/nova_store",
    summary: "French-language grocery storefront and installable PWA with product browsing, search, guest Click & Collect ordering, an admin dashboard and Supabase-backed catalogue/auth/storage; rollout and live database gates are documented in the repository.",
    skills: ["TypeScript", "Next.js", "React", "Tailwind CSS", "Supabase", "PostgreSQL", "PWA", "e-commerce"],
    roleFamilies: ["software_engineering", "application_development", "data_engineering", "product_management"],
    ...PROJECT_REVIEW_PENDING,
  },
  {
    id: "cognitive-robot-monitor",
    title: "Cognitive Robot Monitor thesis project",
    sourceReference: "github:mati-tech/cognitive_robot_monitor",
    sourceUrl: "https://github.com/mati-tech/cognitive_robot_monitor",
    summary: "Client/server thesis project for natural-language mobile-robot missions, with a FastAPI backend, Flutter control app, WebSocket robot simulator, live telemetry/camera monitoring and network-aware AI-compute offloading.",
    skills: ["Python", "FastAPI", "Flutter", "Dart", "PostgreSQL", "SQLAlchemy", "Alembic", "WebSockets", "robotics"],
    roleFamilies: ["software_engineering", "application_development", "cloud_platform", "data_engineering"],
    ...PROJECT_REVIEW_PENDING,
  },
  {
    id: "anjoman-student-database",
    title: "Anjoman DB student management desktop app",
    sourceReference: "github:mati-tech/database_daneshjoyan_moscow",
    sourceUrl: "https://github.com/mati-tech/database_daneshjoyan_moscow",
    summary: "Offline-first Windows desktop application for student records, multilingual names, student photos, local SQLite storage and scheduled local backups.",
    skills: ["Dart", "Flutter", "Windows desktop", "SQLite", "Drift", "Material 3", "local data management"],
    roleFamilies: ["software_engineering", "application_development", "data_engineering"],
    ...PROJECT_REVIEW_PENDING,
  },
  {
    id: "mati-tech-studio-website",
    title: "Mati-Tech Studio bilingual website",
    sourceReference: "github:mati-tech/mati-tech-studio",
    sourceUrl: "https://github.com/mati-tech/mati-tech-studio",
    summary: "Bilingual static services website with a Node.js prerendering toolchain that generates language-specific pages, sitemap and robots metadata for search engines and link previews.",
    skills: ["JavaScript", "Node.js", "HTML", "CSS", "static-site generation", "SEO"],
    roleFamilies: ["software_engineering", "application_development"],
    ...PROJECT_REVIEW_PENDING,
  },
  {
    id: "crypto-alert-bot",
    title: "Crypto Alert Bot",
    sourceReference: "github:mati-tech/alert_bot",
    sourceUrl: "https://github.com/mati-tech/alert_bot",
    summary: "Telegram bot that validates cryptocurrency trading pairs, stores above/below price alerts in PostgreSQL, checks MEXC prices on a recurring job and sends notifications when targets are reached; includes a FastAPI health endpoint and Docker support.",
    skills: ["Python", "python-telegram-bot", "FastAPI", "asyncpg", "aiohttp", "PostgreSQL", "Docker", "async programming"],
    roleFamilies: ["software_engineering", "cloud_platform", "data_engineering"],
    ...PROJECT_REVIEW_PENDING,
  },
  {
    id: "mati-tech-portfolio",
    title: "Mati-Tech portfolio website",
    sourceReference: "github:mati-tech/mati-tech-",
    sourceUrl: "https://github.com/mati-tech/mati-tech-",
    summary: "Portfolio project with a Flutter application and a separate server-rendered Jaspr site; the Jaspr implementation can load editable portfolio content from Directus and handles a server-side contact form.",
    skills: ["Dart", "Flutter", "Jaspr", "Directus", "server-side rendering", "content management"],
    roleFamilies: ["software_engineering", "application_development"],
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
