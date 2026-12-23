/**
 * Subscription plans (Free / Pro).
 *
 * This is the single source of truth for what each plan offers and what it
 * costs. Prices are placeholders the owner should confirm before billing goes
 * live; changing them here changes the pricing page and (later) the Stripe
 * line items referenced by price ID. Feature flags here are read by the
 * `subscription` helpers to gate premium capabilities — gating is additive
 * (premium features are Pro-only when they ship); nothing a Free user can do
 * today is taken away.
 */

export type PlanId = "free" | "pro";

export interface PlanFeatures {
  /** Maximum jobs a user may keep in their tracker. `null` means unlimited. */
  maxTrackedJobs: number | null;
  /** Email alerts when new matching jobs appear (ships behind an email key). */
  jobAlerts: boolean;
  /** Advanced ranking and saved searches on Discover. */
  advancedMatching: boolean;
  /** AI-assisted application materials (ships behind an AI provider key). */
  aiTools: boolean;
  /** Priority support channel. */
  prioritySupport: boolean;
}

export interface Plan {
  id: PlanId;
  name: string;
  tagline: string;
  /** Monthly price in euro cents. 0 for Free. Placeholder — confirm before launch. */
  priceEurCentsMonthly: number;
  features: PlanFeatures;
  /** Human-readable selling points shown on the pricing page. */
  highlights: string[];
}

/** Free-plan tracker cap, exported for callers that enforce it. */
export const FREE_TRACKED_JOB_LIMIT = 15;

export const PLANS: Record<PlanId, Plan> = {
  free: {
    id: "free",
    name: "Free",
    tagline: "Everything you need to start your search.",
    priceEurCentsMonthly: 0,
    features: {
      maxTrackedJobs: FREE_TRACKED_JOB_LIMIT,
      jobAlerts: false,
      advancedMatching: false,
      aiTools: false,
      prioritySupport: false,
    },
    highlights: [
      "Upload your CV and build a skill portfolio",
      "Matched real jobs from verified employer boards",
      `Track up to ${FREE_TRACKED_JOB_LIMIT} applications`,
      "Draft application notes from your profile",
      "Export or delete your data anytime",
    ],
  },
  pro: {
    id: "pro",
    name: "Pro",
    tagline: "For a serious, faster job search.",
    // Placeholder price — confirm before enabling billing.
    priceEurCentsMonthly: 900,
    features: {
      maxTrackedJobs: null,
      jobAlerts: true,
      advancedMatching: true,
      aiTools: true,
      prioritySupport: true,
    },
    highlights: [
      "Unlimited tracked applications",
      "Daily email alerts for new matching roles",
      "Advanced ranking and saved searches",
      "AI-assisted cover letters and application notes",
      "Priority support",
    ],
  },
};

export const PLAN_ORDER: PlanId[] = ["free", "pro"];

/** Format a plan's monthly price for display, e.g. "Free" or "€9/mo". */
export function formatPlanPrice(plan: Plan): string {
  if (plan.priceEurCentsMonthly <= 0) {
    return "Free";
  }
  const euros = plan.priceEurCentsMonthly / 100;
  const text = Number.isInteger(euros) ? euros.toFixed(0) : euros.toFixed(2);
  return `€${text}/mo`;
}
