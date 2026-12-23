# Email application assistant: design (owner request, 2026-12-22)

## Goal

The owner wants this loop:

1. Upload my CV.
2. The system finds suitable jobs.
3. It applies by emailing HR **from my own email address**.
4. It watches for replies.
5. It tells me what each reply says and sorts positive replies into a category.

The design keeps that loop as automatic as possible, with one exception: **sending** an email still needs one click from the user for each application (ADR-002). Everything before the send (reading the CV, matching, drafting) and after it (watching replies, summarising, sorting, updating the tracker) runs automatically.

The work is split into backlog tasks **T-40 to T-47** in `AGENT.md` §8.

## End-to-end flow

```
CV upload ──► T-41 CV import ──► proposed facts ──► user confirms ──► profile_facts (provenance: cv_import)
                                                                            │
Discover listings (T-04) ─┐                                                 ▼
Pasted vacancy (T-42) ────┴──► job with HR contact ──► T-43 draft email + cover letter (facts only)
                                                                            │
                                                         user edits ──► [Approve & send] ── T-45
                                                                            │
                                                user's own mailbox (T-44) ◄─┘  sent message id/thread stored
                                                                            │
                                               T-46 reply watcher (scheduled, own threads only)
                                                                            │
                                               T-47 classify ──► summary + label ──► tracker status / notification
```

## Data model (new tables; all owner-scoped with RLS per `AGENT.md` §6)

| Table | Key columns | Notes |
|---|---|---|
| `mailbox_connections` | `user_id`, `provider` (`gmail` \| `imap_smtp`), `email_address`, `status`, `scopes`, `connected_at`, `revoked_at` | Credentials are **not** in this table. They are stored encrypted (Supabase Vault or AES-GCM with a server-only key) and are never selectable by browser roles. |
| `job_contacts` | `user_id`, `tracked_job_id`, `email`, `name`, `source` (`listing_text` \| `user_entered`), `source_excerpt` | Every HR address records where it came from. No guessed or "enriched" addresses. |
| `application_drafts` | `user_id`, `tracked_job_id`, `cv_document_id`, `language`, `subject`, `body`, `cover_letter`, `claims` (jsonb: claim → `profile_fact_id`), `unsupported_claims`, `status` (`draft` \| `approved` \| `sent` \| `failed`) | Drafts are editable until approved. The approved text is frozen. |
| `sent_applications` | `user_id`, `draft_id`, `mailbox_connection_id`, `to_email`, `provider_message_id`, `provider_thread_id`, `rfc822_message_id`, `sent_at` | Written by the server after the provider confirms the send. Never marked sent on an uncertain result. |
| `application_replies` | `user_id`, `sent_application_id`, `from_email`, `received_at`, `subject`, `summary`, `label`, `confidence`, `needs_review`, `provider_message_id` | Full bodies are not stored. Keep a short summary plus a link to open the message in the mailbox. |

## Mailbox providers (T-44)

| Provider | How | Scopes / access | Notes |
|---|---|---|---|
| Gmail | OAuth 2.0 + Gmail API | `gmail.send` to send. Reading replies needs a read scope (`gmail.readonly` is a Google *restricted* scope). | A personal-use app can stay in Google's "testing" mode with listed test users. Verify Google's current limits (refresh-token lifetime in testing mode, restricted-scope verification) before building. A public launch needs Google's app verification. |
| Yandex / Mail.ru / other | SMTP to send + IMAP to read, using an **app password** the user creates in their mail settings | Mailbox-wide access | Simpler for Russian providers. The app password is a secret, so encrypt it. The user can revoke it at any time in their mail settings. |

Behind both is one `MailboxProvider` interface: `send(message) -> SentRef`, `list_replies(thread_refs, since) -> [Reply]`, `revoke()`. Tests use a fake provider. CI never talks to a real mailbox.

## Rules specific to this feature

1. **Send needs one click per application.** It is never sent in bulk without per-item review, and there is no background auto-send. (An opt-in auto-send would be a future ADR change made by the owner, not an agent decision.)
2. **No fabricated content.** Drafts use only confirmed `profile_facts` and the listing text. Any claim that cannot be linked to a fact is listed under "unsupported" and blocks approval until the user edits or removes it.
3. **Contacts come only from the listing text or from the user.** There is no email guessing, scraping or third-party "email finder" APIs.
4. **Protect the user's mailbox reputation.** Default cap is 10 sends per day and at most 1 email per job (follow-ups are a separate later task with their own approval). Every email is plain, personal and has a real subject, with no tracking pixels.
5. **The reply watcher reads only replies to threads the system sent.** It matches on the provider thread ID or `In-Reply-To`/`References` against `rfc822_message_id`. Every other email in the mailbox is ignored and never stored.
6. **Email content is untrusted.**
   - The classifier may output only a label from a fixed list plus a short summary.
   - Text inside an email can never trigger an action: no link clicks, no replies, no file downloads.
7. **Disconnect means stop.** Revoking a mailbox deletes its stored credentials and immediately stops the watcher for that user. Account deletion (T-14) must also remove mailbox credentials and the new tables.

## Reply labels (T-47)

| Label | Example | Tracker effect |
|---|---|---|
| `interview_invite` | "Can we schedule a call on Thursday?" | Auto-set status `interviewing` if confidence ≥ 0.85, otherwise suggest it |
| `positive_next_step` | "Please complete this test task" | Suggest `interviewing` and create a next action |
| `info_request` | "Do you have a work permit for Germany?" | Notify only. The user answers personally, since eligibility questions are never auto-answered. |
| `rejection` | "We decided to move forward with other candidates" | Auto-set `rejected` if confidence ≥ 0.85, otherwise suggest it |
| `auto_reply` | "I am out of office" | No change |
| `bounce` | Mailer-daemon delivery failure | Mark the contact invalid and notify |
| `other` | Anything else | `needs_review` |

Deterministic checks run **before** the AI step:
- `Auto-Submitted`, `X-Autoreply` or `Precedence: auto_reply` → `auto_reply`;
- a mailer-daemon or postmaster sender, or a DSN content type → `bounce`.

Every automatic status change writes a `tracked_job_events` row with a reference to the reply, so it can be undone.

## Notifications

In-app first: an "Inbox" list on the dashboard with label chips and summaries. Later options are an optional email digest or a Telegram bot message (separate task; needs a bot token from the owner).

## Owner decisions needed before activation

- AI provider and a monthly cost cap (T-40).
- Google Cloud project and OAuth consent screen for Gmail, or app-password IMAP/SMTP only (T-44).
- Where the credential-encryption key lives (Render environment secret is the simplest option).
- Scheduler for the reply watcher (GitHub Actions every 15–30 min vs a Render cron job; Render cron is paid).
