import assert from "node:assert/strict";
import test from "node:test";
import { CAREER_PATHS, getCareerPath, matchesCareerPath } from "./career-paths.ts";

test("includes all 77 Academy career paths with unique slugs", () => {
  assert.equal(CAREER_PATHS.length, 77);
  assert.equal(new Set(CAREER_PATHS.map((path) => path.slug)).size, 77);
});

test("resolves a career path by its stable slug", () => {
  assert.equal(getCareerPath("data-engineer")?.title, "Data Engineer");
  assert.equal(getCareerPath("unknown-path"), undefined);
});

test("matches a job title and description against the selected path", () => {
  const path = getCareerPath("data-engineer");
  assert.equal(matchesCareerPath(path, { title: "Senior Data Engineer" }), true);
  assert.equal(matchesCareerPath(path, { title: "Analytics Specialist", description: "Build data pipelines" }), false);
});

test("does not exclude jobs when no path is selected or for the broad starter path", () => {
  assert.equal(matchesCareerPath(undefined, { title: "Anything" }), true);
  assert.equal(matchesCareerPath(getCareerPath("start-in-tech"), { title: "Anything" }), true);
});

test("matches case-insensitively and ignores HTML tags in descriptions", () => {
  assert.equal(matchesCareerPath(getCareerPath("qa-engineer"), { title: "QA Engineer Lead" }), true);
  assert.equal(matchesCareerPath(getCareerPath("qa-engineer"), { description: "<p>We need a QA Engineer</p>" }), true);
});
