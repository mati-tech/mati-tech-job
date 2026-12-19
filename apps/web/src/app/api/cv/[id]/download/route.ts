import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const supabase = await createClient();
  const { data: authData, error: authError } = await supabase.auth.getClaims();
  const userId = authData?.claims?.sub;

  if (authError || typeof userId !== "string" || !userId) {
    return NextResponse.json(
      { error: "Unauthorized" },
      { status: 401, headers: { "Cache-Control": "private, no-store" } },
    );
  }

  const { id } = await context.params;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) {
    return NextResponse.json(
      { error: "Document not found" },
      { status: 404, headers: { "Cache-Control": "private, no-store" } },
    );
  }

  const { data: document, error: documentError } = await supabase
    .from("cv_documents")
    .select("storage_path, file_name")
    .eq("id", id)
    .eq("user_id", userId)
    .maybeSingle();

  if (documentError || !document) {
    return NextResponse.json(
      { error: "Document not found" },
      { status: 404, headers: { "Cache-Control": "private, no-store" } },
    );
  }

  const { data: signed, error: signedError } = await supabase.storage
    .from("cv-documents")
    .createSignedUrl(document.storage_path, 60, {
      download: document.file_name,
    });

  if (signedError || !signed?.signedUrl) {
    return NextResponse.json(
      { error: "Download unavailable" },
      { status: 404, headers: { "Cache-Control": "private, no-store" } },
    );
  }

  return NextResponse.redirect(signed.signedUrl, {
    status: 302,
    headers: {
      "Cache-Control": "private, no-store",
      "Referrer-Policy": "no-referrer",
    },
  });
}
