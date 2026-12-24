/**
 * Liveness endpoint for uptime checks and the hosting platform's health probe.
 *
 * Intentionally cheap and dependency-free: it proves the web process is up and
 * serving, without touching the database or leaking any configuration. Readiness
 * (dependencies reachable) can be added later behind an explicit query flag.
 */

export const dynamic = "force-dynamic";

export function GET(): Response {
  return Response.json(
    { status: "ok", time: new Date().toISOString() },
    {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    },
  );
}
