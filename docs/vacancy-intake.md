# Vacancy intake — T-42 implementation notes

## Current slice

The first T-42 slice adds deterministic extraction of literal email addresses from vacancy text pasted by the user.

- Only explicit email-shaped strings are extracted.
- Addresses are deduplicated case-insensitively; the first spelling is preserved.
- Each result carries the original source line (trimmed to 240 characters) as provenance.
- Obfuscated text such as `name at company dot com` is not converted or guessed.
- This helper does not fetch URLs, scrape pages, enrich contacts, send messages, or create tracker records.

## Remaining T-42 work

- Add the paste-vacancy UI to `/dashboard/jobs`.
- Add owner-scoped `job_contacts` storage with RLS and anonymous-access denial.
- Save the vacancy as a `saved` tracked job while preserving the existing URL identity rules.
- Require the user to select or enter the contact before storing it, and preserve the source excerpt.
- Add database isolation tests and browser coverage for paste → contact review → tracker save.

This slice is not the complete T-42 feature and does not change mailbox or AI behavior.
