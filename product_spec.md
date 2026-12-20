# Product Specification & UX — Mati-Tech Job Intelligence Platform

> **Status:** approved product and UX baseline (2026-12-18). This file describes the *target*. What is actually built is listed in `AGENT.md` §2, and the build order is in `AGENT.md` §8. Read the section relevant to your task; you do not need the whole file.

### Implementation status by journey (2026-12-20)

| Journey | Built | Missing / in progress |
|---|---|---|
| A — Onboarding | Sign-up/sign-in, profile, preferences, career facts and six-item profile completeness checklist (PR #34) | Richer guided flow and additional optional profile fields |
| B — Daily discovery | Greenhouse/Lever connectors, shared storage, one-shot worker, Discover UI, source attribution/freshness, tracker save and explainable baseline matching with unknown-aware reasons (PRs #16, #22, #26) | Registry is empty; reviewed source/board activation and scheduled ingestion are not live. |
| C — CV library | Private CV upload/library, owner-scoped access, short-lived downloads, account export (PR #32) and password-confirmed account deletion with verified Storage cleanup (PR #35) | Verify web service-role configuration, retention, malware scanning, backup/restore, JWT expiry, preview and AI tailoring |
| D — Assisted application | — | Everything (T-12) |
| E — Optional auto-apply | — | Out of scope until much later |
| F — Tracking | Manual tracker with six statuses, search, filters, append-only status history (PR #25), private preparation notes (PR #40), next-action/follow-up planning and application attention overview (PRs #41–#42). PR #45 safely hides schema-dependent planning in environments without the T-18 columns. Hosted development schema now has T-18 fields; migration-history timestamp reconciliation is tracked separately. | Automated reminders and richer pipeline stages remain future work |
| G — Career development | User-authored skill goals are supported through profile facts (PR #39). | Curated role-to-skill roadmap proposal remains open in PR #37; no generated skill-gap verdicts or AI inference |

The tracker's current database statuses are `saved, applied, interviewing, offer, rejected, withdrawn`. Status changes are recorded in an append-only event history (PR #25). The application overview groups overdue follow-ups, dates due in the next seven calendar days, and active jobs missing a next action (PR #42); this overview is hidden only in environments where the hosted schema lacks T-18 columns. The richer pipeline in Journey F (Shortlisted, Drafting, Ready for review) remains future work alongside application materials. Extend the status check constraint in a new migration when adding those states.

## 1. Product summary

A public, multi-user SaaS web application that helps people discover worldwide IT/software opportunities, understand their fit, manage role-specific CVs, prepare truthful applications, and track outcomes. The experience is mobile-first and installable as a PWA, while remaining fully useful on desktop.

The platform is not a job board and does not guarantee employment, eligibility, visa sponsorship, or automatic application access. It aggregates permitted listings and provides decision support and application workflow tools.

## 2. Target users and primary jobs-to-be-done

### Primary user
A job seeker pursuing software/IT roles across countries and remote markets, potentially with several target role families and multiple CV variants.

### Jobs to be done
1. Find fresh, relevant opportunities from permitted sources without checking many sites manually.
2. Understand why a vacancy is or is not a good fit.
3. Filter by location, remote status, seniority, language, salary and work-authorization information.
4. Keep multiple CV versions organized and choose the right one for each vacancy.
5. Prepare tailored, factually accurate application materials.
6. Review and submit applications manually, or enable narrowly scoped automatic submission only for sources that explicitly permit it.
7. Track applications and learn which roles/CV variants perform best.

## 3. Product principles

- **Mobile-first, not mobile-only:** all core workflows work on a narrow phone screen and scale to desktop.
- **Trust before automation:** show source provenance, freshness, match evidence, and exactly what will be submitted.
- **Facts are user-owned:** no invented experience, credentials, dates, language levels, eligibility or salary expectations.
- **Unknown stays unknown:** missing visa, salary, language or work-permit data must not be interpreted as positive or negative evidence.
- **User control:** users can edit, export, delete, pause notifications and revoke automation permissions.
- **Tenant isolation:** all personal records and files are private to the owning account.
- **Accessible by default:** keyboard support, semantic controls, readable contrast and clear error states.
- **Provider-neutral AI:** the product experience should not depend on a particular model vendor.

## 4. Information architecture

### Public (no account required)
- Landing page: value proposition, feature overview, trust/privacy explanation, supported workflow, sign-up/sign-in.
- Public legal pages: Terms, Privacy, source/automation policy, contact/support.
- Optional public job preview only where the source license permits redistribution.

### Authenticated application
Desktop: persistent left navigation + top utility bar + main content area.
Mobile: compact top bar + bottom navigation for the five primary destinations; secondary settings live under profile/menu.

Primary navigation:
1. **Overview** — daily summary, new matches, tasks and application activity.
2. **Find jobs** — search, filters, saved searches and job details.
3. **CV library** — master CV, role variants, documents and versions.
4. **Applications** — pipeline, drafts, review queue and history.
5. **Profile** — verified facts, preferences, languages, work authorization and integrations.

Secondary destinations:
- Notifications
- AI provider and privacy settings
- Automation rules and source permissions
- Account/security settings
- Help, export and account deletion

## 5. Primary user journeys

### Journey A — First-time onboarding
1. Visitor opens the landing page and chooses Create account.
2. User registers and verifies their email using the configured auth flow.
3. User completes a guided profile: headline, skills, experience, education, languages, preferred role families, countries/remote preference and seniority.
4. Work authorization and sponsorship preferences are optional and explicitly marked unknown until supplied by the user.
5. User uploads a master CV or skips and continues.
6. User chooses notification preferences and AI provider/data-sharing settings.
7. User sees a profile completeness checklist and enters Overview.

Acceptance:
- A user can create an account without uploading a CV.
- The UI clearly separates required account fields from optional career information.
- No country of citizenship, residence, visa status or work permission is inferred from IP/location.
- User can save progress and return later.
- Profile records are inaccessible to other tenants.

### Journey B — Daily job discovery
1. Overview shows last successful sync, new listings, strong matches and unresolved profile gaps.
2. User opens Find jobs.
3. User searches by role/keywords and applies filters: geography, remote/hybrid/onsite, seniority, employment type, language, salary, posted date and work authorization/sponsorship data when available.
4. User opens a job card and sees original source, canonical link, fetched date, location, salary (or unknown), description and structured requirements.
5. User reviews a transparent match breakdown and saves, dismisses or adds the job to the application pipeline.

Acceptance:
- Search works globally; filters are not limited to the user's current country.
- Every listing displays source attribution and original link.
- Missing fields are labelled Not provided/Unknown.
- Match score includes a breakdown and required/preferred distinctions.
- User can correct a classification or dismiss a recommendation.

### Journey C — CV library and tailored documents
1. User uploads a master CV or creates a role-specific variant.
2. User tags variants by role family, language, seniority and version.
3. On a job detail page, the platform recommends a CV variant and explains the choice.
4. User can override the recommendation.
5. AI prepares a tailored draft using only verified profile facts and approved CV content.
6. User reviews a preview/diff, edits it, and saves a new immutable version.

Acceptance:
- Initial product supports multiple variants; target capacity is 10–20 or more without a hard-coded limit.
- Original uploaded documents are never overwritten.
- Every generated claim is traceable to a verified fact or flagged for review.
- Documents remain private; downloads use short-lived authorized links.
- User can preview, rename, duplicate, archive and download versions.

### Journey D — Assisted application
1. User selects Apply / Prepare application from a job.
2. Platform displays source capability: Search only, Assisted application, or Permitted auto-submit.
3. Platform selects a CV recommendation and drafts cover letter/answers.
4. User reviews the destination domain, job, CV version and all answers.
5. Legal, work-authorization, sponsorship, demographic, consent, salary and uncertain answers require explicit user input/approval.
6. User follows the source's permitted application flow; when a permitted integration can submit, user confirms the specific application.
7. Application state changes only after verifiable submission evidence or user confirmation.

Acceptance:
- No submission occurs from merely opening or drafting an application.
- User sees the destination domain and final materials before submission.
- Failed/uncertain submissions are not marked Submitted.
- A submission receipt/reference is stored when available.
- Duplicate submission attempts are detected or warned about.

### Journey E — Optional automatic application
1. User opens Automation settings and reads the source-specific capability and policy summary.
2. User explicitly enables a supported source and configures narrow job filters, daily/weekly caps and confidence threshold.
3. Platform runs a dry-run preview showing which vacancies would qualify.
4. User confirms activation; the feature remains off by default.
5. The system skips any application containing a mandatory approval field or uncertain/high-impact answer.
6. User can pause/revoke immediately and inspect an audit log.

Acceptance:
- Auto-submit is opt-in, disabled by default, source-specific and rate-limited.
- A connector cannot auto-submit unless its terms and technical integration explicitly allow it.
- CAPTCHA, bot checks, access controls and source restrictions are never bypassed.
- Legal declarations and uncertain/high-impact answers always stop for per-application user approval.
- Each automated attempt is auditable and idempotent.

### Journey F — Application tracking
1. User sees a board/list with statuses: Discovered, Shortlisted, Drafting, Ready for review, Submitted, Interview, Offer, Rejected, Withdrawn.
2. User can move an application, add notes and record dates/outcomes.
3. User receives optional reminders for follow-up dates.
4. User can filter by company, role, status and date.

Acceptance:
- Every application references a specific job and exact CV/material versions.
- User edits are saved and status history is retained.
- Notifications are opt-in and can be disabled.
- Application records are private to the owner.

## 6. Screen-level UX requirements

### Overview
- Header: greeting, global search shortcut, notifications and account menu.
- Summary: new jobs, strong matches, applications in progress, pending reviews.
- Sections: Top matches, Recently added, Continue application, Profile/CV tasks.
- Show last data sync and source-health warnings without exposing technical noise.
- Empty state guides the user to finish profile or broaden filters.

### Find jobs
- Search field with role/technology/company keywords.
- Filter drawer/sheet on mobile; persistent filter sidebar on desktop.
- Job list cards show title, company, location/work mode, posted/fetched freshness, salary if known, source, match score and save action.
- Sort: relevance, newest, salary when normalized, and company.
- Job detail uses a readable single-column layout on mobile and optional two-column layout on desktop.
- Sticky mobile action area may offer Save and Prepare application; it must not obscure content or browser controls.

### Job detail
- Clearly distinguish employer-provided facts from AI-extracted information.
- Sections: overview, responsibilities, required skills, preferred skills, conditions, source/provenance, match explanation.
- Actions: Save, Dismiss, Add to applications, Prepare application.
- Show missing/uncertain details as unknown and link to original listing.

### CV library
- Card/list toggle; search and filters by role, language, status and date.
- Distinguish Master CV from role variants.
- Upload/create, preview, rename, duplicate, archive, download and delete with confirmation.
- Show version history and which applications used each version.

### Applications
- Kanban on desktop; compact grouped list on mobile.
- Review queue is prominent and separate from submitted applications.
- Each row/card shows role, company, status, next action, date and document versions.
- Provide accessible status controls and a clear audit/history view.

### Profile and settings
- Group fields into Personal/contact, Experience, Education, Skills, Languages, Preferences, Work authorization and Privacy.
- Every sensitive/uncertain field has explicit unknown/not provided state.
- Integrations and AI provider settings explain what data is sent and to whom.
- Automation has per-source controls, caps, dry run, pause and revoke.

## 7. Visual and interaction system

- Product feel: calm, professional, modern SaaS; prioritize clarity and information density over decoration.
- Use a consistent spacing/type scale, restrained accent color, neutral surfaces and clear status colors.
- Support light and dark themes with system preference and a user-controlled toggle.
- Use semantic icons with text labels for critical actions.
- Use skeletons for loading, actionable empty states, inline validation and retryable error states.
- Preserve filters and search state when navigating back from a job detail.
- Avoid hover-only interactions; all actions must work by touch and keyboard.
- Motion is subtle and respects reduced-motion preferences.

## 8. Responsive behavior

- Mobile baseline: 360px viewport width; no horizontal page overflow.
- Tablet: adapt filter and detail layouts without hiding core actions.
- Desktop: persistent sidebar, wider multi-column dashboard, optional split job list/detail.
- Tap targets should be comfortably sized (target at least 44×44 CSS px).
- Forms use appropriate mobile input types, visible labels and inline help.
- Bottom navigation must not cover the last content row; respect safe-area insets.
- PWA installation is optional; the website remains usable in a normal browser.

## 9. Accessibility and content requirements

- Target WCAG 2.2 AA.
- Full keyboard navigation and visible focus.
- Semantic landmarks, headings, labels and accessible names.
- Sufficient contrast in both themes; do not rely on color alone for status.
- Validation errors identify the field and explain how to fix it.
- Screen-reader announcements for async search, save and status updates.
- Respect reduced motion and text zoom.
- Dates, timezones, currencies and salary periods are explicit.
- Avoid guaranteeing hiring outcomes, work eligibility or sponsorship.

## 10. MVP scope and release boundaries

### MVP must include
- Public landing page and account creation/sign-in.
- Multi-user private profile and preferences.
- Worldwide job search from a small number of verified, permitted sources.
- Search/filter, job detail, save/dismiss and source provenance.
- Explainable baseline matching.
- Secure CV upload/library with multiple variants.
- AI-assisted tailored drafts with human review.
- Application tracker and audit history.
- Mobile-first responsive UI, dark/light theme and baseline PWA support.
- Admin/source health visibility and basic abuse/rate controls.

### Later releases
- More connectors and richer source coverage.
- Advanced matching personalization and outcome analytics.
- Permitted source-specific auto-submit.
- Notifications/digests, salary insights, company watchlists and multilingual document workflows.
- Billing only after usage, cost and product-market requirements are understood.

### Explicit non-goals
- Universal auto-apply across all job sites.
- Circumventing bot detection or platform restrictions.
- Making legal or immigration decisions for users.
- Generating unverified credentials or employment history.
- Requiring paid subscriptions for basic MVP discovery.

## 11. Product-level acceptance gate

P1 is considered complete when:
- [x] Product purpose, audience and principles are defined.
- [x] Public and authenticated information architecture is defined.
- [x] Onboarding, discovery, CV, assisted application, optional automation and tracking journeys are specified.
- [x] Core screens and responsive behavior are described.
- [x] Accessibility, privacy and trust requirements are recorded.
- [x] MVP scope, non-goals and acceptance criteria are documented.

P1 does not mean the screens are implemented or usability-tested. Implementation and usability validation happen in later phases.

## 12. Open product questions for later validation

These do not block P1; collect evidence before implementation:
- Which initial job sources provide the best permitted worldwide coverage?
- Which languages should the interface support at launch?
- Should users be able to create saved searches and email/push digests in the MVP?
- Which exact profile fields are required for onboarding versus optional?
- Which document formats and localization templates are needed first?
- What per-user quotas are needed to control AI and ingestion costs?
