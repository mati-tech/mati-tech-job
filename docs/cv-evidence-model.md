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
| [BitCollector](https://github.com/mati-tech/BitCollector) | 27 | Android DCA tracker; README describes position/trade tracking, average-cost and P/L calculations, MEXC prices, account flows and Room persistence. |
| [BitCollectorServer](https://github.com/mati-tech/BitCollectorServer) | 6 | Ktor backend; inspected routes/models show registration/login, JWT-authenticated position and trade-detail routes, repository/DAO structure and PostgreSQL/Exposed configuration. |
| [Storely](https://github.com/mati-tech/Storely) | 14 | Android app and Jetpack Compose modules plus Kotlin server/database directories; commit messages show UI, theme and app-integration iterations. |
| [storely_ktor_server](https://github.com/mati-tech/storely_ktor_server) | 16 | Ktor backend with PostgreSQL/Exposed and repository modules for products, users, baskets, favourites, orders and payments; application wiring configures JWT authentication. |

These commit counts cover the complete returned history for each listed repository (each had fewer than 100 commits on the inspected default branch). The broader repository audit covered 100 repositories accessible to the linked account; for repositories with more than 100 commits, only the first 100 default-branch commits were sampled, so absence of the `mati-tech` login in that sample is not proof of no historical contribution. Many sampled repositories were upstream projects or forks whose visible commits were authored by other GitHub accounts; repository ownership alone is not treated as authorship.

## Excluded separate GitHub identity

Four public repositories under `Programming-with-Mati` were inspected because they appeared in an earlier candidate inventory: `voice-command-parser`, `bank-transactions`, `kafka-streams-word-count` and `restaurants-spring-data`. Their returned commits are authored by the separate GitHub login `matiasdsalerno` (commit author name: Matias Salerno), not by the linked `mati-tech` login. The user explicitly confirmed that `matiasdsalerno` is **not** their account. These repositories are excluded from this user's CV evidence inventory and must not be attributed to them. Do not re-open this identity question unless the user independently supplies new, contradictory evidence.

## Initial candidate evidence

The code catalogue currently includes BitCollector Android, BitCollector Ktor backend, Storely Android and Storely Ktor backend. All entries remain pending user confirmation even though their commit histories show the linked `mati-tech` author login. A commit identity is useful provenance, but does not tell us which features the user personally implemented or whether the work was deployed/used.

Role-family alignment is deliberately broad and is used only to surface candidate evidence for review. It is not a qualification assessment. A role path with no candidate artefacts is labelled `not_enough_evidence`; a path with unconfirmed artefacts is labelled `needs_user_confirmation`.

## Code

- `apps/web/src/lib/evidence.ts` — typed provenance records, role-family mapping, evidence assessment and CV-claim gate.
- `apps/web/src/lib/evidence.test.mjs` — coverage for all 76 role paths, the general orientation path, pending evidence, confirmed contribution and unsupported families.

No CV generation, document modification, database writes or application submission are included in this slice.
