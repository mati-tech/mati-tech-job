import assert from "node:assert/strict";
import test from "node:test";
import {
  INITIAL_PROJECT_EVIDENCE,
  ROLE_FAMILIES,
  assessAllRolePaths,
  assessRoleEvidence,
  canUseEvidenceForCvClaim,
  getRoleFamily,
} from "./evidence.ts";
import { getCareerPath } from "./career-paths.ts";

test("maps all 76 role paths to a known role family", () => {
  const assessments = assessAllRolePaths();
  assert.equal(assessments.length, 76);
  assert.ok(assessments.every((item) => item.roleFamily !== null));
  assert.ok(assessments.every((item) => item.roleFamily !== null && ROLE_FAMILIES.includes(item.roleFamily)));
});

test("keeps the general Start in tech path outside role-family coverage", () => {
  const path = getCareerPath("start-in-tech");
  assert.ok(path);
  assert.equal(getRoleFamily(path), null);
  assert.equal(assessRoleEvidence(path).status, "not_enough_evidence");
});

test("initial repository evidence is limited to audited linked-account repositories", () => {
  assert.equal(INITIAL_PROJECT_EVIDENCE.length, 13);
  assert.ok(INITIAL_PROJECT_EVIDENCE.every((item) => item.sourceReference.startsWith("github:mati-tech/")));
  assert.ok(INITIAL_PROJECT_EVIDENCE.every((item) => !item.sourceReference.includes("matiasdsalerno")));
  assert.ok(INITIAL_PROJECT_EVIDENCE.every((item) => item.reviewStatus === "pending_confirmation"));
  assert.ok(INITIAL_PROJECT_EVIDENCE.every((item) => item.contributionConfirmed === false));
});

test("maps checked repository evidence to candidate role families without claiming ownership", () => {
  const path = getCareerPath("data-engineer");
  assert.ok(path);
  const assessment = assessRoleEvidence(path);
  assert.equal(assessment.status, "needs_user_confirmation");
  assert.ok(assessment.candidateEvidence.length > 0);
  assert.equal(assessment.confirmedEvidence.length, 0);
});

test("does not allow pending or declined evidence to support a CV claim", () => {
  const pending = INITIAL_PROJECT_EVIDENCE[0];
  assert.ok(pending);
  assert.equal(canUseEvidenceForCvClaim(pending), false);
  assert.equal(
    canUseEvidenceForCvClaim({ ...pending, reviewStatus: "declined", contributionConfirmed: true }),
    false,
  );
});

test("allows a checked artefact only after the user confirms their contribution", () => {
  const pending = INITIAL_PROJECT_EVIDENCE[0];
  assert.ok(pending);
  const confirmed = {
    ...pending,
    reviewStatus: "confirmed",
    contributionConfirmed: true,
  };
  assert.equal(canUseEvidenceForCvClaim(confirmed), true);
  const withoutContribution = { ...confirmed, contributionConfirmed: false };
  assert.equal(canUseEvidenceForCvClaim(withoutContribution), false);
});

test("marks unsupported role families as not enough evidence", () => {
  const path = getCareerPath("cybersecurity-analyst");
  assert.ok(path);
  const assessment = assessRoleEvidence(path);
  assert.equal(assessment.status, "not_enough_evidence");
  assert.equal(assessment.candidateEvidence.length, 0);
});
