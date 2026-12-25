import Link from "next/link";
import { SubmitButton } from "@/components/submit-button";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { signOut } from "./actions";
import { isAdminEmail } from "@/lib/admin/allowlist";
import { deleteAccount } from "./account-actions";
import { getCareerSkillSuggestions, hasSkillEvidence } from "@/lib/career-development";
import { PreferencesPanel } from "./preferences-panel";
import {
  addProfileFact,
  deleteProfileFact,
  saveProfile,
} from "./profile-actions";

export const dynamic = "force-dynamic";

type SearchParams = Promise<{ saved?: string; error?: string; accountError?: string }>;

function displayValue(value: unknown) {
  if (typeof value === "string") return value;
  try {
    return JSON.stringify(value);
  } catch {
    return "Value unavailable";
  }
}

function normalizeGoal(value: string) {
  return value.trim().replace(/\s+/g, " ").toLocaleLowerCase();
}

type ProfileFact = {
  id: string;
  fact_key: string;
  fact_value: unknown;
  evidence_source: string | null;
  verification_status: string;
};

const FACT_CATEGORY_ORDER = [
  "Skills",
  "Experience",
  "Education",
  "Languages",
  "Goals & preferences",
  "Other",
];

// Turn a snake_case fact key into a readable label, e.g. "skills_mobile" -> "Mobile".
function humanizeKey(key: string): string {
  const cleaned = key.replace(/^skills?_/i, "").replace(/_/g, " ").trim() || key;
  return cleaned
    .split(" ")
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

function factCategory(key: string): string {
  const k = key.toLowerCase();
  if (k.startsWith("skill")) return "Skills";
  if (
    k.startsWith("experience") ||
    k.includes("years") ||
    k.startsWith("role") ||
    k.startsWith("title") ||
    k.startsWith("company") ||
    k.startsWith("employer")
  )
    return "Experience";
  if (
    k.startsWith("education") ||
    k.includes("degree") ||
    k.includes("certif") ||
    k.includes("diploma") ||
    k.includes("university") ||
    k.includes("school")
  )
    return "Education";
  if (k.startsWith("language")) return "Languages";
  if (k.startsWith("target") || k.startsWith("seniority") || k.startsWith("preference"))
    return "Goals & preferences";
  return "Other";
}

// Normalize a fact value into display chips: arrays and JSON-array strings become
// individual chips; comma lists in Skills/Languages split into chips too.
function chipsFor(category: string, value: unknown): string[] {
  let base: string[] = [];
  if (Array.isArray(value)) {
    base = value.map((v) => String(v).trim()).filter(Boolean);
  } else if (typeof value === "string") {
    const s = value.trim();
    if (s.startsWith("[") && s.endsWith("]")) {
      try {
        const parsed = JSON.parse(s);
        if (Array.isArray(parsed)) base = parsed.map((v) => String(v).trim()).filter(Boolean);
      } catch {
        base = s ? [s] : [];
      }
    } else {
      base = s ? [s] : [];
    }
  } else if (value != null) {
    try {
      base = [JSON.stringify(value)];
    } catch {
      base = [];
    }
  }
  if ((category === "Skills" || category === "Languages") && base.length === 1 && base[0].includes(",")) {
    return base[0].split(",").map((s) => s.trim()).filter(Boolean);
  }
  return base;
}

// Parse a value that may be a JSON object/array stored as a string.
function coerceValue(value: unknown): unknown {
  if (typeof value !== "string") return value;
  const s = value.trim();
  if ((s.startsWith("{") && s.endsWith("}")) || (s.startsWith("[") && s.endsWith("]"))) {
    try {
      return JSON.parse(s);
    } catch {
      return value;
    }
  }
  return value;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function formatScalar(value: unknown): string {
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (value == null) return "—";
  return String(value);
}

function isUrl(value: unknown): value is string {
  return typeof value === "string" && /^https?:\/\//i.test(value.trim());
}

function urlLabel(value: string): string {
  return value.trim().replace(/^https?:\/\//i, "").replace(/\/+$/, "");
}

// Render one scalar / array / url value for a key-value row.
function FactScalar({ value }: { value: unknown }) {
  if (Array.isArray(value)) {
    const items = value.map(formatScalar).filter(Boolean);
    return (
      <div className="fact-chips">
        {items.map((item, i) => (
          <span className="fact-chip" key={`${item}-${i}`}>{item}</span>
        ))}
      </div>
    );
  }
  if (isUrl(value)) {
    return (
      <a className="fact-kv-link" href={value} target="_blank" rel="noreferrer noopener">
        {urlLabel(value)}
      </a>
    );
  }
  return <span>{formatScalar(value)}</span>;
}

// Render a JSON object as labelled key/value rows (contact details, availability, …).
function FactKvList({ obj }: { obj: Record<string, unknown> }) {
  const entries = Object.entries(obj).filter(([, v]) => v != null && v !== "");
  if (!entries.length) return <span>—</span>;
  return (
    <dl className="fact-kv">
      {entries.map(([key, value]) => (
        <div className="fact-kv-row" key={key}>
          <dt>{humanizeKey(key)}</dt>
          <dd><FactScalar value={value} /></dd>
        </div>
      ))}
    </dl>
  );
}

// Choose a readable title for an object inside an array (e.g. a project).
function objectTitle(obj: Record<string, unknown>): string | null {
  for (const key of ["name", "title", "role", "project", "company", "label"]) {
    const v = obj[key];
    if (typeof v === "string" && v.trim()) return v.trim();
  }
  return null;
}

// Render the full value of a single fact, picking the right shape.
function FactValueView({ category, value }: { category: string; value: unknown }) {
  const parsed = coerceValue(value);

  if (Array.isArray(parsed)) {
    const allScalar = parsed.every((v) => !isPlainObject(v) && !Array.isArray(v));
    if (allScalar) {
      const chips = chipsFor(category, parsed);
      if (chips.length > 1) {
        return (
          <div className="fact-chips">
            {chips.map((chip, i) => (
              <span className="fact-chip" key={`${chip}-${i}`}>{chip}</span>
            ))}
          </div>
        );
      }
      return <span>{chips[0] ?? "—"}</span>;
    }
    return (
      <div className="fact-objects">
        {parsed.map((item, i) => {
          if (isPlainObject(item)) {
            const title = objectTitle(item);
            const rest = title
              ? Object.fromEntries(
                  Object.entries(item).filter(
                    ([k]) => !["name", "title", "role", "project", "company", "label"].includes(k),
                  ),
                )
              : item;
            return (
              <div className="fact-object" key={i}>
                {title ? <strong>{title}</strong> : null}
                {Object.keys(rest).length ? <FactKvList obj={rest} /> : null}
              </div>
            );
          }
          return <span className="fact-chip" key={i}>{formatScalar(item)}</span>;
        })}
      </div>
    );
  }

  if (isPlainObject(parsed)) {
    return <FactKvList obj={parsed} />;
  }

  const chips = chipsFor(category, parsed);
  if (chips.length > 1) {
    return (
      <div className="fact-chips">
        {chips.map((chip, i) => (
          <span className="fact-chip" key={`${chip}-${i}`}>{chip}</span>
        ))}
      </div>
    );
  }
  return <span>{chips[0] ?? "—"}</span>;
}

// Group facts by category in display order; career-goal facts have their own section.
function groupFacts(facts: ProfileFact[]): Array<[string, ProfileFact[]]> {
  const groups = new Map<string, ProfileFact[]>();
  for (const fact of facts) {
    if ((fact.fact_key ?? "").toLowerCase() === "target_skill") continue;
    const category = factCategory(fact.fact_key ?? "");
    const bucket = groups.get(category) ?? [];
    bucket.push(fact);
    groups.set(category, bucket);
  }
  return FACT_CATEGORY_ORDER.filter((c) => groups.has(c)).map((c) => [c, groups.get(c)!]);
}

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const supabase = await createClient();
  const [{ data: authData, error: authError }, params] = await Promise.all([
    supabase.auth.getClaims(),
    searchParams,
  ]);
  const claims = authData?.claims;
  const userId = claims?.sub;

  if (authError || typeof userId !== "string" || !userId) {
    redirect("/login");
  }

  const email =
    typeof claims.email === "string" ? claims.email : "Signed-in account";
  const isAdmin = isAdminEmail(typeof claims.email === "string" ? claims.email : null);

  const [profileResult, preferencesResult, factsResult] = await Promise.all([
    supabase
      .from("user_profiles")
      .select("display_name, headline, summary, country_code, timezone")
      .eq("id", userId)
      .maybeSingle(),
    supabase
      .from("user_preferences")
      .select("target_roles, preferred_countries, work_modes, seniority_levels, employment_types, preferred_languages")
      .eq("user_id", userId)
      .maybeSingle(),
    supabase
      .from("profile_facts")
      .select("id, fact_key, fact_value, evidence_source, verification_status, updated_at")
      .eq("user_id", userId)
      .order("updated_at", { ascending: false })
      .limit(100),
  ]);

  const profile = (profileResult.data ?? {}) as {
    display_name?: string | null;
    headline?: string | null;
    summary?: string | null;
    country_code?: string | null;
    timezone?: string | null;
  };
  const preferences = (preferencesResult.data ?? {}) as {
    target_roles?: string[] | null;
    preferred_countries?: string[] | null;
    work_modes?: string[] | null;
    seniority_levels?: string[] | null;
    employment_types?: string[] | null;
    preferred_languages?: string[] | null;
  };
  const facts = factsResult.data ?? [];
  const skillGoals = facts.filter((fact) => fact.fact_key.trim().toLocaleLowerCase() === "target_skill");
  const careerSuggestions = getCareerSkillSuggestions(preferences.target_roles);
  const savedGoalValues = new Set(skillGoals.map((goal) => normalizeGoal(displayValue(goal.fact_value))));
  const checklist = [
    {
      label: "Add a professional headline",
      complete: Boolean(profile.headline?.trim()),
      href: "#profile-details",
      detail: "Describe your current or target role.",
    },
    {
      label: "Write a career summary",
      complete: Boolean(profile.summary?.trim()),
      href: "#profile-details",
      detail: "Summarise experience and strengths accurately.",
    },
    {
      label: "Choose target roles",
      complete: Boolean(preferences.target_roles?.length),
      href: "#job-preferences",
      detail: "Tell matching which roles you want.",
    },
    {
      label: "Set preferred countries",
      complete: Boolean(preferences.preferred_countries?.length),
      href: "#job-preferences",
      detail: "Add the markets you want to search.",
    },
    {
      label: "Choose work modes",
      complete: Boolean(preferences.work_modes?.length),
      href: "#job-preferences",
      detail: "Select remote, hybrid or on-site.",
    },
    {
      label: "Add a career fact",
      complete: facts.length > 0,
      href: "#career-facts",
      detail: "Add a skill, qualification or experience fact.",
    },
  ];
  const completedItems = checklist.filter((item) => item.complete).length;

  const savedMessages: Record<string, string> = {
    profile: "Your profile details were saved.",
    preferences: "Your job preferences were saved.",
    fact: "Your profile fact was added.",
    deleted: "The profile fact was deleted.",
  };
  const errorMessages: Record<string, string> = {
    country: "Enter a valid two-letter country code, such as GB or DE.",
    profile: "Your profile could not be saved. Please try again.",
    preferences: "Your preferences could not be saved. Please try again.",
    fact: "The fact could not be saved or deleted. Check the fields and try again.",
  };
  const accountErrorMessages: Record<string, string> = {
    confirmation: "Type DELETE MY ACCOUNT exactly to confirm.",
    reauth: "Your password could not be verified. Your account is unchanged.",
    configuration: "Account deletion is temporarily unavailable. Contact support.",
    cleanup: "We could not verify removal of every private CV file. Your account was not deleted; please retry.",
    signout: "We could not revoke all account sessions. Your account was not deleted; please retry.",
  };

  return (
    <main className="account-page profile-page">
      <header className="account-header">
        <Link className="brand" href="/">
          <span className="brand-mark">M</span>
          <span>Mati-Tech <b>Jobs</b></span>
        </Link>
        <div className="profile-header-actions">
          <Link className="secondary-button" href="/dashboard/discover">Discover</Link>
          <Link className="secondary-button" href="/dashboard/jobs">Jobs</Link>
          <Link className="secondary-button" href="/dashboard/cv">CV library</Link>
          <a className="secondary-button" href="/api/account/export">Export data</a>
          {isAdmin ? (
            <Link className="secondary-button" href="/admin">Admin</Link>
          ) : null}
          <form action={signOut}>
            <SubmitButton className="secondary-button signout-button" pendingText="Signing out…">Sign out</SubmitButton>
          </form>
        </div>
      </header>

      <div className="profile-content">
        <div className="profile-intro">
          <div className="eyebrow">YOUR PRIVATE WORKSPACE</div>
          <h1>Build your <span>career profile.</span></h1>
          <p>Keep your career information and job preferences up to date. Your profile is private to your account.</p>
          <div className="profile-account-line">Signed in as <strong>{email}</strong></div>
        </div>

        {params.saved && savedMessages[params.saved] ? (
          <p className="profile-alert success" role="status">{savedMessages[params.saved]}</p>
        ) : null}
        {params.error && errorMessages[params.error] ? (
          <p className="profile-alert error" role="alert">{errorMessages[params.error]}</p>
        ) : null}
        {params.accountError && accountErrorMessages[params.accountError] ? (
          <p className="profile-alert error" role="alert">{accountErrorMessages[params.accountError]}</p>
        ) : null}
        {profileResult.error || preferencesResult.error || factsResult.error ? (
          <p className="profile-alert error" role="alert">Some profile information could not be loaded. Refresh the page to try again.</p>
        ) : null}

        {!profileResult.error && !preferencesResult.error && !factsResult.error ? (
          <section className="profile-completeness" aria-labelledby="profile-completeness-title">
            <div className="profile-completeness-heading">
              <div>
                <div className="eyebrow">YOUR NEXT STEPS</div>
                <h2 id="profile-completeness-title">Profile completeness</h2>
                <p>Complete these basics to give job matching more useful information. You can update them any time.</p>
              </div>
              <strong>{completedItems} / {checklist.length}</strong>
            </div>
            <div
              className="profile-completeness-track"
              role="progressbar"
              aria-label="Profile completeness"
              aria-valuemin={0}
              aria-valuemax={checklist.length}
              aria-valuenow={completedItems}
            >
              <span style={{ width: `${(completedItems / checklist.length) * 100}%` }} />
            </div>
            <ul className="profile-checklist">
              {checklist.map((item) => (
                <li key={item.label} className={item.complete ? "is-complete" : ""}>
                  <span className="profile-check-icon" aria-hidden="true">{item.complete ? "✓" : "○"}</span>
                  <div>
                    <a href={item.href}>{item.label}</a>
                    <small>{item.detail}</small>
                  </div>
                  <span className="profile-check-state">{item.complete ? "Added" : "To do"}</span>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        <section className="profile-section" id="profile-details">
          <div className="profile-section-heading">
            <div>
              <div className="eyebrow">01 / ABOUT YOU</div>
              <h2>Personal and career details</h2>
              <p>Share only what you want employers and matching tools to use.</p>
            </div>
          </div>
          <form action={saveProfile} className="profile-form">
            <div className="profile-field-grid">
              <label className="profile-field">
                <span>Display name</span>
                <input name="display_name" maxLength={120} defaultValue={profile.display_name ?? ""} placeholder="Your name" autoComplete="name" />
              </label>
              <label className="profile-field">
                <span>Professional headline</span>
                <input name="headline" maxLength={180} defaultValue={profile.headline ?? ""} placeholder="e.g. Backend Software Engineer" />
              </label>
              <label className="profile-field">
                <span>Country code</span>
                <input name="country_code" maxLength={2} defaultValue={profile.country_code ?? ""} placeholder="e.g. GB" autoComplete="country" />
                <small>Two-letter ISO code. This is not used to infer work authorization.</small>
              </label>
              <label className="profile-field">
                <span>Timezone</span>
                <input name="timezone" maxLength={80} defaultValue={profile.timezone ?? ""} placeholder="e.g. Europe/London" />
              </label>
              <label className="profile-field profile-field-wide">
                <span>Professional summary</span>
                <textarea name="summary" rows={5} maxLength={4000} defaultValue={profile.summary ?? ""} placeholder="Summarize your experience, strengths and career direction. Only include accurate information." />
              </label>
            </div>
            <div className="profile-form-footer">
              <span>Changes are saved to your private profile.</span>
              <SubmitButton className="primary-button" pendingText="Saving profile…">Save profile</SubmitButton>
            </div>
          </form>
        </section>

        <section className="profile-section" id="job-preferences">
          <div className="profile-section-heading">
            <div>
              <div className="eyebrow">02 / JOB SEARCH</div>
              <h2>Your preferences</h2>
              <p>These guide job matching. Select <strong>Edit</strong> to change them, then save.</p>
            </div>
          </div>
          <PreferencesPanel
            preferences={{
              target_roles: preferences.target_roles ?? [],
              preferred_countries: preferences.preferred_countries ?? [],
              work_modes: preferences.work_modes ?? [],
              seniority_levels: preferences.seniority_levels ?? [],
              employment_types: preferences.employment_types ?? [],
              preferred_languages: preferences.preferred_languages ?? [],
            }}
          />
        </section>

        <section className="profile-section" id="career-facts">
          <div className="profile-section-heading">
            <div>
              <div className="eyebrow">03 / CAREER FACTS</div>
              <h2>Your profile facts</h2>
              <p>Add skills, experience, education or language details. New facts are unverified until reviewed through a trusted process.</p>
            </div>
          </div>
          <form action={addProfileFact} className="profile-form">
            <div className="profile-field-grid">
              <label className="profile-field">
                <span>Field</span>
                <input name="fact_key" maxLength={100} required placeholder="e.g. skills, certification, language" />
              </label>
              <label className="profile-field">
                <span>Value</span>
                <input name="fact_value" maxLength={4000} required placeholder="e.g. TypeScript, Figma, English (C1)" />
              </label>
              <label className="profile-field profile-field-wide">
                <span>Evidence / source (optional)</span>
                <input name="evidence_source" maxLength={500} placeholder="e.g. Confirmed by me; CV file name" />
              </label>
            </div>
            <div className="profile-form-footer">
              <span>Facts are added as unverified; you cannot self-mark them verified.</span>
              <SubmitButton className="primary-button" pendingText="Adding fact…">Add fact</SubmitButton>
            </div>
          </form>

          <div className="profile-facts-groups">
            {facts.length ? groupFacts(facts as ProfileFact[]).map(([category, items]) => (
              <div className="fact-group" key={category}>
                <div className="fact-group-head">
                  <h3 className="fact-group-title">{category}</h3>
                  <span className="fact-group-count">{items.length}</span>
                </div>
                <div className="profile-facts-list">
                  {items.map((fact) => {
                    const label = humanizeKey(fact.fact_key);
                    return (
                      <article className="profile-fact-row" key={fact.id}>
                        <div className="profile-fact-copy">
                          <strong>{label}</strong>
                          <FactValueView category={category} value={fact.fact_value} />
                          {fact.evidence_source ? (
                            <small>Source: {fact.evidence_source}</small>
                          ) : null}
                        </div>
                        <div className="profile-fact-actions">
                          <span className="fact-status">{fact.verification_status.replace("_", " ")}</span>
                          <form action={deleteProfileFact}>
                            <input type="hidden" name="fact_id" value={fact.id} />
                            <SubmitButton className="fact-delete" pendingText="Deleting…" aria-label={`Delete ${label}`}>Delete</SubmitButton>
                          </form>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </div>
            )) : (
              <div className="profile-empty-state">
                <strong>No profile facts yet</strong>
                <span>Add your skills, experience or qualifications above. Facts are private to your account.</span>
              </div>
            )}
          </div>
        </section>

        <section className="profile-section" id="career-development" aria-labelledby="career-development-title">
          <div className="profile-section-heading">
            <div>
              <div className="eyebrow">04 / CAREER DEVELOPMENT</div>
              <h2 id="career-development-title">Skills you want to build</h2>
              <p>Set your own skill goals. We compare them only with profile facts you have explicitly labelled as skill, using exact text matches.</p>
            </div>
          </div>
          {careerSuggestions.length ? (
            <div className="career-suggestions" aria-label="Suggested skill areas for your target roles">
              <p className="career-suggestions-intro">
                Explore these broad topics based on the role titles you selected. They are optional ideas, not job requirements or an assessment of your current ability.
              </p>
              <div className="career-suggestions-grid">
                {careerSuggestions.map((suggestion) => (
                  <article className="career-suggestion-card" key={suggestion.role}>
                    <h3>{suggestion.role}</h3>
                    <ul>
                      {suggestion.areas.map((area) => {
                        const alreadyPlanned = savedGoalValues.has(normalizeGoal(area));
                        return (
                          <li key={area}>
                            <span>{area}</span>
                            {alreadyPlanned ? (
                              <span className="career-suggestion-saved">On your learning plan</span>
                            ) : (
                              <form action={addProfileFact}>
                                <input type="hidden" name="fact_key" value="target_skill" />
                                <input type="hidden" name="fact_value" value={area} />
                                <input type="hidden" name="evidence_source" value={`Curated exploration idea for ${suggestion.role}`} />
                                <SubmitButton className="career-suggestion-add" pendingText="Adding…" aria-label={`Add skill goal: ${area}`}>＋ Add goal</SubmitButton>
                              </form>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  </article>
                ))}
              </div>
            </div>
          ) : preferences.target_roles?.length ? (
            <p className="career-suggestions-intro">No curated guide is available for these role titles yet. You can still add your own skill goals below.</p>
          ) : null}
          <form action={addProfileFact} className="profile-form">
            <input type="hidden" name="fact_key" value="target_skill" />
            <div className="profile-field-grid">
              <label className="profile-field profile-field-wide">
                <span>Skill goal</span>
                <input name="fact_value" maxLength={4000} required placeholder="e.g. Kubernetes" />
              </label>
            </div>
            <div className="profile-form-footer">
              <span>Goals are private and remain unverified until reviewed through a trusted process.</span>
              <SubmitButton className="primary-button" pendingText="Adding goal…">Add skill goal</SubmitButton>
            </div>
          </form>
          <div className="profile-facts-list">
            {skillGoals.length ? skillGoals.map((goal) => {
              const goalValue = typeof goal.fact_value === "string" ? goal.fact_value : displayValue(goal.fact_value);
              const listed = hasSkillEvidence(goalValue, facts);
              return (
                <article className="profile-fact-row" key={goal.id}>
                  <div className="profile-fact-copy">
                    <strong>{goalValue}</strong>
                    <span>{listed ? "Already listed in your skill facts" : "Not yet listed in your skill facts — review manually"}</span>
                    <small>This is a text comparison, not an assessment of your ability.</small>
                  </div>
                  <div className="profile-fact-actions">
                    <span className="fact-status">{listed ? "Listed" : "Review"}</span>
                    <form action={deleteProfileFact}>
                      <input type="hidden" name="fact_id" value={goal.id} />
                      <SubmitButton className="fact-delete" pendingText="Deleting…" aria-label={`Delete skill goal ${goalValue}`}>Delete</SubmitButton>
                    </form>
                  </div>
                </article>
              );
            }) : (
              <div className="profile-empty-state">
                <strong>No skill goals yet</strong>
                <span>Add a skill you want to develop or demonstrate for your target roles.</span>
              </div>
            )}
          </div>
        </section>

        <section className="profile-section account-danger-zone" aria-labelledby="delete-account-title">
          <div className="profile-section-heading">
            <div>
              <div className="eyebrow">ACCOUNT CONTROL</div>
              <h2 id="delete-account-title">Delete your account</h2>
              <p>This permanently deletes your profile, preferences, career facts, tracked jobs, application history, CV metadata and private CV files. This cannot be undone.</p>
            </div>
          </div>
          <p className="account-delete-export">
            Before continuing, <Link href="/api/account/export">export your account data</Link> and download any original CV files you want to keep from the <Link href="/dashboard/cv">CV library</Link>.
          </p>
          <form action={deleteAccount} className="account-delete-form">
            <label className="profile-field">
              <span>Current password</span>
              <input name="password" type="password" autoComplete="current-password" minLength={10} maxLength={128} required />
            </label>
            <label className="profile-field">
              <span>Type DELETE MY ACCOUNT to confirm</span>
              <input name="confirmation" autoComplete="off" required />
            </label>
            <div className="profile-form-footer">
              <span>We verify your password, remove and verify private CV files, revoke refresh sessions, then delete the account.</span>
              <SubmitButton className="danger-button" pendingText="Deleting account…">Permanently delete account</SubmitButton>
            </div>
          </form>
        </section>

        <footer className="profile-footer">
          <span>Your profile is protected by account-scoped database access policies.</span>
          <Link href="/">Back to home</Link>
        </footer>
      </div>
    </main>
  );
}
