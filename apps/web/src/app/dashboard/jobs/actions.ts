"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { extractVacancyEmailContacts } from "@/lib/vacancy-contacts";

const STATUSES = ["saved", "applied", "interviewing", "offer", "rejected", "withdrawn"] as const;
type JobStatus = (typeof STATUSES)[number];

async function getUserContext() {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;

  if (error || typeof userId !== "string" || !userId) redirect("/login");
  return { supabase, userId };
}

function field(formData: FormData, name: string) {
  const value = formData.get(name);
  return typeof value === "string" ? value.trim() : "";
}

function safeJobUrl(value: string) {
  try {
    const url = new URL(value);
    if (!["http:", "https:"].includes(url.protocol) || url.username || url.password) return null;
    url.hash = "";
    return url.toString();
  } catch {
    return null;
  }
}

function validIsoDate(value: string) {
  if (!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(value)) return false;
  const parsed = new Date(value + "T00:00:00.000Z");
  return !Number.isNaN(parsed.valueOf()) && parsed.toISOString().slice(0, 10) === value;
}

export async function addTrackedJob(formData: FormData) {
  const { supabase, userId } = await getUserContext();
  const title = field(formData, "title");
  const company = field(formData, "company");
  const originalUrl = safeJobUrl(field(formData, "original_url"));
  const location = field(formData, "location");
  const workMode = field(formData, "work_mode");
  const notes = field(formData, "notes");
  const vacancyText = field(formData, "vacancy_text");
  const contactEmail = field(formData, "contact_email");
  const contacts = extractVacancyEmailContacts(vacancyText);
  const selectedContact = contacts.find((contact) => contact.email.toLocaleLowerCase() === contactEmail.toLocaleLowerCase());
  const contactNote = selectedContact
    ? `Contact from pasted vacancy: ${selectedContact.email}\nSource: ${selectedContact.sourceExcerpt}`
    : "";
  const savedNotes = [notes, contactNote].filter(Boolean).join("\n\n");

  if (
    !title || title.length > 180 ||
    !company || company.length > 180 ||
    !originalUrl || originalUrl.length > 2048 ||
    location.length > 180 ||
    notes.length > 4000 ||
    vacancyText.length > 20000 ||
    (contactEmail && !selectedContact) ||
    savedNotes.length > 4000 ||
    (workMode && !["remote", "hybrid", "onsite"].includes(workMode))
  ) {
    redirect("/dashboard/jobs?error=invalid");
  }

  const { data: inserted, error } = await supabase
    .from("tracked_jobs")
    .insert({
      user_id: userId,
      title,
      company,
      original_url: originalUrl,
      location: location || null,
      work_mode: workMode || null,
      notes: savedNotes || null,
      status: "saved",
    })
    .select("id")
    .single();

  if (error?.code === "23505") redirect("/dashboard/jobs?error=duplicate");
  if (error || !inserted) redirect("/dashboard/jobs?error=save");

  // Persist the selected vacancy contact as a structured record (T-42), in
  // addition to the provenance note. The note remains for backward
  // compatibility; the structured record is the source of truth going forward.
  if (selectedContact) {
    await supabase.from("job_contacts").insert({
      user_id: userId,
      tracked_job_id: inserted.id,
      email: selectedContact.email,
      source_excerpt: selectedContact.sourceExcerpt || null,
      status: "selected",
    });
    // A failure here is non-fatal: the job and its note are already saved. The
    // user can re-add the contact from the job's contact panel.
  }

  revalidatePath("/dashboard/jobs");
  redirect("/dashboard/jobs?saved=added");
}

export async function updateTrackedJobStatus(formData: FormData) {
  const { supabase, userId } = await getUserContext();
  const id = field(formData, "job_id");
  const status = field(formData, "status");

  if (!id || !STATUSES.includes(status as JobStatus)) {
    redirect("/dashboard/jobs?error=invalid");
  }

  const { error } = await supabase
    .from("tracked_jobs")
    .update({ status })
    .eq("id", id)
    .eq("user_id", userId);

  if (error) redirect("/dashboard/jobs?error=update");
  revalidatePath("/dashboard/jobs");
  redirect("/dashboard/jobs?saved=updated");
}

export async function updateTrackedJobNotes(formData: FormData) {
  const { supabase, userId } = await getUserContext();
  const id = field(formData, "job_id");
  const submittedNotes = field(formData, "notes");

  if (!id || submittedNotes.length > 4000) {
    redirect("/dashboard/jobs?error=notes");
  }

  const { data: existingJob, error: readError } = await supabase
    .from("tracked_jobs")
    .select("notes")
    .eq("id", id)
    .eq("user_id", userId)
    .maybeSingle();

  if (readError || !existingJob) redirect("/dashboard/jobs?error=notes");

  // Keep the separately labelled vacancy-contact provenance when a user edits
  // the general preparation notes in this interim notes-backed implementation.
  const contactLines = (existingJob.notes ?? "")
    .split("\n")
    .filter((line: string) => line.startsWith("Contact from pasted vacancy:") || line.startsWith("Source:"));
  const cleanNotes = submittedNotes
    .split("\n")
    .filter((line) => !line.startsWith("Contact from pasted vacancy:") && !line.startsWith("Source:"))
    .join("\n")
    .trim();
  const notes = [cleanNotes, contactLines.join("\n")].filter(Boolean).join("\n\n");

  const { error } = await supabase
    .from("tracked_jobs")
    .update({ notes: notes || null })
    .eq("id", id)
    .eq("user_id", userId);

  if (error) redirect("/dashboard/jobs?error=notes");
  revalidatePath("/dashboard/jobs");
  redirect("/dashboard/jobs?saved=notes");
}

export async function updateTrackedJobFollowUp(formData: FormData) {
  const { supabase, userId } = await getUserContext();
  const id = field(formData, "job_id");
  const nextAction = field(formData, "next_action");
  const followUpOn = field(formData, "follow_up_on");

  if (
    !id ||
    nextAction.length > 300 ||
    (followUpOn && (!nextAction || !validIsoDate(followUpOn)))
  ) {
    redirect("/dashboard/jobs?error=followup");
  }

  const { error } = await supabase
    .from("tracked_jobs")
    .update({
      next_action: nextAction || null,
      follow_up_on: followUpOn || null,
    })
    .eq("id", id)
    .eq("user_id", userId);

  if (error) redirect("/dashboard/jobs?error=followup");
  revalidatePath("/dashboard/jobs");
  redirect("/dashboard/jobs?saved=followup");
}

export async function deleteTrackedJob(formData: FormData) {
  const { supabase, userId } = await getUserContext();
  const id = field(formData, "job_id");
  if (!id) redirect("/dashboard/jobs?error=invalid");

  const { error } = await supabase
    .from("tracked_jobs")
    .delete()
    .eq("id", id)
    .eq("user_id", userId);

  if (error) redirect("/dashboard/jobs?error=delete");
  revalidatePath("/dashboard/jobs");
  redirect("/dashboard/jobs?saved=deleted");
}

// --- T-42: structured vacancy contacts -------------------------------------

async function assertOwnsJob(
  supabase: Awaited<ReturnType<typeof getUserContext>>["supabase"],
  jobId: string,
  userId: string,
) {
  const { data, error } = await supabase
    .from("tracked_jobs")
    .select("id")
    .eq("id", jobId)
    .eq("user_id", userId)
    .maybeSingle();
  return !error && !!data;
}

export async function saveJobContact(formData: FormData) {
  const { supabase, userId } = await getUserContext();
  const jobId = field(formData, "job_id");
  const vacancyText = field(formData, "vacancy_text");
  const contactEmail = field(formData, "contact_email");

  // Re-extract server-side and confirm the selected address actually occurs in
  // the submitted text. The address is never guessed; obfuscated forms are not
  // accepted (same rule as the add-job flow).
  const contacts = extractVacancyEmailContacts(vacancyText);
  const selected = contacts.find(
    (c) => c.email.toLocaleLowerCase() === contactEmail.toLocaleLowerCase(),
  );

  if (!jobId || vacancyText.length > 20000 || !contactEmail || !selected) {
    redirect("/dashboard/jobs?error=contact");
  }
  if (!(await assertOwnsJob(supabase, jobId, userId))) {
    redirect("/dashboard/jobs?error=contact");
  }

  const { error } = await supabase.from("job_contacts").insert({
    user_id: userId,
    tracked_job_id: jobId,
    email: selected.email,
    source_excerpt: selected.sourceExcerpt || null,
    status: "selected",
  });

  if (error?.code === "23505") redirect("/dashboard/jobs?error=contact_duplicate");
  if (error) redirect("/dashboard/jobs?error=contact");
  revalidatePath("/dashboard/jobs");
  redirect("/dashboard/jobs?saved=contact");
}

export async function confirmJobContact(formData: FormData) {
  const { supabase, userId } = await getUserContext();
  const contactId = field(formData, "contact_id");
  if (!contactId) redirect("/dashboard/jobs?error=contact");

  const { error } = await supabase
    .from("job_contacts")
    .update({ status: "confirmed" })
    .eq("id", contactId)
    .eq("user_id", userId);

  if (error) redirect("/dashboard/jobs?error=contact");
  revalidatePath("/dashboard/jobs");
  redirect("/dashboard/jobs?saved=contact_confirmed");
}

export async function deleteJobContact(formData: FormData) {
  const { supabase, userId } = await getUserContext();
  const contactId = field(formData, "contact_id");
  if (!contactId) redirect("/dashboard/jobs?error=contact");

  const { error } = await supabase
    .from("job_contacts")
    .delete()
    .eq("id", contactId)
    .eq("user_id", userId);

  if (error) redirect("/dashboard/jobs?error=contact");
  revalidatePath("/dashboard/jobs");
  redirect("/dashboard/jobs?saved=contact_deleted");
}
