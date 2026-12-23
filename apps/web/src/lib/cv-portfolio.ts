/**
 * CV portfolio extraction.
 *
 * Reads a plain-text rendering of a user's own CV and returns the skills it
 * mentions, across professions (software, data, finance, healthcare, legal,
 * marketing, sales, design, education, operations, trades and general
 * professional skills), drawn from a fixed, transparent vocabulary. This is an
 * aid, not a judgement: a skill is returned only when its name appears verbatim
 * as a whole word in the user's own document. Nothing is inferred, weighted or
 * invented, and the result is always the user's self-reported evidence.
 *
 * The extracted skills are stored as ordinary `skill` profile facts, so the
 * existing, exact skills-to-listing comparison on the Discover page turns them
 * into recommendations with no separate matching logic — for any field the job
 * sources cover.
 */

// Canonical skill names (display casing preserved). Grouped only for reading.
const SKILL_VOCABULARY: string[] = [
  // Languages
  "Python", "JavaScript", "TypeScript", "Java", "Kotlin", "Swift", "Go", "Rust",
  "C++", "C#", "Ruby", "PHP", "Scala", "Elixir", "Dart", "Objective-C",
  "MATLAB", "Perl", "Haskell", "Clojure", "Groovy", "Bash", "Shell", "SQL",
  // Frontend
  "React", "React Native", "Next.js", "Vue", "Vue.js", "Nuxt", "Angular",
  "Svelte", "SvelteKit", "Redux", "Tailwind CSS", "Tailwind", "HTML", "CSS",
  "Sass", "SCSS", "Webpack", "Vite", "jQuery", "Bootstrap", "Material UI",
  "Storybook", "Three.js", "WebGL", "Accessibility", "WCAG",
  // Backend / frameworks
  "Node.js", "Express", "NestJS", "Django", "Flask", "FastAPI", "Spring",
  "Spring Boot", "Ruby on Rails", "Rails", "Laravel", "ASP.NET", ".NET",
  "GraphQL", "REST", "gRPC", "WebSocket", "Micronaut", "Quarkus", "Ktor",
  // Mobile
  "Android", "iOS", "Flutter", "SwiftUI", "Jetpack Compose", "Xamarin",
  // Data / ML
  "Pandas", "NumPy", "SciPy", "scikit-learn", "TensorFlow", "PyTorch", "Keras",
  "Spark", "Apache Spark", "Hadoop", "Airflow", "dbt", "Kafka", "Apache Kafka",
  "Flink", "Databricks", "Snowflake", "BigQuery", "Redshift", "Tableau",
  "Power BI", "Looker", "Machine Learning", "Deep Learning", "NLP",
  "Computer Vision", "Data Engineering", "Data Analysis", "ETL", "LLM",
  // Databases
  "PostgreSQL", "Postgres", "MySQL", "MariaDB", "SQLite", "MongoDB", "Redis",
  "Cassandra", "DynamoDB", "Elasticsearch", "Neo4j", "Supabase", "Firebase",
  "Oracle", "SQL Server", "CockroachDB", "ClickHouse",
  // Cloud / infra / devops
  "AWS", "Azure", "Google Cloud", "GCP", "Docker", "Kubernetes", "Terraform",
  "Ansible", "Helm", "Pulumi", "Jenkins", "GitHub Actions", "GitLab CI",
  "CircleCI", "ArgoCD", "Prometheus", "Grafana", "Datadog", "Nginx", "Linux",
  "CI/CD", "Serverless", "Lambda", "Cloudflare", "Vercel", "Netlify",
  "Microservices", "Infrastructure as Code", "DevOps", "Site Reliability",
  "Observability", "OpenTelemetry",
  // Security
  "Cybersecurity", "Penetration Testing", "OAuth", "OAuth2", "OpenID Connect",
  "JWT", "SAML", "Cryptography", "Threat Modeling", "SIEM", "Zero Trust",
  // Practices / tooling
  "Git", "Agile", "Scrum", "Kanban", "TDD", "BDD", "Unit Testing",
  "Integration Testing", "Playwright", "Cypress", "Selenium", "Jest",
  "pytest", "JUnit", "System Design", "Distributed Systems", "Event-Driven",
  "Domain-Driven Design", "Design Patterns", "Code Review", "Pair Programming",

  // --- Cross-industry: business, management, operations ---
  "Project Management", "Program Management", "Product Management", "Agile",
  "Scrum", "Kanban", "Waterfall", "PRINCE2", "PMP", "Stakeholder Management",
  "Budgeting", "Forecasting", "Strategic Planning", "Business Development",
  "Operations Management", "Process Improvement", "Lean", "Six Sigma",
  "Change Management", "Risk Management", "Vendor Management", "Procurement",
  "Supply Chain", "Logistics", "Inventory Management", "Quality Assurance",
  "KPIs", "OKRs", "Business Analysis", "Requirements Gathering",
  // Office / general tools
  "Microsoft Excel", "Excel", "Microsoft Word", "Microsoft PowerPoint",
  "PowerPoint", "Microsoft Office", "Google Workspace", "Outlook", "SharePoint",
  "Notion", "Asana", "Trello", "Jira", "Confluence", "Monday.com", "Slack",
  "Visio", "SAP", "Oracle ERP", "NetSuite", "Zapier",
  // Finance / accounting
  "Accounting", "Bookkeeping", "Financial Reporting", "Financial Analysis",
  "Financial Modeling", "Accounts Payable", "Accounts Receivable", "Payroll",
  "Auditing", "Taxation", "QuickBooks", "Xero", "GAAP", "IFRS", "Invoicing",
  "Reconciliation", "Cost Accounting", "Treasury", "Investment Analysis",
  "Valuation", "Underwriting", "Compliance", "Anti-Money Laundering", "KYC",
  // Marketing / sales / communications
  "Digital Marketing", "Content Marketing", "SEO", "SEM", "Google Ads",
  "Google Analytics", "Social Media Marketing", "Email Marketing", "Copywriting",
  "Content Writing", "Brand Management", "Public Relations", "Market Research",
  "Campaign Management", "HubSpot", "Salesforce", "CRM", "Lead Generation",
  "Account Management", "Sales", "Negotiation", "Cold Calling", "Mailchimp",
  "Canva", "Adobe Creative Suite", "Marketing Strategy", "Event Management",
  // Design / creative
  "Graphic Design", "UX Design", "UI Design", "User Research", "Figma",
  "Sketch", "Adobe Photoshop", "Photoshop", "Adobe Illustrator", "Illustrator",
  "Adobe InDesign", "InDesign", "Adobe XD", "Prototyping", "Wireframing",
  "Typography", "Branding", "Motion Graphics", "After Effects", "Premiere Pro",
  "Video Editing", "Photography", "Illustration", "Art Direction",
  // Healthcare / life sciences
  "Patient Care", "Nursing", "Clinical Research", "Phlebotomy", "Medical Coding",
  "Medical Billing", "Electronic Health Records", "Pharmacology", "Anatomy",
  "Physiology", "First Aid", "CPR", "Infection Control", "Care Planning",
  "Mental Health", "Physical Therapy", "Radiology", "Laboratory", "Dentistry",
  "Public Health", "Epidemiology", "GCP", "Regulatory Affairs",
  // Education / training
  "Teaching", "Curriculum Development", "Lesson Planning", "Classroom Management",
  "Tutoring", "E-Learning", "Instructional Design", "Assessment", "Pedagogy",
  "Special Education", "Early Childhood Education", "Coaching", "Mentoring",
  // Legal
  "Legal Research", "Contract Law", "Corporate Law", "Litigation", "Paralegal",
  "Compliance", "Due Diligence", "Intellectual Property", "Drafting",
  "Regulatory Compliance", "GDPR", "Data Protection", "Contract Negotiation",
  // HR / people
  "Recruiting", "Talent Acquisition", "Onboarding", "Employee Relations",
  "Performance Management", "HR", "Human Resources", "Compensation and Benefits",
  "Learning and Development", "Workday", "Diversity and Inclusion",
  // Customer service / hospitality / trades
  "Customer Service", "Customer Success", "Technical Support", "Help Desk",
  "Call Center", "Hospitality", "Food Safety", "Barista", "Cooking", "Catering",
  "Front Desk", "Housekeeping", "Retail", "Merchandising", "Cash Handling",
  "Carpentry", "Plumbing", "Electrical", "Welding", "HVAC", "Machining",
  "Forklift", "Warehouse", "Driving", "CDL", "Maintenance",
  // Engineering (non-software) / science
  "AutoCAD", "SolidWorks", "CAD", "Revit", "MATLAB", "Mechanical Engineering",
  "Electrical Engineering", "Civil Engineering", "Chemical Engineering",
  "CNC", "PLC", "SCADA", "Quality Control", "Lean Manufacturing",
  "Chemistry", "Biology", "Physics", "Statistics", "Research", "Laboratory",
  // General professional / soft skills
  "Leadership", "Communication", "Teamwork", "Problem Solving", "Time Management",
  "Critical Thinking", "Presentation", "Report Writing", "Data Entry",
  "Microsoft Teams", "Zoom", "Bilingual", "Translation", "Proofreading",
];

function isWordChar(ch: string): boolean {
  return /[\p{L}\p{N}+#]/u.test(ch);
}

/**
 * True when `needle` appears in `haystack` bounded by non-identifier characters.
 * Both are compared case-insensitively. `+`, `#` and `.` count as word
 * characters so "C++", "C#" and "Node.js" match exactly and do not bleed into
 * neighbouring text.
 */
function containsWholeTerm(haystack: string, needle: string): boolean {
  const text = haystack.toLocaleLowerCase();
  const term = needle.toLocaleLowerCase();
  let index = text.indexOf(term);
  while (index !== -1) {
    const before = index > 0 ? text[index - 1] : "";
    const afterIndex = index + term.length;
    const after = afterIndex < text.length ? text[afterIndex] : "";
    if ((!before || !isWordChar(before)) && (!after || !isWordChar(after))) {
      return true;
    }
    index = text.indexOf(term, index + term.length);
  }
  return false;
}

export type ExtractedPortfolio = {
  skills: string[];
};

/**
 * Return the vocabulary skills that appear verbatim in the CV text, in the order
 * they first appear in the document, de-duplicated, capped at `limit`.
 */
export function extractSkillsFromText(
  cvText: string,
  limit = 30,
): string[] {
  if (!cvText || typeof cvText !== "string") return [];
  const text = cvText.replace(/\s+/g, " ");
  const found: Array<{ skill: string; at: number }> = [];
  const seen = new Set<string>();

  for (const skill of SKILL_VOCABULARY) {
    const key = skill.toLocaleLowerCase();
    if (seen.has(key)) continue;
    if (containsWholeTerm(text, skill)) {
      const at = text.toLocaleLowerCase().indexOf(key);
      found.push({ skill, at });
      seen.add(key);
    }
  }

  return found
    .sort((a, b) => a.at - b.at)
    .slice(0, Math.max(0, limit))
    .map((item) => item.skill);
}

export function buildPortfolio(cvText: string, limit = 30): ExtractedPortfolio {
  return { skills: extractSkillsFromText(cvText, limit) };
}

export const CV_SKILL_VOCABULARY_SIZE = SKILL_VOCABULARY.length;

// --- Role and seniority detection ------------------------------------------
// Detected only from phrases the user's own CV contains. Canonical role names
// feed the user's target_roles, so the existing Best-match scoring (which
// compares target roles to listing titles) works, not just skill highlighting.

const ROLE_PATTERNS: Array<{ canonical: string; terms: string[] }> = [
  { canonical: "Full Stack Engineer", terms: ["full stack", "full-stack", "fullstack"] },
  { canonical: "Backend Engineer", terms: ["backend engineer", "back-end engineer", "backend developer", "back end developer", "server-side engineer"] },
  { canonical: "Frontend Engineer", terms: ["frontend engineer", "front-end engineer", "frontend developer", "front end developer"] },
  { canonical: "DevOps / SRE", terms: ["devops", "site reliability", "sre", "platform engineer", "infrastructure engineer"] },
  { canonical: "Machine Learning Engineer", terms: ["machine learning engineer", "ml engineer", "mlops"] },
  { canonical: "Data Scientist", terms: ["data scientist", "data science"] },
  { canonical: "Data Engineer", terms: ["data engineer", "analytics engineer"] },
  { canonical: "Security Engineer", terms: ["security engineer", "cybersecurity", "application security", "appsec"] },
  { canonical: "Cloud Engineer", terms: ["cloud engineer", "cloud architect"] },
  { canonical: "Mobile Engineer", terms: ["mobile engineer", "mobile developer", "android developer", "ios developer"] },
  { canonical: "Software Engineer", terms: ["software engineer", "software developer", "software development engineer", "application developer"] },
  // Cross-industry role families
  { canonical: "Product Manager", terms: ["product manager", "product owner"] },
  { canonical: "Project Manager", terms: ["project manager", "programme manager", "program manager", "scrum master"] },
  { canonical: "Designer", terms: ["ux designer", "ui designer", "product designer", "graphic designer", "visual designer"] },
  { canonical: "Accountant", terms: ["accountant", "bookkeeper", "accounts payable", "accounts receivable", "financial controller"] },
  { canonical: "Financial Analyst", terms: ["financial analyst", "finance analyst", "investment analyst", "fp&a"] },
  { canonical: "Marketing Manager", terms: ["marketing manager", "marketing specialist", "digital marketer", "content marketer", "growth marketer"] },
  { canonical: "Sales Representative", terms: ["sales representative", "sales manager", "account executive", "business development manager", "sales associate"] },
  { canonical: "Customer Service Representative", terms: ["customer service", "customer support", "customer success", "support specialist", "call center"] },
  { canonical: "Nurse", terms: ["registered nurse", "staff nurse", "nurse practitioner", "nursing"] },
  { canonical: "Healthcare Professional", terms: ["physician", "doctor", "medical assistant", "healthcare assistant", "caregiver", "pharmacist"] },
  { canonical: "Teacher", terms: ["teacher", "lecturer", "tutor", "instructor", "educator"] },
  { canonical: "Lawyer / Paralegal", terms: ["lawyer", "solicitor", "attorney", "paralegal", "legal counsel", "legal assistant"] },
  { canonical: "Human Resources", terms: ["human resources", "hr manager", "recruiter", "talent acquisition", "people operations"] },
  { canonical: "Operations Manager", terms: ["operations manager", "operations specialist", "logistics manager", "supply chain manager"] },
  { canonical: "Administrative Assistant", terms: ["administrative assistant", "office manager", "executive assistant", "receptionist", "office administrator"] },
  { canonical: "Analyst", terms: ["business analyst", "data analyst", "research analyst"] },
];

const SENIORITY_PATTERNS: Array<{ canonical: string; terms: string[] }> = [
  { canonical: "Lead", terms: ["lead engineer", "tech lead", "team lead", "principal", "staff engineer"] },
  { canonical: "Senior", terms: ["senior"] },
  { canonical: "Junior", terms: ["junior", "graduate", "entry-level", "entry level", "intern", "internship", "working student"] },
  { canonical: "Mid", terms: ["mid-level", "mid level", "intermediate"] },
];

function detectByPatterns(
  text: string,
  patterns: Array<{ canonical: string; terms: string[] }>,
  limit: number,
): string[] {
  if (!text || typeof text !== "string") return [];
  const haystack = text.replace(/\s+/g, " ").toLocaleLowerCase();
  const hits: Array<{ canonical: string; at: number }> = [];
  for (const { canonical, terms } of patterns) {
    let earliest = -1;
    for (const term of terms) {
      const at = haystack.indexOf(term.toLocaleLowerCase());
      if (at !== -1 && (earliest === -1 || at < earliest)) earliest = at;
    }
    if (earliest !== -1) hits.push({ canonical, at: earliest });
  }
  return hits
    .sort((a, b) => a.at - b.at)
    .slice(0, Math.max(0, limit))
    .map((h) => h.canonical);
}

/** Canonical role families whose titles appear in the CV, document order. */
export function detectRolesFromText(cvText: string, limit = 4): string[] {
  return detectByPatterns(cvText, ROLE_PATTERNS, limit);
}

/** Seniority labels named in the CV, highest signal first. */
export function detectSeniorityFromText(cvText: string, limit = 2): string[] {
  return detectByPatterns(cvText, SENIORITY_PATTERNS, limit);
}
