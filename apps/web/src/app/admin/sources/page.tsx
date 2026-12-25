import { SubmitButton } from "@/components/submit-button";
import { createAdminClient } from "@/lib/supabase/admin";

import { setSourceEnabled } from "../actions";

export const dynamic = "force-dynamic";

const serif = "font-[family-name:var(--font-fraunces)]";

interface SourceRow {
  id: string;
  provider: string;
  access_status: string | null;
  commercial_use_allowed: boolean | null;
  attribution_required: boolean | null;
  rate_limit_per_minute: number | null;
  enabled: boolean;
}

export default async function AdminSourcesPage() {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("job_sources")
    .select(
      "id, provider, access_status, commercial_use_allowed, attribution_required, rate_limit_per_minute, enabled",
    )
    .order("provider", { ascending: true });

  const sources = (data ?? []) as SourceRow[];

  return (
    <div>
      <h1 className={`text-2xl font-medium tracking-tight text-[#f6f2e9] ${serif}`}>
        Job sources (ATS providers)
      </h1>
      <p className="mt-2 text-sm text-[#a8a295]">
        {error
          ? "Could not load sources."
          : "Each employer board attaches to one of these providers. Disabling a provider stops every board on it from being fetched."}
      </p>

      <div className="mt-6 overflow-x-auto rounded-2xl border border-[#ece4d21a]">
        <table className="w-full min-w-[720px] border-collapse text-sm">
          <thead>
            <tr className="bg-[#141417] text-left text-xs uppercase tracking-wider text-[#716a5e]">
              <th className="px-4 py-3 font-semibold">Provider</th>
              <th className="px-4 py-3 font-semibold">Access</th>
              <th className="px-4 py-3 font-semibold">Commercial use</th>
              <th className="px-4 py-3 font-semibold">Attribution</th>
              <th className="px-4 py-3 font-semibold">Rate/min</th>
              <th className="px-4 py-3 font-semibold">Status</th>
              <th className="px-4 py-3 font-semibold">Action</th>
            </tr>
          </thead>
          <tbody>
            {sources.map((s) => (
              <tr key={s.id} className="border-t border-[#ece4d214]">
                <td className="px-4 py-3 font-medium text-[#e8e2d4]">{s.provider}</td>
                <td className="px-4 py-3 text-[#a8a295]">{s.access_status ?? "—"}</td>
                <td className="px-4 py-3 text-[#a8a295]">
                  {s.commercial_use_allowed ? "yes" : "no"}
                </td>
                <td className="px-4 py-3 text-[#a8a295]">
                  {s.attribution_required ? "required" : "no"}
                </td>
                <td className="px-4 py-3 text-[#a8a295]">{s.rate_limit_per_minute ?? "—"}</td>
                <td className="px-4 py-3">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                      s.enabled ? "bg-[#9fd4a31f] text-[#9fd4a3]" : "bg-[#ffffff12] text-[#a8a295]"
                    }`}
                  >
                    {s.enabled ? "Enabled" : "Disabled"}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <form action={setSourceEnabled}>
                    <input type="hidden" name="sourceId" value={s.id} />
                    <input type="hidden" name="enabled" value={s.enabled ? "false" : "true"} />
                    <SubmitButton
                      pendingText="Saving…"
                      className="rounded-lg border border-[#c9a96a4d] px-3 py-1.5 text-xs font-semibold text-[#d9bd84] transition hover:bg-[#c9a96a1a] disabled:opacity-60"
                    >
                      {s.enabled ? "Disable" : "Enable"}
                    </SubmitButton>
                  </form>
                </td>
              </tr>
            ))}
            {sources.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-[#716a5e]">
                  No sources configured.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
      <p className="mt-4 text-xs text-[#716a5e]">
        Supported providers: Greenhouse, Lever, Ashby, SmartRecruiters, Personio. Adding a brand-new
        provider type needs a code adapter; everything else is managed here and on the Boards page.
      </p>
    </div>
  );
}
