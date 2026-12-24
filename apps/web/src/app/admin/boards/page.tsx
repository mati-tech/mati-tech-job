import { SubmitButton } from "@/components/submit-button";
import { createAdminClient } from "@/lib/supabase/admin";

import { setBoardEnabled } from "../actions";

export const dynamic = "force-dynamic";

const serif = "font-[family-name:var(--font-fraunces)]";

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
    .select("id, identifier, company_name, region, enabled, access_review, last_verified_at, job_sources(provider)")
    .order("company_name", { ascending: true });

  const boards = (data ?? []) as unknown as BoardRow[];
  const enabledCount = boards.filter((b) => b.enabled).length;

  return (
    <div>
      <h1 className={`text-2xl font-medium tracking-tight text-[#f6f2e9] ${serif}`}>
        Employer boards
      </h1>
      <p className="mt-2 text-sm text-[#a8a295]">
        {error
          ? "Could not load boards."
          : `${boards.length} board${boards.length === 1 ? "" : "s"}, ${enabledCount} enabled. The worker fetches only enabled, access-approved boards.`}
      </p>

      <div className="mt-6 overflow-x-auto rounded-2xl border border-[#ece4d21a]">
        <table className="w-full min-w-[720px] border-collapse text-sm">
          <thead>
            <tr className="bg-[#141417] text-left text-xs uppercase tracking-wider text-[#716a5e]">
              <th className="px-4 py-3 font-semibold">Company</th>
              <th className="px-4 py-3 font-semibold">Provider</th>
              <th className="px-4 py-3 font-semibold">Identifier</th>
              <th className="px-4 py-3 font-semibold">Region</th>
              <th className="px-4 py-3 font-semibold">Review</th>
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
                <td className="px-4 py-3 text-[#a8a295]">{board.access_review ?? "—"}</td>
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
        Enabling a board here affects which sources the scheduled worker fetches. New providers and
        access/redistribution review remain owner decisions.
      </p>
    </div>
  );
}
