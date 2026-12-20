import test from "node:test";
import assert from "node:assert/strict";
import { getApplicationOverview } from "./application-overview.ts";

const job = (id, status = "applied", next_action = "Follow up", follow_up_on = null) => ({
  id, title: `Role ${id}`, company: "Example Co", status, next_action, follow_up_on,
});

test("separates overdue, due-within-seven-days and missing next actions", () => {
  const result = getApplicationOverview([
    job("late", "applied", "Email recruiter", "2026-12-19"),
    job("today", "saved", "Review role", "2026-12-20"),
    job("soon", "interviewing", "Prepare examples", "2026-12-27"),
    job("later", "applied", "Wait for reply", "2026-12-28"),
    job("missing", "saved", null, null),
    job("offer", "offer", null, "2026-12-19"),
    job("rejected", "rejected", null, "2026-12-19"),
    job("withdrawn", "withdrawn", null, "2026-12-19"),
  ], "2026-12-20");

  assert.deepEqual(result.overdue.map((item) => item.id), ["late"]);
  assert.deepEqual(result.dueSoon.map((item) => item.id), ["today", "soon"]);
  assert.deepEqual(result.missingNextAction.map((item) => item.id), ["missing"]);
});

test("sorts follow-ups by date and includes the seventh day", () => {
  const result = getApplicationOverview([
    job("day7", "applied", "Prepare", "2026-12-27"),
    job("day2", "applied", "Call", "2026-12-22"),
    job("day8", "applied", "Wait", "2026-12-28"),
  ], "2026-12-20");

  assert.deepEqual(result.dueSoon.map((item) => item.id), ["day2", "day7"]);
});

test("rejects invalid reference dates", () => {
  assert.throws(() => getApplicationOverview([], "2026-02-30"), /valid ISO calendar date/);
});
