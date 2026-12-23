# Worldwide remote and Germany job-source candidates

> Research shortlist only. This document does **not** approve, register, enable, fetch from,
> or grant redistribution rights to any employer board or provider.
>
> Search focus supplied by the owner: all 77 career paths in `mati-tech/mati-tech-academy`.
> Include worldwide remote roles with no country restriction, plus Germany-based roles.
> Include junior/entry-level, graduate, internship, mid-level and senior opportunities,
> and full-time, part-time, contract and freelance work. Payment method is unrestricted:
> salary, bank transfer, PayPal, Wise, Payoneer or other legitimate online payout methods.

## Review rules

A candidate may move into the registry only after all of the following are recorded:
- Official employer careers page and canonical board identifier.
- Provider/API access method and current provider documentation.
- Terms covering automated access, storage, display, attribution, retention and redistribution.
- Applicable rate limits and any authentication/contract requirements.
- Reviewer, decision date and evidence URL.

Until that review is complete, access status remains `review_required`, the board remains
disabled, and no ingestion or scheduled run is permitted. A public job page is not, by
itself, permission to aggregate or republish its content. Do not scrape pages where no
permitted API/feed is available.

## Provider-level access notes (reviewed 2026-12-21)

| Provider | Documented access | Compliance interpretation |
|---|---|---|
| Greenhouse | The [Job Board API](https://docs.greenhouse.io/job-board) exposes published jobs and optional full descriptions through public GET endpoints. Greenhouse describes it as a way to build a company's own careers/job site; requests may be rate-limited. | Technically suitable for reading a known employer board, but the documentation does not establish a third-party right to aggregate, retain or redistribute that employer's listings. Obtain written authorization or applicable terms before enabling. |
| Lever | The [Postings API](https://github.com/Lever/postings-api) provides published postings by company site and is designed for job sites. Lever says published postings are publicly viewable and may be scraped by third parties, but the API does not provide full-text search and browser CORS is limited to the company's domains/subdomains. | Server-side access to a known site may be technically possible; this is not a cross-employer search API or a redistribution license. Confirm employer/provider permission, retention and display terms. |
| Personio | Personio documents an [XML feed for published career-page jobs](https://developer.personio.de/docs/retrieving-open-job-positions). Its [Recruiting API overview](https://support.personio.de/hc/en-us/articles/360000314338-Overview-of-the-Personio-Recruiting-API) describes account-specific credentials; the Recruiting API can retrieve published jobs and also supports application submission. | Treat as employer-authorized integration, not a universal public feed. Do not seek or store employer credentials without an approved integration and explicit permission. |
| Workday and employer-hosted portals | No generic, public cross-employer read API is established by this shortlist. Each employer's portal needs separate investigation. | Do not scrape portal HTML as a fallback. Require an official feed/API or written authorization, then review storage and redistribution separately. |

**Important distinction:** technical access to a public endpoint, or an API's support for a company's own career site, does not itself grant Mati-Tech Jobs permission to build a third-party aggregator. The evidence above is API capability documentation, not a legal reuse decision. All listed sources remain review-required and disabled until the per-employer review is recorded.

## Initial candidate shortlist

| Employer | Careers / job evidence | Role signal observed | Location / work model observed | ATS / integration fit | Review status |
|---|---|---|---|---|---|
| Apaleo | https://job-boards.greenhouse.io/apaleo/jobs/7728123003 | Staff Backend Engineer, Platform | Munich / Remote | Greenhouse; provider connector exists. Board identifier appears to be `apaleo`, but verify against official board metadata before registration. | Candidate only; provider and reuse terms not reviewed for this board. |
| Personio | https://www.personio.com/careers/3994eea1-edac-40c7-886b-61a92dfa813d | Senior Software Engineer, Backend / Fullstack; platform and integrations | Munich / Berlin / London; hybrid, office attendance stated | Personio-hosted careers system; no current connector in this repository. | Candidate only; integration and reuse terms not reviewed. |
| Dataciders | https://dataciders.jobs.personio.com/job/2796240 | Senior Full Stack Software Developer; backend, APIs, frontend and architecture | Frankfurt, Berlin, Dortmund, Munich, Nuremberg; Remote in Germany | Personio-hosted board; no current connector. | Candidate only; integration and reuse terms not reviewed. |
| GoTo | https://goto.wd5.myworkdayjobs.com/en-US/GoToCareers/job/Backend-Software-Engineer_R26-2190-1 | Backend Software Engineer | Remote (Germany) | Workday; no current connector. | Candidate only; integration and reuse terms not reviewed. |
| Kaufland e-commerce | https://kaufland-ecommerce.com/en/job/senior-full-stack-engineer-all-genders-backend-or-frontend-focus-2/ | Full-stack with backend or frontend focus; microservices and system design | Remote plus Cologne, Darmstadt, Düsseldorf and Berlin | Employer careers page; ATS/feed not established from this review. | Candidate only; integration and reuse terms not reviewed. |
| Codestryke | https://codestryke.com/en/careers/ | Frontend, backend and full-stack developer | Remote across Germany / Munich | Employer careers page; ATS/feed not established from this review. | Candidate only; integration and reuse terms not reviewed. |
| Yatta | https://yatta.de/careers/software-engineer | Software Engineer; technologies include frontend, backend and PostgreSQL | Frankfurt / Kassel | Employer careers page; ATS/feed not established from this review. | Candidate only; integration and reuse terms not reviewed. |
| Capgemini | https://careers.capgemini.com/job/Berlin-Junior-Full-Stack-Engineer-Backend-%26-AI-%28wmd%29/1466957633/ | Junior Full Stack Engineer; Java, APIs, data models and frontend; posting asks for 1–2 years of backend experience | Berlin and other German offices including Frankfurt; hybrid / mobile work | Workday-style career portal; no current connector. | Candidate only; integration and reuse terms not reviewed. |
| Zalando | https://jobs.zalando.com/de/jobs/2726479-Junior-Software-Engineer---Fulfillment-Core-%28all-g | Junior Software Engineer, backend / inventory services | Dortmund, Germany; full-time | Employer careers portal; ATS/feed not established from this review. | Candidate only; integration and reuse terms not reviewed. |
| Everlast AI | https://everlastconsulting.jobs.personio.com/job/2560068?language=de | Junior Software Developer; Next.js, TypeScript, React, Node.js, PostgreSQL and Supabase | Remote; German C1/C2 stated | Personio-hosted board; no current connector. | Candidate only; integration and reuse terms not reviewed. |

The observed roles are examples found during shortlist research, not a claim that every
role is still open or suitable. Re-check each official posting before presenting it as
a live opportunity. The owner has asked to include junior/entry-level roles alongside
mid-level and senior roles; do not apply a seniority exclusion by default.

## Search and matching priorities

1. Include roles explicitly marked worldwide / global / work-from-anywhere with no
   country restriction, as well as Germany-based roles. Do not equate 'remote' with
   'worldwide'; record exact eligible countries and time-zone requirements.
2. Use all Academy career paths below as matching taxonomy. Paths are discovery labels,
   not a claim that the candidate is qualified for every occupation.
3. Include junior/entry-level, graduate, internship and early-career roles as well as
   mid-level and senior roles. Preserve employer seniority wording.
4. Include full-time, part-time, contract and freelance engagements. Do not filter by
   payment method; record payout options only when the employer/provider states them.
5. Treat database design broadly enough to include data modelling, SQL, schema design,
   database engineering and data-platform roles, but do not conflate these with generic
   data analyst positions.
6. Preserve work model, city/country eligibility, seniority, language requirements and
   required technologies as separate structured fields. Unknown values stay unknown.
7. Keep original employer job URL and source attribution with every listing.

## Recommended onboarding sequence

1. Start with the Apaleo Greenhouse board as the first technical candidate because the
   repository already has a Greenhouse connector. Verify its canonical board token and
   official API documentation.
2. Complete a separate terms/reuse review for Greenhouse before any board is registered
   or enabled. Connector availability is not permission to aggregate.
3. For Personio, Workday and employer-hosted careers pages, first identify an authorized
   API/feed or obtain employer/provider permission. Do not implement HTML scraping as a
   shortcut.
4. Add candidate records only through the existing disabled-by-default registry CLI.
   Do not add any candidate to the in-code approved registry.
5. After review, ask the owner before enabling any source or board, and ask separately
   before enabling scheduled ingestion.

## Evidence limitations

This shortlist records official careers/job pages and role/location signals. It does not
yet establish provider terms, API eligibility, redistribution rights, retention periods,
rate limits, or authorization to ingest. Those are mandatory open review items, not
assumptions.


## Academy career-path taxonomy (77 paths)

- `start-in-tech` — Start in tech (Getting started; orientation)
- `it-support-specialist` — IT Support Specialist (IT support and administration; beginner)
- `help-desk-technician` — Help Desk Technician (IT support and administration; beginner)
- `desktop-support-technician` — Desktop Support Technician (IT support and administration; beginner)
- `system-administrator` — System Administrator (IT support and administration; beginner)
- `linux-administrator` — Linux Administrator (IT support and administration; beginner)
- `windows-administrator` — Windows Administrator (IT support and administration; beginner)
- `network-administrator` — Network Administrator (Networking; beginner)
- `network-engineer` — Network Engineer (Networking; intermediate)
- `network-architect` — Network Architect (Networking; professional)
- `cloud-engineer` — Cloud Engineer (Cloud, DevOps and infrastructure; intermediate)
- `cloud-architect` — Cloud Architect (Cloud, DevOps and infrastructure; professional)
- `devops-engineer` — DevOps Engineer (Cloud, DevOps and infrastructure; intermediate)
- `platform-engineer` — Platform Engineer (Cloud, DevOps and infrastructure; advanced)
- `site-reliability-engineer` — Site Reliability Engineer (Cloud, DevOps and infrastructure; advanced)
- `infrastructure-engineer` — Infrastructure Engineer (Cloud, DevOps and infrastructure; intermediate)
- `backend-engineer` — Backend Engineer (Software development; beginner)
- `frontend-engineer` — Frontend Engineer (Software development; beginner)
- `full-stack-engineer` — Full-Stack Engineer (Software development; intermediate)
- `software-engineer` — Software Engineer (Software development; beginner)
- `software-architect` — Software Architect (Software development; professional)
- `mobile-engineer` — Mobile Engineer (Mobile, desktop and games; beginner)
- `android-engineer` — Android Engineer (Mobile, desktop and games; beginner)
- `ios-engineer` — iOS Engineer (Mobile, desktop and games; beginner)
- `desktop-developer` — Desktop Developer (Mobile, desktop and games; beginner)
- `game-developer` — Game Developer (Mobile, desktop and games; beginner)
- `qa-engineer` — QA Engineer (Quality and performance; beginner)
- `test-automation-engineer` — Test Automation Engineer (Quality and performance; intermediate)
- `performance-engineer` — Performance Engineer (Quality and performance; advanced)
- `database-administrator` — Database Administrator (Data and databases; beginner)
- `database-engineer` — Database Engineer (Data and databases; intermediate)
- `data-engineer` — Data Engineer (Data and databases; intermediate)
- `data-analyst` — Data Analyst (Data and databases; beginner)
- `bi-developer` — BI Developer (Data and databases; intermediate)
- `data-scientist` — Data Scientist (Data and databases; intermediate)
- `ml-engineer` — ML Engineer (AI and machine learning; intermediate)
- `ai-engineer` — AI Engineer (AI and machine learning; intermediate)
- `ai-application-engineer` — AI Application Engineer (AI and machine learning; beginner)
- `ai-video-creator` — AI Video Creator (AI and machine learning; beginner)
- `ai-researcher` — AI Researcher (AI and machine learning; expert)
- `nlp-engineer` — NLP Engineer (AI and machine learning; advanced)
- `computer-vision-engineer` — Computer Vision Engineer (AI and machine learning; advanced)
- `cybersecurity-analyst` — Cybersecurity Analyst (Cybersecurity; beginner)
- `soc-analyst` — SOC Analyst (Cybersecurity; beginner)
- `security-engineer` — Security Engineer (Cybersecurity; intermediate)
- `application-security-engineer` — Application Security Engineer (Cybersecurity; intermediate)
- `penetration-tester` — Penetration Tester (authorised labs) (Cybersecurity; intermediate)
- `security-architect` — Security Architect (Cybersecurity; professional)
- `digital-forensics-analyst` — Digital Forensics Analyst (Cybersecurity; intermediate)
- `malware-analyst` — Malware Analyst (Cybersecurity; advanced)
- `reverse-engineer` — Reverse Engineer (Cybersecurity; advanced)
- `iam-engineer` — IAM Engineer (Cybersecurity; intermediate)
- `security-grc-specialist` — Security GRC Specialist (Cybersecurity; intermediate)
- `embedded-engineer` — Embedded Engineer (Hardware, embedded and emerging tech; intermediate)
- `firmware-engineer` — Firmware Engineer (Hardware, embedded and emerging tech; advanced)
- `iot-engineer` — IoT Engineer (Hardware, embedded and emerging tech; intermediate)
- `robotics-engineer` — Robotics Engineer (Hardware, embedded and emerging tech; advanced)
- `computer-hardware-engineer` — Computer Hardware Engineer (Hardware, embedded and emerging tech; advanced)
- `graphics-engineer` — Graphics Engineer (Hardware, embedded and emerging tech; advanced)
- `ar-vr-developer` — AR/VR Developer (Hardware, embedded and emerging tech; intermediate)
- `blockchain-engineer` — Blockchain Engineer (Hardware, embedded and emerging tech; intermediate)
- `gis-developer` — GIS Developer (Hardware, embedded and emerging tech; intermediate)
- `hpc-engineer` — HPC Engineer (Hardware, embedded and emerging tech; advanced)
- `quantum-computing-researcher` — Quantum Computing Researcher (Hardware, embedded and emerging tech; expert)
- `fintech-engineer` — FinTech Engineer (Industry specialisms; intermediate)
- `healthtech-engineer` — HealthTech Engineer (Industry specialisms; intermediate)
- `industrial-ot-engineer` — Industrial/OT Engineer (Industry specialisms; intermediate)
- `automotive-software-engineer` — Automotive Software Engineer (Industry specialisms; advanced)
- `technical-product-manager` — Technical Product Manager (Product, management and leadership; intermediate)
- `it-project-manager` — IT Project Manager (Product, management and leadership; intermediate)
- `it-consultant` — IT Consultant (Product, management and leadership; advanced)
- `solutions-architect` — Solutions Architect (Product, management and leadership; professional)
- `enterprise-architect` — Enterprise Architect (Product, management and leadership; professional)
- `technical-lead` — Technical Lead (Product, management and leadership; professional)
- `engineering-manager` — Engineering Manager (Product, management and leadership; professional)
- `technology-entrepreneur` — Technology Entrepreneur (Product, management and leadership; beginner)
- `research-software-engineer` — Research Software Engineer (Product, management and leadership; intermediate)

The taxonomy is synchronized from `mati-tech/mati-tech-academy` at the time of this update. Re-sync when the source file changes.
