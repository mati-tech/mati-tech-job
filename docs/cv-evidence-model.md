# CV evidence model

The first T-24 implementation slice adds a typed, reviewable evidence model and maps all 76 Academy role paths to role families.

## Provenance and claim eligibility

- Checked repository artefacts are candidate evidence, not proof of personal contribution, production use or measurable impact.
- Every evidence record has a stable source reference, provenance kind, review state and contribution-confirmation flag.
- Repository evidence remains pending until the user confirms their contribution. Pending or declined evidence is never eligible for a first-person CV claim.
- User-confirmed facts and verified Academy records can use the same model, but must carry an explicit confirmation state and traceable source reference.
- No employment history, education, course completion, seniority, dates, metrics or business outcomes are inferred.

## Linked-account repository audit

The linked GitHub account is `mati-tech`. The default-branch commit histories checked for the following repositories show all returned commits authored by the `mati-tech` GitHub login:

| Repository | Commits returned | Evidence observed |
|---|---:|---|
| [BitCollector](https://github.com/mati-tech/BitCollector) | 27 | Android DCA tracker; position/trade history, average-cost and P/L calculations, MEXC price lookup and Room persistence. |
| [BitCollectorServer](https://github.com/mati-tech/BitCollectorServer) | 6 | Ktor API; registration/login, JWT-authenticated position and trade-detail routes, repository/DAO structure and PostgreSQL/Exposed. |
| [Storely](https://github.com/mati-tech/Storely) | 14 | Private Android/Jetpack Compose app repository with Kotlin server/database project directories; commit messages show UI, theme and integration iterations. |
| [storely_ktor_server](https://github.com/mati-tech/storely_ktor_server) | 16 | Ktor e-commerce API with PostgreSQL/Exposed repositories for products, users, baskets, favourites, orders and payments. |
| [Mati Tech Job](https://github.com/mati-tech/mati-tech-job) | 78 | Next.js/TypeScript and FastAPI job-discovery platform with Supabase/PostgreSQL, application tracking and deterministic matching; employer ingestion remains disabled. |
| [Mati-Tech Academy](https://github.com/mati-tech/mati-tech-academy) | 61 | Modular Python learning platform with course authoring, roles, quizzes, homework, curriculum import and student progress. |
| [Mati-Tech Text Humanizer](https://github.com/mati-tech/mati-tech-text-humanizer) | 6 | Next.js/React and FastAPI foundation with Supabase authentication and automated web/API checks; transformation engine is not implemented. |
| [Nova Market](https://github.com/mati-tech/nova_store) | 100 sampled | Next.js/TypeScript grocery storefront and PWA with guest Click & Collect, admin dashboard and Supabase. Exactly 100 commits were returned; history may extend beyond the sample. |
| [Cognitive Robot Monitor](https://github.com/mati-tech/cognitive_robot_monitor) | 1 | Thesis project combining FastAPI, Flutter, PostgreSQL and a WebSocket robot simulator for natural-language missions and monitoring. |
| [Anjoman DB](https://github.com/mati-tech/database_daneshjoyan_moscow) | 5 | Flutter Windows desktop app for offline student records, multilingual data, photos and SQLite/Drift backups. |
| [Mati-Tech Studio](https://github.com/mati-tech/mati-tech-studio) | 5 | Bilingual static website with a Node.js prerendering toolchain. |
| [Crypto Alert Bot](https://github.com/mati-tech/alert_bot) | 27 | Telegram price-alert bot with MEXC polling, PostgreSQL persistence, FastAPI health endpoint and Docker. |
| [Mati-Tech Portfolio](https://github.com/mati-tech/mati-tech-) | 18 | Flutter portfolio and separate server-rendered Jaspr site with optional Directus content management. |

These commit counts cover the complete returned history for each listed repository (each had fewer than 100 commits on the inspected default branch). The broader repository audit covered 100 repositories accessible to the linked account; for repositories with more than 100 commits, only the first 100 default-branch commits were sampled, so absence of the `mati-tech` login in that sample is not proof of no historical contribution. Many sampled repositories were upstream projects or forks whose visible commits were authored by other GitHub accounts; repository ownership alone is not treated as authorship.

## Excluded separate GitHub identity

Four public repositories under `Programming-with-Mati` were inspected because they appeared in an earlier candidate inventory: `voice-command-parser`, `bank-transactions`, `kafka-streams-word-count` and `restaurants-spring-data`. Their returned commits are authored by the separate GitHub login `matiasdsalerno` (commit author name: Matias Salerno), not by the linked `mati-tech` login. The user explicitly confirmed that `matiasdsalerno` is **not** their account. These repositories are excluded from this user's CV evidence inventory and must not be attributed to them. Do not re-open this identity question unless the user independently supplies new, contradictory evidence.

## Initial candidate evidence

The code catalogue currently includes 13 project records from the linked account: the four initial BitCollector/Storely repositories plus Mati Tech Job, Mati-Tech Academy, Mati-Tech Text Humanizer, Nova Market, Cognitive Robot Monitor, Anjoman DB, Mati-Tech Studio, Crypto Alert Bot and Mati-Tech Portfolio. All entries remain pending user confirmation even though the inspected commit records show the linked `mati-tech` author login. The Storely Android repository is private; it is retained as private evidence and is not included in the public profile README. Nova Market's history check returned 100 commits, so that result is a sample rather than proof of a complete history. A commit identity is useful provenance, but does not tell us which features the user personally implemented or whether the work was deployed/used.

Role-family alignment is deliberately broad and is used only to surface candidate evidence for review. It is not a qualification assessment. A role path with no candidate artefacts is labelled `not_enough_evidence`; a path with unconfirmed artefacts is labelled `needs_user_confirmation`.

## Code

- `apps/web/src/lib/evidence.ts` — typed provenance records, role-family mapping, evidence assessment and CV-claim gate.
- `apps/web/src/lib/evidence.test.mjs` — coverage for all 76 role paths, the general orientation path, pending evidence, confirmed contribution and unsupported families.

No CV generation, document modification, database writes or application submission are included in this slice.
