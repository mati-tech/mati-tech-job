"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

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

  revalidatePath("/dashboard/cv");
  redirect("/dashboard/cv?saved=upload");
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
