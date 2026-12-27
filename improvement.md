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
| QA-004 | Medium | Workspace UX | Submit actions provide no immediate pending/disabled feedback, so users cannot tell whether sign-in, profile, tracker, Discover or CV actions were received; interaction states are inconsistent. Fix in progress in PR #89. | Shared action buttons show an accessible spinner and action-specific pending label; success/error feedback remains visible; keyboard focus, pressed, hover and reduced-motion states are consistent; representative browser tests cover the behavior. | T-48 |

| DATA-007 | High | Eligibility | Country eligibility does not yet fully model work authorization, sponsorship, timezone, language and relocation conditions. | Add sourced, dated fields and tests; unknown remains explicit and separate from match score. | T-43 |
| MATCH-001 | High | Matching | **Partially addressed (PR #111/T-63):** role-function aliases (developer/engineer/programmer, front/back/full-stack spelling) and seniority synonyms (jr/graduate/entry-level→junior, intermediate→mid, sr→senior) now normalize before matching. Still open: skill-concept aliases, employment-type scoring (no component yet), and required-vs-preferred requirements. | Reviewed mappings for all paths; fixtures cover internship/graduate through senior and FT/PT/contract/freelance; explanations distinguish confirmed, missing and unknown evidence. | T-44 |
| PROF-001 | High | Candidate evidence | Candidate project records require personal-contribution confirmation; unverified facts must not support first-person CV/application claims. | Claims trace to user-confirmed facts and confirmed project contribution; unknown facts are asked, never inferred. | T-45 |
| OPS-004 | High | Operations | Backup/restore, source health alerts, rate limits and recovery procedures are not fully verified; dev preview is not production readiness. | Test restore, alerting, idempotency, rate limits, kill switch and release rollback. | T-46 |
| SEC-004 | High | CV privacy | CV upload checks extension/MIME/size/signature but do not perform malware scanning. Scanning is deferred for personal-use scope. | Add malware scanning and quarantine before other users' uploads or public multi-user rollout. | T-47 |
| DATA-005 | High | Discovery / eligibility | Remote workplace type did not establish which countries an employer accepts. | Fixed in PR #67: explicit `unknown`, `worldwide` and `restricted` states; dated HTTPS evidence required for non-unknown states; restricted roles require a country allow-list. New and existing rows default to unknown. Final-head CI `50913453753` / `50913462073` and DB/RLS `50913453393` / `50913462034` passed. Hosted schema migration applied 2026-12-23; existing 11 listings correctly remain unknown pending evidence. | T-32 |
| QA-003 | Medium | Discovery quality | Repository-level request semantics for stale-listing reconciliation are not directly tested; worker tests alone cannot prove the database filter and update payload. | T-37 adds mocked HTTP contract coverage for board scope, active status, age cutoff, unpublishing, failed-scan safety and empty-registry retention cleanup. | T-37 |
| QA-002 | Medium | Matching | Role matching used raw substring containment, which could produce false positives such as `Java` matching `JavaScript`. | Fixed in PR #65: Unicode-aware normalized phrase boundaries avoid substring collisions and preserve punctuation-sensitive terms. Unit tests cover Java/JavaScript and C++/C#; CI `50783054664` and DB/RLS `50783054788` passed on final PR head. | T-30 |
| QA-001 | Medium | Quality | Node's native test runner covers matching logic; Playwright covers signup, profile, tracker, CV lifecycle, export/deletion, discovery safety/responsiveness and tenant isolation (PRs #28, #30, #35, #38). | T-31 (PR #66) covers keyboard operation of the match disclosure; T-36 (PR #73) verifies keyboard focus order through Discover filters and listing actions. Retain CI traces/screenshots and continue broad page-wide keyboard and screen-reader coverage. | T-11, T-15, T-31, T-36 |
| DATA-001 | Low | Tracker | The existing `lower(trim(original_url))` uniqueness rule could conflate case-sensitive paths and treat tracking-only URL variants as different jobs. | Fixed in PR #64: trigger-maintained `normalized_url` preserves the original employer URL, removes fragments/common tracking parameters, normalizes scheme/host case and preserves path case/meaningful query parameters. Final-head CI `50771591504` and DB/RLS `50771591729` passed; hosted migration remains a separate owner-approved operation pending OPS-003 reconciliation. | T-29 |
| EMAIL-001 | High | Email assistant / risk | Sending applications from the user's own mailbox can get the account flagged as spam, and then real messages land in spam too. | T-45 enforces a daily cap (default 10), one email per job, no tracking pixels, plain personal messages, approval per send. | T-45 |
| EMAIL-002 | High | Email assistant / privacy | Mailbox access (OAuth tokens or app passwords) is the most sensitive credential the app would hold, and reply bodies are personal data. | Credentials encrypted and server-only; watcher reads only threads the app sent; no full bodies stored; disconnect and account deletion remove credentials (pgTAP + tests). | T-44, T-46 |
| EMAIL-003 | Medium | Email assistant / AI safety | HR emails and pasted vacancies are untrusted text that may carry prompt-injection content. | Classifier limited to a fixed label set; injection fixtures in tests; email text can never trigger actions. | T-47 |
| SEC-002 | Low | Auth | Supabase security advisor reports leaked-password protection disabled on `mati-tech-job-dev`. | Enabled, or explicitly accepted by the owner (feature may require a paid plan). | owner |
| SRC-002 | Medium | Coverage | Non-corporate fields (healthcare, skilled trades, retail-floor, in-person hospitality) are still not covered — current sources (ATS + Arbeitnow) are professional/office roles. Bundesagentur would cover them but its API blocks the worker's cloud IP (403). | Either run the discovery worker from a German/EU network/proxy so Bundesagentur works, or obtain a paid Adzuna commercial licence (the adapter would be built inert until the key is added). Owner decision. | owner |
| OPS-003 | Medium | DB / deployment | T-18 schema is applied and verified on hosted dev, but Supabase recorded `20261220150736` while the original merged repository migration filename is `20261220160000_tracked_job_follow_up.sql`. This history mismatch may affect future remote migration pushes; PR #45 fallback remains safe for any environment still missing the fields. | Reconcile the hosted migration history and repository sequence using a supported migration-repair procedure; do not edit the merged SQL or modify the ledger manually. | T-18 / ops |
| OPS-001 | Low | Hosting | FastAPI Render service serves only `/health`, while discovery worker runs as a CLI. The free-tier service sleeps and consumes free hours for no product value. | Owner decides whether to keep, repurpose or suspend it. | owner |
| AUD-002 | High | Compliance | Each job source needs documented terms, permitted use, attribution, retention and rate limits before it is enabled. `catalog.py` records candidates only. | Every enabled `job_sources` row has terms, a review decision and a reviewer. | T-06 |
| AUD-003 | High | Privacy | CV library, UUIDv4 validation, two-user browser tests, authenticated JSON export and password-confirmed account deletion with verified cleanup of the `cv-documents` bucket are merged (PRs #24, #29, #30, #32, #35). The owner-approved CV retention rule is documented: retain until user-initiated deletion, with no automatic expiry. Malware scanning is not implemented and is tracked as in progress but deferred while the platform is personal-use only; it is required before other users can upload CVs or public access. Backup window and Render service-role secret configuration remain unverified. Access JWTs remain valid until expiry after refresh-session revocation. | Document JWT lifetime; verify secret configuration without exposing values and confirm backup/restore settings. Add malware scanning before multi-user/public CV uploads. CV retention decision is closed: retain until user deletion, no automatic expiry. | T-09 follow-ups |

## 3. Closed findings

| ID | Closed | Resolution |
|---|---|---|
| OBS-001 | 2026-12-27 | No product analytics (flying blind on traffic/funnel). Added first-party, cookieless, PII-free analytics (T-69/T-70, PRs #119/#120): events table + collect endpoint + page_view beacon + `/admin/analytics` dashboard. Hosted table applied. Only `page_view` emitted so far; deeper funnel events can be wired later. |
| SRC-001 | 2026-12-27 | Cross-industry broadening: added the free Arbeitnow aggregator (T-67/T-68, PRs #116/#117), enabled it, and ingested ~972 EU/German professional roles (sales, marketing, finance, legal, HR, admin, consulting, engineering) → ~3,036 published. Bundesagentur (T-65/T-66) was built but disabled — its API returns 403 from the worker's cloud IP (geo/IP block). |
| UX-002 | 2026-12-26 | Preferences form was permanently in edit mode with a raw country-code text box. PR #109 (T-62) makes it a read-only summary with Edit/Save/Cancel and a searchable ISO-3166 country picker; roles/seniority/employment/languages use chip inputs. Final-head CI + Browser E2E green. |
| UI-002 | 2026-12-26 | Profile "Other" facts showed `[object Object]` and raw JSON (Selected Projects, Contact, Availability). PR #109 (T-62) renders objects as labelled key/value lists and arrays of objects as titled cards (URLs linkified, booleans Yes/No). Final-head CI + E2E green. |
| UI-001 | 2026-12-26 | Discover listing previews showed literal escaped HTML (`&lt;div class=content-intro&gt;…`) because feeds store descriptions HTML-escaped. PR #108 (T-61) decodes entities before stripping tags; still rendered as text. CI green. |
| UI-003 | 2026-12-25 | Profile facts were a flat list of raw snake_case keys and bracketed arrays. PR #107 (T-60) groups by category with counts, humanizes keys and renders values as chips. Final-head CI + E2E green. |
| OPS-002 | 2026-12-25 | Resolved: owner enabled the GitHub Actions schedule (`JOB_DISCOVERY_ENABLED=true` + Supabase secrets). After PR #104 (T-57: custom-domain Greenhouse fallback + partial-failure tolerance) and disabling two bad-token boards (Babbel, GetYourGuide), the worker run is green with ~2,055 active published listings across 9 boards. Continuous freshness now runs on schedule. |
| DISC-001 | 2026-12-23 | Hosted Discover schema blocker: the live page queried five eligibility columns absent from hosted `public.discovered_jobs`, causing the listing query to fail. Applied the narrow `discovered_job_remote_eligibility` migration; verified all five columns, the evidence constraint and 11 active/published/redistributable rows. The 11 rows remain eligibility-unknown. Authenticated browser rendering is not yet verified; hosted migration ledger version `20261223183421` differs from repository filename version `20261222100000` and remains tracked under OPS-003. |
| QA-004 | 2026-12-23 | PR #81 moves the Remote OK `Accept`/`User-Agent` headers onto the request itself, so content negotiation holds for an injected client (the bug: headers were only client-defaults, so an injected client sent `accept: */*`). The failure had been masked because CI ran `ruff format --check` before `pytest`. Final-head API/web/browser E2E and DB/RLS CI passed; merged as `a01ff5f`. |
| DATA-006 | 2026-12-22 | PR #71 separates `retention_expires_at` from employer vacancy `expires_at`, backfills legacy worker-generated values, and purges shared listing rows after source retention while preserving personal tracker rows via `ON DELETE SET NULL`. Final-head API, web, browser E2E and DB/RLS CI passed; hosted migration remains unapplied. |
| P3-SCHEMA-001 | 2026-12-22 | PR #70 adds isolated browser coverage proving an expired access token with an unusable refresh token cannot access the protected dashboard; API/web/browser and DB/RLS CI passed on final PR head `6eda25e`. |
| SEC-003 | 2026-12-22 | PR #69 adds baseline `nosniff`, `DENY`, strict-origin referrer, restrictive Permissions-Policy and HSTS headers with exact Playwright assertions; final-head CI `51073697023` and DB/RLS `51073697058` passed. CSP remains a separate reviewed task. |
| DATA-005 | 2026-12-22 | PR #67 adds evidence-backed remote applicant-country eligibility, safe unknown defaults and Discover evidence display; final-head CI and DB/RLS workflows passed. |
| QA-002 | 2026-12-21 | PR #65 replaces raw substring matching with Unicode-aware normalized phrase boundaries and adds Java/JavaScript and C++/C# regression tests. CI `50783054664` and DB/RLS `50783054788` passed. |
| DATA-001 | 2026-12-21 | PR #64 adds trigger-maintained normalized job URL identity, preserving original URLs and historical rows while rejecting tracking-only duplicates. Final-head CI `50771591504` and DB/RLS `50771591729` passed; hosted migration remains gated by OPS-003 and owner approval. |
|---|---|---|
| PROC-001 | 2026-12-20 | PR #16 consolidated the discovery implementations; superseded PRs #6 and #11 were closed. Contributor guidance requires checking open PRs before starting work. |
| DATA-003 | 2026-12-19 | PR #23 maps Lever `on-site` to the database `onsite` enum; mocked provider tests and CI passed. |
| DATA-004 | 2026-12-19 | PR #23 reports Greenhouse/Lever 404s as board errors rather than successful empty scans; mocked provider tests and CI passed. |
| SEC-001 | 2026-12-20 | PR #38 verifies untrusted listing HTML is rendered as inert text in Playwright against local Supabase. |
| IMP-011 | 2026-12-20 | T-16 adds private, user-authored target-skill goals and exact comparisons only against explicitly labelled skill facts; non-matches prompt manual review, not a skill-gap verdict. |
| DATA-002 | 2026-12-19 | PR #25 added append-only `tracked_job_events`, owner-only reads, trigger-recorded status changes and set-once `applied_at`; pgTAP/CI passed and the dev migration was applied. |
| UX-017 | 2026-12-20 | T-17 adds owner-scoped editing of per-job preparation notes and Playwright persistence coverage; notes remain user-authored and private. |
| AUD-001 | 2026-12-19 | Full repository tree inspected; stack, commands and layout documented in `AGENT.md` §3–§4. |
| DEV-001 | 2026-12-19 | PR #21 commits `package-lock.json`; CI and Render build use `npm ci`; CI green. |
| UX-001 | 2026-12-19 | PR #20 replaces sample jobs and invented match scores with an honest product landing page; CI green. |
| P3 web build failure | 2026-12-18 | Fixed before merge; PR #2 CI run `50371337269` green. |
| Public EXECUTE on signup trigger function | 2026-12-18 | Revoked in migration `20261218181143`; security advisor clean. |
| Redundant `profile_facts_user_id_idx` | 2026-12-18 | Dropped in migration `20261218181219`. |
| Malformed pgTAP dollar-quotes | 2026-12-19 | Fixed with `$q$…$q$`; DB CI runs `50434300641`, `50434302079` green. |
| Auth callback redirected to internal Render origin | 2026-12-19 | PR #9 uses `NEXT_PUBLIC_SITE_URL`; owner confirmed login works. |

## 4. Test checklists

Use these to write tests and acceptance checks. Tick an item only when it is covered by an automated test or by a recorded manual check (state which in the PR).

### Auth and profile
- [x] Unauthenticated users are redirected away from `/dashboard*` (server-side `getClaims` check).
- [x] Users cannot read or write another user's profile, facts or preferences (pgTAP).
- [x] Clients cannot set `profile_facts.verification_status` (pgTAP).
- [x] Deleting an account removes all owned rows (pgTAP; DB CI `50480863876`).
- [x] Sign-out and protected-session behavior work in browser E2E (T-11, PRs #28/#30). Explicit expiry-boundary coverage remains open under P3-SCHEMA-001.
- [x] Authenticated JSON export of profile, preferences, career facts, tracker, status history and CV metadata (PR #32; Playwright E2E). Original CV files remain individually downloadable from the private CV library.
- [x] Account deletion cleans up and verifies private Storage objects before deleting the Auth user (PR #35; synthetic-file Playwright E2E).

### Tracker
- [x] Owner-only CRUD; `user_id` not updatable; invalid status rejected; duplicate URL rejected (pgTAP).
- [x] Add / duplicate / filter / status / delete verified in a browser (Playwright E2E, CI green on PR #38).
- [x] Status history retained (append-only events; PR #25, pgTAP and CI passed).
- [x] Per-job private preparation notes can be edited and reloaded (T-17 Playwright E2E).
- [x] Per-job next actions and optional follow-up dates persist, validate and remain owner-only (T-18 pgTAP + Playwright).
- [x] Application overview correctly groups overdue, upcoming and missing-next-action jobs and links to each application (T-19 unit + Playwright E2E, PR #42).
- [x] Tracker URL identity ignores common tracking parameters/fragments, preserves path case and meaningful query parameters, rejects tracking-only duplicate saves and remains unique per user (T-29, PR #64; CI `50771591504`, DB/RLS `50771591729`).

### Discovery
- [x] Discover compares explicitly labelled user skill facts (`skill`, `skills`, `technical_skill`) with visible listing text using exact whole-token matches; unmentioned skills are not presented as gaps. Unit and local-Supabase Playwright coverage passed in PR #62 (CI `50760917048`; DB/RLS `50760916872`).
- [x] Possible reposts are flagged only when normalized company, title and location match and canonical URLs differ after common tracking parameters are removed. Listings remain visible and separate; unit and local-Supabase Playwright coverage passed in PR #63 (CI `50762242964`; DB/RLS `50762242962`).
- [x] Academy career-path catalogue (77 paths) is exposed as a Discover filter; title/description matching and taxonomy completeness tests are included in PR #59. Final-head web lint, unit tests, typecheck, build, browser E2E, API lint/tests and DB/RLS CI all passed. Catalogue is a code mirror of `mati-tech-academy/curriculum/paths.json` and must be refreshed when that source changes.
- [x] Connectors accept only valid board identifiers, reject non-HTTPS or foreign-host job URLs, and do not follow redirects (pytest).
- [x] Only enabled + approved sources/boards are fetched; listings visible only when published, redistributable, active and unexpired; browser roles cannot write (pytest + pgTAP, PR #16).
- [x] A failing board does not stop other boards, and its listings are left untouched (pytest, PR #16).
- [x] Provider-specific rate limits honoured (PR #23; mocked pytest and CI passed).
- [x] Listing HTML cannot execute in the UI; rendered as inert text in Playwright (PR #38).
- [x] Every listing shows source name, original link and freshness (PR #22; CI + DB workflows green).
- [x] Missing salary/visa/location shown as Unknown (PR #22; CI + DB workflows green).

### Matching (T-10; PR #26 merged)
- [x] Deterministic baseline score and visible reason breakdown; missing/ambiguous data remains `unknown` (Node native tests, CI green).
- [x] Weighted role/work-mode/country/seniority baseline; required vs preferred distinction remains future work.

### CVs and generated documents (T-09, T-12)
- [x] Private bucket, owner-scoped paths and read policies; no browser write policies (PR #24 migration + pgTAP).
- [x] Upload extension/MIME/size/signature checks and 60-second owner-checked signed downloads (PR #24 implementation; follow-up validates canonical UUIDv4 IDs).
- [ ] Originals never overwritten; every generated claim traceable to a user-confirmed fact or checked project artefact with confirmed personal contribution. T-24 now implements a provenance gate for 13 candidate project records; actual CV generation remains unbuilt.
- [x] Account deletion cleans up Storage objects (PR #35); user-controlled retention until deletion is documented (PR #52).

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
| IMP-001 | Missing-skill analysis on the match breakdown (future work must not infer a gap from a skill absent in listing text) | High |
| IMP-003 | Re-post detection (same job, new URL) — implemented as a conservative possible-repost hint in PR #63; no automatic deduplication | High |
| IMP-007 | Saved searches with daily digest | High |
| IMP-009 | Answer vault for application forms (sensitive fields always confirmed) | High |
| IMP-002 | Company deduplication and watchlists | Medium |
| IMP-004 | CV-variant outcome analytics | Medium |
| IMP-005 | Salary normalisation with original values preserved | Medium |
| IMP-006 | Follow-up reminders (no automatic messages) | Medium |
| IMP-008 | Employer career-page discovery, only where permitted | Medium |
| IMP-010 | Multi-language CV and cover-letter versions with human review | Medium |


## UI interaction and visual pass (PR #89)
- Browser CI on commit `ee71592` failed in the profile-save pending-state assertion; API, web build and database checks passed. Playwright artifact shows the profile-save request eventually succeeds, so the immediate pending feedback assertion is the specific area under correction.
- Fix: submit buttons now consider their local submit-start state in addition to `useFormStatus`, so feedback is immediate while navigation/server action completes.
- Visual pass: improve card surfaces, spacing, focus states, empty states and mobile action layout. Re-run the browser suite before merge.
