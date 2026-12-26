import Link from "next/link";
import { SubmitButton } from "@/components/submit-button";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { signOut } from "../actions";
import { saveDiscoveredJob } from "./actions";
import { scoreJobMatch } from "@/lib/matching";
import { compareProfileSkillsToListing } from "@/lib/career-development";
import { getPossibleRepostIds } from "@/lib/reposts";
import { CAREER_PATHS, getCareerPath, matchesCareerPath } from "@/lib/career-paths";

export const dynamic = "force-dynamic";

type SearchParams = Promise<{
  q?: string;
  work_mode?: string;
  saved?: string;
  error?: string;
  sort?: string;
  career_path?: string;
}>;

const WORK_MODES = ["remote", "hybrid", "onsite", "unspecified"] as const;
const WORK_MODE_LABELS: Record<string, string> = {
  remote: "Remote",
  hybrid: "Hybrid",
  onsite: "On-site",
  unspecified: "Not specified",
};

function dateLabel(value: string | null) {
  if (!value) return "Date not provided";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Date not provided";
  return date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

function fromCodePoint(code: number): string {
  if (!Number.isFinite(code) || code < 0 || code > 0x10ffff) return " ";
  try {
    return String.fromCodePoint(code);
  } catch {
    return " ";
  }
}

// Decode the common HTML entities. Many ATS feeds store descriptions
// HTML-escaped (e.g. "&lt;p&gt;"), so tags survive a naive tag-strip and
// show up as literal markup. Run twice to handle double-encoding.
function decodeEntities(input: string): string {
  let s = input;
  for (let pass = 0; pass < 2; pass += 1) {
    s = s
      .replace(/&lt;/gi, "<")
      .replace(/&gt;/gi, ">")
      .replace(/&quot;/gi, '"')
      .replace(/&apos;|&#0*39;/gi, "'")
      .replace(/&nbsp;/gi, " ")
      .replace(/&#x([0-9a-f]+);/gi, (_m, hex) => fromCodePoint(parseInt(hex, 16)))
      .replace(/&#(\d+);/g, (_m, dec) => fromCodePoint(parseInt(dec, 10)))
      .replace(/&amp;/gi, "&");
  }
  return s;
}

function plainText(value: string | null, maxLength = 420) {
  if (!value) return "";
  // Listing text is untrusted. React renders this as text, never as HTML.
  // Decode entities first so escaped tags are removed instead of displayed.
  const clean = decodeEntities(value)
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return clean.length > maxLength ? clean.slice(0, maxLength).trimEnd() + "…" : clean;
}

export default async function DiscoverPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const supabase = await createClient();
  const [{ data: authData, error: authError }, params] = await Promise.all([
    supabase.auth.getClaims(),
    searchParams,
  ]);
  const userId = authData?.claims?.sub;
  if (authError || typeof userId !== "string" || !userId) redirect("/login");

  const { data, error } = await supabase
    .from("discovered_jobs")
    .select(
      "id, title, company_name, source_name, location, workplace_type, employment_type, description, canonical_url, published_at, last_seen_at, remote_eligibility, eligible_countries, excluded_countries, eligibility_evidence_url, eligibility_checked_at",
    )
    .order("published_at", { ascending: false, nullsFirst: false })
    .order("retrieved_at", { ascending: false })
    .limit(100);

  const [{ data: preferences }, { data: profileFacts }] = await Promise.all([
    supabase
      .from("user_preferences")
      .select("target_roles, preferred_countries, work_modes, seniority_levels")
      .eq("user_id", userId)
      .maybeSingle(),
    supabase
      .from("profile_facts")
      .select("fact_key, fact_value")
      .eq("user_id", userId)
      .limit(100),
  ]);
  const skillFacts = profileFacts ?? [];

  const migrationMissing =
    error?.code === "42P01" ||
    error?.code === "PGRST205" ||
    error?.message?.toLowerCase().includes("could not find the table");

  const jobs = data ?? [];
  const possibleRepostIds = getPossibleRepostIds(jobs);
  const q = (params.q ?? "").trim().toLocaleLowerCase();
  const selectedMode = WORK_MODES.includes(params.work_mode as (typeof WORK_MODES)[number])
    ? params.work_mode
    : "";
  const selectedCareerPath = getCareerPath(params.career_path);
  const filteredJobs = jobs.filter((job) => {
    const searchable = [job.title, job.company_name, job.location ?? "", job.description ?? ""]
      .join(" ")
      .toLocaleLowerCase();
    const matchesQuery = !q || searchable.includes(q);
    const mode = job.workplace_type ?? "unspecified";
    return matchesQuery && (!selectedMode || mode === selectedMode) &&
      matchesCareerPath(selectedCareerPath, job);
  });
  const rankedJobs = filteredJobs.map((job) => ({
    job,
    match: scoreJobMatch(preferences ?? {}, job),
    skillComparison: compareProfileSkillsToListing(skillFacts, plainText(job.description)),
  }));
  const byNewest = (a: (typeof rankedJobs)[number], b: (typeof rankedJobs)[number]) => {
    const aDate = a.job.published_at ? new Date(a.job.published_at).getTime() : 0;
    const bDate = b.job.published_at ? new Date(b.job.published_at).getTime() : 0;
    return bDate - aDate;
  };
  if (params.sort === "recommended") {
    // Rank by how many of the user's own portfolio skills the listing names,
    // then by the known-factors match score, then by recency. Transparent and
    // based only on skills the user has explicitly listed (e.g. from their CV).
    rankedJobs.sort((a, b) => {
      const overlap = b.skillComparison.mentionedSkills.length - a.skillComparison.mentionedSkills.length;
      if (overlap !== 0) return overlap;
      const scoreDiff = (b.match.score ?? -1) - (a.match.score ?? -1);
      if (scoreDiff !== 0) return scoreDiff;
      return byNewest(a, b);
    });
  } else if (params.sort === "match") {
    rankedJobs.sort((a, b) => (b.match.score ?? -1) - (a.match.score ?? -1));
  } else {
    rankedJobs.sort(byNewest);
  }

  const portfolioSkillCount = compareProfileSkillsToListing(skillFacts, "").listedSkills.length;
  const recommendedMatchCount = rankedJobs.filter(
    (item) => item.skillComparison.mentionedSkills.length > 0,
  ).length;

  const errorMessages: Record<string, string> = {
    invalid: "That listing could not be saved because its details were invalid.",
    unavailable: "That listing is no longer available for sharing.",
    duplicate: "This listing is already in your tracker.",
    save: "The listing could not be saved. Please try again.",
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
            <SubmitButton className="secondary-button signout-button" pendingText="Signing out…">Sign out</SubmitButton>
          </form>
        </div>
      </header>

      <div className="profile-content jobs-content">
        <div className="profile-intro">
          <div className="eyebrow">APPROVED SHARED LISTINGS</div>
          <h1>Discover <span>opportunities.</span></h1>
          <p>
            Browse job listings from reviewed sources where sharing is explicitly permitted.
            Save an opportunity to your private tracker when you want to follow up. Similar company, title and location entries with different URLs are flagged as possible reposts, not removed.
          </p>
          <p className="discover-scope-note">
            These are <strong>software &amp; tech roles</strong> pulled from companies&rsquo; own career pages, so searches for non-technical jobs will come up empty.
          </p>
        </div>

        {params.saved === "added" ? (
          <p className="profile-alert success" role="status">
            Job saved to your tracker. <Link href="/dashboard/jobs">View your tracker</Link>
          </p>
        ) : null}
        {params.error && errorMessages[params.error] ? (
          <p className="profile-alert error" role="alert">{errorMessages[params.error]}</p>
        ) : null}
        {error && !migrationMissing ? (
          <p className="profile-alert error" role="alert">
            Job listings could not be loaded right now. Please try again later.
          </p>
        ) : null}

        <section className="jobs-list-section">
          <div className="profile-section-heading">
            <div>
              <div className="eyebrow">01 / SHARED OPPORTUNITIES</div>
              <h2>Available listings</h2>
              <p>Only active, published and redistributable listings are visible here.</p>
            </div>
          </div>

          {portfolioSkillCount > 0 ? (
            <div className="recommend-banner" role="note">
              {params.sort === "recommended" ? (
                recommendedMatchCount > 0 ? (
                  <span>
                    Ranked for you by your {portfolioSkillCount} portfolio skill{portfolioSkillCount === 1 ? "" : "s"}.{" "}
                    {recommendedMatchCount} listing{recommendedMatchCount === 1 ? "" : "s"} name{recommendedMatchCount === 1 ? "s" : ""} at least one of your skills.
                  </span>
                ) : (
                  <span>None of the current listings name your {portfolioSkillCount} portfolio skills yet — showing newest first instead. Add more skills from your CV, or check back as listings refresh.</span>
                )
              ) : (
                <span>
                  You have {portfolioSkillCount} skill{portfolioSkillCount === 1 ? "" : "s"} in your portfolio.{" "}
                  <Link href="/dashboard/discover?sort=recommended">Sort by what matches your CV →</Link>
                </span>
              )}
            </div>
          ) : (
            <div className="recommend-banner" role="note">
              <span>
                Add a CV to build your skill portfolio and get personalised recommendations.{" "}
                <Link href="/dashboard/cv">Upload your CV →</Link>
              </span>
            </div>
          )}

          {!error && jobs.length ? (
            <form className="jobs-filter-form" method="get">
              <label className="profile-field">
                <span>Search roles</span>
                <input name="q" defaultValue={params.q ?? ""} placeholder="Role, company, skills or location" />
              </label>
              <label className="profile-field">
                <span>Sort by</span>
                <select name="sort" defaultValue={params.sort === "match" ? "match" : params.sort === "recommended" ? "recommended" : "newest"}>
                  <option value="newest">Newest</option>
                  <option value="recommended">Recommended for you</option>
                  <option value="match">Best match</option>
                </select>
              </label>
              <label className="profile-field">
                <span>Career path</span>
                <select name="career_path" defaultValue={selectedCareerPath?.slug ?? ""}>
                  <option value="">All 77 career paths</option>
                  {CAREER_PATHS.map((path) => (
                    <option key={path.slug} value={path.slug}>{path.title} · {path.area}</option>
                  ))}
                </select>
              </label>
              <label className="profile-field">
                <span>Work mode</span>
                <select name="work_mode" defaultValue={selectedMode}>
                  <option value="">All work modes</option>
                  {WORK_MODES.map((mode) => (
                    <option key={mode} value={mode}>{WORK_MODE_LABELS[mode]}</option>
                  ))}
                </select>
              </label>
              <SubmitButton className="secondary-button" optimistic pendingText="Filtering…">Filter</SubmitButton>
              {(q || selectedMode || selectedCareerPath || params.sort) ? (
                <Link className="secondary-button" href="/dashboard/discover">Clear</Link>
              ) : null}
            </form>
          ) : null}

          <div className="tracked-job-list">
            {migrationMissing ? (
              <div className="profile-empty-state">
                <strong>Discovery is not configured yet</strong>
                <span>
                  The shared listings database migration has not been applied to this environment.
                  Your private tracker is still available.
                </span>
                <Link className="tracked-job-link" href="/dashboard/jobs">Open my tracker</Link>
              </div>
            ) : error ? null : rankedJobs.length ? (
              rankedJobs.map(({ job, match, skillComparison }) => (
                <article className="tracked-job-card" key={job.id}>
                  <div className="tracked-job-main">
                    <div className="tracked-job-title-row">
                      <h3>{job.title}</h3>
                      <span className="tracked-job-status">
                        {WORK_MODE_LABELS[job.workplace_type ?? "unspecified"] ?? "Not specified"}
                      </span>
                      {skillComparison.mentionedSkills.length ? (
                        <span
                          className="recommend-badge"
                          title={`This listing names ${skillComparison.mentionedSkills.length} of your portfolio skills: ${skillComparison.mentionedSkills.join(", ")}`}
                        >
                          ★ {skillComparison.mentionedSkills.length} of your skills match
                        </span>
                      ) : null}
                      {possibleRepostIds.has(job.id) ? (
                        <span
                          className="tracked-job-repost"
                          title="Same company, title and location appear with a different job URL. Check the employer listing; entries are kept separate."
                        >
                          Possible repost
                        </span>
                      ) : null}
                    </div>
                    <p className="tracked-job-company">
                      {job.company_name} · Source: {job.source_name}
                    </p>
                    <p className="tracked-job-meta">
                      Match: {match.score === null ? "Not enough information to score this listing" : `${match.score}% (known factors only)`}
                    </p>
                    <details className="tracked-job-meta">
                      <summary>Why this match?</summary>
                      <ul>
                        {match.components.map((item) => (
                          <li key={item.key}>
                            {item.label}: {item.status} — {item.reason}
                          </li>
                        ))}
                      </ul>
                    </details>
                    <p className="tracked-job-meta">
                      Location: {job.location || "Unknown"} · Salary: Unknown · Work authorization: Unknown
                      {job.employment_type ? " · " + job.employment_type : ""}
                    </p>
                    <p className="tracked-job-meta">
                      Remote country eligibility:{" "}
                      {job.remote_eligibility === "worldwide"
                        ? "Worldwide (source evidence recorded)"
                        : job.remote_eligibility === "restricted"
                          ? `Restricted to: ${(job.eligible_countries ?? []).join(", ") || "countries not listed"}`
                          : "Unknown — remote does not mean worldwide"}
                      {(job.excluded_countries ?? []).length
                        ? ` · Excludes: ${job.excluded_countries.join(", ")}`
                        : ""}
                      {job.eligibility_checked_at
                        ? ` · Checked ${dateLabel(job.eligibility_checked_at)}`
                        : ""}
                      {job.eligibility_evidence_url ? (
                        <>
                          {" · "}
                          <a href={job.eligibility_evidence_url} target="_blank" rel="noreferrer">
                            Eligibility evidence
                          </a>
                        </>
                      ) : ""}

                    </p>
                    {job.description ? (
                      <p className="tracked-job-notes">{plainText(job.description)}</p>
                    ) : null}
                    {skillComparison.listedSkills.length ? (
                      <p className="tracked-job-meta">
                        <strong>Skills you listed mentioned in this listing:</strong>{" "}
                        {skillComparison.mentionedSkills.length
                          ? skillComparison.mentionedSkills.join(", ")
                          : "No exact mentions found in the visible listing text."}{" "}
                        This checks listing text only; no mention is not a skills-gap assessment.
                      </p>
                    ) : null}
                    <div className="tracked-job-meta">
                      {job.published_at
                        ? "Published " + dateLabel(job.published_at) + " · Last seen " + dateLabel(job.last_seen_at)
                        : "Published date not provided · Last seen " + dateLabel(job.last_seen_at)}
                    </div>
                    <a
                      className="tracked-job-link"
                      href={job.canonical_url}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Open employer listing ↗
                    </a>
                  </div>
                  <div className="tracked-job-actions">
                    <form action={saveDiscoveredJob}>
                      <input type="hidden" name="job_id" value={job.id} />
                      <SubmitButton className="primary-button" pendingText="Saving to tracker…">＋ Save to tracker</SubmitButton>
                    </form>
                  </div>
                </article>
              ))
            ) : (
              <div className="profile-empty-state">
                <strong>{jobs.length ? "No listings match these filters" : "No approved listings available yet"}</strong>
                <span>
                  {jobs.length
                    ? "Try a different search or clear the filters."
                    : "When approved employer sources are enabled and fresh listings are available, they will appear here. No sample vacancies are shown."}
                </span>
                {jobs.length ? <Link className="tracked-job-link" href="/dashboard/discover">Clear filters</Link> : null}
              </div>
            )}
          </div>
        </section>

        <footer className="profile-footer">
          <span>Listing visibility is controlled by source permissions and database access policies.</span>
          <Link href="/dashboard/jobs">Back to my tracker</Link>
        </footer>
      </div>
    </main>
  );
}
