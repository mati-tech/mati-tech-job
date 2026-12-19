# Improvement & QA Register — Mati-Tech Job Intelligence Platform

> **Purpose:** This is the shared test, review, and improvement backlog. QA agents add reproducible findings here. Implementation agents update each finding with a fix commit/reference and verification evidence. Do not silently remove findings.

## 1. Review rules

1. Read `AGENT.md` and inspect the current application before testing.
2. Test the actual running product and source code; do not report assumptions as observed defects.
3. Every finding must include a reproducible scenario, expected result, actual result, severity, environment, and evidence where possible.
4. Check for regressions after fixes. A code change alone is not proof of resolution.
5. Never include real passwords, API keys, CV contents, phone numbers, addresses, or other personal data in this file. Redact screenshots and logs.
6. Separate confirmed defects from suggestions, questions, and risks.
7. Respect job-board terms and source restrictions during testing. Do not test by mass-applying or submitting real applications.
8. Update the matching activity entry in `AGENT.md` after each review or implementation handoff.

## 2. Severity definitions

- **Critical:** account takeover, exposure of private CV/profile data, unauthorized application submission, secret leakage, or destructive data loss.
- **High:** core job discovery/matching broken, duplicate or materially incorrect applications, incorrect profile facts in generated documents, or major data integrity failure.
- **Medium:** important workflow degraded, incorrect filters/scores, unreliable scheduled ingestion, inaccessible key UI, or repeated failures with a workaround.
- **Low:** cosmetic issue, minor usability friction, non-critical copy or small performance concern.
- **Enhancement:** improvement request rather than a confirmed defect.

## 3. Finding template

Copy this block for each new finding:

```md
### [ID] Short descriptive title
- **Type:** Bug / Security / Privacy / Accessibility / Performance / UX / Data quality / Enhancement
- **Severity:** Critical / High / Medium / Low / Enhancement
- **Status:** Open / In progress / Fixed — needs verification / Verified / Won't fix
- **Phase / area:**
- **Environment:** commit, branch, browser/device, deployment and test data (no secrets)
- **Preconditions:**
- **Steps to reproduce:**
  1.
  2.
  3.
- **Expected result:**
- **Actual result:**
- **Evidence:** sanitized screenshot, log excerpt, test name or issue/PR link
- **Impact / risk:**
- **Suggested solution:**
- **Owner / assigned agent:**
- **Created:** YYYY-MM-DD
- **Updated:** YYYY-MM-DD
- **Fix reference:** commit / PR / files
- **Verification:** test run, result and date
```

## 4. Initial repository audit backlog

These are **not confirmed defects**. They are audit tasks because the repository's implementation has not yet been inspected.

### AUD-001 — Repository and application inventory
- **Type:** QA / Documentation
- **Severity:** Medium
- **Status:** In progress — blocked on recursive tree inspection
- **Phase / area:** P0 — Repository audit
- **Task:** Inspect all tracked files, branches, framework, dependencies, scripts, tests, deployment configuration and existing functionality.
- **Progress (2026-12-18):** Confirmed default branch `main`; branch search returned only `main`; README contains only the project title; expected root manifests/configuration were not found at their known paths. Recent commit history shows the README and planning/specification documentation commits. The available GitHub connection cannot enumerate the recursive repository tree, so nested files and the full tracked-file inventory remain unverified. No runnable app/test commands have been identified.
- **Blocker / resolution:** Obtain a recursive tree listing (e.g. `git ls-tree -r --name-only main`) or repository archive, then inspect nested files and deployment configuration.
- **Acceptance:** Document the real stack, run instructions, test commands, architecture and known limitations in `AGENT.md` or repository documentation.
- **Owner / assigned agent:** Repository Scout
- **Created:** 2026-12-18

### AUD-002 — Job-source terms and technical permissions
- **Type:** Compliance / Data quality
- **Severity:** High
- **Status:** Open
- **Phase / area:** P0 / P4 / P9
- **Task:** For every proposed job source, verify official documentation, permitted API/MCP use, rate limits, attribution, storage/retention, geographic coverage and whether automated applications are permitted.
- **Acceptance:** Maintain a source register with evidence and a clear allow/reject decision. Search permission must not be interpreted as permission to submit applications.
- **Owner / assigned agent:** Job-Source Engineer
- **Created:** 2026-12-18

### AUD-003 — Personal-data threat model
- **Type:** Security / Privacy
- **Severity:** Critical
- **Status:** Open
- **Phase / area:** P2 / P3 / P7 / P8
- **Task:** Map storage and access paths for CVs, contact details, profile facts, credentials, generated documents and application history.
- **Acceptance:** Document encryption, access control, retention, deletion/export, log redaction, backups and incident response. Verify no private files or secrets are committed.
- **Owner / assigned agent:** QA/Security Engineer
- **Created:** 2026-12-18

## 5. Functional test checklist

### Authentication and profile
- [ ] Unauthenticated users cannot access private dashboard, CVs, profile or application history.
- [ ] Session expiry, logout and account recovery behave safely.
- [ ] Profile edits are validated and persisted correctly.
- [ ] Unknown work-authorization or language facts remain explicitly unknown.
- [ ] User can export and delete personal data as documented.

### Job ingestion and discovery
- [ ] Each connector has a documented permission basis and source-specific rate limit.
- [ ] Scheduled daily ingestion runs at the configured time and timezone.
- [ ] One source failure does not stop other source imports.
- [ ] Retries use backoff and do not create duplicate jobs.
- [ ] Canonical URL/source ID deduplication works.
- [ ] Expired, closed and stale listings are marked accurately.
- [ ] Source name, original URL and fetched timestamp are visible.
- [ ] External listing content is treated as untrusted input.
- [ ] Worldwide, remote, hybrid, onsite, country, language and seniority filters work.
- [ ] Missing salary or visa details are displayed as unknown, not invented.

### Classification and matching
- [ ] IT categories are correct and user-correctable.
- [ ] Backend, frontend, full-stack, mobile, QA, DevOps, data, AI and security roles are distinguished.
- [ ] Required skills and preferred skills are separated.
- [ ] Match score has a visible explanation and evidence.
- [ ] Missing mandatory requirements affect the score appropriately.
- [ ] Missing data is not treated as a confirmed mismatch or pass.
- [ ] User feedback changes future ranking predictably.

### CV library and generated documents
- [ ] Multiple role-specific CVs can be uploaded, created, tagged and versioned.
- [ ] Original/master CV cannot be overwritten by tailoring.
- [ ] Correct CV variant is recommended for the job and can be overridden.
- [ ] Generated documents preserve verified dates, titles, employers, education and skill levels.
- [ ] No fabricated qualifications, experience, metrics or certifications appear.
- [ ] User can preview, edit, download and approve each generated document.
- [ ] PDF/DOCX output has correct layout, links, fonts and selectable text.
- [ ] Personal files are private and download links expire.

### Application preparation and tracking
- [ ] Each application is linked to the exact job, source, CV version and cover-letter version.
- [ ] Draft answers are editable and supported by verified facts.
- [ ] The user sees the destination domain and final application details before submission.
- [ ] No application is submitted without explicit per-application approval.
- [ ] Legal declarations, work authorization, sponsorship and demographic questions require user input.
- [ ] A failed or uncertain submission is never falsely marked as submitted.
- [ ] Duplicate application attempts are prevented or clearly warned.
- [ ] Submission time and confirmation evidence are recorded only when verified.

## 6. Security and privacy test checklist

- [ ] Authorization checks prevent cross-account access (IDOR).
- [ ] Secrets are absent from Git history, frontend bundles, logs and error responses.
- [ ] CV and generated-file storage is private by default.
- [ ] Uploads validate file size, extension and actual content type.
- [ ] Signed file URLs expire and cannot access unrelated files.
- [ ] Rate limits and abuse protections exist for login, search and AI endpoints.
- [ ] CSRF, XSS, SQL injection, SSRF and unsafe file handling are reviewed.
- [ ] External job descriptions cannot override system/agent instructions (prompt injection).
- [ ] Personal data is redacted from telemetry and exception logs.
- [ ] Backups and deletion workflows are tested.
- [ ] AI providers receive only the minimum personal data necessary.
- [ ] User consent and automation scope are explicit and revocable.

## 7. Accessibility, UX and performance

- [ ] Core flows work on mobile, tablet and desktop.
- [ ] Keyboard navigation and visible focus are supported.
- [ ] Forms have labels, validation messages and accessible error summaries.
- [ ] Color contrast and text scaling are usable.
- [ ] Loading, empty, offline, error and retry states are clear.
- [ ] Search and filters remain responsive with a large job dataset.
- [ ] Long descriptions and generated documents remain readable.
- [ ] Timezones and date formats are displayed consistently.
- [ ] Dashboard explains why a job is recommended and what action is next.

## 8. Automation and reliability

- [ ] Daily scheduler handles missed runs and restarts safely.
- [ ] Jobs are idempotent and can be retried without duplicate side effects.
- [ ] Connector health, quota, latency and error rates are observable.
- [ ] Queue failures and dead-letter jobs can be inspected and replayed safely.
- [ ] Database migrations are reversible or have a documented recovery plan.
- [ ] Production secrets are configured outside the repository.
- [ ] Health checks, backups, alerts and recovery runbooks exist.

## 9. Improvement ideas backlog

Ideas to evaluate after the core product works; prioritize with evidence and owner approval.

| ID | Improvement | Priority | Status | Notes |
|---|---|---|---|---|
| IMP-001 | Explainable match-score breakdown with missing-skill analysis | High | Proposed | Helps user decide whether to apply |
| IMP-002 | Company deduplication and company watchlists | Medium | Proposed | Avoid repeated listings across ATS sources |
| IMP-003 | Job freshness and re-post detection | High | Proposed | Detect old jobs reposted with changed URLs |
| IMP-004 | CV variant performance analytics | Medium | Proposed | Compare interview outcomes by CV version |
| IMP-005 | Salary normalization across currencies and pay periods | Medium | Proposed | Preserve original values and show conversion timestamp |
| IMP-006 | Application follow-up reminders | Medium | Proposed | User-controlled reminders; no automatic messages |
| IMP-007 | Search alerts by role family and technology stack | High | Proposed | Daily digest and immediate high-match alerts |
| IMP-008 | Employer/ATS career-page discovery | Medium | Proposed | Only where permitted and documented |
| IMP-009 | Application form field vault with user-approved answers | High | Proposed | Sensitive fields require confirmation |
| IMP-010 | Multi-language CV and cover-letter versions | Medium | Proposed | Human review for translation quality |

## 10. QA review history

Append a dated entry for every review. Do not erase previous results.

### Entry template

```md
#### YYYY-MM-DD — QA agent / reviewer
- **Commit / branch / deployment tested:**
- **Areas tested:**
- **Test suites and commands:**
- **Summary:** passed / failed / blocked
- **New findings:** IDs
- **Previously open findings rechecked:** IDs and results
- **Security/privacy observations:**
- **Performance/accessibility observations:**
- **Recommended next actions:**
- **Handoff to:**
```

### Initial status — 2026-12-18
- No application code has been audited or executed yet.
- AUD-001, AUD-002 and AUD-003 are open audit tasks, not confirmed defects.
- Functional/security checklists are pending implementation.
- No product-quality score is assigned until a reproducible test pass is completed.


### 2026-12-18 — Partial repository audit
- **Commit / branch / deployment tested:** Current default branch `main`; repository commit history inspected through the GitHub connection. No deployment tested.
- **Areas tested:** Repository metadata, branch search, recent commit history, README and known root configuration/manifest paths.
- **Test suites and commands:** No application test command available or verified; no code was executed.
- **Summary:** Blocked / partial. Default branch is `main`; branch search returned only `main`; README contains only the repository title; expected root manifests and deployment files were not found at the checked paths.
- **New findings:** No confirmed software defects. AUD-001 remains in progress because the connector does not provide recursive tree listing; nested files cannot be ruled out.
- **Previously open findings rechecked:** AUD-001 progressed from Open to In progress; AUD-002 and AUD-003 remain open.
- **Security/privacy observations:** No application code or secrets were reviewed; security posture remains unknown.
- **Performance/accessibility observations:** Not applicable; no running application identified.
- **Recommended next actions:** Obtain a recursive tracked-file listing or repository archive, inspect all nested files, then identify stack, test commands and deployment configuration.
- **Handoff to:** Repository Scout / project owner.


### 2026-12-18 — Initial P2 foundation verification
- **Commit / branch / deployment tested:** Branch `feat/p2-foundation`; CI run 50279669057 queued. No deployment tested.
- **Areas tested:** API health and API-root endpoints; frontend scaffold, environment configuration and Render/CI definitions reviewed.
- **Test suites and commands:** Local API test suite executed with `python -m pytest -q`: 2 passed using the container's preinstalled FastAPI/httpx/pytest versions. This does not yet verify the exact pinned dependency set in `pyproject.toml`. GitHub Actions is pending for frontend typecheck/build and exact API dependencies.
- **Summary:** Partial pass; API smoke tests passed locally. Full CI and production build are not yet verified.
- **New findings:** No confirmed defects. The frontend and API are scaffolding only; live jobs, auth, database/RLS, CV workflows and application submissions do not exist yet.
- **Previously open findings rechecked:** AUD-001 remains partially blocked on recursive tree listing; AUD-002 and AUD-003 remain open.
- **Security/privacy observations:** Supabase SSR factories use the publishable key; no service-role key is exposed. Authentication, RLS, private storage and tenant-isolation policies remain unimplemented and must be completed before user data is accepted.
- **Performance/accessibility observations:** Responsive layout and basic mobile navigation are included; no automated accessibility, performance or device testing has been run.
- **Recommended next actions:** Inspect CI run 50279669057, fix any failures, generate/commit lockfiles, validate Render Blueprint, then implement P3 with explicit RLS and tenant-isolation tests.
- **Handoff to:** Foundation/QA agent.


### 2026-12-18 — Foundation CI recheck
- **Commit / branch / deployment tested:** `feat/p2-foundation`; GitHub Actions run 50279669057.
- **Areas tested:** Web dependency install, TypeScript typecheck, Next.js production build, API dependency install and API tests.
- **Test suites and commands:** Web `npm install`, `npm run typecheck`, `npm run build`; API `pip install -e ".[dev]"`, `python -m pytest`.
- **Summary:** Passed. Both CI jobs completed successfully.
- **New findings:** No new confirmed defects. The earlier run 50279516745 had a web setup failure because setup-node npm caching expected a lockfile; the cache setting was removed and the subsequent run passed.
- **Previously open findings rechecked:** AUD-001 remains partially blocked; AUD-002 and AUD-003 remain open.
- **Security/privacy observations:** No production credentials configured; authentication/RLS/storage policies remain future work.
- **Performance/accessibility observations:** Build success only; no runtime, accessibility or load test performed.
- **Recommended next actions:** Commit lockfiles, validate Render Blueprint, then implement Supabase authentication/profile and RLS with cross-tenant tests.
- **Handoff to:** P3 backend/auth agent.


### 2026-12-18 — P2 merge and P3 authentication PR status

- **Merged foundation:** PR #1 (https://github.com/mati-tech/mati-tech-job/pull/1), merge commit `654faaff94cc99733eafeaf3e521a865c798c539`.
- **P2 CI evidence:** GitHub Actions run `50280177451` completed successfully.
- **Open P3 work:** PR #2 (https://github.com/mati-tech/mati-tech-job/pull/2) remains a draft and is not merged.
- **P3 CI evidence:** run `50280306539`: API tests passed; web typecheck passed; Next.js production build failed. This is a confirmed CI failure, not yet diagnosed in this log. Keep P3 open until corrected and the full workflow passes.
- **Scope:** PR #2 adds authentication UI/server actions and session handling only; it does not apply database migrations or configure a live Supabase project.
- **Deployment:** no Render deployment was performed. No Supabase project/database was changed.
- **Next actions:** inspect the failing web build logs, fix the root cause, rerun the full CI workflow, then review and merge PR #2 only after green checks.


## 11. P3 implementation verification

### P3-SCHEMA-001 — Profile schema and tenant-isolation verification
- **Type:** Security / Privacy / Database
- **Severity:** Critical
- **Status:** Partially verified — automated pgTAP two-user profile/fact/preference RLS suite passed; Auth HTTP signup, backfill preservation and Auth-user deletion cascade remain uncovered
- **Phase / area:** P3 — Database, authentication and profile
- **Environment:** Branch `feat/p3-profile-data`; migration `supabase/migrations/20261218000100_profile_schema.sql`
- **Preconditions:** Apply the migration to an isolated Supabase development project with two disposable test accounts.
- **Steps to reproduce:**
  1. Apply the profile schema migration.
  2. Authenticate as User A and create/read/update profile, fact and preference rows.
  3. Attempt to access User B's rows by known UUID.
  4. Attempt to insert or update a fact with `verification_status = 'verified'`.
  5. Repeat read/write attempts anonymously.
- **Expected result:** Authenticated users can access only their own rows; anonymous access is denied; client roles cannot self-assign verified status; signup creates one profile; existing users are backfilled without overwrites.
- **Actual result:** Applied to isolated Supabase development project `mati-tech-job-dev`. Manual transactional checks confirmed own-profile visibility, cross-profile invisibility for two disposable users, own-fact insert/read, no client UPDATE privilege on verification status, and anonymous table access denial. Security scan is clean after revoking direct EXECUTE on trigger-only functions. The local pgTAP suite now covers profile/fact/preference ownership, cross-user isolation, own-row updates, verification-status protection, invalid work-mode rejection, signup-trigger profile creation and anonymous denial. Public Auth HTTP signup, existing-user backfill preservation and Auth-user deletion cascade still lack dedicated tests.
- **Evidence:** Migration and application/verification notes in `supabase/README.md`.
- **Impact / risk:** A policy or grant error could expose private career data across accounts. Do not deploy this migration to production until the isolation matrix passes.
- **Suggested solution:** Add database-backed migration tests (including two-user RLS cases), execute on staging and record sanitized results.
- **Owner / assigned agent:** QA/Security Engineer
- **Created:** 2026-12-18
- **Updated:** 2026-12-18
- **Fix reference:** `feat/p3-profile-data`
- **Verification:** Initial manual development checks passed on 2026-12-18; full automated CRUD/preferences/Auth API matrix remains pending.


### Entry — 2026-12-18 — P3 profile schema verification
- **Commit / branch / deployment tested:** PR #3 branch `feat/p3-profile-data`; isolated Supabase project `mati-tech-job-dev` in Frankfurt. Production not modified.
- **Areas tested:** Migration application, table/RLS/policy definitions, two-user profile isolation, fact insert/read, verification-status privileges, anonymous table privileges, Supabase security checks.
- **Test suites and commands:** Supabase migration runner; catalog inspection queries; transactional SQL with two disposable Auth identities and rollback; Supabase security issue scan.
- **Summary:** Initial manual security checks passed. All three tables have RLS enabled; two users saw only their own profile; User B saw no User A facts/preferences; own fact/preference insert/read worked; authenticated role cannot update verification status; anonymous role has no table access. Security scan returned no findings after follow-up hardening.
- **New findings:** Removed redundant index identified by performance linter. No remaining security-linter findings.
- **Previously open findings rechecked:** P3-SCHEMA-001 remains in progress until full CRUD and preferences isolation tests are automated.
- **Security/privacy observations:** Trigger-only functions no longer executable by anon/authenticated; temporary test rows were rolled back.
- **Performance/accessibility observations:** Removed redundant `profile_facts_user_id_idx` because composite index already begins with `user_id`.
- **Recommended next actions:** Add automated DB-backed RLS tests for two-user CRUD, preferences and anonymous access; then integrate profile UI after auth PR #2 is resolved.
- **Handoff to:** P3 backend/QA.


## 12. P3 release verification — authentication and profile UI

### 2026-12-18 — Authentication/profile merge verification
- **Commits merged to main:** PR #3 profile schema/RLS merge `2042ca12d6a3161a3dcad486c1922631f227e968`; PR #2 authentication merge `d25aedbe3155850662a68bc9a794770e757ca9fa`.
- **CI evidence:** PR #2 fresh CI run `50371337269` passed API tests and web typecheck/build; database run `50371337295` passed local Supabase migrations and pgTAP/RLS tests.
- **Deployment:** No production deployment. Isolated development project only.

### P3-UI-001 — Private profile management
- **Type:** Functional / Security / Privacy
- **Severity:** High
- **Status:** Implemented in draft PR #4; CI pending at review time.
- **Scope:** Editable profile identity/headline/summary/country/timezone; role/location/seniority/employment/language/work-mode preferences; add/list/delete career facts.
- **Security design:** Server actions derive owner ID from validated Supabase claims. RLS remains authoritative. Fact creation does not accept verification status; work modes are allowlisted; fact deletion filters by both fact ID and authenticated user ID.
- **Files:** `apps/web/src/app/dashboard/page.tsx`, `apps/web/src/app/dashboard/profile-actions.ts`, `apps/web/src/app/globals.css`.
- **PR:** https://github.com/mati-tech/mati-tech-job/pull/4
- **Outstanding verification:** Await fresh web typecheck/build and database workflow. Add browser-level authenticated CRUD tests when the E2E harness is available. Check loading/error behavior in a real browser before release.
- **Next:** Complete private CV Storage design and implementation only after this PR passes CI; use a private bucket, user-scoped object paths and short-lived authorized downloads. Do not expose service-role credentials to the browser.

### Remaining P3 release gates
- Public Auth HTTP signup/verification flow coverage.
- Existing-user profile backfill preservation test.
- Auth-user deletion cascade test for profile, facts and preferences.
- Private CV Storage bucket, policies, file validation and signed-download authorization.
- Hosted development end-to-end smoke test after local CI passes.


## 12. Phase 4 implementation and release review — 2026-12-18

### P4-UI-001 — Profile and job-preference management
- **Type:** Functional / Privacy / UX
- **Severity:** High
- **Status:** Implemented and merged; runtime verification pending
- **Phase / area:** P4 — Profile management
- **Environment:** PR #4 merged to `main`; merge commit `669f2d834e9bb45a8a18cb0c55cf88abab145dd1`.
- **Scope:** Edit display name, headline, summary, country code and timezone; edit target roles, countries, seniority, employment types, languages and work modes; add/list/delete career facts.
- **Security design:** Authenticated server actions derive user ID from verified claims; RLS remains authoritative; fact creation cannot set verification status; work modes are allowlisted; deletion is constrained by fact ID and owner ID.
- **Evidence:** [PR #4](https://github.com/mati-tech/mati-tech-job/pull/4); files include `apps/web/src/app/dashboard/page.tsx`, `apps/web/src/app/dashboard/profile-actions.ts` and `apps/web/src/app/globals.css`.
- **Verification limitation:** Workflow lookup for merge commit returned no runs. No hosted browser test was executed. Verify profile save, preferences save, fact create/delete, validation, sign-out and cross-account isolation using disposable staging accounts.

### DEP-001 — Hosted development preview
- **Type:** Deployment / Operations
- **Severity:** Medium
- **Status:** Provisioned on Render free tier; monitor availability and free-tier limits
- **Observed state:** Frontend and API services are provisioned. Frontend URL: https://mati-tech-jobs-web-4brd.onrender.com. The authentication callback redirect fix is deployed.
- **Risk:** Free-tier services may sleep or have resource/availability limits; this is a development preview, not a production-readiness claim.
- **Cost note:** Both services were configured on the free tier; usage and plan changes should be reviewed before any upgrade.
- **Next action:** Keep deployment documentation current, verify service health during feature releases, and obtain explicit approval before paid upgrades or production changes.

### Review entry — 2026-12-18
- **Commit / deployment tested:** PR #4 merge commit `669f2d834e9bb45a8a18cb0c55cf88abab145dd1`; no hosted deployment.
- **Areas reviewed:** PR metadata, dashboard implementation summary, server-action design, Blueprint and Render service inventory.
- **Tests:** Workflow lookup returned no runs for the merge commit; no local execution or browser test was performed.
- **Summary:** P4 implementation merged; runtime acceptance and deployment remain unverified.
- **Next actions:** Fresh CI, browser smoke tests, private CV Storage, then cost-reviewed staging deployment.


## 11. P5 — Personal job tracker implementation review (2026-12-19)

### P5-001 — Manual job capture and application pipeline
- **Type:** Enhancement
- **Severity:** High
- **Status:** Implemented in pending PR #10 — needs CI and runtime verification
- **Phase / area:** P5 — Job discovery and application tracking
- **Scope:** Add private job records with title, company, original URL, location, work mode, notes and status; provide owner-only CRUD, URL deduplication, filters and summary counts.
- **Security design:** user_id is derived from verified Supabase claims in server actions; RLS enforces row ownership; client grants do not permit changing user_id; anonymous access is denied.
- **Files:** apps/web/src/app/dashboard/jobs/page.tsx, apps/web/src/app/dashboard/jobs/actions.ts, supabase/migrations/20261219090000_tracked_jobs.sql, supabase/tests/profile_rls.test.sql, apps/web/src/app/globals.css.
- **PR:** https://github.com/mati-tech/mati-tech-job/pull/10
- **Verification outstanding:** GitHub Actions typecheck/build/API/database tests; local migration reset and pgTAP; browser smoke test for add/filter/status/delete.
- **Limitations:** Manual job capture only; automatic discovery, source compliance review, matching and status history are not part of this increment.


### Review entry — 2026-12-19 (PR #10 database test correction)
- **Commit reviewed:** `cfbbc783c15f051fb9ead25ac11a2f0165c2b3fd` failed the pgTAP workflow because eight SQL test arguments had malformed dollar-quote delimiters; the migration itself applied successfully in the isolated CI Supabase stack.
- **Correction:** Replaced the malformed delimiters with explicit `$q$...$q$` tags in all eight affected test arguments. The assertion count remains 36 and matches `plan(36)`.
- **Current commit:** `504739566cabafe2b475b6e522d24c852982ac5c`.
- **Verification status:** Fresh push and pull-request workflows have been queued/running; no pass is claimed yet. Frontend typecheck/build and API tests passed on the immediately preceding commit, but must be rerun on the latest commit.
- **Release boundary:** PR #10 remains a draft and is not merged. The tracked_jobs migration has not been applied to hosted Supabase.


### Review entry — 2026-12-19 (PR #10 latest-head CI and database verification)
- **Commit tested:** `fdccc44009a6173b2a48a829c3fea30821a4ccc7`.
- **PR CI:** run `50433891374` completed successfully; web typecheck/build and API tests both passed.
- **Database CI:** run `50433891380` completed successfully; isolated Supabase startup, migrations and pgTAP/RLS tests passed. All 36 planned assertions executed.
- **Review metadata:** PR #10 is still open and draft; no review threads or review submissions were returned by GitHub at this check.
- **Remaining verification:** Browser smoke tests for adding a job, duplicate URL handling, search/status filters, status update, delete and cross-account isolation. CI uses an isolated local Supabase stack; hosted development Supabase remains unchanged.
- **Risk/release boundary:** Do not merge or deploy based on CI alone. Keep PR #10 draft until browser acceptance is recorded and owner explicitly approves release.


### 2026-12-19 — P5 merge and hosted development migration
- **PR / commit:** PR #10 merged as `b052351ee9ddc9e23be72fb658d1c3224252cb44`; tested head `bc244e4b48d0841a353d9778113071164c3f23d8`.
- **CI:** frontend/API runs `50434300639` and `50434302105` passed; database runs `50434300641` and `50434302079` passed, including isolated migration and pgTAP/RLS tests.
- **Hosted database:** owner approved the development migration. Applied `tracked_jobs` to `mati-tech-job-dev` (Frankfurt); Supabase migration history version `20261219025707`.
- **Verification:** table exists; RLS enabled; four owner-only policies; anon SELECT denied; authenticated SELECT allowed; authenticated cannot update `user_id`; three indexes present.
- **Outstanding:** browser-level acceptance for add, duplicate rejection, filters, status update, delete and cross-account isolation. No Render deployment performed.
- **Security observation:** Supabase reports leaked-password protection disabled as a project-level warning; unchanged by this migration.


### 2026-12-19 — Global job discovery connector foundation

- Added provider-neutral async connectors for Greenhouse and Lever public employer job boards.
- Normalizes job IDs, title, company, location, workplace type, description, canonical URL, publication timestamp, and retrieval timestamp.
- Validates employer board identifiers and returned listing URLs; uses bounded timeouts and does not follow redirects.
- Added a source capability catalogue covering ATS career pages, aggregators, specialist/remote boards, and government services. Providers with unresolved commercial reuse terms are explicitly marked for permission review; aggregators require credentials and provider-specific licensing/attribution review.
- Added connector and catalogue tests. CI result is pending.
- **Not included:** scheduled discovery, board-directory population, durable database ingestion, migration, paid API access, or Render Cron deployment. No production or hosted development resources changed.
- **Next review:** Verify CI; then design the durable source/job ingestion schema and daily worker. Do not activate Render Cron without separate explicit approval.

## P6 — Permission-aware job ingestion storage (2026-12-19)

- **Status:** Implemented in PR #14; CI pending at time of handoff.
- **Scope:** Add `job_sources`, `employer_boards`, and `discovered_jobs` storage with source permission metadata, employer-board provenance, normalized listing fields, source-level idempotency, freshness/expiry fields, and lifecycle status.
- **Security:** Registry and board evidence are service-role-only. Authenticated users can read only active, unexpired listings explicitly marked published and redistributable. Browser roles cannot write shared listings; anonymous users cannot read them.
- **Tests:** Added pgTAP coverage for duplicate source IDs, allowed listing visibility, hidden restricted/draft/stale listings, registry privacy, browser write denial, and anonymous denial.
- **Limitations:** Canonical URLs are indexed but cross-source reconciliation is not yet implemented. No worker, hosted migration, scheduled scan, Render Cron, paid provider, or deployment is included.
- **Next:** Verify CI; then implement idempotent ingestion/upsert and stale-job reconciliation in a separately reviewed worker module.

