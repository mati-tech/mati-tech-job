import Link from "next/link";

import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

const serif = "font-[family-name:var(--font-fraunces)]";

type Supa = ReturnType<typeof createAdminClient>;
type Eq = { column: string; value: string | number | boolean };

async function safeCount(supabase: Supa, table: string, filters: Eq[] = []): Promise<number | null> {
  try {
    let query = supabase.from(table).select("*", { count: "exact", head: true });
    for (const { column, value } of filters) {
      query = query.eq(column, value);
    }
    const { count, error } = await query;
    if (error) {
      return null;
    }
    return count ?? 0;
  } catch {
    return null;
  }
}

async function countNewJobsSince(supabase: Supa, days: number): Promise<number | null> {
  try {
    const sinceIso = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();
    const { count, error } = await supabase
      .from("discovered_jobs")
      .select("*", { count: "exact", head: true })
      .gte("first_seen_at", sinceIso);
    if (error) {
      return null;
    }
    return count ?? 0;
  } catch {
    return null;
  }
}

interface RecentUser {
  email: string;
  created_at: string;
}

async function loadUsers(
  supabase: Supa,
): Promise<{ count: number | null; recent: RecentUser[] }> {
  try {
    const { data, error } = await supabase.auth.admin.listUsers({ page: 1, perPage: 1000 });
    if (error || !data) {
      return { count: null, recent: [] };
    }
    const recent = [...data.users]
      .sort((a, b) => (b.created_at ?? "").localeCompare(a.created_at ?? ""))
      .slice(0, 6)
      .map((u) => ({ email: u.email ?? "—", created_at: u.created_at ?? "" }));
    return { count: data.users.length, recent };
  } catch {
    return { count: null, recent: [] };
  }
}

function Stat({ label, value, href }: { label: string; value: number | null; href?: string }) {
  const body = (
    <div className="rounded-2xl border border-[#ece4d21a] bg-[#141417] p-6 transition hover:border-[#c9a96a4d]">
      <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#716a5e]">{label}</p>
      <p className={`mt-3 text-4xl font-medium text-[#f6f2e9] ${serif}`}>
        {value === null ? "—" : value.toLocaleString()}
      </p>
    </div>
  );
  return href ? <Link href={href}>{body}</Link> : body;
}

export default async function AdminOverviewPage() {
  const supabase = createAdminClient();

  const [
    userInfo,
    trackedJobs,
    listingsTotal,
    listingsPublished,
    boardsEnabled,
    cvDocuments,
    proSubscribers,
    newJobs7d,
  ] = await Promise.all([
    loadUsers(supabase),
    safeCount(supabase, "tracked_jobs"),
    safeCount(supabase, "discovered_jobs"),
    safeCount(supabase, "discovered_jobs", [{ column: "is_published", value: true }]),
    safeCount(supabase, "employer_boards", [{ column: "enabled", value: true }]),
    safeCount(supabase, "cv_documents"),
    safeCount(supabase, "user_subscriptions", [
      { column: "plan", value: "pro" },
      { column: "status", value: "active" },
    ]),
    countNewJobsSince(supabase, 7),
  ]);
  const users = userInfo.count;

  return (
    <div>
      <h1 className={`text-2xl font-medium tracking-tight text-[#f6f2e9] ${serif}`}>Overview</h1>
      <p className="mt-2 text-sm text-[#a8a295]">Live operational metrics for Mati-Tech Jobs.</p>

      <div className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Users" value={users} href="/admin/users" />
        <Stat label="Pro subscribers" value={proSubscribers} href="/admin/users" />
        <Stat label="CVs uploaded" value={cvDocuments} />
        <Stat label="Tracked applications" value={trackedJobs} />
        <Stat label="Listings (published)" value={listingsPublished} href="/admin/listings" />
        <Stat label="Listings (total)" value={listingsTotal} href="/admin/listings" />
        <Stat label="New jobs (7 days)" value={newJobs7d} href="/admin/listings" />
        <Stat label="Boards enabled" value={boardsEnabled} href="/admin/boards" />
      </div>

      <div className="mt-6 rounded-2xl border border-[#ece4d21a] bg-[#141417] p-6">
        <p className="mb-4 text-xs font-semibold uppercase tracking-[0.22em] text-[#716a5e]">
          Recent sign-ups
        </p>
        {userInfo.recent.length === 0 ? (
          <p className="text-sm text-[#716a5e]">No accounts yet.</p>
        ) : (
          <ul className="flex flex-col gap-2 text-sm">
            {userInfo.recent.map((u) => (
              <li key={u.email} className="flex items-center justify-between gap-4">
                <span className="text-[#e8e2d4]">{u.email}</span>
                <span className="text-[#716a5e]">{u.created_at.slice(0, 10) || "—"}</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="mt-8 rounded-2xl border border-[#ece4d21a] bg-[#141417] p-6 text-sm leading-7 text-[#a8a295]">
        <p className="mb-2 font-medium text-[#e8e2d4]">Notes</p>
        <ul className="list-disc space-y-1 pl-5">
          <li>A &ldquo;—&rdquo; means the metric could not be read (e.g. a table not yet migrated on this environment).</li>
          <li>User count reflects up to the first 1,000 accounts.</li>
          <li>
            Fresh listings are pulled by the scheduled discovery worker; enable it from the repo&apos;s
            GitHub Actions settings.
          </li>
        </ul>
      </div>
    </div>
  );
}
