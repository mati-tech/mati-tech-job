import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { signOut } from "../actions";
import { saveDiscoveredJob } from "./actions";

export const dynamic = "force-dynamic";

type SearchParams = Promise<{ q?: string; saved?: string; error?: string }>;

function dateLabel(value: string | null) {
  if (!value) return "Date not provided";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Date not provided"
    : date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

export default async function DiscoverPage({ searchParams }: { searchParams: SearchParams }) {
  const supabase = await createClient();
  const [{ data: authData, error: authError }, params] = await Promise.all([
    supabase.auth.getClaims(),
    searchParams,
  ]);
  const userId = authData?.claims?.sub;
  if (authError || typeof userId !== "string" || !userId) redirect("/login");

  const { data, error } = await supabase
    .from("discovered_jobs")
    .select("id, title, company, original_url, location, work_mode, employment_type, department, description, published_at, last_seen_at")
    .eq("status", "active")
    .order("last_seen_at", { ascending: false })
    .limit(200);

  const jobs = data ?? [];
  const q = (params.q ?? "").trim().toLocaleLowerCase();
  const filtered = jobs.filter((job) =>
    !q || [job.title, job.company, job.location ?? "", job.department ?? "", job.description ?? ""]
      .some((value) => value.toLocaleLowerCase().includes(q))
  );
  const messages: Record<string, string> = {
    added: "Job saved to your personal tracker.",
  };
  const errors: Record<string, string> = {
    invalid: "Choose a valid job and try again.",
    unavailable: "This listing is no longer available.",
    duplicate: "You already have this job in your tracker.",
    save: "The job could not be saved. Please try again.",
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
          <Link className="secondary-button" href="/dashboard/jobs">My tracker</Link>
          <form action={signOut}>
            <button className="secondary-button signout-button" type="submit">Sign out</button>
          </form>
        </div>
      </header>

      <div className="profile-content jobs-content">
        <div className="profile-intro">
          <div className="eyebrow">PUBLIC VACANCY DISCOVERY</div>
          <h1>Discover <span>opportunities.</span></h1>
          <p>New listings are collected from configured public employer job-board APIs on a daily schedule. Save interesting roles to your private tracker.</p>
        </div>

        {params.saved && messages[params.saved] ? <p className="profile-alert success" role="status">{messages[params.saved]}</p> : null}
        {params.error && errors[params.error] ? <p className="profile-alert error" role="alert">{errors[params.error]}</p> : null}
        {error ? <p className="profile-alert error" role="alert">Discovered jobs could not be loaded. Refresh to try again.</p> : null}

        <section className="jobs-list-section">
          <div className="profile-section-heading">
            <div>
              <div className="eyebrow">01 / DISCOVERED LISTINGS</div>
              <h2>{filtered.length} opportunities</h2>
              <p>Listings are shared public job data. Your saved jobs and application notes remain private.</p>
            </div>
          </div>
          <form className="jobs-filter-form" method="get">
            <label className="profile-field">
              <span>Search roles, companies or skills</span>
              <input name="q" defaultValue={params.q ?? ""} placeholder="e.g. Backend Engineer, Python, London" />
            </label>
            <button className="secondary-button" type="submit">Search</button>
            {q ? <Link className="secondary-button" href="/dashboard/discover">Clear</Link> : null}
          </form>

          <div className="tracked-job-list">
            {filtered.length ? filtered.map((job) => (
              <article className="tracked-job-card" key={job.id}>
                <div className="tracked-job-main">
                  <div className="tracked-job-title-row">
                    <h3>{job.title}</h3>
                    <span className="tracked-job-status status-saved">New listing</span>
                  </div>
                  <p className="tracked-job-company">
                    {job.company}{job.location ? " · " + job.location : ""}{job.work_mode ? " · " + job.work_mode : ""}
                  </p>
                  {job.department || job.employment_type ? (
                    <p className="tracked-job-notes">{[job.department, job.employment_type].filter(Boolean).join(" · ")}</p>
                  ) : null}
                  {job.description ? <p className="tracked-job-notes">{job.description.slice(0, 600)}{job.description.length > 600 ? "…" : ""}</p> : null}
                  <div className="tracked-job-meta">Posted {dateLabel(job.published_at)} · Refreshed {dateLabel(job.last_seen_at)}</div>
                  <a className="tracked-job-link" href={job.original_url} target="_blank" rel="noopener noreferrer">View employer listing ↗</a>
                </div>
                <div className="tracked-job-actions">
                  <form action={saveDiscoveredJob}>
                    <input type="hidden" name="job_id" value={job.id} />
                    <button className="primary-button" type="submit">＋ Save to my tracker</button>
                  </form>
                </div>
              </article>
            )) : (
              <div className="profile-empty-state">
                <strong>{jobs.length ? "No opportunities match this search" : "Discovery is being configured"}</strong>
                <span>{jobs.length ? "Try a different title, company or skill." : "No public job boards have been configured yet. Once approved sources are added and the scheduled workflow is enabled, new listings will appear here."}</span>
              </div>
            )}
          </div>
        </section>
        <footer className="profile-footer">
          <span>Public vacancy listings are separate from your private application tracker.</span>
          <Link href="/dashboard/jobs">Open my tracker</Link>
        </footer>
      </div>
    </main>
  );
}
