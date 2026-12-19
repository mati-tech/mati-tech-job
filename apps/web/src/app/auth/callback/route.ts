import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  // Render may expose an internal request origin (for example localhost:10000)
  // behind its proxy. Use the configured public frontend URL for redirects.
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? request.nextUrl.origin;

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);

    if (!error) {
      return NextResponse.redirect(new URL("/dashboard", siteUrl));
    }
  }

  const loginUrl = new URL("/login", siteUrl);
  loginUrl.searchParams.set(
    "error",
    "Email confirmation could not be completed.",
  );

  return NextResponse.redirect(loginUrl);
}
