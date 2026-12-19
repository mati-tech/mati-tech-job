import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type PageResult<T> = {
  data: T[] | null;
  error: { message: string } | null;
};

async function collectPages<T>(
  loadPage: (from: number, to: number) => PromiseLike<PageResult<T>>,
): Promise<T[]> {
  const pageSize = 500;
  const rows: T[] = [];

  for (let offset = 0; ; offset += pageSize) {
    const { data, error } = await loadPage(offset, offset + pageSize - 1);
    if (error) throw new Error("Account export query failed");
    const page = data ?? [];
    rows.push(...page);
    if (page.length < pageSize) return rows;
  }
}

export async function GET() {
  const supabase = await createClient();
  const { data: authData, error: authError } = await supabase.auth.getClaims();
  const claims = authData?.claims;
  const userId = claims?.sub;

  if (authError || typeof userId !== "string" || !userId) {
    return Response.json({ error: "Authentication required" }, { status: 401 });
  }

  try {
    const [
      profileResult,
      preferencesResult,
      profileFacts,
      trackedJobs,
      trackedJobEvents,
      cvDocuments,
    ] = await Promise.all([
      supabase.from("user_profiles").select("*").eq("id", userId).maybeSingle(),
      supabase.from("user_preferences").select("*").eq("user_id", userId).maybeSingle(),
      collectPages((from, to) =>
        supabase.from("profile_facts").select("*").eq("user_id", userId)
          .order("created_at", { ascending: true }).range(from, to)),
      collectPages((from, to) =>
        supabase.from("tracked_jobs").select("*").eq("user_id", userId)
          .order("created_at", { ascending: true }).range(from, to)),
      collectPages((from, to) =>
        supabase.from("tracked_job_events").select("*").eq("user_id", userId)
          .order("created_at", { ascending: true }).range(from, to)),
      collectPages((from, to) =>
        supabase.from("cv_documents")
          .select("id, file_name, mime_type, file_size, document_type, target_role, language, created_at")
          .eq("user_id", userId).order("created_at", { ascending: true }).range(from, to)),
    ]);

    if (profileResult.error || preferencesResult.error) {
      throw new Error("Account export query failed");
    }

    const exportData = {
      schemaVersion: 1,
      exportedAt: new Date().toISOString(),
      account: {
        id: userId,
        email: typeof claims.email === "string" ? claims.email : null,
      },
      profile: profileResult.data,
      preferences: preferencesResult.data,
      profileFacts,
      trackedJobs,
      trackedJobEvents,
      cvDocuments,
      includedFiles: {
        cvBinaryFiles: false,
        note: "CV document metadata is included. Download original CV files separately from the private CV library.",
      },
    };

    const date = new Date().toISOString().slice(0, 10);
    return new Response(JSON.stringify(exportData, null, 2), {
      status: 200,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": `attachment; filename="mati-tech-account-export-${date}.json"`,
        "Cache-Control": "private, no-store, max-age=0",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return Response.json(
      { error: "Your account data could not be exported. Please try again." },
      { status: 500, headers: { "Cache-Control": "private, no-store, max-age=0" } },
    );
  }
}
