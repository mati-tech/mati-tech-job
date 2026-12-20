# Personal-data threat model and handling plan

**Scope:** the current profile, career facts, preferences, tracker, and the T-09 CV library. This is an engineering control document, not a legal privacy notice or a claim of certification.

## Data classification

| Data | Classification | Current storage |
|---|---|---|
| Raw CV files | Highly sensitive personal data | Private Supabase Storage bucket cv-documents |
| CV filename, MIME type, size, role/language tags | Sensitive metadata | public.cv_documents |
| Profile, career facts and preferences | Sensitive personal data | Owner-scoped Postgres tables |
| Tracked applications and notes | Sensitive personal data | Owner-scoped public.tracked_jobs |
| Auth credentials and sessions | Restricted | Supabase Auth; session cookies handled by Next.js |

## CV data flow

1. An authenticated user submits a file to the Next.js Server Action.
2. The action validates the signed-in identity with Supabase getClaims, checks extension, declared MIME type, size (1–5 MiB), and leading file signature.
3. The server-only Supabase service-role client uploads to the private cv-documents bucket using a unique path: user UUID / document UUID / sanitized filename. upsert is disabled.
4. The server writes metadata with the verified user UUID. Browser roles have read-only metadata access and no direct Storage upload/delete policy; this prevents bypassing the Server Action's validation.
5. The library page reads metadata with the user's publishable-key client under RLS.
6. The download route checks current verified claims, re-reads the metadata row under RLS and creates a 60-second signed URL using the Supabase SDK (no custom JWT is minted). It redirects with Cache-Control: private, no-store and Referrer-Policy: no-referrer; it never generates a public URL. Supabase-generated signed URLs include the required expiry claim.
7. The delete action first verifies metadata ownership, then removes the exact object and deletes the metadata row using the server-only client with both document ID and user ID filters.

## Security controls

- The bucket is explicitly private, with a 5 MiB object limit and PDF, DOC and DOCX MIME allowlist.
- storage.objects SELECT policy checks the first path segment against auth.uid(). No anon or authenticated INSERT/DELETE policies are created for this bucket.
- cv_documents has RLS, owner-only SELECT, a user_id foreign key with ON DELETE CASCADE, a path ownership check, MIME and size constraints, and no browser UPDATE/INSERT/DELETE grants.
- Upload and delete use the service-role key only in apps/web/src/lib/supabase/admin.ts, which imports the Next.js server-only marker. The key is not a NEXT_PUBLIC_* variable and must never enter client bundles, logs or Git.
- The upload action checks file signatures and uses a new UUID path for each upload. Existing originals are never overwritten.
- Upload/delete and download route inputs require canonical UUIDv4 document IDs before database access; malformed IDs return the same not-found/error path as unknown IDs.
- The application does not parse CV contents, execute them, OCR them, or send them to an AI provider in T-09.

## Threats and residual risks

| Threat | Current mitigation | Residual work |
|---|---|---|
| Cross-account read or download (IDOR) | RLS on metadata and Storage; download re-checks user ID before signing | Two-user pgTAP; browser E2E still pending |
| Leaked download link | 60-second signed URL; no-store redirect; no public bucket | Signed URLs cannot be individually revoked before expiry; deletion/rename or signing-key rotation invalidates access |
| Direct browser upload bypassing validation | Browser roles have no Storage INSERT policy; server action uploads through server-only admin client | Verify policy behavior in local Supabase CI |
| Malformed or malicious documents | Size/MIME allowlist, extension and magic-byte checks, download-only attachment flow | Magic bytes are not malware scanning or full format validation; add scanning before any server-side parsing/preview |
| Service-role compromise | Key server-only, scoped to CV action module, never passed to browser | Configure in Render only after owner approval; rotate if exposed; keep server-side code paths narrow |
| Failed delete / partial write | Upload cleanup if metadata insert fails; delete reports failure if either operation fails | Add a reconciliation job for orphaned Storage objects; no scheduler exists |
| Account deletion | CV metadata cascades when auth.users row is deleted | Storage objects do not cascade with metadata. Account deletion is not implemented; do not ship account deletion until a server-side Storage cleanup workflow is implemented and tested |
| Backup retention / recovery | Managed Supabase backups are platform-managed | Exact project backup window and restore procedure have not been verified; document after owner confirms plan/settings |
| Data export / retention | User can delete individual CV files | Account-wide export, retention policy and account-wide delete are not implemented |
| Upload abuse | 5 MiB per object and application-side 50-document limit | The 50-document check is not a database quota and can race; add transactional quota enforcement and rate limiting before broad public launch |

## Retention, export and deletion plan

- **Individual CV deletion (T-09):** owner-authorized action removes the Storage object, then its metadata. If either step fails, report an error and retain the row for retry rather than claim deletion succeeded.
- **Account deletion (not implemented):** before deleting an Auth user, enumerate that user's CV paths, remove the objects through the Storage API using a server-only credential, verify removal, then delete the Auth user so relational rows cascade. A failed object cleanup must stop account deletion and surface a recoverable error. Never delete storage.objects rows directly with SQL.
- **Export (implemented, PR #32):** the authenticated `/api/account/export` endpoint returns paginated profile, facts, preferences, tracked jobs, status history and CV metadata as a private no-store JSON attachment. CV binary files are not embedded; users download originals individually from the private CV library. No public links are created.
- **Retention:** retain user CVs until the user deletes them or an owner-approved retention policy is implemented. No automatic expiry is currently configured.
- **Backups:** confirm the actual Supabase plan, backup retention, restore capability and deletion implications with the owner before making a compliance claim.

## Release gates

T-09 is not production-ready until all of the following are complete:
1. CI passes web lint/typecheck/build and local Supabase migrations/pgTAP.
2. An isolated dev project has the migration applied only after explicit owner approval, and a two-account upload/download/delete test is completed without using real CV content.
3. The Render web service receives SUPABASE_SERVICE_ROLE_KEY through its secret manager after explicit owner approval; verify it is absent from client bundles and logs.
4. Browser E2E covers authentication, upload validation, two-user isolation, signed download expiry behavior, and delete.
5. Account-wide Storage cleanup is implemented and tested; retention policy, malware scanning and backup/restore settings are documented or explicitly accepted as pre-launch blockers.
