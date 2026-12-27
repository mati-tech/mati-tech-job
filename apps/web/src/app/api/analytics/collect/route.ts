/**
 * First-party analytics collector.
 *
 * The browser beacon POSTs a tiny JSON event here. This route is the only writer
 * of `analytics_events`: it validates against the privacy contract in
 * `@/lib/analytics`, derives `authenticated` from the session server-side (never
 * trusting the client), and inserts with the service role. It stores no IP, user
 * agent, user id, or query strings. It always returns 204 and never throws into
 * the caller — analytics must never degrade the product.
 */

import { sanitizeEvent, sanitizeHost, sanitizePath, sanitizeVisitorId } from "@/lib/analytics";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const NO_CONTENT: ResponseInit = {
  status: 204,
  headers: { "Cache-Control": "no-store" },
};

export async function POST(request: Request): Promise<Response> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return new Response(null, NO_CONTENT);
  }

  const payload = (body ?? {}) as Record<string, unknown>;
  const event = sanitizeEvent(payload.event);
  if (!event) {
    // Unknown/missing event: accept silently so misbehaving clients can't tell
    // what is or isn't recorded, and nothing is written.
    return new Response(null, NO_CONTENT);
  }

  const path = sanitizePath(payload.path);
  const visitorId = sanitizeVisitorId(payload.visitor_id);
  const referrerHost = sanitizeHost(payload.referrer_host);

  // Whether the visitor is signed in is derived from their session, not taken
  // from the request body, so it cannot be spoofed.
  let authenticated = false;
  try {
    const supabase = await createClient();
    const { data } = await supabase.auth.getClaims();
    authenticated = typeof data?.claims?.sub === "string";
  } catch {
    authenticated = false;
  }

  try {
    const admin = createAdminClient();
    await admin.from("analytics_events").insert({
      event_name: event,
      path,
      visitor_id: visitorId,
      referrer_host: referrerHost,
      authenticated,
    });
  } catch {
    // Service role not configured, table missing, or transient failure — swallow.
  }

  return new Response(null, NO_CONTENT);
}
