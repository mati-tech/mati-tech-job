import Link from "next/link";
import { SubmitButton } from "@/components/submit-button";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { signOut } from "../actions";
import { deleteCv, uploadCv } from "../cv-actions";

export const dynamic = "force-dynamic";

type SearchParams = Promise<{ saved?: string; error?: string; skills?: string; roles?: string }>;

function formatSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en", {
    year: "numeric",
    month: "short",
    day: "numeric",
  }).format(new Date(value));
}

export default async function CvLibraryPage({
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

  if (authError || typeof userId !== "string" || !userId) {
    redirect("/login");
  }

  const { data: documents, error: documentsError } = await supabase
    .from("cv_documents")
    .select(
      "id, file_name, mime_type, file_size, document_type, target_role, language, created_at",
    )
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(50);

  const { data: skillFactRows } = await supabase
    .from("profile_facts")
    .select("fact_value, evidence_source")
    .eq("user_id", userId)
    .in("fact_key", ["skill", "skills", "technical_skill"])
    .order("created_at", { ascending: true })
    .limit(200);

  const portfolioSkills: string[] = [];
  const seenSkill = new Set<string>();
  for (const row of skillFactRows ?? []) {
    const value = (row as { fact_value?: unknown }).fact_value;
    const parts = typeof value === "string" ? value.split(",") : Array.isArray(value) ? value : [];
    for (const part of parts) {
      const label = typeof part === "string" ? part.trim() : "";
      const key = label.toLocaleLowerCase();
      if (label && !seenSkill.has(key)) {
        seenSkill.add(key);
        portfolioSkills.push(label);
      }
    }
  }

  const savedMessages: Record<string, string> = {
    upload: "Your CV was uploaded to private storage.",
    delete: "The CV file and its metadata were deleted.",
  };
  const errorMessages: Record<string, string> = {
    file: "Choose a valid PDF, DOC or DOCX file up to 5 MB. The file signature is checked before upload.",
    details: "Check the document type, target role and language fields.",
    upload: "The file could not be uploaded. Please try again.",
    save: "The file could not be saved. Please try again.",
    delete: "The CV could not be deleted. Please refresh and try again.",
    limit: "You have reached the 50-document limit. Delete an older file before uploading another.",
    configuration: "Private CV storage is not configured for this environment. Contact the administrator.",
  };

  return (
    <main className="account-page profile-page">
      <header className="account-header">
        <Link className="brand" href="/">
          <span className="brand-mark">M</span>
          <span>Mati-Tech <b>Jobs</b></span>
        </Link>
        <div className="profile-header-actions">
          <Link className="secondary-button" href="/dashboard">Profile</Link>
          <Link className="secondary-button" href="/dashboard/discover">Discover</Link>
          <Link className="secondary-button" href="/dashboard/jobs">Jobs</Link>
          <form action={signOut}>
            <SubmitButton className="secondary-button signout-button" pendingText="Signing out…">Sign out</SubmitButton>
          </form>
        </div>
      </header>

      <div className="profile-content">
        <div className="profile-intro">
          <div className="eyebrow">YOUR PRIVATE WORKSPACE / DOCUMENTS</div>
          <h1>Your <span>CV library.</span></h1>
          <p>Store master CVs and role-specific versions. Files are private to your account and are never served from a public bucket.</p>
        </div>

        {params.saved === "upload" ? (
          <p className="profile-alert success cv-portfolio-note" role="status">
            {savedMessages.upload}{" "}
            {params.skills && Number(params.skills) > 0 ? (
              <>
                We added {Number(params.skills)} skill{Number(params.skills) === 1 ? "" : "s"} to your portfolio
                {params.roles === "1" ? " and set your target roles from your CV (editable on your profile)" : ""}.{" "}
                <Link href="/dashboard/discover?sort=recommended">See your matching jobs →</Link>
              </>
            ) : (
              <>
                We could not read new technical skills from it automatically — add them on your{" "}
                <Link href="/dashboard">profile</Link>, then{" "}
                <Link href="/dashboard/discover?sort=match">see matching jobs →</Link>
              </>
            )}
          </p>
        ) : params.saved && savedMessages[params.saved] ? (
          <p className="profile-alert success" role="status">{savedMessages[params.saved]}</p>
        ) : null}
        {params.error && errorMessages[params.error] ? (
          <p className="profile-alert error" role="alert">{errorMessages[params.error]}</p>
        ) : null}
        {documentsError ? (
          <p className="profile-alert error" role="alert">Your CV library could not be loaded. Refresh the page to try again.</p>
        ) : null}

        <section className="profile-section cv-portfolio" aria-label="Your skill portfolio">
          <div className="profile-section-heading">
            <div>
              <div className="eyebrow">YOUR PORTFOLIO</div>
              <h2>Skill portfolio</h2>
              <p>Skills we read from your CVs, plus any you added yourself. We only list a skill when its name appears in your own document — nothing is invented. These drive your job recommendations.</p>
            </div>
            {portfolioSkills.length ? (
              <Link className="secondary-button" href="/dashboard/discover?sort=match">See matching jobs →</Link>
            ) : null}
          </div>
          {portfolioSkills.length ? (
            <ul className="cv-skill-chips" aria-label="Skills in your portfolio">
              {portfolioSkills.map((skill) => (
                <li key={skill.toLocaleLowerCase()}>{skill}</li>
              ))}
            </ul>
          ) : (
            <div className="profile-empty-state">
              <strong>No skills in your portfolio yet</strong>
              <span>Upload a CV below and we will read its technical skills automatically, then match them to real job listings.</span>
            </div>
          )}
        </section>

        <section className="profile-section">
          <div className="profile-section-heading">
            <div>
              <div className="eyebrow">01 / ADD A DOCUMENT</div>
              <h2>Upload a CV</h2>
              <p>PDF, DOC or DOCX only. Maximum file size: 5 MB. Files are stored under a unique owner-scoped path.</p>
            </div>
          </div>
          <form action={uploadCv} encType="multipart/form-data" className="profile-form">
            <div className="profile-field-grid">
              <label className="profile-field profile-field-wide">
                <span>CV file</span>
                <input
                  type="file"
                  name="file"
                  accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                  required
                />
              </label>
              <label className="profile-field">
                <span>Document type</span>
                <select name="document_type" defaultValue="master">
                  <option value="master">Master CV</option>
                  <option value="variant">Role-specific version</option>
                </select>
              </label>
              <label className="profile-field">
                <span>Target role (optional)</span>
                <input name="target_role" maxLength={180} placeholder="e.g. Senior Backend Engineer" />
              </label>
              <label className="profile-field">
                <span>Language (optional)</span>
                <input name="language" maxLength={80} placeholder="e.g. English" />
              </label>
            </div>
            <div className="profile-form-footer">
              <span>Unique paths prevent overwriting. Maximum 50 documents per account.</span>
              <SubmitButton className="primary-button" pendingText="Uploading CV…">Upload CV</SubmitButton>
            </div>
          </form>
        </section>

        <section className="profile-section">
          <div className="profile-section-heading">
            <div>
              <div className="eyebrow">02 / YOUR DOCUMENTS</div>
              <h2>Saved CVs</h2>
              <p>Download links are created only after an owner check and expire after 60 seconds.</p>
            </div>
            <span className="cv-count">{documentsError ? "Unavailable" : `${documents?.length ?? 0} / 50`}</span>
          </div>

          <div className="profile-facts-list">
            {documentsError ? null : documents?.length ? documents.map((document) => (
              <article className="profile-fact-row cv-document-row" key={document.id}>
                <div className="profile-fact-copy">
                  <strong>{document.file_name}</strong>
                  <span>
                    {document.document_type === "master" ? "Master CV" : "Role-specific version"}
                    {document.target_role ? ` · ${document.target_role}` : ""}
                    {document.language ? ` · ${document.language}` : ""}
                  </span>
                  <small>{formatSize(document.file_size)} · {formatDate(document.created_at)}</small>
                </div>
                <div className="profile-fact-actions">
                  <Link className="cv-download" href={`/api/cv/${document.id}/download`}>Download</Link>
                  <form action={deleteCv}>
                    <input type="hidden" name="document_id" value={document.id} />
                    <SubmitButton className="fact-delete" pendingText="Deleting…" aria-label={`Delete ${document.file_name}`}>Delete</SubmitButton>
                  </form>
                </div>
              </article>
            )) : (
              <div className="profile-empty-state">
                <strong>No CVs uploaded yet</strong>
                <span>Add a master CV or a role-specific version. Your files remain private to your account.</span>
              </div>
            )}
          </div>
        </section>

        <footer className="profile-footer">
          <span>Private bucket · owner-scoped Storage RLS · short-lived downloads</span>
          <Link href="/dashboard">Back to profile</Link>
        </footer>
      </div>
    </main>
  );
}
