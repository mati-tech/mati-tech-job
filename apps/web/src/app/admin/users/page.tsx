import { SubmitButton } from "@/components/submit-button";
import { createAdminClient } from "@/lib/supabase/admin";
import { resolvePlan, type SubscriptionRow } from "@/lib/subscription";

import { setUserPlan } from "../actions";

export const dynamic = "force-dynamic";

const serif = "font-[family-name:var(--font-fraunces)]";

function formatDate(value: string | null | undefined): string {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toISOString().slice(0, 10);
}

export default async function AdminUsersPage() {
  const supabase = createAdminClient();

  const { data, error } = await supabase.auth.admin.listUsers({ page: 1, perPage: 100 });
  const users = data?.users ?? [];

  // Load subscriptions into a map (tolerant if the table is not yet migrated).
  const subscriptions = new Map<string, SubscriptionRow>();
  try {
    const { data: subs } = await supabase
      .from("user_subscriptions")
      .select("user_id, plan, status, current_period_end");
    for (const row of subs ?? []) {
      const userId = (row as { user_id?: string }).user_id;
      if (userId) {
        subscriptions.set(userId, row as SubscriptionRow);
      }
    }
  } catch {
    // table absent on this environment — everyone resolves to Free
  }

  return (
    <div>
      <h1 className={`text-2xl font-medium tracking-tight text-[#f6f2e9] ${serif}`}>Users</h1>
      <p className="mt-2 text-sm text-[#a8a295]">
        {error
          ? "Could not load accounts."
          : `${users.length} account${users.length === 1 ? "" : "s"} (first 100).`}
      </p>

      <div className="mt-6 overflow-x-auto rounded-2xl border border-[#ece4d21a]">
        <table className="w-full min-w-[640px] border-collapse text-sm">
          <thead>
            <tr className="bg-[#141417] text-left text-xs uppercase tracking-wider text-[#716a5e]">
              <th className="px-4 py-3 font-semibold">Email</th>
              <th className="px-4 py-3 font-semibold">Joined</th>
              <th className="px-4 py-3 font-semibold">Last sign-in</th>
              <th className="px-4 py-3 font-semibold">Plan</th>
              <th className="px-4 py-3 font-semibold">Action</th>
            </tr>
          </thead>
          <tbody>
            {users.map((user) => {
              const plan = resolvePlan(subscriptions.get(user.id) ?? null);
              const nextPlan = plan === "pro" ? "free" : "pro";
              return (
                <tr key={user.id} className="border-t border-[#ece4d214]">
                  <td className="px-4 py-3 text-[#e8e2d4]">{user.email ?? "—"}</td>
                  <td className="px-4 py-3 text-[#a8a295]">{formatDate(user.created_at)}</td>
                  <td className="px-4 py-3 text-[#a8a295]">{formatDate(user.last_sign_in_at)}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        plan === "pro"
                          ? "bg-[#c9a96a1f] text-[#d9bd84]"
                          : "bg-[#ffffff12] text-[#a8a295]"
                      }`}
                    >
                      {plan === "pro" ? "Pro" : "Free"}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <form action={setUserPlan}>
                      <input type="hidden" name="userId" value={user.id} />
                      <input type="hidden" name="plan" value={nextPlan} />
                      <SubmitButton
                        pendingText="Saving…"
                        className="rounded-lg border border-[#c9a96a4d] px-3 py-1.5 text-xs font-semibold text-[#d9bd84] transition hover:bg-[#c9a96a1a] disabled:opacity-60"
                      >
                        {nextPlan === "pro" ? "Grant Pro" : "Downgrade to Free"}
                      </SubmitButton>
                    </form>
                  </td>
                </tr>
              );
            })}
            {users.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-[#716a5e]">
                  No accounts to show.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
      <p className="mt-4 text-xs text-[#716a5e]">
        Granting Pro here is a manual comp (active with a far-future period). It does not create a
        Stripe subscription; paid upgrades flow through billing once it is live.
      </p>
    </div>
  );
}
