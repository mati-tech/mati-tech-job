/**
 * Career-path catalogue mirrored from mati-tech/mati-tech-academy.
 * Keep this compact index in sync with curriculum/paths.json (77 paths).
 * It is discovery metadata only; it does not assert that a user is qualified.
 */
export type CareerPath = {
  slug: string;
  title: string;
  area: string;
  level: string;
  roles: string[];
};

export const CAREER_PATHS: CareerPath[] = [
  {
    "slug": "start-in-tech",
    "title": "Start in tech",
    "area": "Getting started",
    "level": "orientation",
    "roles": [
      "Any IT direction"
    ]
  },
  {
    "slug": "it-support-specialist",
    "title": "IT Support Specialist",
    "area": "IT support and administration",
    "level": "beginner",
    "roles": [
      "IT Support Specialist"
    ]
  },
  {
    "slug": "help-desk-technician",
    "title": "Help Desk Technician",
    "area": "IT support and administration",
    "level": "beginner",
    "roles": [
      "Help Desk Technician"
    ]
  },
  {
    "slug": "desktop-support-technician",
    "title": "Desktop Support Technician",
    "area": "IT support and administration",
    "level": "beginner",
    "roles": [
      "Desktop Support Technician"
    ]
  },
  {
    "slug": "system-administrator",
    "title": "System Administrator",
    "area": "IT support and administration",
    "level": "beginner",
    "roles": [
      "System Administrator"
    ]
  },
  {
    "slug": "linux-administrator",
    "title": "Linux Administrator",
    "area": "IT support and administration",
    "level": "beginner",
    "roles": [
      "Linux Administrator"
    ]
  },
  {
    "slug": "windows-administrator",
    "title": "Windows Administrator",
    "area": "IT support and administration",
    "level": "beginner",
    "roles": [
      "Windows Administrator"
    ]
  },
  {
    "slug": "network-administrator",
    "title": "Network Administrator",
    "area": "Networking",
    "level": "beginner",
    "roles": [
      "Network Administrator"
    ]
  },
  {
    "slug": "network-engineer",
    "title": "Network Engineer",
    "area": "Networking",
    "level": "intermediate",
    "roles": [
      "Network Engineer"
    ]
  },
  {
    "slug": "network-architect",
    "title": "Network Architect",
    "area": "Networking",
    "level": "professional",
    "roles": [
      "Network Architect"
    ]
  },
  {
    "slug": "cloud-engineer",
    "title": "Cloud Engineer",
    "area": "Cloud, DevOps and infrastructure",
    "level": "intermediate",
    "roles": [
      "Cloud Engineer"
    ]
  },
  {
    "slug": "cloud-architect",
    "title": "Cloud Architect",
    "area": "Cloud, DevOps and infrastructure",
    "level": "professional",
    "roles": [
      "Cloud Architect"
    ]
  },
  {
    "slug": "devops-engineer",
    "title": "DevOps Engineer",
    "area": "Cloud, DevOps and infrastructure",
    "level": "intermediate",
    "roles": [
      "DevOps Engineer"
    ]
  },
  {
    "slug": "platform-engineer",
    "title": "Platform Engineer",
    "area": "Cloud, DevOps and infrastructure",
    "level": "advanced",
    "roles": [
      "Platform Engineer"
    ]
  },
  {
    "slug": "site-reliability-engineer",
    "title": "Site Reliability Engineer",
    "area": "Cloud, DevOps and infrastructure",
    "level": "advanced",
    "roles": [
      "Site Reliability Engineer"
    ]
  },
  {
    "slug": "infrastructure-engineer",
    "title": "Infrastructure Engineer",
    "area": "Cloud, DevOps and infrastructure",
    "level": "intermediate",
    "roles": [
      "Infrastructure Engineer"
    ]
  },
  {
    "slug": "backend-engineer",
    "title": "Backend Engineer",
    "area": "Software development",
    "level": "beginner",
    "roles": [
      "Backend Engineer"
    ]
  },
  {
    "slug": "frontend-engineer",
    "title": "Frontend Engineer",
    "area": "Software development",
    "level": "beginner",
    "roles": [
      "Frontend Engineer"
    ]
  },
  {
    "slug": "full-stack-engineer",
    "title": "Full-Stack Engineer",
    "area": "Software development",
    "level": "intermediate",
    "roles": [
      "Full-Stack Engineer"
    ]
  },
  {
    "slug": "software-engineer",
    "title": "Software Engineer",
    "area": "Software development",
    "level": "beginner",
    "roles": [
      "Software Engineer"
    ]
  },
  {
    "slug": "software-architect",
    "title": "Software Architect",
    "area": "Software development",
    "level": "professional",
    "roles": [
      "Software Architect"
    ]
  },
  {
    "slug": "mobile-engineer",
    "title": "Mobile Engineer",
    "area": "Mobile, desktop and games",
    "level": "beginner",
    "roles": [
      "Mobile Engineer"
    ]
  },
  {
    "slug": "android-engineer",
    "title": "Android Engineer",
    "area": "Mobile, desktop and games",
    "level": "beginner",
    "roles": [
      "Android Engineer"
    ]
  },
  {
    "slug": "ios-engineer",
    "title": "iOS Engineer",
    "area": "Mobile, desktop and games",
    "level": "beginner",
    "roles": [
      "iOS Engineer"
    ]
  },
  {
    "slug": "desktop-developer",
    "title": "Desktop Developer",
    "area": "Mobile, desktop and games",
    "level": "beginner",
    "roles": [
      "Desktop Developer"
    ]
  },
  {
    "slug": "game-developer",
    "title": "Game Developer",
    "area": "Mobile, desktop and games",
    "level": "beginner",
    "roles": [
      "Game Developer"
    ]
  },
  {
    "slug": "qa-engineer",
    "title": "QA Engineer",
    "area": "Quality and performance",
    "level": "beginner",
    "roles": [
      "QA Engineer"
    ]
  },
  {
    "slug": "test-automation-engineer",
    "title": "Test Automation Engineer",
    "area": "Quality and performance",
    "level": "intermediate",
    "roles": [
      "Test Automation Engineer"
    ]
  },
  {
    "slug": "performance-engineer",
    "title": "Performance Engineer",
    "area": "Quality and performance",
    "level": "advanced",
    "roles": [
      "Performance Engineer"
    ]
  },
  {
    "slug": "database-administrator",
    "title": "Database Administrator",
    "area": "Data and databases",
    "level": "beginner",
    "roles": [
      "Database Administrator"
    ]
  },
  {
    "slug": "database-engineer",
    "title": "Database Engineer",
    "area": "Data and databases",
    "level": "intermediate",
    "roles": [
      "Database Engineer"
    ]
  },
  {
    "slug": "data-engineer",
    "title": "Data Engineer",
    "area": "Data and databases",
    "level": "intermediate",
    "roles": [
      "Data Engineer"
    ]
  },
  {
    "slug": "data-analyst",
    "title": "Data Analyst",
    "area": "Data and databases",
    "level": "beginner",
    "roles": [
      "Data Analyst"
    ]
  },
  {
    "slug": "bi-developer",
    "title": "BI Developer",
    "area": "Data and databases",
    "level": "intermediate",
    "roles": [
      "BI Developer"
    ]
  },
  {
    "slug": "data-scientist",
    "title": "Data Scientist",
    "area": "Data and databases",
    "level": "intermediate",
    "roles": [
      "Data Scientist"
    ]
  },
  {
    "slug": "ml-engineer",
    "title": "ML Engineer",
    "area": "AI and machine learning",
    "level": "intermediate",
    "roles": [
      "ML Engineer"
    ]
  },
  {
    "slug": "ai-engineer",
    "title": "AI Engineer",
    "area": "AI and machine learning",
    "level": "intermediate",
    "roles": [
      "AI Engineer"
    ]
  },
  {
    "slug": "ai-application-engineer",
    "title": "AI Application Engineer",
    "area": "AI and machine learning",
    "level": "beginner",
    "roles": [
      "AI Application Engineer"
    ]
  },
  {
    "slug": "ai-video-creator",
    "title": "AI Video Creator",
    "area": "AI and machine learning",
    "level": "beginner",
    "roles": [
      "AI Video Creator"
    ]
  },
  {
    "slug": "ai-researcher",
    "title": "AI Researcher",
    "area": "AI and machine learning",
    "level": "expert",
    "roles": [
      "AI Researcher"
    ]
  },
  {
    "slug": "nlp-engineer",
    "title": "NLP Engineer",
    "area": "AI and machine learning",
    "level": "advanced",
    "roles": [
      "NLP Engineer"
    ]
  },
  {
    "slug": "computer-vision-engineer",
    "title": "Computer Vision Engineer",
    "area": "AI and machine learning",
    "level": "advanced",
    "roles": [
      "Computer Vision Engineer"
    ]
  },
  {
    "slug": "cybersecurity-analyst",
    "title": "Cybersecurity Analyst",
    "area": "Cybersecurity",
    "level": "beginner",
    "roles": [
      "Cybersecurity Analyst"
    ]
  },
  {
    "slug": "soc-analyst",
    "title": "SOC Analyst",
    "area": "Cybersecurity",
    "level": "beginner",
    "roles": [
      "SOC Analyst"
    ]
  },
  {
    "slug": "security-engineer",
    "title": "Security Engineer",
    "area": "Cybersecurity",
    "level": "intermediate",
    "roles": [
      "Security Engineer"
    ]
  },
  {
    "slug": "application-security-engineer",
    "title": "Application Security Engineer",
    "area": "Cybersecurity",
    "level": "intermediate",
    "roles": [
      "Application Security Engineer"
    ]
  },
  {
    "slug": "penetration-tester",
    "title": "Penetration Tester (authorised labs)",
    "area": "Cybersecurity",
    "level": "intermediate",
    "roles": [
      "Penetration Tester (authorised labs)"
    ]
  },
  {
    "slug": "security-architect",
    "title": "Security Architect",
    "area": "Cybersecurity",
    "level": "professional",
    "roles": [
      "Security Architect"
    ]
  },
  {
    "slug": "digital-forensics-analyst",
    "title": "Digital Forensics Analyst",
    "area": "Cybersecurity",
    "level": "intermediate",
    "roles": [
      "Digital Forensics Analyst"
    ]
  },
  {
    "slug": "malware-analyst",
    "title": "Malware Analyst",
    "area": "Cybersecurity",
    "level": "advanced",
    "roles": [
      "Malware Analyst"
    ]
  },
  {
    "slug": "reverse-engineer",
    "title": "Reverse Engineer",
    "area": "Cybersecurity",
    "level": "advanced",
    "roles": [
      "Reverse Engineer"
    ]
  },
  {
    "slug": "iam-engineer",
    "title": "IAM Engineer",
    "area": "Cybersecurity",
    "level": "intermediate",
    "roles": [
      "IAM Engineer"
    ]
  },
  {
    "slug": "security-grc-specialist",
    "title": "Security GRC Specialist",
    "area": "Cybersecurity",
    "level": "intermediate",
    "roles": [
      "Security GRC Specialist"
    ]
  },
  {
    "slug": "embedded-engineer",
    "title": "Embedded Engineer",
    "area": "Hardware, embedded and emerging tech",
    "level": "intermediate",
    "roles": [
      "Embedded Engineer"
    ]
  },
  {
    "slug": "firmware-engineer",
    "title": "Firmware Engineer",
    "area": "Hardware, embedded and emerging tech",
    "level": "advanced",
    "roles": [
      "Firmware Engineer"
    ]
  },
  {
    "slug": "iot-engineer",
    "title": "IoT Engineer",
    "area": "Hardware, embedded and emerging tech",
    "level": "intermediate",
    "roles": [
      "IoT Engineer"
    ]
  },
  {
    "slug": "robotics-engineer",
    "title": "Robotics Engineer",
    "area": "Hardware, embedded and emerging tech",
    "level": "advanced",
    "roles": [
      "Robotics Engineer"
    ]
  },
  {
    "slug": "computer-hardware-engineer",
    "title": "Computer Hardware Engineer",
    "area": "Hardware, embedded and emerging tech",
    "level": "advanced",
    "roles": [
      "Computer Hardware Engineer"
    ]
  },
  {
    "slug": "graphics-engineer",
    "title": "Graphics Engineer",
    "area": "Hardware, embedded and emerging tech",
    "level": "advanced",
    "roles": [
      "Graphics Engineer"
    ]
  },
  {
    "slug": "ar-vr-developer",
    "title": "AR/VR Developer",
    "area": "Hardware, embedded and emerging tech",
    "level": "intermediate",
    "roles": [
      "AR/VR Developer"
    ]
  },
  {
    "slug": "blockchain-engineer",
    "title": "Blockchain Engineer",
    "area": "Hardware, embedded and emerging tech",
    "level": "intermediate",
    "roles": [
      "Blockchain Engineer"
    ]
  },
  {
    "slug": "gis-developer",
    "title": "GIS Developer",
    "area": "Hardware, embedded and emerging tech",
    "level": "intermediate",
    "roles": [
      "GIS Developer"
    ]
  },
  {
    "slug": "hpc-engineer",
    "title": "HPC Engineer",
    "area": "Hardware, embedded and emerging tech",
    "level": "advanced",
    "roles": [
      "HPC Engineer"
    ]
  },
  {
    "slug": "quantum-computing-researcher",
    "title": "Quantum Computing Researcher",
    "area": "Hardware, embedded and emerging tech",
    "level": "expert",
    "roles": [
      "Quantum Computing Researcher"
    ]
  },
  {
    "slug": "fintech-engineer",
    "title": "FinTech Engineer",
    "area": "Industry specialisms",
    "level": "intermediate",
    "roles": [
      "FinTech Engineer"
    ]
  },
  {
    "slug": "healthtech-engineer",
    "title": "HealthTech Engineer",
    "area": "Industry specialisms",
    "level": "intermediate",
    "roles": [
      "HealthTech Engineer"
    ]
  },
  {
    "slug": "industrial-ot-engineer",
    "title": "Industrial/OT Engineer",
    "area": "Industry specialisms",
    "level": "intermediate",
    "roles": [
      "Industrial/OT Engineer"
    ]
  },
  {
    "slug": "automotive-software-engineer",
    "title": "Automotive Software Engineer",
    "area": "Industry specialisms",
    "level": "advanced",
    "roles": [
      "Automotive Software Engineer"
    ]
  },
  {
    "slug": "technical-product-manager",
    "title": "Technical Product Manager",
    "area": "Product, management and leadership",
    "level": "intermediate",
    "roles": [
      "Technical Product Manager"
    ]
  },
  {
    "slug": "it-project-manager",
    "title": "IT Project Manager",
    "area": "Product, management and leadership",
    "level": "intermediate",
    "roles": [
      "IT Project Manager"
    ]
  },
  {
    "slug": "it-consultant",
    "title": "IT Consultant",
    "area": "Product, management and leadership",
    "level": "advanced",
    "roles": [
      "IT Consultant"
    ]
  },
  {
    "slug": "solutions-architect",
    "title": "Solutions Architect",
    "area": "Product, management and leadership",
    "level": "professional",
    "roles": [
      "Solutions Architect"
    ]
  },
  {
    "slug": "enterprise-architect",
    "title": "Enterprise Architect",
    "area": "Product, management and leadership",
    "level": "professional",
    "roles": [
      "Enterprise Architect"
    ]
  },
  {
    "slug": "technical-lead",
    "title": "Technical Lead",
    "area": "Product, management and leadership",
    "level": "professional",
    "roles": [
      "Technical Lead"
    ]
  },
  {
    "slug": "engineering-manager",
    "title": "Engineering Manager",
    "area": "Product, management and leadership",
    "level": "professional",
    "roles": [
      "Engineering Manager"
    ]
  },
  {
    "slug": "technology-entrepreneur",
    "title": "Technology Entrepreneur",
    "area": "Product, management and leadership",
    "level": "beginner",
    "roles": [
      "Technology Entrepreneur"
    ]
  },
  {
    "slug": "research-software-engineer",
    "title": "Research Software Engineer",
    "area": "Product, management and leadership",
    "level": "intermediate",
    "roles": [
      "Research Software Engineer"
    ]
  }
];

export function getCareerPath(slug: string | null | undefined): CareerPath | undefined {
  if (!slug) return undefined;
  return CAREER_PATHS.find((path) => path.slug === slug);
}

export function matchesCareerPath(
  path: CareerPath | undefined,
  job: { title?: string | null; description?: string | null },
): boolean {
  if (!path) return true;
  if (path.slug === "start-in-tech") return true;
  const searchable = [job.title ?? "", job.description ?? ""]
    .join(" ")
    .replace(/<[^>]*>/g, " ")
    .replace(/\\s+/g, " ")
    .toLocaleLowerCase();
  const terms = [...path.roles, path.title]
    .map((term) => term.trim().toLocaleLowerCase())
    .filter(Boolean);
  return terms.some((term) => searchable.includes(term));
}
