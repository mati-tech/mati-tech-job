# Project status — Mati-Tech Jobs

**Last reviewed:** 2026-12-23  
**Repository:** [mati-tech/mati-tech-job](https://github.com/mati-tech/mati-tech-job)  
**Development preview:** [Web app](https://mati-tech-jobs-web-4brd.onrender.com) · [API](https://mati-tech-jobs-api-4brd.onrender.com)

> This is a progress snapshot, not a production-readiness certification. The authoritative engineering state, contributor rules and prioritised backlog remain in [AGENT.md](AGENT.md); confirmed findings are tracked in [improvement.md](improvement.md).

## Overall progress

<pre>
FOUNDATION & CORE APPLICATION JOURNEY     80%
BROADER PRODUCT VISION                    35%
</pre>

- **Core foundation: ~80% complete.** This covers the existing authentication/profile, Discover interface, baseline matching, CV library and manual tracker journey.
- **Broader product vision: ~35% complete (~65% remaining).** This also includes reliable approved job supply across Germany and worldwide remote markets; all 77 Academy career paths and role levels; verified eligibility and stronger matching; CV-to-job assistance; application drafting/support; notifications; and production operations.

These are rough planning estimates, not measured code coverage or a production-readiness score. The 80% core-foundation estimate must not be described as 80% of the complete product. Hosted dev has eight owner-approved Greenhouse boards and 11 listings after PR #87. Continuous freshness remains unverified; scheduled discovery is disabled. Remote OK remains review-only. Malware scanning is deferred for the current personal-use scope and required before multi-user/public CV uploads.

## Delivered

- **Authentication and profile:** email/password sign-in, protected dashboard, profile facts, preferences and guided profile-completeness checklist.
- **Job discovery foundation:** Greenhouse and Lever read connectors, approved-board registry, shared listing storage, one-shot ingestion worker, Discover UI and explainable baseline matching, exact mentions of explicitly listed profile skills (PR #62), conservative possible-repost flags (PR #63; no automatic deduplication), evidence-backed applicant-country eligibility (PR #67), and separate source-retention deadlines from employer vacancy expiry with retention cleanup (PR #71). Remote labels do not imply worldwide eligibility; unknown remains the default. PR #87 enabled eight owner-approved Greenhouse boards on hosted dev and loaded 11 listings from cached snapshots; continuous freshness needs verification. The missing hosted eligibility schema that broke the Discover query was applied on 2026-12-23; all 11 listings now satisfy the active/published/redistributable filter, but eligibility remains unknown pending evidence. Authenticated browser rendering is not yet independently verified. PR #81's Remote OK client is disabled and not connected to ingestion; its catalogue entry remains `permission_review`.
- **Vacancy intake (in progress):** PRs #78–#79 merged literal email extraction and paste-and-review capture with server-side validation, provenance-preserving private notes and Playwright coverage. Dedicated contact records and pgTAP isolation tests remain open; PR #79 merged as `9ad844a` and final-head CI passed.
- **Application tracking:** manual tracker, filters, append-only status history, private preparation notes, next actions, follow-up dates, application attention overview and safer per-user URL identity (PR #64; original employer URLs preserved, tracking-only variants rejected). Hosted migration remains unapplied.
- **CV and account lifecycle:** private CV library, upload validation, owner-checked signed downloads, authenticated JSON export and password-confirmed account deletion with verified CV Storage cleanup. Retention decision: keep CVs until the user deletes them; no automatic expiry.
- **Quality and CI:** web lint/unit/typecheck/build, API lint/tests, local Supabase migration/RLS tests and Playwright browser E2E checks. PR #89 is in progress to add accessible pending states and consistent interaction feedback to workspace actions; final-head CI/browser verification is pending. PR #53 added negative CV upload tests; PR #62 added exact skill-mention comparison coverage; PR #73 adds Discover keyboard focus-order coverage. Final-head CI and DB/RLS checks passed for both. Broader screen-reader coverage remains open.
- **Operational documentation:** product, privacy, migration and contributor guidance maintained in the repository.

## Current open work

| PR | Status |
|---|---|
| [#89](https://github.com/mati-tech/mati-tech-job/pull/89) | Merged: shared pending submit feedback and interaction-state polish for profile, tracker, Discover and CV actions, with a fix so the submit button no longer cancels its own submission. |
| [#88](https://github.com/mati-tech/mati-tech-job/pull/88) | Merged: documentation closeout for the hosted Discover schema fix. |
| [#80](https://github.com/mati-tech/mati-tech-job/pull/80) | Merged as `ab518f6`: Remote OK JSON normalizer, URL validation hardening and fixture tests. PR #81 adds a manually callable, disabled-by-default HTTP client; neither code path is connected to ingestion. |

## Recent merged work

| PR | Result |
|---|---|
| [#79](https://github.com/mati-tech/mati-tech-job/pull/79) | Added paste-and-review vacancy contact capture, server-side address revalidation and provenance-preserving private notes; final-head CI passed; dedicated contact table remains open |
| [#78](https://github.com/mati-tech/mati-tech-job/pull/78) | Added deterministic extraction of literal vacancy email addresses with source-line provenance and unit tests; final-head web/API/browser and DB/RLS CI passed |
| [#73](https://github.com/mati-tech/mati-tech-job/pull/73) | Added keyboard focus-order E2E coverage for Discover filters and listing actions; final-head web/API/browser and DB/RLS CI passed |
| [#71](https://github.com/mati-tech/mati-tech-job/pull/71) | Separated source retention from employer vacancy expiry; added retention cleanup while preserving tracker records; final-head API/web/browser E2E and DB/RLS CI passed; hosted migration not applied |
| [#70](https://github.com/mati-tech/mati-tech-job/pull/70) | Added expired-session rejection browser E2E with unusable refresh token; API/web/browser and DB/RLS CI passed on final PR head |
| [#69](https://github.com/mati-tech/mati-tech-job/pull/69) | Added baseline browser security headers and exact response-header E2E assertions; CI `51073697023` and DB/RLS `51073697058` passed |
| [#67](https://github.com/mati-tech/mati-tech-job/pull/67) | Added evidence-backed remote applicant-country eligibility with safe unknown defaults; CI `50913453753` / `50913462073` and DB/RLS `50913453393` / `50913462034` passed |
| [#66](https://github.com/mati-tech/mati-tech-job/pull/66) | Added keyboard E2E coverage for Discover match explanations; CI `50864384786` and DB/RLS `50864384608` passed |
| [#65](https://github.com/mati-tech/mati-tech-job/pull/65) | Replaced substring role matching with Unicode-aware phrase boundaries; CI `50783054664` and DB/RLS `50783054788` passed |
| [#64](https://github.com/mati-tech/mati-tech-job/pull/64) | Added trigger-maintained tracked-job URL identity; preserved original links and case-sensitive paths; CI `50771591504` and DB/RLS `50771591729` passed |
| [#63](https://github.com/mati-tech/mati-tech-job/pull/63) | Added conservative possible-repost flags; listings remain separate; final-head CI and DB/RLS passed |
| [#62](https://github.com/mati-tech/mati-tech-job/pull/62) | Added evidence-only profile skill mentions in Discover; final-head CI and DB/RLS passed |
| [#61](https://github.com/mati-tech/mati-tech-job/pull/61) | Fixed discovery worker Ruff formatting regression; final-head API/web/browser CI passed |
| [#49](https://github.com/mati-tech/mati-tech-job/pull/49) | Disabled-by-default scheduled discovery workflow |
| [#50](https://github.com/mati-tech/mati-tech-job/pull/50) | Merged; see PR for details |
| [#51](https://github.com/mati-tech/mati-tech-job/pull/51) | Curated role-to-skill suggestions integrated into the existing target-skill workflow |
| [#52](https://github.com/mati-tech/mati-tech-job/pull/52) | Documented user-initiated CV retention/deletion policy |
| [#53](https://github.com/mati-tech/mati-tech-job/pull/53) | Added CV upload validation E2E tests; merged as `774dd420e6f798e7598711821f19d4ecf23ced05` |

## Next-agent handoff

See [docs/NEXT_AGENT_HANDOFF.md](docs/NEXT_AGENT_HANDOFF.md) for current blockers, acceptance criteria and next steps.

## Hosting and environments

- The Render web development preview is reported live at the URL above. Render auto-deploys from `main`; do not manually deploy.
- The API service is deployed separately.
- Supabase project `mati-tech-job-dev` is the hosted development database.
- **No production Supabase project or separate production environment is configured/verified.** Do not describe the development preview as production.
- Hosted development has eight owner-approved Greenhouse boards; the scheduled discovery workflow remains disabled. Remote OK remains `permission_review` and inactive.

## Open work and release gates

| Priority | Work | Current position / constraint |
|---|---|---|
| Medium | Baseline web security headers | Done in PR #69; CSP remains a separately reviewed item. |
| High | Verify Render service-role secret wiring | Confirm that the web service receives `SUPABASE_SERVICE_ROLE_KEY` through the correct environment group. Verify presence only; never expose or change its value without approval. |
| In progress (deferred) | CV malware scanning | Not implemented. Intentionally deferred while the platform is for the owner's personal use only; revisit before allowing other users to upload CVs or opening public access. Existing extension/MIME/size/signature checks are not malware scanning. |
| High | CV privacy and recovery assurance | Verify backup retention/restore and document access-token lifetime. Provider-managed backup deletion behavior is not verified. |
| High | Source compliance and live discovery | Review terms, attribution, retention and rate limits for each source; approve boards explicitly before enabling ingestion. |
| Medium | Supabase migration history | OPS-003: hosted dev has existing filename/version drift (`20261220150736` vs repo `20261220160000`); the newly approved eligibility migration is recorded as hosted version `20261223183421` vs repo filename `20261222100000`. Do not manually edit the ledger; reconcile using a supported procedure before future migration pushes. |
| Medium | Auth security | Leaked-password protection is disabled on dev. Review and obtain owner approval before changing Auth settings. |
| Medium | Database performance | Review three unindexed foreign keys reported by the advisor; do not add/remove indexes without evidence and a reviewed migration. |
| Medium | Quality and accessibility | PR #66 adds keyboard coverage for the Discover match disclosure; PR #73 verifies Discover keyboard focus order. T-37 adds repository-level tests for stale-listing reconciliation boundaries; broader screen-reader and page-wide accessibility coverage remains open. |
| Product | Application assistance | AI drafting/materials and application workflow are not built. Any submission must require explicit per-application user approval. |

## Guardrails

- Development/test data only; never use production data for tests.
- No hosted Supabase migration without explicit owner approval for the exact target and migration.
- Do not change Supabase Auth settings, secrets, or discovery activation without approval.
- Never enable job sources/boards until source terms and permissions are reviewed.
- Never auto-send employer communications or submit applications without explicit per-application approval.
- Never claim production-ready until security, privacy, recovery and release checks have evidence.

## How to keep this current

After each substantial merged task, update this snapshot and the relevant detailed source:
- Add one merged-PR line to [docs/CHANGELOG.md](docs/CHANGELOG.md).
- Update the current-state table/backlog in [AGENT.md](AGENT.md).
- Update or close confirmed findings in [improvement.md](improvement.md).
- Keep this file as the concise project overview; do not copy secrets or personal data here.


## Workspace UI refresh — PR #89

- Implemented on `feat/clear-interaction-feedback`: immediate submit pending feedback, refined panel/card hierarchy, form focus treatment, empty states and mobile action layout.
- Browser CI failed on `ee71592` at the profile-save pending-state assertion; API, web lint/typecheck/build and DB/RLS checks passed. The captured Playwright run shows the save ultimately succeeds. A local pending-state fix is now included; verify the new head before merge.
- Not merged and not deployed. Render continues serving the current `main` deployment until the PR is merged and auto-deploy completes.
