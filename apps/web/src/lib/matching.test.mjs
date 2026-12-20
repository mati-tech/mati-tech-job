import assert from "node:assert/strict";
import test from "node:test";
import { scoreJobMatch } from "./matching.ts";
import { getCareerSkillSuggestions } from "./career-guidance.ts";

test("returns unknown and no score when preferences or job facts are missing", () => {
  const result = scoreJobMatch({}, {});
  assert.equal(result.score, null);
  assert.ok(result.components.every((item) => item.status === "unknown"));
});

test("scores matching role and work mode while excluding unknown location", () => {
  const result = scoreJobMatch(
    { target_roles: ["Software Engineer"], work_modes: ["remote"], preferred_countries: ["United Kingdom"] },
    { title: "Senior Software Engineer", workplace_type: "remote", location: null },
  );
  assert.equal(result.score, 100);
  assert.equal(result.components.find((item) => item.key === "country")?.status, "unknown");
});

test("does not label an ambiguous city-only location as a country mismatch", () => {
  const result = scoreJobMatch(
    { preferred_countries: ["United Kingdom"] },
    { title: "Software Engineer", location: "London" },
  );
  assert.equal(result.components.find((item) => item.key === "country")?.status, "unknown");
  assert.match(
    result.components.find((item) => item.key === "country")?.reason ?? "",
    /does not identify a preferred country clearly enough/,
  );
});

test("a location containing the preferred country is a match", () => {
  const result = scoreJobMatch(
    { preferred_countries: ["United Kingdom"] },
    { title: "Software Engineer", location: "London, United Kingdom" },
  );
  assert.equal(result.components.find((item) => item.key === "country")?.status, "match");
});

test("a known mismatch lowers the score and exposes its reason", () => {
  const result = scoreJobMatch(
    { target_roles: ["Backend Engineer"], work_modes: ["remote"] },
    { title: "Frontend Engineer", workplace_type: "onsite" },
  );
  assert.equal(result.score, 0);
  assert.equal(result.components.find((item) => item.key === "role")?.status, "mismatch");
  assert.match(result.components.find((item) => item.key === "role")?.reason ?? "", /does not contain/);
});

test("does not guess seniority when the title has no explicit preference term", () => {
  const result = scoreJobMatch(
    { seniority_levels: ["senior"] },
    { title: "Software Engineer" },
  );
  assert.equal(result.score, null);
  assert.equal(result.components.find((item) => item.key === "seniority")?.status, "unknown");
});


test("career guidance only returns curated skill areas for user-selected target roles", () => {
  const suggestions = getCareerSkillSuggestions(["Backend Engineer", "Platform Engineer", "backend engineer", "Unmapped Specialist"]);
  assert.equal(suggestions.length, 2);
  assert.deepEqual(suggestions[0].areas.slice(0, 2), ["API design", "Database design"]);
  assert.ok(suggestions[1].areas.includes("Observability"));
});

test("career guidance does not invent a roadmap when no supported target role is selected", () => {
  assert.deepEqual(getCareerSkillSuggestions([]), []);
  assert.deepEqual(getCareerSkillSuggestions(["Unmapped Specialist"]), []);
});
