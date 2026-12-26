import assert from "node:assert/strict";
import test from "node:test";
import { scoreJobMatch } from "./matching.ts";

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


test("matches complete role phrases without substring collisions", () => {
  const javaScript = scoreJobMatch(
    { target_roles: ["Java"] },
    { title: "JavaScript Developer" },
  );
  assert.equal(javaScript.components.find((item) => item.key === "role")?.status, "mismatch");

  const java = scoreJobMatch(
    { target_roles: ["Java"] },
    { title: "Senior Java Engineer" },
  );
  assert.equal(java.components.find((item) => item.key === "role")?.status, "match");
});

test("preserves punctuation in technical role terms", () => {
  const cpp = scoreJobMatch(
    { target_roles: ["C++ Developer"] },
    { title: "Senior C++ Developer" },
  );
  assert.equal(cpp.components.find((item) => item.key === "role")?.status, "match");

  const csharp = scoreJobMatch(
    { target_roles: ["C++ Developer"] },
    { title: "Senior C# Developer" },
  );
  assert.equal(csharp.components.find((item) => item.key === "role")?.status, "mismatch");
});

test("treats developer / engineer / programmer as the same role function", () => {
  const roleStatus = (target, title) =>
    scoreJobMatch({ target_roles: [target] }, { title }).components.find(
      (item) => item.key === "role",
    )?.status;

  assert.equal(roleStatus("Backend Developer", "Backend Engineer"), "match");
  assert.equal(roleStatus("Backend Engineer", "Backend Developer"), "match");
  assert.equal(roleStatus("Software Programmer", "Software Engineer"), "match");
  // Different families must still not match.
  assert.equal(roleStatus("Backend Engineer", "Frontend Engineer"), "mismatch");
});

test("normalises front-end / back-end / full-stack spelling variants", () => {
  const roleStatus = (target, title) =>
    scoreJobMatch({ target_roles: [target] }, { title }).components.find(
      (item) => item.key === "role",
    )?.status;

  assert.equal(roleStatus("Front End Developer", "Frontend Engineer"), "match");
  assert.equal(roleStatus("Frontend Developer", "Front-end Engineer"), "match");
  assert.equal(roleStatus("Full Stack Developer", "Fullstack Engineer"), "match");
});

test("recognises seniority synonyms (jr / graduate / entry-level → junior, etc.)", () => {
  const seniorityStatus = (level, title) =>
    scoreJobMatch({ seniority_levels: [level] }, { title }).components.find(
      (item) => item.key === "seniority",
    )?.status;

  assert.equal(seniorityStatus("junior", "Jr. Backend Engineer"), "match");
  assert.equal(seniorityStatus("junior", "Graduate Software Engineer"), "match");
  assert.equal(seniorityStatus("junior", "Entry-level Developer"), "match");
  assert.equal(seniorityStatus("mid", "Intermediate Software Engineer"), "match");
  assert.equal(seniorityStatus("senior", "Sr Software Engineer"), "match");
  // A title with no seniority cue stays unknown, never a guess.
  assert.equal(seniorityStatus("senior", "Software Engineer"), "unknown");
});
