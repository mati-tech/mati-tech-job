# Vacancy intake — T-42 implementation notes

## Implemented

- PR #78 adds deterministic extraction of literal email addresses from vacancy text supplied by the user.
- Addresses are deduplicated case-insensitively; the first spelling and the source line (trimmed to 240 characters) are preserved.
- Obfuscated forms such as `name at company dot com` are never guessed or converted.
- The tracker UI now accepts pasted vacancy text and displays extracted addresses with their source excerpts.
- The user must explicitly select an extracted address. The server re-extracts and validates the selection against the submitted text.
- On save, the selected email and exact source excerpt are appended to that user's private tracked-job notes. No selected contact means no contact is saved.
- The vacancy text is processed for extraction only; it is not retained as a separate document.

## Remaining T-42 work

- Store contacts in a dedicated owner-scoped `job_contacts` table with RLS and anonymous-access denial, rather than in free-form notes.
- PR #79 is merged as `9ad844a`; its Playwright flow covers paste → explicit contact review → save and verifies provenance survives preparation-note edits. The merged PR's final-head CI passed.
- Add pgTAP owner-isolation and anonymous-access tests for the future dedicated contact table.
- Decide whether manual contact entry without an email present in the pasted vacancy should be supported; current behavior only accepts an address found literally in the supplied text.
- Preserve existing tracker URL identity and duplicate handling; the existing trigger-backed URL identity is merged in PR #64, with hosted migration still gated by OPS-003.

## Boundaries

No URL fetching, scraping, contact enrichment, AI, mailbox access, email sending, external provider calls, hosted migration, or deployment is part of this implementation. The user controls whether a contact is selected and saved. This is not the complete T-42 feature.
