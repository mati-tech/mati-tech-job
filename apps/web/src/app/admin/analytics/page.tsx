import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

const serif = "font-[family-name:var(--font-fraunces)]";

type Supa = ReturnType<typeof createAdminClient>;

function sinceIso(days: number): string {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();
}

async function countPageViews(supabase: Supa, days: number): Promise<number | null> {
  try {
    const { count, error } = await supabase
      .from("analytics_events")
      .select("*", { count: "exact", head: true })
      .eq("event_name", "page_view")
      .gte("created_at", sinceIso(days));
    return error ? null : (count ?? 0);
  } catch {
    return null;
  }
}

interface ViewRow {
  path: string | null;
  visitor_id: string | null;
  created_at: string;
  authenticated: boolean | null;
}

async function recentViews(supabase: Supa, days: number): Promise<ViewRow[] | null> {
  try {
    const { data, error } = await supabase
      .from("analytics_events")
      .select("path,visitor_id,created_at,authenticated")
      .eq("event_name", "page_view")
      .gte("created_at", sinceIso(days))
      .order("created_at", { ascending: false })
      .limit(50000);
    return error ? null : ((data as ViewRow[]) ?? []);
  } catch {
    return null;
  }
}

function uniqueVisitors(rows: ViewRow[], withinDays?: number): number {
  const cutoff = withinDays ? Date.parse(sinceIso(withinDays)) : 0;
  const ids = new Set<string>();
  for (const r of rows) {
    if (!r.visitor_id) continue;
    if (cutoff && Date.parse(r.created_at) < cutoff) continue;
    ids.add(r.visitor_id);
  }
  return ids.size;
}

function dailyTrend(rows: ViewRow[], days: number): Array<{ day: string; views: number }> {
  const buckets = new Map<string, number>();
  for (let i = days - 1; i >= 0; i -= 1) {
    buckets.set(new Date(Date.now() - i * 86400000).toISOString().slice(0, 10), 0);
  }
  for (const r of rows) {
    const day = r.created_at.slice(0, 10);
    if (buckets.has(day)) buckets.set(day, (buckets.get(day) ?? 0) + 1);
  }
  return [...buckets.entries()].map(([day, views]) => ({ day, views }));
}

function topPaths(rows: ViewRow[], limit: number): Array<{ path: string; views: number }> {
  const tally = new Map<string, number>();
  for (const r of rows) {
    const p = r.path ?? "(unknown)";
    tally.set(p, (tally.get(p) ?? 0) + 1);
  }
  return [...tally.entries()]
    .map(([path, views]) => ({ path, views }))
    .sort((a, b) => b.views - a.views)
    .slice(0, limit);
}

const FUNNEL: Array<{ label: string; match: (path: string) => boolean }> = [
  { label: "Landing", match: (p) => p === "/" },
  { label: "Sign in / up", match: (p) => /^\/(login|signup|sign-in|sign-up|auth)/.test(p) },
  { label: "Dashboard", match: (p) => p === "/dashboard" },
  { label: "Discover", match: (p) => p.startsWith("/dashboard/discover") },
];

function funnel(rows: ViewRow[]): Array<{ label: string; visitors: number }> {
  return FUNNEL.map((step) => {
    const ids = new Set<string>();
    for (const r of rows) {
      if (r.path && r.visitor_id && step.match(r.path)) ids.add(r.visitor_id);
    }
    return { label: step.label, visitors: ids.size };
  });
}

function Stat({ label, value, hint }: { label: string; value: number | null; hint?: string }) {
  return (
    <div className="rounded-2xl border border-[#ece4d21a] bg-[#141417] p-6">
      <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#716a5e]">{label}</p>
      <p className={`mt-3 text-4xl font-medium text-[#f6f2e9] ${serif}`}>
        {value === null ? "—" : value.toLocaleString()}
      </p>
      {hint ? <p className="mt-1 text-xs text-[#716a5e]">{hint}</p> : null}
    </div>
  );
}

export default async function AdminAnalyticsPage() {
  const supabase = createAdminClient();

  const [views7d, views30d, rows] = await Promise.all([
    countPageViews(supabase, 7),
    countPageViews(supabase, 30),
    recentViews(supabase, 30),
  ]);

  const have = rows !== null;
  const data = rows ?? [];
  const unique7d = have ? uniqueVisitors(data, 7) : null;
  const unique30d = have ? uniqueVisitors(data) : null;
  const authedViews = have ? data.filter((r) => r.authenticated).length : null;
  const trend = have ? dailyTrend(data, 14) : [];
  const paths = have ? topPaths(data, 10) : [];
  const steps = have ? funnel(data) : [];
  const maxTrend = Math.max(1, ...trend.map((t) => t.views));
  const maxFunnel = Math.max(1, ...steps.map((s) => s.visitors));

  return (
    <div>
      <h1 className={`text-2xl font-medium tracking-tight text-[#f6f2e9] ${serif}`}>Analytics</h1>
      <p className="mt-2 text-sm text-[#a8a295]">
        Privacy-friendly, first-party traffic. Cookieless and anonymous — no personal data is stored.
      </p>

      <div className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Page views (7d)" value={views7d} />
        <Stat label="Page views (30d)" value={views30d} />
        <Stat label="Unique visitors (7d)" value={unique7d} />
        <Stat label="Unique visitors (30d)" value={unique30d} />
      </div>

      <div className="mt-6 rounded-2xl border border-[#ece4d21a] bg-[#141417] p-6">
        <p className="mb-5 text-xs font-semibold uppercase tracking-[0.22em] text-[#716a5e]">
          Page views — last 14 days
        </p>
        {have && trend.length ? (
          <div className="flex h-40 items-end gap-1.5">
            {trend.map((t) => (
              <div key={t.day} className="flex flex-1 flex-col items-center gap-2" title={`${t.day}: ${t.views}`}>
                <div
                  className="w-full rounded-t bg-[#c9a96a] transition-all"
                  style={{ height: `${Math.round((t.views / maxTrend) * 128) + 2}px` }}
                />
                <span className="text-[9px] text-[#716a5e]">{t.day.slice(5)}</span>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-[#716a5e]">No data yet.</p>
        )}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-[#ece4d21a] bg-[#141417] p-6">
          <p className="mb-4 text-xs font-semibold uppercase tracking-[0.22em] text-[#716a5e]">
            Visitor funnel (30d)
          </p>
          {have && steps.length ? (
            <ul className="flex flex-col gap-3">
              {steps.map((s) => (
                <li key={s.label}>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-[#e8e2d4]">{s.label}</span>
                    <span className="text-[#a8a295]">{s.visitors.toLocaleString()}</span>
                  </div>
                  <div className="mt-1 h-2 rounded-full bg-[#ffffff0d]">
                    <div
                      className="h-2 rounded-full bg-[#c9a96a]"
                      style={{ width: `${Math.round((s.visitors / maxFunnel) * 100)}%` }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-[#716a5e]">No data yet.</p>
          )}
        </div>

        <div className="rounded-2xl border border-[#ece4d21a] bg-[#141417] p-6">
          <p className="mb-4 text-xs font-semibold uppercase tracking-[0.22em] text-[#716a5e]">
            Top pages (30d)
          </p>
          {have && paths.length ? (
            <ul className="flex flex-col gap-2 text-sm">
              {paths.map((p) => (
                <li key={p.path} className="flex items-center justify-between gap-4">
                  <span className="truncate text-[#e8e2d4]">{p.path}</span>
                  <span className="shrink-0 text-[#716a5e]">{p.views.toLocaleString()}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-[#716a5e]">No data yet.</p>
          )}
        </div>
      </div>

      <div className="mt-8 rounded-2xl border border-[#ece4d21a] bg-[#141417] p-6 text-sm leading-7 text-[#a8a295]">
        <p className="mb-2 font-medium text-[#e8e2d4]">Notes</p>
        <ul className="list-disc space-y-1 pl-5">
          <li>
            {authedViews === null
              ? "Signed-in share is unavailable."
              : `${authedViews.toLocaleString()} of the last 30 days' sampled views were from signed-in visitors.`}
          </li>
          <li>Unique visitors, trend, funnel and top pages are computed from the most recent 50,000 views.</li>
          <li>Days are grouped in UTC. A &ldquo;—&rdquo; means the metric could not be read (e.g. the table is not migrated on this environment).</li>
          <li>Visitors who enable Do Not Track are not counted.</li>
        </ul>
      </div>
    </div>
  );
}
