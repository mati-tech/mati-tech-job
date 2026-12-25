import { SubmitButton } from "@/components/submit-button";
import { createAdminClient } from "@/lib/supabase/admin";

import { createBoard, setBoardEnabled } from "../actions";

export const dynamic = "force-dynamic";

const serif = "font-[family-name:var(--font-fraunces)]";

const PROVIDERS = ["greenhouse", "lever", "ashby", "smartrecruiters", "personio"];
const REGIONS = ["global", "eu", "us", "uk", "dach", "apac"];

interface BoardRow {
  id: string;
  identifier: string;
  company_name: string;
  region: string | null;
  enabled: boolean;
  access_review: string | null;
  last_verified_at: string | null;
  job_sources: { provider: string } | { provider: string }[] | null;
}

function providerOf(row: BoardRow): string {
  const source = row.job_sources;
  if (Array.isArray(source)) {
    return source[0]?.provider ?? "—";
  }
  return source?.provider ?? "—";
}

export default async function AdminBoardsPage() {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("employer_boards")
    .select(
      "id, identifier, company_name, region, enabled, access_review, last_verified_at, job_sources(provider)",
    )
    .order("company_name", { ascending: true });

  const boards = (data ?? []) as unknown as BoardRow[];
  const enabledCount = boards.filter((b) => b.enabled).length;

  // Per-board active-job counts (tally in memory; the id column is small).
  const counts = new Map<string, number>();
  const { data: jobRows } = await supabase
    .from("discovered_jobs")
    .select("employer_board_id")
    .eq("listing_status", "active");
  for (const r of (jobRows ?? []) as { employer_board_id: string | null }[]) {
    if (r.employer_board_id) {
      counts.set(r.employer_board_id, (counts.get(r.employer_board_id) ?? 0) + 1);
    }
  }

  return (
    <div>
      <h1 className={`text-2xl font-medium tracking-tight text-[#f6f2e9] ${serif}`}>
        Employer boards
      </h1>
      <p className="mt-2 text-sm text-[#a8a295]">
        {error
          ? "Could not load boards."
          : `${boards.length} board${boards.length === 1 ? "" : "s"}, ${enabledCount} enabled. The worker fetches only enabled, access-approved boards each day.`}
      </p>

      {/* Add a board */}
      <form
        action={createBoard}
        className="mt-6 rounded-2xl border border-[#c9a96a33] bg-[#15130e] p-5"
      >
        <h2 className={`text-lg font-medium text-[#f3efe6] ${serif}`}>Add a job source</h2>
        <p className="mt-1 text-xs text-[#8f897c]">
          Enter the employer&apos;s board token on one of the supported ATS providers. It&apos;s
          enabled immediately and picked up on the next worker run.
        </p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <label className="flex flex-col gap-1 text-xs text-[#a8a295]">
            Provider
            <select
              name="provider"
              required
              className="rounded-lg border border-[#ece4d21a] bg-[#0e0e11] px-3 py-2 text-sm text-[#f3efe6]"
            >
              {PROVIDERS.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1 text-xs text-[#a8a295]">
            Board identifier (token)
            <input
              name="identifier"
              required
              placeholder="e.g. stripe"
              className="rounded-lg border border-[#ece4d21a] bg-[#0e0e11] px-3 py-2 text-sm text-[#f3efe6]"
            />
          </label>
          <label className="flex flex-col gap-1 text-xs text-[#a8a295]">
            Company name
            <input
              name="companyName"
              required
              placeholder="e.g. Stripe"
              className="rounded-lg border border-[#ece4d21a] bg-[#0e0e11] px-3 py-2 text-sm text-[#f3efe6]"
            />
          </label>
          <label className="flex flex-col gap-1 text-xs text-[#a8a295]">
            Region
            <select
              name="region"
              className="rounded-lg border border-[#ece4d21a] bg-[#0e0e11] px-3 py-2 text-sm text-[#f3efe6]"
            >
              {REGIONS.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="mt-4">
          <SubmitButton
            pendingText="Adding…"
            className="rounded-xl bg-gradient-to-br from-[#e2cb95] to-[#c9a96a] px-5 py-2.5 text-sm font-semibold text-[#17130a] transition hover:brightness-105 disabled:opacity-60"
          >
            Add board
          </SubmitButton>
        </div>
        <p className="mt-3 text-xs text-[#716a5e]">
          Where to find the token: it&apos;s the company&apos;s slug on the ATS, e.g.
          greenhouse <span className="text-[#a8a295]">boards.greenhouse.io/&lt;token&gt;</span>,
          lever <span className="text-[#a8a295]">jobs.lever.co/&lt;token&gt;</span>, personio{" "}
          <span className="text-[#a8a295]">&lt;token&gt;.jobs.personio.de</span>.
        </p>
      </form>

      <div className="mt-6 overflow-x-auto rounded-2xl border border-[#ece4d21a]">
        <table className="w-full min-w-[760px] border-collapse text-sm">
          <thead>
            <tr className="bg-[#141417] text-left text-xs uppercase tracking-wider text-[#716a5e]">
              <th className="px-4 py-3 font-semibold">Company</th>
              <th className="px-4 py-3 font-semibold">Provider</th>
              <th className="px-4 py-3 font-semibold">Identifier</th>
              <th className="px-4 py-3 font-semibold">Region</th>
              <th className="px-4 py-3 font-semibold">Jobs</th>
              <th className="px-4 py-3 font-semibold">Status</th>
              <th className="px-4 py-3 font-semibold">Action</th>
            </tr>
          </thead>
          <tbody>
            {boards.map((board) => (
              <tr key={board.id} className="border-t border-[#ece4d214]">
                <td className="px-4 py-3 text-[#e8e2d4]">{board.company_name}</td>
                <td className="px-4 py-3 text-[#a8a295]">{providerOf(board)}</td>
                <td className="px-4 py-3 font-mono text-xs text-[#a8a295]">{board.identifier}</td>
                <td className="px-4 py-3 text-[#a8a295]">{board.region ?? "—"}</td>
                <td className="px-4 py-3 text-[#cdc6b6]">{counts.get(board.id) ?? 0}</td>
                <td className="px-4 py-3">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                      board.enabled
                        ? "bg-[#9fd4a31f] text-[#9fd4a3]"
                        : "bg-[#ffffff12] text-[#a8a295]"
                    }`}
                  >
                    {board.enabled ? "Enabled" : "Disabled"}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <form action={setBoardEnabled}>
                    <input type="hidden" name="boardId" value={board.id} />
                    <input type="hidden" name="enabled" value={board.enabled ? "false" : "true"} />
                    <SubmitButton
                      pendingText="Saving…"
                      className="rounded-lg border border-[#c9a96a4d] px-3 py-1.5 text-xs font-semibold text-[#d9bd84] transition hover:bg-[#c9a96a1a] disabled:opacity-60"
                    >
                      {board.enabled ? "Disable" : "Enable"}
                    </SubmitButton>
                  </form>
                </td>
              </tr>
            ))}
            {boards.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-[#716a5e]">
                  No boards registered.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
      <p className="mt-4 text-xs text-[#716a5e]">
        Adding or enabling a board changes what the scheduled worker fetches. Only add first-party
        ATS boards whose listings you may redistribute.
      </p>
    </div>
  );
}
