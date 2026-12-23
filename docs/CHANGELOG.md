# Changelog

One line per merged PR, newest first: date · PR · merge commit · summary · verification.

| 2026-12-23 | Hosted dev DB | — | Applied the approved `discovered_job_remote_eligibility` schema migration to fix the missing-column failure in Discover; verified all five fields, the evidence constraint and 11 active/published/redistributable rows (all eligibility unknown). Hosted ledger version `20261223183421` differs from repository migration filename version `20261222100000`; tracked under OPS-003. | Hosted schema change only; no code deploy, source activation, schedule enablement or authenticated-browser verification |

| Date | PR | Merge commit | Summary | Verification |\n| 2026-12-23 | #83 | `25c3fe5` | Added the path-to-usable-jobs plan, a curated starter employer-board list (Germany / EU-remote / junior-friendly; 8 verified), a disabled-by-default seed script with tests, and a discovery activation runbook | Final-head API/web/browser E2E and DB/RLS CI passed; no source/board activation, hosted write, migration or deployment |
| 2026-12-23 | #85 | `fe38caa` | Added a dedicated owner-scoped `job_contacts` table (RLS, column grants, FK cascade), structured save/confirm/delete actions, a per-job Contacts panel and pgTAP + Playwright coverage (T-42) | Final-head API/web/browser E2E and DB/RLS CI passed; hosted migration not applied (owner-gated, OPS-003 pending) |
| 2026-12-23 | #81 | `a01ff5f` | Unblocked the Remote OK manual client: send `Accept: application/json` on the request itself (fixes a header bug masked by CI ordering) and fix test formatting | Final-head API/web/browser E2E and DB/RLS CI passed; client stays disabled-by-default and disconnected from the worker |
| 2026-12-23 | #80 | `ab518f6` | Added Remote OK JSON normalization and URL validation hardening; catalogue remains permission-review only | Final-head API/web/browser and DB/RLS checks passed; no source activation, polling, migration or deployment |
| 2026-12-22 | #79 | `9ad844a` | Added paste-and-review vacancy contact UI, server-side literal-address revalidation, private tracker-note provenance preservation and Playwright coverage | Final-head CI passed; no hosted migration or deployment; dedicated `job_contacts` table remains future work |
| 2026-12-22 | #78 | `af43eb0` | Added deterministic extraction of literal vacancy email addresses with source-line provenance and unit tests | Final-head web/API/browser and DB/RLS CI passed; no database or hosted changes |
| 2026-12-22 | #75 | `fb4247f` | Added mocked repository-level stale-listing reconciliation boundary coverage and verified source-retention cleanup still runs with an empty registry | Final-head CI and DB/RLS workflows passed; no hosted migration or deployment |
| 2026-12-22 | #73 | `eec6ac5` | Added keyboard focus-order E2E coverage for Discover filters and listing actions | Final-head web/API/browser E2E and DB/RLS CI passed |
| 2026-12-22 | #71 | `202dfbb` | Separated source retention from employer vacancy expiry; added retention cleanup and tracker-reference preservation | Final-head API/web/browser E2E and DB/RLS CI passed; no hosted migration or deployment |
| 2026-12-22 | #70 | `0fcc424` | Added expired-session rejection browser E2E with unusable refresh token | API/web/browser and DB/RLS CI passed on final PR head |
| 2026-12-22 | #69 | `f2a8211` | Added baseline browser security headers and exact Playwright response-header assertions; CSP remains separately audited | CI `51073697023` and DB/RLS `51073697058` passed on final PR head |
| 2026-12-22 | #67 | `087fd6e` | Added evidence-backed remote applicant-country eligibility; unknown by default and dated HTTPS evidence required for worldwide/restricted states | CI `50913453753` / `50913462073` and DB/RLS `50913453393` / `50913462034` passed on final PR head |
| 2026-12-21 | — | — | Documented the intended vacancy collection, verification, eligibility and explainable matching pipeline in README; clarified that proposed scoring weights are not deployed | Docs-only update; no runtime behavior changed |
|---|---:|---|---|---|
| 2026-12-22 | #66 | `7188aa3` | Added keyboard E2E coverage for the Discover match explanation disclosure | CI `50864384786` and DB/RLS `50864384608` passed on final PR head |
| 2026-12-21 | #65 | `b713928` | Replaced substring role matching with Unicode-aware phrase boundaries; preserved punctuation-sensitive terms | CI `50783054664` and DB/RLS `50783054788` passed on final PR head |
| 2026-12-21 | #64 | `a8f6768` | Added trigger-maintained tracker URL identity; preserves original employer URLs and path case while rejecting tracking-only variants | CI `50771591504` and DB/RLS `50771591729` passed on final PR head |
| 2026-12-21 | #63 | `730b9d0` | Added conservative possible-repost flags in Discover; listings remain separate | CI `50762242964` and DB/RLS `50762242962` passed on final PR head |
| 2026-12-21 | #62 | `1586631` | Added evidence-only profile skill mentions to Discover; updated README and contributor docs | CI `50760917048` and DB/RLS `50760916872` passed on final PR head |
| 2026-12-21 | #61 | `e7f7984` | Fixed discovery worker Ruff formatting regression; removed temporary CI diagnostics | API lint/tests, web lint/typecheck/build and browser E2E passed on final PR head |
| 2026-12-20 | #60 | `27b485f` | Added provenance-aware CV evidence model, 76-path role mapping and 13 pending project records | Final-head web/API/E2E and DB/RLS workflows passed |
| 2026-12-20 | #59 | `4faff19` | Added Academy's 77 career paths as a Discover filter with taxonomy/matching tests | Final-head web, API, browser E2E and DB/RLS workflows passed |
| 2026-12-20 | #53 | `774dd42` | Added CV upload E2E rejection tests for misleading PDF signatures and oversized files | CI and DB workflows passed on PR head |
| 2026-12-20 | #52 | `552da28` | Documented CV retention until user-initiated deletion; no automatic expiry | Docs-only PR |
| 2026-12-20 | #51 | `d1df1ca` | Integrated curated role-to-skill suggestions into the existing `target_skill` workflow | CI and DB checks passed before merge |
| 2026-12-20 | #50 | `3d2c9d9` | Recorded hosted development T-18 migration verification and OPS-003 migration-ledger mismatch | Hosted dev schema verified; docs-only PR |
| 2026-12-20 | #49 | `27bcf7f` | Added disabled-by-default scheduled discovery workflow; no source/board/secret activation | CI `50641355852` and DB `50641355847` green |
| 2026-12-20 | #48 | `e82ce06` | Recorded T-23 closeout and PR #47 documentation reconciliation | Docs-only PR |
| 2026-12-20 | #47 | `11501e1` | Reconciled all 11 repository Markdown files, corrected stale feature/privacy/operations claims and normalized the merged-PR changelog | Relative Markdown links checked; no broken links; docs-only PR, no successful CI run claimed |
| 2026-12-20 | #46 | `95fd4f4` | Reconciled tracker compatibility and deployment state | Docs-only; no CI workflow was triggered for the documentation head |
| 2026-12-20 | #45 | `7afd858` | Kept tracker usable before hosted T-18 migration; safely hid schema-dependent planning UI | CI `50638419854`, DB `50638419834` green; Render web live |
| 2026-12-20 | #44 | `1a112b3` | Reconciled current tracker and deployment state | Documentation PR |
| 2026-12-20 | #43 | `74e09b9` | Documented Supabase migration state and deployment preflight | Documentation PR |
| 2026-12-20 | #42 | `e40c902` | Added application overview and follow-up attention queue | CI and DB passed on PR head |
| 2026-12-20 | #41 | `e4d0bc1` | Added private next actions and follow-up dates to tracked jobs | CI and DB passed before merge |
| 2026-12-20 | #40 | `110e23e` | Added private application-preparation notes | CI and DB passed |
| 2026-12-20 | #39 | `e81fa43` | Added user-controlled career skill goals | CI and DB passed |
| 2026-12-20 | #38 | `1173de8` | Added responsive discovery and untrusted-listing browser checks | CI `50619716696`, DB `50619716663` green |
| 2026-12-20 | #36 | `d6f8a2a` | Reconciled account-deletion completion and release gates | Documentation PR |
| 2026-12-20 | #35 | `26aabe9` | Added verified account deletion and private CV cleanup | CI `50617708304`, DB `50617708343` green |
| 2026-12-20 | #34 | `cc67434` | Added guided profile completeness checklist | CI `50616316748`, DB `50616316764` green |
| 2026-12-20 | #33 | `5c7b7d3` | Reconciled privacy and account-export status | Documentation PR |
| 2026-12-20 | #32 | `a128a78` | Added private paginated account-data export | CI `50524188801`, DB `50524188761` green |
| 2026-12-19 | #31 | `43b9629` | Reconciled CV and browser-test documentation | Documentation PR |
| 2026-12-19 | #30 | `de18b3e` | Added private CV library browser lifecycle tests | CI and DB passed |
| 2026-12-19 | #29 | `2b1ef5a` | Hardened CV document ID validation and security audit | CI and DB passed |
| 2026-12-19 | #28 | `1f6febc` | Added Playwright end-to-end smoke coverage | CI and DB passed |
| 2026-12-19 | #27 | `00ec14f` | Added safe registry CLI; new sources/boards remain disabled and review-required | CI `50492519208`, DB `50492519182` green |
| 2026-12-19 | #26 | `eabe705` | Added explainable baseline matching with unknown-aware reasons | CI `50491760227`, DB `50491760198` green |
| 2026-12-19 | #25 | `c47b869` | Added append-only application status history | CI and DB passed |
| 2026-12-19 | #24 | `4b7fab4` | Added private CV library with owner-scoped storage | CI and DB passed |
| 2026-12-19 | #23 | `992fe93` | Hardened ATS connector normalization and pacing | CI and DB passed |
| 2026-12-19 | #22 | `3ce95ed` | Added approved shared-job Discover page and tracker save | CI `50480928090`, DB `50480928099` green |
| 2026-12-19 | #21 | `7732bf0` | Made web installs reproducible and added lint checks | CI `50480863925`, DB `50480863876` green |
| 2026-12-19 | #20 | `e29e1e3` | Replaced fabricated public vacancies and scores with an honest landing page | CI `50474270489`, DB `50474270342` green |
| 2026-12-19 | #19 | `f8fc4fb` | Added Auth deletion-cascade and profile-backfill database tests | DB CI passed |
| 2026-12-19 | #18 | `e690010` | Refreshed repository state after discovery pipeline merge | Documentation PR |
| 2026-12-19 | #17 | `6d00158` | Made repository documentation agent-ready | CI `50453057012`, DB `50453057015` green |
| 2026-12-19 | #16 | `bc154db` | Integrated vetted board registry, discovered-job storage and ingestion worker | CI `50452201363`, DB `50452201367` green |
| 2026-12-19 | #15 | `adc0dec` | Added permission-aware one-shot discovery ingestion worker | Merged into #16 |
| 2026-12-19 | #14 | `c32371d` | Added permission-aware discovered-job storage | Merged into #16 |
| 2026-12-19 | #13 | `ddfac93` | Added vetted employer-board registry | Merged into #16 |
| 2026-12-19 | #12 | `f9fd08c` | Added Greenhouse and Lever read connectors | PR CI green |
| 2026-12-19 | #10 | `b052351` | Added personal job inbox and application tracker | CI `50434300639` / `50434302105`, DB `50434300641` / `50434302079` green |
| 2026-12-19 | #9 | `c89be43` | Fixed auth callback redirects behind Render proxy | Owner confirmed login works |
| 2026-12-18 | #8 | `ea20a03` | Switched Render Blueprint to free compute | — |
| 2026-12-18 | #7 | `444124f` | Updated phase and deployment status documentation | Documentation PR |
| 2026-12-18 | #4 | `669f2d8` | Added private profile and job-preference management | No CI run recorded for merge commit |
| 2026-12-18 | #3 | `2042ca1` | Added profile/preferences schema with RLS and pgTAP | DB CI green; manual RLS checks |
| 2026-12-18 | #2 | `d25aedb` | Added Supabase email authentication and protected dashboard | CI `50371337269`, DB `50371337295` green |
| 2026-12-18 | #1 | `654faaf` | Established web/API foundation, CI and Render Blueprint | CI `50280177451` green |

