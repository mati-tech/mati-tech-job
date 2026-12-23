import Link from "next/link";
import { SubmitButton } from "@/components/submit-button";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { signOut } from "../actions";
import { getApplicationOverview } from "@/lib/application-overview";
import { VacancyContactPicker } from "./vacancy-contact-picker";
import { ApplicationDraft } from "./application-draft";
import { addTrackedJob, confirmJobContact, deleteJobContact, deleteTrackedJob, saveJobContact, updateTrackedJobFollowUp, updateTrackedJobNotes, updateTrackedJobStatus } from "./actions";

export const dynamic = "force-dynamic";

type SearchParams = Promise<{ q?: string; status?: string; saved?: string; error?: string }>;
type TrackedJobEvent = { id: string; tracked_job_id: string; from_status: string | null; to_status: string; created_at: string };
type JobContact = { id: string; tracked_job_id: string; email: string; source_excerpt: string | null; status: string; created_at: string };
type TrackedJob = {
  id: string;
  title: string;
  company: string;
  original_url: string;
  location: string | null;
  work_mode: string | null;
  status: string;
  notes: string | null;
  next_action: string | null;
  follow_up_on: string | null;
  applied_at: string | null;
  created_at: string;
  updated_at: string;
};
const STATUSES = ["saved", "applied", "interviewing", "offer", "rejected", "withdrawn"] as const;
const STATUS_LABELS: Record<string, string> = {
  saved: "Saved",
  applied: "Applied",
  interviewing: "Interviewing",
  offer: "Offer",
  rejected: "Rejected",
  withdrawn: "Withdrawn",
};

function dateLabel(value: string) {
  return new Date(value).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

export default async function JobsPage({ searchParams }: { searchParams: SearchParams }) {
  const supabase = await createClient();
  const [{ data: authData, error: authError }, params] = await Promise.all([
    supabase.auth.getClaims(),
    searchParams,
  ]);
  const userId = authData?.claims?.sub;
  if (authError || typeof userId !== "string" || !userId) redirect("/login");

  const primaryResult = await supabase
    .from("tracked_jobs")
    .select("id, title, company, original_url, location, work_mode, status, notes, next_action, follow_up_on, applied_at, created_at, updated_at")
    .eq("user_id", userId)
    .order("updated_at", { ascending: false })
    .limit(200);

  let error = primaryResult.error;
  let followUpSchemaReady = true;
  let data = primaryResult.data as unknown as TrackedJob[] | null;

  // Keep core tracker access working if a deployment reaches a database before
  // its additive follow-up migration. Never treat missing follow-up fields as
  // real empty plans: hide those queues and forms until the schema is ready.
  if (error && ["42703", "PGRST204"].includes(error.code)) {
    const legacyResult = await supabase
      .from("tracked_jobs")
      .select("id, title, company, original_url, location, work_mode, status, notes, applied_at, created_at, updated_at")
      .eq("user_id", userId)
      .order("updated_at", { ascending: false })
      .limit(200);
    error = legacyResult.error;
    followUpSchemaReady = false;
    data = (legacyResult.data ?? []).map((job) => ({
      ...job,
      next_action: null,
      follow_up_on: null,
    })) as unknown as TrackedJob[];
  }

  const jobs = data ?? [];
  const { data: eventData, error: eventsError } = jobs.length
    ? await supabase
        .from("tracked_job_events")
        .select("id, tracked_job_id, from_status, to_status, created_at")
        .eq("user_id", userId)
        .in("tracked_job_id", jobs.map((job) => job.id))
        .order("created_at", { ascending: false })
        .limit(1000)
    : { data: [], error: null };
  const eventsByJob = new Map<string, TrackedJobEvent[]>();
  for (const event of eventData ?? []) {
    const entries = eventsByJob.get(event.tracked_job_id) ?? [];
    entries.push(event);
    eventsByJob.set(event.tracked_job_id, entries);
  }

  // T-42: structured vacancy contacts. Degrade gracefully if the additive
  // migration has not reached this database yet (missing table/column codes),
  // so the tracker keeps working rather than erroring.
  let contactsSchemaReady = true;
  const contactsByJob = new Map<string, JobContact[]>();
  if (jobs.length) {
    const contactsResult = await supabase
      .from("job_contacts")
      .select("id, tracked_job_id, email, source_excerpt, status, created_at")
      .eq("user_id", userId)
      .in("tracked_job_id", jobs.map((job) => job.id))
      .order("created_at", { ascending: false })
      .limit(1000);
    if (contactsResult.error) {
      if (["42P01", "42703", "PGRST204", "PGRST205"].includes(contactsResult.error.code)) {
        contactsSchemaReady = false;
      }
    } else {
      for (const contact of (contactsResult.data ?? []) as unknown as JobContact[]) {
        const entries = contactsByJob.get(contact.tracked_job_id) ?? [];
        entries.push(contact);
        contactsByJob.set(contact.tracked_job_id, entries);
      }
    }
  }

  // For the application-draft helper: the user's own profile and skill facts.
  // Loaded best-effort; the draft simply omits any part that is missing.
  let draftDisplayName = "";
  let draftHeadline = "";
  const draftSkills: string[] = [];
  if (jobs.length) {
    const [{ data: profileRow }, { data: skillRows }] = await Promise.all([
      supabase.from("user_profiles").select("display_name, headline").eq("id", userId).maybeSingle(),
      supabase
        .from("profile_facts")
        .select("fact_value")
        .eq("user_id", userId)
        .in("fact_key", ["skill", "skills", "technical_skill"])
        .order("created_at", { ascending: true })
        .limit(200),
    ]);
    draftDisplayName = typeof profileRow?.display_name === "string" ? profileRow.display_name : "";
    draftHeadline = typeof profileRow?.headline === "string" ? profileRow.headline : "";
    const seen = new Set<string>();
    for (const row of skillRows ?? []) {
      const value = (row as { fact_value?: unknown }).fact_value;
      const parts = typeof value === "string" ? value.split(",") : Array.isArray(value) ? value : [];
      for (const part of parts) {
        const label = typeof part === "string" ? part.trim() : "";
        const key = label.toLocaleLowerCase();
        if (label && !seen.has(key)) {
          seen.add(key);
          draftSkills.push(label);
        }
      }
    }
  }

  const q = (params.q ?? "").trim().toLocaleLowerCase();
  const selectedStatus = STATUSES.includes(params.status as (typeof STATUSES)[number]) ? params.status : "";
  const filteredJobs = jobs.filter((job) => {
    const matchesQuery = !q || [job.title, job.company, job.location ?? ""].some((value) => value.toLocaleLowerCase().includes(q));
    return matchesQuery && (!selectedStatus || job.status === selectedStatus);
  });
  const counts = Object.fromEntries(STATUSES.map((status) => [status, jobs.filter((job) => job.status === status).length]));
  const today = new Date().toISOString().slice(0, 10);
  const overview = getApplicationOverview(jobs, today);
  const savedMessages: Record<string, string> = {
    added: "Job saved to your tracker.",
    updated: "Application status updated.",
    deleted: "Job removed from your tracker.",
    notes: "Your application preparation notes were saved.",
    followup: "Your next action and follow-up date were saved.",
    contact: "Contact saved to this job.",
    contact_confirmed: "Contact marked as confirmed.",
    contact_deleted: "Contact removed.",
  };
  const errorMessages: Record<string, string> = {
    invalid: "Check the required fields and try again.",
    duplicate: "That job link is already in your tracker.",
    save: "The job could not be saved. Please try again.",
    update: "The status could not be updated.",
    delete: "The job could not be deleted.",
    notes: "Your preparation notes could not be saved. Please try again.",
    followup: "Your follow-up plan could not be saved. Check the action and date.",
    contact: "The contact could not be saved. Paste the vacancy text and pick an address from it.",
    contact_duplicate: "That contact is already saved for this job.",
  };

  return (
    <main className="account-page profile-page jobs-page">
      <header className="account-header">
        <Link className="brand" href="/">
          <span className="brand-mark">M</span>
          <span>Mati-Tech <b>Jobs</b></span>
        </Link>
        <div className="profile-header-actions">
          <Link className="secondary-button" href="/dashboard">Profile</Link>
          <Link className="secondary-button" href="/dashboard/discover">Discover</Link>
          <form action={signOut}>
            <SubmitButton className="secondary-button signout-button" pendingText="Signing out…">Sign out</SubmitButton>
          </form>
        </div>
      </header>

      <div className="profile-content jobs-content">
        <div className="profile-intro">
          <div className="eyebrow">YOUR PRIVATE WORKSPACE</div>
          <h1>Your job <span>tracker.</span></h1>
          <p>Save opportunities from anywhere, keep the original listing close, and track each application from first look to outcome.</p>
        </div>

        {params.saved && savedMessages[params.saved] ? <p className="profile-alert success" role="status">{savedMessages[params.saved]}</p> : null}
        {params.error && errorMessages[params.error] ? <p className="profile-alert error" role="alert">{errorMessages[params.error]}</p> : null}
        {error ? <p className="profile-alert error" role="alert">Your jobs could not be loaded. Refresh to try again.</p> : null}
        {eventsError ? <p className="profile-alert error" role="alert">Application history could not be loaded. Your current job statuses are still available.</p> : null}

        <section className="jobs-stats" aria-label="Application summary">
          <div><strong>{jobs.length}</strong><span>Total tracked</span></div>
          <div><strong>{counts.saved}</strong><span>Saved</span></div>
          <div><strong>{counts.applied}</strong><span>Applied</span></div>
          <div><strong>{counts.interviewing}</strong><span>Interviewing</span></div>
          <div><strong>{counts.offer}</strong><span>Offers</span></div>
        </section>

        {followUpSchemaReady ? <section className="application-overview" aria-label="Application overview">
          <div className="profile-section-heading">
            <div>
              <div className="eyebrow">YOUR NEXT STEPS</div>
              <h2>Application overview</h2>
              <p>Keep active applications moving. Follow-up dates are shown in your local planning workflow; nothing is sent automatically.</p>
            </div>
          </div>
          <div className="application-overview-grid">
            <section className="application-overview-panel" aria-labelledby="overdue-heading">
              <div className="application-overview-panel-heading"><h3 id="overdue-heading">Overdue follow-ups</h3><strong>{overview.overdue.length}</strong></div>
              {overview.overdue.length ? <ul>{overview.overdue.slice(0, 5).map((job) => <li key={job.id}><Link href={`#tracked-job-${job.id}`}>{job.title} — {job.company}</Link><span>Due {dateLabel(job.follow_up_on!)}</span></li>)}</ul> : <p className="application-overview-empty">No overdue follow-ups.</p>}
            </section>
            <section className="application-overview-panel" aria-labelledby="due-soon-heading">
              <div className="application-overview-panel-heading"><h3 id="due-soon-heading">Due in the next 7 days</h3><strong>{overview.dueSoon.length}</strong></div>
              {overview.dueSoon.length ? <ul>{overview.dueSoon.slice(0, 5).map((job) => <li key={job.id}><Link href={`#tracked-job-${job.id}`}>{job.title} — {job.company}</Link><span>Due {dateLabel(job.follow_up_on!)}</span></li>)}</ul> : <p className="application-overview-empty">No upcoming follow-ups in the next 7 days.</p>}
            </section>
            <section className="application-overview-panel" aria-labelledby="next-action-heading">
              <div className="application-overview-panel-heading"><h3 id="next-action-heading">Missing a next action</h3><strong>{overview.missingNextAction.length}</strong></div>
              {overview.missingNextAction.length ? <ul>{overview.missingNextAction.slice(0, 5).map((job) => <li key={job.id}><Link href={`#tracked-job-${job.id}`}>{job.title} — {job.company}</Link><span>{STATUS_LABELS[job.status] ?? job.status}</span></li>)}</ul> : <p className="application-overview-empty">Every active application has a next action.</p>}
            </section>
          </div>
        </section> : <p className="profile-alert error" role="status">Follow-up planning is temporarily unavailable while the database update is pending. Your existing tracked jobs remain available.</p>}

        <section className="profile-section jobs-add-section">
          <div className="profile-section-heading">
            <div>
              <div className="eyebrow">01 / CAPTURE AN OPPORTUNITY</div>
              <h2>Add a job</h2>
              <p>Paste a vacancy link and save the details you want to track. Automatic job discovery comes next.</p>
            </div>
          </div>
          <form action={addTrackedJob} className="profile-form">
            <div className="profile-field-grid">
              <label className="profile-field"><span>Job title *</span><input name="title" required maxLength={180} placeholder="e.g. Backend Engineer" /></label>
              <label className="profile-field"><span>Company *</span><input name="company" required maxLength={180} placeholder="e.g. Example Technologies" /></label>
              <label className="profile-field profile-field-wide"><span>Original job URL *</span><input name="original_url" required type="url" maxLength={2048} placeholder="https://company.com/careers/job..." /></label>
              <label className="profile-field"><span>Location</span><input name="location" maxLength={180} placeholder="e.g. London, UK / Remote" /></label>
              <label className="profile-field"><span>Work mode</span><select name="work_mode" defaultValue=""><option value="">Not specified</option><option value="remote">Remote</option><option value="hybrid">Hybrid</option><option value="onsite">On-site</option></select></label>
              <VacancyContactPicker />
              <label className="profile-field profile-field-wide"><span>Notes (optional)</span><textarea name="notes" rows={3} maxLength={4000} placeholder="Salary range, key requirements, or anything to remember." /></label>
            </div>
            <div className="profile-form-footer">
              <span>Only jobs you add are stored in your private tracker.</span>
              <SubmitButton className="primary-button" pendingText="Saving job…">＋ Save job</SubmitButton>
            </div>
          </form>
        </section>

        <section className="jobs-list-section">
          <div className="profile-section-heading">
            <div><div className="eyebrow">02 / YOUR PIPELINE</div><h2>Tracked opportunities</h2><p>Update the status as you move through each application.</p></div>
          </div>
          <form className="jobs-filter-form" method="get">
            <label className="profile-field"><span>Search</span><input name="q" defaultValue={params.q ?? ""} placeholder="Role, company or location" /></label>
            <label className="profile-field"><span>Status</span><select name="status" defaultValue={selectedStatus}><option value="">All statuses</option>{STATUSES.map((status) => <option key={status} value={status}>{STATUS_LABELS[status]}</option>)}</select></label>
            <SubmitButton className="secondary-button" optimistic pendingText="Filtering…">Filter</SubmitButton>
            {(q || selectedStatus) ? <Link className="secondary-button" href="/dashboard/jobs">Clear</Link> : null}
          </form>

          <div className="tracked-job-list">
            {filteredJobs.length ? filteredJobs.map((job) => {
              const history = eventsByJob.get(job.id) ?? [];
              return (
              <article className="tracked-job-card" id={`tracked-job-${job.id}`} key={job.id}>
                <div className="tracked-job-main">
                  <div className="tracked-job-title-row">
                    <h3>{job.title}</h3>
                    <span className={"tracked-job-status status-" + job.status}>{STATUS_LABELS[job.status] ?? job.status}</span>
                  </div>
                  <p className="tracked-job-company">{job.company}{job.location ? " · " + job.location : ""}{job.work_mode ? " · " + job.work_mode : ""}</p>
                  <form action={updateTrackedJobNotes} className="application-prep-form">
                    <input type="hidden" name="job_id" value={job.id} />
                    <label className="profile-field">
                      <span>Application preparation notes</span>
                      <textarea
                        name="notes"
                        rows={4}
                        maxLength={4000}
                        defaultValue={job.notes ?? ""}
                        aria-label={`Application preparation notes for ${job.title} at ${job.company}`}
                        placeholder="Evidence for key requirements; examples and achievements; questions for the employer; points to clarify before applying or interviewing."
                      />
                    </label>
                    <div className="profile-form-footer">
                      <span>Use accurate examples from your own experience. These notes stay private.</span>
                      <SubmitButton className="secondary-button" pendingText="Saving notes…">Save preparation notes</SubmitButton>
                    </div>
                  </form>
                  {followUpSchemaReady ? <form action={updateTrackedJobFollowUp} className="application-follow-up-form">
                    <input type="hidden" name="job_id" value={job.id} />
                    <label className="profile-field">
                      <span>Next action</span>
                      <input name="next_action" maxLength={300} defaultValue={job.next_action ?? ""} aria-label={`Next action for ${job.title} at ${job.company}`} placeholder="e.g. Send a follow-up email" />
                    </label>
                    <label className="profile-field">
                      <span>Follow-up date (optional)</span>
                      <input name="follow_up_on" type="date" defaultValue={job.follow_up_on ?? ""} aria-label={`Follow-up date for ${job.title} at ${job.company}`} />
                    </label>
                    <div className="profile-form-footer">
                      <span>Planning only — no messages or reminders are sent automatically.</span>
                      <SubmitButton className="secondary-button" pendingText="Saving plan…">Save follow-up plan</SubmitButton>
                    </div>
                  </form> : null}
                  <ApplicationDraft
                    title={job.title}
                    company={job.company}
                    displayName={draftDisplayName}
                    headline={draftHeadline}
                    skills={draftSkills}
                  />
                  {contactsSchemaReady ? (() => {
                    const contacts = contactsByJob.get(job.id) ?? [];
                    return (
                    <section className="job-contacts" aria-label={`Contacts for ${job.title} at ${job.company}`}>
                      <h4>Contacts</h4>
                      {contacts.length ? (
                        <ul className="job-contacts-list">
                          {contacts.map((contact) => (
                            <li key={contact.id} className="job-contact-item">
                              <div className="job-contact-main">
                                <a href={`mailto:${contact.email}`}>{contact.email}</a>
                                <span className={"job-contact-status status-" + contact.status}>{contact.status === "confirmed" ? "Confirmed" : "Selected"}</span>
                              </div>
                              {contact.source_excerpt ? <small className="job-contact-source">From: {contact.source_excerpt}</small> : null}
                              <div className="job-contact-actions">
                                {contact.status !== "confirmed" ? (
                                  <form action={confirmJobContact}>
                                    <input type="hidden" name="contact_id" value={contact.id} />
                                    <SubmitButton className="secondary-button" pendingText="Confirming…">Mark confirmed</SubmitButton>
                                  </form>
                                ) : null}
                                <form action={deleteJobContact}>
                                  <input type="hidden" name="contact_id" value={contact.id} />
                                  <SubmitButton className="tracked-job-delete" pendingText="Removing…">Remove contact</SubmitButton>
                                </form>
                              </div>
                            </li>
                          ))}
                        </ul>
                      ) : <p className="job-contacts-empty">No contacts saved. Paste the vacancy text below and pick an address — nothing is guessed or enriched.</p>}
                      <details className="job-contact-add">
                        <summary>Add a contact from vacancy text</summary>
                        <form action={saveJobContact} className="application-prep-form">
                          <input type="hidden" name="job_id" value={job.id} />
                          <VacancyContactPicker />
                          <div className="profile-form-footer">
                            <span>Only an address written literally in the pasted text can be saved.</span>
                            <SubmitButton className="secondary-button" pendingText="Saving contact…">Save contact</SubmitButton>
                          </div>
                        </form>
                      </details>
                    </section>
                    );
                  })() : null}
                  <div className="tracked-job-meta">Added {dateLabel(job.created_at)}{job.applied_at ? " · Applied " + dateLabel(job.applied_at) : ""}</div>
                  {history.length ? (
                    <ol className="tracked-job-history" aria-label="Application status history">
                      {history.slice(0, 5).map((event) => (
                        <li key={event.id}>
                          <span>{event.from_status ? STATUS_LABELS[event.from_status] + " → " + STATUS_LABELS[event.to_status] : "Added as " + STATUS_LABELS[event.to_status]}</span>
                          <time dateTime={event.created_at}>{dateLabel(event.created_at)}</time>
                        </li>
                      ))}
                    </ol>
                  ) : null}
                  <a className="tracked-job-link" href={job.original_url} target="_blank" rel="noopener noreferrer">Open original listing ↗</a>
                </div>
                <div className="tracked-job-actions">
                  <form action={updateTrackedJobStatus}>
                    <input type="hidden" name="job_id" value={job.id} />
                    <label className="profile-field"><span>Update status</span><select name="status" defaultValue={job.status}>{STATUSES.map((status) => <option key={status} value={status}>{STATUS_LABELS[status]}</option>)}</select></label>
                    <SubmitButton className="secondary-button" pendingText="Updating…">Update</SubmitButton>
                  </form>
                  <form action={deleteTrackedJob}>
                    <input type="hidden" name="job_id" value={job.id} />
                    <SubmitButton className="tracked-job-delete" pendingText="Removing…">Remove</SubmitButton>
                  </form>
                </div>
              </article>
              );
            }) : (
              <div className="profile-empty-state">
                <strong>{jobs.length ? "No jobs match these filters" : "Your tracker is ready"}</strong>
                <span>{jobs.length ? "Try another search or clear the filters." : "Add the first opportunity above. Your saved roles and application progress will appear here."}</span>
              </div>
            )}
          </div>
        </section>

        <footer className="profile-footer"><span>Job records are protected by user-scoped database policies.</span><Link href="/dashboard">Back to profile</Link></footer>
      </div>
    </main>
  );
}
