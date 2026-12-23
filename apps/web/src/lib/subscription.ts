/**
 * Resolve a user's effective plan from their subscription row.
 *
 * "Effective" means the entitlement actually in force right now, which is
 * stricter than the stored `plan`: a Pro entitlement requires an active (or
 * trialing) status AND a billing period that has not lapsed. Anyone with no
 * row, an unknown shape, a lapsed period, or a non-active status is treated as
 * Free. This keeps the product correct before billing is live and fails closed
 * (never grants Pro by accident).
 *
 * `resolvePlan` is pure so it can be unit-tested without a database; the async
 * helper reads the row and delegates to it.
 */

import type { PlanId } from "./plans.ts";
import { PLANS } from "./plans.ts";

export interface SubscriptionRow {
  plan?: string | null;
  status?: string | null;
  current_period_end?: string | null;
}

const ENTITLING_STATUSES = new Set(["active", "trialing"]);

/** Pure resolver: given a row (or null), return the effective plan id. */
export function resolvePlan(
  row: SubscriptionRow | null | undefined,
  now: Date = new Date(),
): PlanId {
  if (!row || row.plan !== "pro") {
    return "free";
  }
  if (!row.status || !ENTITLING_STATUSES.has(row.status)) {
    return "free";
  }
  if (row.current_period_end) {
    const end = new Date(row.current_period_end);
    if (!Number.isNaN(end.getTime()) && end.getTime() <= now.getTime()) {
      return "free";
    }
  }
  return "pro";
}

export interface SupabaseLike {
  from: (table: string) => {
    select: (columns: string) => {
      eq: (
        column: string,
        value: string,
      ) => {
        maybeSingle: () => Promise<{ data: SubscriptionRow | null; error: unknown }>;
      };
    };
  };
}

/**
 * Read the user's subscription and return the effective plan. Any read error
 * or missing row resolves to Free (fail closed).
 */
export async function getEffectivePlan(
  supabase: SupabaseLike,
  userId: string,
  now: Date = new Date(),
): Promise<PlanId> {
  try {
    const { data, error } = await supabase
      .from("user_subscriptions")
      .select("plan, status, current_period_end")
      .eq("user_id", userId)
      .maybeSingle();
    if (error) {
      return "free";
    }
    return resolvePlan(data, now);
  } catch {
    return "free";
  }
}

/** Whether a plan includes a given boolean feature. */
export function planHasFeature(
  plan: PlanId,
  feature: keyof typeof PLANS.free.features,
): boolean {
  const value = PLANS[plan].features[feature];
  return value === true;
}

/** The tracked-job cap for a plan (`null` = unlimited). */
export function trackedJobLimit(plan: PlanId): number | null {
  return PLANS[plan].features.maxTrackedJobs;
}
