"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  extractSkillsFromText,
  detectRolesFromText,
  detectSeniorityFromText,
} from "@/lib/cv-portfolio";

const MAX_CV_SKILL_FACTS = 30;

/**
 * Best-effort text extraction from a CV. Returns "" on any failure so an upload
 * is never blocked by parsing. Only PDF and DOCX are parsed; legacy .doc is not.
 */
async function extractCvText(
  bytes: Uint8Array,
  extension: ".pdf" | ".docx" | ".doc",
): Promise<string> {
  try {
    const buffer = Buffer.from(bytes);
    if (extension === ".pdf") {
      const pdfParse = (await import("pdf-parse/lib/pdf-parse.js")).default as (
        data: Buffer,
      ) => Promise<{ text: string }>;
      const result = await pdfParse(buffer);
      return typeof result.text === "string" ? result.text : "";
    }
    if (extension === ".docx") {
      const mammoth = await import("mammoth");
      const result = await mammoth.extractRawText({ buffer });
      return typeof result.value === "string" ? result.value : "";
    }
    return "";
  } catch {
    return "";
  }
}

/**
 * Parse an uploaded CV and store the technical skills it names as the user's own
 * `skill` profile facts (self-reported, evidenced by the CV). These feed the
 * existing exact skills-to-listing comparison on Discover. Returns how many new
 * skills were added. Never throws: a failure leaves the uploaded CV intact.
 */
async function savePortfolioSkills(
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string,
  text: string,
  fileName: string,
): Promise<number> {
  try {
    const skills = extractSkillsFromText(text, MAX_CV_SKILL_FACTS);
    if (!skills.length) return 0;

    const { data: existing } = await supabase
      .from("profile_facts")
      .select("fact_key, fact_value")
      .eq("user_id", userId);

    const have = new Set<string>();
    for (const fact of existing ?? []) {
      const key = String(fact.fact_key ?? "").trim().toLocaleLowerCase();
      if (key !== "skill" && key !== "skills" && key !== "technical_skill") continue;
      const value = fact.fact_value;
      const values = typeof value === "string" ? value.split(",") : Array.isArray(value) ? value : [];
      for (const item of values) {
        if (typeof item === "string") have.add(item.trim().toLocaleLowerCase());
      }
    }

    const toInsert = skills
      .filter((skill) => !have.has(skill.toLocaleLowerCase()))
      .map((skill) => ({
        user_id: userId,
        fact_key: "skill",
        fact_value: skill,
        evidence_source: `CV: ${fileName}`,
        verification_status: "self_reported",
      }));

    if (!toInsert.length) return 0;
    const { error } = await supabase.from("profile_facts").insert(toInsert);
    if (error) return 0;
    return toInsert.length;
  } catch {
    return 0;
  }
}

/**
 * When the user has not set any target roles yet, prefill target roles and
 * seniority from the roles their CV names, so Best-match scoring works too.
 * Only ever fills empty preferences — it never overrides the user's own
 * choices — and the values remain editable on the profile page. Returns true
 * when it set target roles. Never throws.
 */
async function prefillPreferencesFromCv(
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string,
  text: string,
): Promise<boolean> {
  try {
    const roles = detectRolesFromText(text, 4);
    if (!roles.length) return false;
    const seniority = detectSeniorityFromText(text, 2);

    const { data: existing } = await supabase
      .from("user_preferences")
      .select("user_id, target_roles, seniority_levels")
      .eq("user_id", userId)
      .maybeSingle();

    // Do not touch preferences the user has already chosen.
    if (existing?.target_roles && existing.target_roles.length > 0) return false;

    const nextSeniority =
      existing?.seniority_levels && existing.seniority_levels.length > 0
        ? existing.seniority_levels
        : seniority;

    if (existing) {
      const { error } = await supabase
        .from("user_preferences")
        .update({ target_roles: roles, seniority_levels: nextSeniority })
        .eq("user_id", userId);
      return !error;
    }
    const { error } = await supabase
      .from("user_preferences")
      .insert({ user_id: userId, target_roles: roles, seniority_levels: nextSeniority });
    return !error;
  } catch {
    return false;
  }
}

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const MAX_DOCUMENTS = 50;

const FILE_TYPES = {
  ".pdf": {
    mimeType: "application/pdf",
    signature: [0x25, 0x50, 0x44, 0x46, 0x2d],
  },
  ".docx": {
    mimeType:
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    signature: [0x50, 0x4b, 0x03, 0x04],
  },
  ".doc": {
    mimeType: "application/msword",
    signature: [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1],
  },
} as const;

async function getUserContext() {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;

  if (error || typeof userId !== "string" || !userId) {
    redirect("/login");
  }

  return { supabase, userId };
}

function field(formData: FormData, name: string) {
  const value = formData.get(name);
  return typeof value === "string" ? value.trim() : "";
}

function startsWithBytes(bytes: Uint8Array, signature: readonly number[]) {
  return signature.every((value, index) => bytes[index] === value);
}

export async function uploadCv(formData: FormData) {
  const { supabase, userId } = await getUserContext();
  const candidate = formData.get("file");

  if (
    !(candidate instanceof File) ||
    candidate.size < 1 ||
    candidate.size > MAX_FILE_SIZE
  ) {
    redirect("/dashboard/cv?error=file");
  }

  const extension = candidate.name
    .toLowerCase()
    .match(/\.(pdf|docx|doc)$/)?.[0] as keyof typeof FILE_TYPES | undefined;
  const fileType = extension ? FILE_TYPES[extension] : undefined;

  if (
    !fileType ||
    (candidate.type &&
      candidate.type !== fileType.mimeType &&
      candidate.type !== "application/octet-stream")
  ) {
    redirect("/dashboard/cv?error=file");
  }

  const bytes = new Uint8Array(await candidate.arrayBuffer());
  if (!startsWithBytes(bytes, fileType.signature)) {
    redirect("/dashboard/cv?error=file");
  }

  const documentType = field(formData, "document_type");
  const targetRole = field(formData, "target_role");
  const language = field(formData, "language");

  if (
    (documentType !== "master" && documentType !== "variant") ||
    targetRole.length > 180 ||
    language.length > 80
  ) {
    redirect("/dashboard/cv?error=details");
  }

  const { count, error: countError } = await supabase
    .from("cv_documents")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId);

  if (countError) redirect("/dashboard/cv?error=save");
  if ((count ?? 0) >= MAX_DOCUMENTS) {
    redirect("/dashboard/cv?error=limit");
  }

  const originalBase =
    candidate.name.split(/[\\/]/).pop()?.replace(/\.[^.]+$/, "") ?? "";
  const safeBase =
    originalBase
      .normalize("NFKC")
      .replace(/[^A-Za-z0-9_-]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 100) || "cv";
  const fileName = safeBase + extension;
  const documentId = randomUUID();
  const storagePath = `${userId}/${documentId}/${fileName}`;
  let admin: ReturnType<typeof createAdminClient>;
  try {
    admin = createAdminClient();
  } catch {
    redirect("/dashboard/cv?error=configuration");
  }

  const { error: uploadError } = await admin.storage
    .from("cv-documents")
    .upload(storagePath, candidate, {
      cacheControl: "0",
      contentType: fileType.mimeType,
      upsert: false,
    });

  if (uploadError) redirect("/dashboard/cv?error=upload");

  const { error: metadataError } = await admin.from("cv_documents").insert({
    id: documentId,
    user_id: userId,
    storage_path: storagePath,
    file_name: fileName,
    mime_type: fileType.mimeType,
    file_size: candidate.size,
    document_type: documentType,
    target_role: targetRole || null,
    language: language || null,
  });

  if (metadataError) {
    await admin.storage.from("cv-documents").remove([storagePath]);
    redirect("/dashboard/cv?error=save");
  }

  // Build the user's portfolio from the CV: extract named skills (stored as
  // self-reported skill facts, driving Discover recommendations) and, when the
  // user has no target roles yet, prefill roles/seniority so Best-match scoring
  // works too. Never blocks the upload — on any failure the CV is still saved.
  // `extension` is defined here: a missing one is rejected above via `fileType`.
  const cvText = await extractCvText(bytes, extension as ".pdf" | ".docx" | ".doc");
  const addedSkills = await savePortfolioSkills(supabase, userId, cvText, fileName);
  const prefilledRoles = await prefillPreferencesFromCv(supabase, userId, cvText);

  revalidatePath("/dashboard/cv");
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/discover");
  redirect(`/dashboard/cv?saved=upload&skills=${addedSkills}&roles=${prefilledRoles ? "1" : "0"}`);
}

export async function deleteCv(formData: FormData) {
  const { supabase, userId } = await getUserContext();
  const documentId = field(formData, "document_id");

  if (!documentId || !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(documentId)) {
    redirect("/dashboard/cv?error=delete");
  }

  const { data: document, error: lookupError } = await supabase
    .from("cv_documents")
    .select("storage_path")
    .eq("id", documentId)
    .eq("user_id", userId)
    .maybeSingle();

  if (lookupError || !document) {
    redirect("/dashboard/cv?error=delete");
  }

  let admin: ReturnType<typeof createAdminClient>;
  try {
    admin = createAdminClient();
  } catch {
    redirect("/dashboard/cv?error=configuration");
  }

  const { error: storageError } = await admin.storage
    .from("cv-documents")
    .remove([document.storage_path]);

  if (storageError) redirect("/dashboard/cv?error=delete");

  const { error: metadataError } = await admin
    .from("cv_documents")
    .delete()
    .eq("id", documentId)
    .eq("user_id", userId);

  if (metadataError) redirect("/dashboard/cv?error=delete");

  revalidatePath("/dashboard/cv");
  redirect("/dashboard/cv?saved=delete");
}
