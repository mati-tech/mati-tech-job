import { SubmitButton } from "@/components/submit-button";
import { createAdminClient } from "@/lib/supabase/admin";

import { setListingPublished } from "../actions";

export const dynamic = "force-dynamic";

const serif = "font-[family-name:var(--font-fraunces)]";

interface ListingRow {
  id: string;
  title: string;
  company_name: string;
  location: string | null;
  is_published: boolean;
  listing_status: string;
  created_at: string;
}

export default async function AdminListingsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;
  const search = (q ?? "").trim();
  const supabase = createAdminClient();
  let query = supabase
    .from("discovered_jobs")
    .select("id, title, company_name, location, is_published, listing_status, created_at")
    .order("created_at", { ascending: false })
    .limit(200);
  if (search) {
    query = query.or(`title.ilike.%${search}%,company_name.ilike.%${search}%`);
  }
  const { data, error } = await query;

  const listings = (data ?? []) as ListingRow[];
  const publishedCount = listings.filter((l) => l.is_published).length;

  return (
    <div>
      <h1 className={`text-2xl font-medium tracking-tight text-[#f6f2e9] ${serif}`}>Listings</h1>
      <p className="mt-2 text-sm text-[#a8a295]">
        {error
          ? "Could not load listings."
          : `${listings.length}${search ? " matching" : " most recent"} (${publishedCount} published). Unpublish hides a listing from Discover without deleting it.`}
      </p>

      <form method="get" className="mt-4 flex gap-2">
        <input
          name="q"
          defaultValue={search}
          placeholder="Search title or company…"
          className="w-full max-w-sm rounded-lg border border-[#ece4d21a] bg-[#0e0e11] px-3 py-2 text-sm text-[#f3efe6]"
        />
        <button
          type="submit"
          className="rounded-lg border border-[#c9a96a4d] px-4 py-2 text-sm font-semibold text-[#d9bd84] transition hover:bg-[#c9a96a1a]"
        >
          Search
        </button>
      </form>

      <div className="mt-6 overflow-x-auto rounded-2xl border border-[#ece4d21a]">
        <table className="w-full min-w-[720px] border-collapse text-sm">
          <thead>
            <tr className="bg-[#141417] text-left text-xs uppercase tracking-wider text-[#716a5e]">
              <th className="px-4 py-3 font-semibold">Title</th>
              <th className="px-4 py-3 font-semibold">Company</th>
              <th className="px-4 py-3 font-semibold">Location</th>
              <th className="px-4 py-3 font-semibold">Status</th>
              <th className="px-4 py-3 font-semibold">Action</th>
            </tr>
          </thead>
          <tbody>
            {listings.map((job) => (
              <tr key={job.id} className="border-t border-[#ece4d214]">
                <td className="px-4 py-3 text-[#e8e2d4]">{job.title}</td>
                <td className="px-4 py-3 text-[#a8a295]">{job.company_name}</td>
                <td className="px-4 py-3 text-[#a8a295]">{job.location ?? "—"}</td>
                <td className="px-4 py-3">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                      job.is_published
                        ? "bg-[#9fd4a31f] text-[#9fd4a3]"
                        : "bg-[#ffffff12] text-[#a8a295]"
                    }`}
                  >
                    {job.is_published ? "Published" : "Hidden"}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <form action={setListingPublished}>
                    <input type="hidden" name="jobId" value={job.id} />
                    <input
                      type="hidden"
                      name="isPublished"
                      value={job.is_published ? "false" : "true"}
                    />
                    <SubmitButton
                      pendingText="Saving…"
                      className="rounded-lg border border-[#c9a96a4d] px-3 py-1.5 text-xs font-semibold text-[#d9bd84] transition hover:bg-[#c9a96a1a] disabled:opacity-60"
                    >
                      {job.is_published ? "Unpublish" : "Publish"}
                    </SubmitButton>
                  </form>
                </td>
              </tr>
            ))}
            {listings.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-[#716a5e]">
                  No listings yet. Enable the discovery worker to populate Discover.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </div>
  );
}
