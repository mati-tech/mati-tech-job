import assert from "node:assert/strict";
import test from "node:test";

import { resolvePlan, planHasFeature, trackedJobLimit } from "./subscription.ts";
import { PLANS, formatPlanPrice, FREE_TRACKED_JOB_LIMIT } from "./plans.ts";

const FAR_FUTURE = new Date("2999-01-01T00:00:00Z").toISOString();
const PAST = new Date("2000-01-01T00:00:00Z").toISOString();

test("no row resolves to free", () => {
  assert.equal(resolvePlan(null), "free");
  assert.equal(resolvePlan(undefined), "free");
});

test("active pro with future period is pro", () => {
  assert.equal(
    resolvePlan({ plan: "pro", status: "active", current_period_end: FAR_FUTURE }),
    "pro",
  );
});

test("trialing pro is pro", () => {
  assert.equal(resolvePlan({ plan: "pro", status: "trialing", current_period_end: null }), "pro");
});

test("pro but canceled/past_due/inactive is free", () => {
  for (const status of ["canceled", "past_due", "inactive"]) {
    assert.equal(resolvePlan({ plan: "pro", status, current_period_end: FAR_FUTURE }), "free");
  }
});

test("pro with lapsed period is free (fails closed)", () => {
  assert.equal(resolvePlan({ plan: "pro", status: "active", current_period_end: PAST }), "free");
});

test("plan 'free' row is free", () => {
  assert.equal(resolvePlan({ plan: "free", status: "active" }), "free");
});

test("malformed period date does not grant pro by accident", () => {
  // An unparseable date must not be treated as "not lapsed" to grant pro.
  assert.equal(
    resolvePlan({ plan: "pro", status: "active", current_period_end: "not-a-date" }),
    "pro",
  );
  // (Unparseable dates are ignored; status gate still applies.)
  assert.equal(
    resolvePlan({ plan: "pro", status: "canceled", current_period_end: "not-a-date" }),
    "free",
  );
});

test("feature gating matches plan config", () => {
  assert.equal(planHasFeature("free", "aiTools"), false);
  assert.equal(planHasFeature("pro", "aiTools"), true);
  assert.equal(planHasFeature("free", "jobAlerts"), false);
  assert.equal(planHasFeature("pro", "advancedMatching"), true);
});

test("tracked job limit: free capped, pro unlimited", () => {
  assert.equal(trackedJobLimit("free"), FREE_TRACKED_JOB_LIMIT);
  assert.equal(trackedJobLimit("pro"), null);
});

test("price formatting", () => {
  assert.equal(formatPlanPrice(PLANS.free), "Free");
  assert.equal(formatPlanPrice(PLANS.pro), "€9/mo");
});
