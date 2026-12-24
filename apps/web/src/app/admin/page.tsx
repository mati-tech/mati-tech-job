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

async function countUsers(supabase: Supa): Promise<number | null> {
  try {
    const { data, error } = await supabase.auth.admin.listUsers({ page: 1, perPage: 1000 });
    if (error || !data) {
      return null;
    }
    return data.users.length;
  } catch {
    return null;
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
    users,
    trackedJobs,
    listingsTotal,
    listingsPublished,
    boardsEnabled,
    cvDocuments,
    proSubscribers,
  ] = await Promise.all([
    countUsers(supabase),
    safeCount(supabase, "tracked_jobs"),
    safeCount(supabase, "discovered_jobs"),
    safeCount(supabase, "discovered_jobs", [{ column: "is_published", value: true }]),
    safeCount(supabase, "employer_boards", [{ column: "enabled", value: true }]),
    safeCount(supabase, "cv_documents"),
    safeCount(supabase, "user_subscriptions", [
      { column: "plan", value: "pro" },
      { column: "status", value: "active" },
    ]),
  ]);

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
        <Stat label="Boards enabled" value={boardsEnabled} href="/admin/boards" />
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
