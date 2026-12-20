# improvement.md — QA, security and improvement register

> Shared list of **findings** (confirmed defects, risks, gaps) and **test checklists**.
> - Add a finding when you observe something. Fix it in a PR that references its ID.
> - Never delete a finding. Move it to "Closed" with the PR and evidence.
> - The prioritised build plan lives in `AGENT.md` §8. This file says *what is wrong or unverified*.

## 1. Rules

1. Report only what you observed in code, tests or a running app. Label guesses as **Risk**.
2. Every finding has an ID, severity, status, a short reproduction or code pointer, and what "fixed" means.
3. No secrets, real CV content, phone numbers, addresses or personal emails here. Redact everything.
4. Never test by submitting real applications or by hammering job sources.

**Severity:**
- **Critical:** cross-user data exposure, secret leak, unauthorized submission, data loss.
- **High:** a core flow is broken, data is materially wrong, or a security control is missing.
- **Medium:** a degraded workflow, unreliable automation, or a missing quality gate.
- **Low:** cosmetic issues or minor friction.

**Status:** `Open` → `In progress (PR #)` → `Fixed (PR #, evidence)`; or `Won't fix (reason)`.

## 2. Open findings

| ID | Sev | Area | Finding | Done when | Task |
|---|---|---|---|---|---|
| P3-SCHEMA-001 | High | DB / auth | pgTAP covers two-user isolation, verification-status protection, signup trigger, Auth-user deletion cascades and backfill conflict handling. **Not covered:** public HTTP signup/session lifecycle. | Cascade and backfill pgTAP cases pass in CI; HTTP signup covered by E2E | T-02, T-11 |
| QA-001 | Medium | Quality | Node's native test runner covers matching logic; Playwright covers signup, profile, tracker, CV lifecycle and tenant isolation (PRs #28, #30). | Core browser suite passes against local Supabase and `next start`; retain failure traces and screenshots. Remaining broad accessibility coverage is tracked separately. | T-11, T-15 |
| PROC-001 | Medium | Process | Parallel agents opened three competing ingestion implementations (#6, #11, #12–#16) with different migrations. PR #5 (CV storage) went stale. | #16 merged; #6 and #11 closed; agents check open PRs before starting (AGENT.md §7) | T-00 |
| DATA-001 | Low | Tracker | `tracked_jobs` deduplicates on `lower(trim(original_url))`. Lowercasing the path can merge distinct URLs on case-sensitive hosts, and tracking params (`utm_*`) are not stripped, so the same job can be saved twice. | URL normalisation documented and tested (strip `utm_*`, keep path case), or the risk is accepted | — |

| DATA-003 | Low | Discovery | Lever's public postings API documents `on-site`, while the database enum uses `onsite`; older code lost this value. | Fixed by PR #23; CI and DB workflows passed on final head. | T-07 |
| DATA-004 | Low | Discovery | Greenhouse 404 previously returned `[]`, making a mistyped board token look like an empty employer board. | Fixed by PR #23; provider 404s raise board errors and mocked pytest/CI passed. | T-07 |
| SEC-001 | Medium | Discovery | Greenhouse `content` is HTML. `discovered_jobs.description` stores it raw. The Discover page strips tags and renders the remaining text as React text, never HTML. PR #38 adds a malicious-description browser fixture and verifies no script/image elements are rendered. | T-15 Playwright test passes against local Supabase and `next start`. | T-04, T-15 |
| SEC-002 | Low | Auth | The Supabase security advisor reports that leaked-password protection is disabled on `mati-tech-job-dev`. | Enabled, or accepted by the owner (feature may require a paid plan) | owner |
| OPS-003 | High | DB / deployment | The hosted dev migration ledger ends at `20261219080000`, while the repository includes T-18 migration `20261220160000`. The columns remain absent; PR #45 adds a legacy-query fallback and hides follow-up planning/overview until the schema is ready. | Owner-approved migration applied and verified; hosted migration ledger, columns, RLS and grants match the repository before deploying schema-dependent tracker code | T-20 |
| OPS-001 | Low | Hosting | The FastAPI Render service serves only `/health`, while the discovery worker runs as a CLI. A free-tier service sleeps and consumes free hours for no product value. | Owner decides: keep, repurpose or suspend | owner |
| OPS-002 | Medium | Discovery | Discovery migrations are applied to the hosted dev database, but the employer-board registry is empty and no scheduler is active, so no live listings are ingested. | First boards are reviewed and explicitly approved; scheduled ingestion is implemented and remains disabled until activation is authorized | T-05, T-06 |
| AUD-002 | High | Compliance | Each job source needs documented terms, permitted use, attribution, retention and rate limits before it is enabled. `catalog.py` records candidates only. | Every enabled `job_sources` row has `terms_url`, a review decision and a reviewer | T-06 |
| AUD-003 | High | Privacy | CV library, UUIDv4 validation, two-user browser tests, authenticated JSON export and password-confirmed account deletion with verified cleanup of the `cv-documents` bucket are merged (PRs #24, #29, #30, #32, #35; CI `50617708304`, DB `50617708343` green). Retention, malware scanning, backup window and Render service-role secret configuration remain unverified. Access JWTs remain valid until expiry after refresh-session revocation. | Define retention; document JWT lifetime; verify secret configuration without exposing values and confirm backup/restore settings before production CV release | T-09 follow-ups |

## 3. Closed findings

| ID | Closed | Resolution |
|---|---|---|
| IMP-011 User-controlled skill goals | 2026-12-20 | T-16 adds private, user-authored target skills and exact comparisons only against explicitly labelled skill facts; absence is shown as a manual review prompt, not a skill-gap verdict. |

| ID | Closed | Resolution |
|---|---|---|
| DATA-002 Application status history | 2026-12-19 | PR #25 added append-only `tracked_job_events`, owner-only reads, trigger-recorded status changes and set-once `applied_at`; pgTAP/CI passed and the dev migration was applied. |
| UX-017 Private application preparation notes | 2026-12-20 | T-17 adds owner-scoped editing of per-job preparation notes and Playwright coverage for persistence; prompts users to record their own evidence and questions without generated claims. |
|---|---|---|
| AUD-001 Repository inventory | 2026-12-19 | Full tree inspected; stack, commands and layout documented in `AGENT.md` §3–§4. |
| DEV-001 Reproducible web installs | 2026-12-19 | PR #21 commits `package-lock.json`; CI and Render build use `npm ci`; CI green. |
| UX-001 Fabricated public vacancies | 2026-12-19 | PR #20 replaces sample jobs and invented match scores with an honest product landing page; CI green. |
| P3 web build failure (PR #2) | 2026-12-18 | Fixed before merge; PR #2 CI run `50371337269` green. |
| Public EXECUTE on signup trigger function | 2026-12-18 | Revoked in migration `20261218181143`; security advisor clean. |
| Redundant `profile_facts_user_id_idx` | 2026-12-18 | Dropped in `20261218181219`. |
| Malformed pgTAP dollar-quotes (PR #10) | 2026-12-19 | Fixed with `$q$…$q$`; DB CI runs `50434300641`, `50434302079` green. |
| Auth callback redirected to the internal Render origin | 2026-12-19 | PR #9 uses `NEXT_PUBLIC_SITE_URL`; owner confirmed login works. |

## 4. Test checklists

Use these to write tests and acceptance checks. Tick an item only when it is covered by an automated test or by a recorded manual check (state which in the PR).

### Auth and profile
- [x] Unauthenticated users are redirected away from `/dashboard*` (server-side `getClaims` check).
- [x] Users cannot read or write another user's profile, facts or preferences (pgTAP).
- [x] Clients cannot set `profile_facts.verification_status` (pgTAP).
- [x] Deleting an account removes all owned rows (pgTAP; DB CI `50480863876`).
- [ ] Session expiry and sign-out behave safely in a browser (T-11).
- [x] Authenticated JSON export of profile, preferences, career facts, tracker, status history and CV metadata (PR #32; Playwright E2E). Original CV files remain individually downloadable from the private CV library.
- [ ] Account-wide deletion cleans up Storage objects before deleting Auth user.

### Tracker
- [x] Owner-only CRUD; `user_id` not updatable; invalid status rejected; duplicate URL rejected (pgTAP).
- [x] Add / duplicate / filter / status / delete verified in a browser (Playwright E2E, CI green on PR #38).
- [x] Status history retained (append-only events; PR #25, pgTAP and CI passed).
- [x] Per-job private preparation notes can be edited and reloaded (T-17 Playwright E2E).
- [x] Per-job next actions and optional follow-up dates persist, validate and remain owner-only (T-18 pgTAP + Playwright).
- [x] Application overview correctly groups overdue, upcoming and missing-next-action jobs and links to each application (T-19 unit + Playwright E2E, PR #42).

### Discovery
- [x] Connectors accept only valid board identifiers, reject non-HTTPS or foreign-host job URLs, and do not follow redirects (pytest).
- [x] Only enabled + approved sources/boards are fetched; listings visible only when published, redistributable, active and unexpired; browser roles cannot write (pytest + pgTAP, PR #16).
- [x] A failing board does not stop other boards, and its listings are left untouched (pytest, PR #16).
- [x] Provider-specific rate limits honoured (PR #23; mocked pytest and CI passed).
- [ ] Listing HTML cannot execute in the UI (T-04).
- [x] Every listing shows source name, original link and freshness (PR #22; CI + DB workflows green).
- [x] Missing salary/visa/location shown as Unknown (PR #22; CI + DB workflows green).

### Matching (T-10; PR #26 merged)
- [x] Deterministic baseline score and visible reason breakdown; missing/ambiguous data remains `unknown` (Node native tests, CI green).
- [x] Weighted role/work-mode/country/seniority baseline; required vs preferred distinction remains future work.

### CVs and generated documents (T-09, T-12)
- [x] Private bucket, owner-scoped paths and read policies; no browser write policies (PR #24 migration + pgTAP).
- [x] Upload extension/MIME/size/signature checks and 60-second owner-checked signed downloads (PR #24 implementation; follow-up validates canonical UUIDv4 IDs).
- [ ] Originals never overwritten; every generated claim traceable to a user fact.
- [ ] Account deletion cleans up Storage objects; retention policy documented and tested.

### Applications (T-12 and later)
- [ ] Nothing is submitted without explicit per-application approval.
- [ ] Legal, work-authorization, sponsorship, salary and demographic answers always require user input.
- [ ] Failed or uncertain submissions are never marked "submitted".

### Security, a11y, operations
- [ ] No secrets in Git history, client bundles or logs (scan before every release).
- [ ] Login and server actions rate-limited (Supabase Auth limits plus app-level limits for heavy actions).
- [ ] Keyboard navigation, visible focus and labelled form controls on every page; no overflow at 360 px.
- [ ] Scheduled jobs are idempotent and alert on failure; kill switch documented (T-05).

## 5. Improvement ideas (not scheduled)

| ID | Idea | Priority |
|---|---|---|
| IMP-001 | Missing-skill analysis on the match breakdown | High |
| IMP-003 | Re-post detection (same job, new URL) | High |
| IMP-007 | Saved searches with daily digest | High |
| IMP-009 | Answer vault for application forms (sensitive fields always confirmed) | High |
| IMP-002 | Company deduplication and watchlists | Medium |
| IMP-004 | CV-variant outcome analytics | Medium |
| IMP-005 | Salary normalisation with original values preserved | Medium |
| IMP-006 | Follow-up reminders (no automatic messages) | Medium |
| IMP-008 | Employer career-page discovery, only where permitted | Medium |
| IMP-010 | Multi-language CV and cover-letter versions with human review | Medium |
