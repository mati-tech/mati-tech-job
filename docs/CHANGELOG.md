# Changelog

One line per merged PR, newest first: date · PR · merge commit · summary · verification.

| Date | PR | Merge commit | Summary | Verification |
|---|---:|---|---|---|
| 2026-12-20 | #46 | `95fd4f4` | Reconciled current-state and operational documentation after tracker compatibility work | Docs-only; no CI workflow was triggered for the documentation head |
| 2026-12-20 | #45 | `7afd858` | Kept tracked applications usable while hosted dev awaits the T-18 follow-up migration; hid schema-dependent planning UI until available | CI `50638419854`, DB `50638419834` green; Render web deployment live |
| 2026-12-20 | #44 | `—` | Reconciled project state and hosted migration status | Documentation update |
| 2026-12-20 | #43 | `74e09b9` | Documented Supabase migration readiness and hosted-development preflight | Documentation update |
| 2026-12-20 | #42 | `e40c902` | Added application overview for overdue, upcoming and unplanned follow-ups | CI and DB workflows passed on PR head |
| 2026-12-20 | #41 | `—` | Added private next-action and follow-up-date planning to tracked jobs | CI and DB workflows passed before merge |
| 2026-12-20 | #40 | `—` | Added private application-preparation notes to tracked jobs | CI and DB workflows passed |
| 2026-12-20 | #39 | `—` | Added user-controlled career skill goals with exact-match explanations | CI and DB workflows passed |
| 2026-12-20 | #38 | `—` | Added responsive discovery and untrusted-description browser checks | CI `50619716696`, DB `50619716663` green |
| 2026-12-20 | #35 | `26aabe9` | Added password-confirmed account deletion with fail-closed, verified cleanup of private CV Storage objects | CI `50617708304`, DB `50617708343` green |
| 2026-12-20 | #34 | `cc67434` | Added guided profile completeness checklist with accessible progress and section links | CI `50616316748`, DB `50616316764` green |
| 2026-12-20 | #33 | `89da90d` | Reconciled privacy/export status across project docs and threat model | Documentation checks |
| 2026-12-20 | #32 | `a128a78` | Added authenticated, owner-scoped paginated JSON export for profile, career facts, preferences, tracker, status history and CV metadata | CI `50524188801`, DB `50524188761` green |
| 2026-12-19 | #27 | `00ec14f` | Added safe registry CLI; sources and boards are created disabled and review-required | CI `50492519208`, DB `50492519182` green |
| 2026-12-19 | #26 | `eabe705` | Added explainable job matching with unknown-aware weighted reasons and Best match sorting | CI `50491760227`, DB `50491760198` green |
| 2026-12-19 | #22 | `3ce95ed` | Added approved shared-job Discover page, source freshness and permission-aware tracker save | CI `50480928090`, DB `50480928099` green |
| 2026-12-19 | #21 | `7732bf0` | Added reproducible npm installs, ESLint and Ruff checks | CI `50480863925`, DB `50480863876` green |
| 2026-12-19 | #20 | `e29e1e3` | Replaced fabricated public vacancies and scores with an honest product landing page | CI `50474270489`, DB `50474270342` green |
| 2026-12-19 | #17 | `6d00158` | Added agent-ready repository documentation and findings register | CI `50453057012`, DB `50453057015` green |
| 2026-12-19 | #16 | `bc154db` | Integrated board registry, shared discovered-job storage and one-shot ingestion worker | CI `50452201363`, DB `50452201367` green |
| 2026-12-19 | #12 | `f9fd08c` | Added Greenhouse and Lever read connectors and source capability catalogue | PR CI green |
| 2026-12-19 | #10 | `b052351` | Added manual job tracker and tracked-jobs migration | CI `50434300639` / `50434302105`, DB `50434300641` / `50434302079` green |
| 2026-12-19 | #9 | `c89be43` | Corrected auth callback redirects behind the Render proxy | Owner confirmed login works |
| 2026-12-18 | #8 | `ea20a03` | Switched Render Blueprint to free plan | — |
| 2026-12-18 | #4 | `669f2d8` | Added profile, preferences and career-facts management UI | No CI run recorded for merge commit |
| 2026-12-18 | #3 | `2042ca1` | Added profile schema, RLS and pgTAP tests | DB CI green; manual RLS checks |
| 2026-12-18 | #2 | `d25aedb` | Added Supabase email/password auth, callback, session proxy and protected dashboard | CI `50371337269`, DB `50371337295` green |
| 2026-12-18 | #1 | `654faaf` | Added Next.js and FastAPI foundation, CI and Render Blueprint | CI `50280177451` green |

Historical PRs not listed above are intentionally omitted where they were superseded, closed, or consolidated into a later implementation.
