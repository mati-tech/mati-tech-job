# CV evidence model

The first T-24 implementation slice adds a typed, reviewable evidence model and maps all 76 Academy role paths to role families.

## Provenance and claim eligibility

- Checked public repository artefacts are candidate evidence, not proof of authorship or personal contribution.
- Every evidence record has a stable source reference, provenance kind, review state and contribution-confirmation flag.
- Repository evidence remains pending until the user confirms their contribution. Pending or declined evidence is never eligible for a first-person CV claim.
- User-confirmed facts and verified Academy records can use the same model, but must carry an explicit confirmation state and traceable source reference.
- No employment history, education, course completion, seniority, dates, metrics or business outcomes are inferred.

## Initial candidate evidence

The initial catalogue mirrors the checked artefacts summarized in the CV evidence inventory proposed in PR #55: voice-command-parser, bank-transactions, kafka-streams-word-count and restaurants-spring-data. These entries are all pending user confirmation.

Role-family alignment is deliberately broad and is used only to surface candidate evidence for review. It is not a qualification assessment. A role path with no candidate artefacts is labelled `not_enough_evidence`; a path with unconfirmed artefacts is labelled `needs_user_confirmation`.

## Code

- `apps/web/src/lib/evidence.ts` — typed provenance records, role-family mapping, evidence assessment and CV-claim gate.
- `apps/web/src/lib/evidence.test.mjs` — coverage for all 76 role paths, the general orientation path, pending evidence, confirmed contribution and unsupported families.

No CV generation, document modification, database writes or application submission are included in this slice.
