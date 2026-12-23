import { test } from "node:test";
import assert from "node:assert/strict";
import { extractSkillsFromText, buildPortfolio } from "./cv-portfolio.ts";

test("extracts known skills that appear verbatim", () => {
  const text = "Experienced engineer with Python, TypeScript and React. Built services on AWS and Kubernetes.";
  const skills = extractSkillsFromText(text);
  for (const expected of ["Python", "TypeScript", "React", "AWS", "Kubernetes"]) {
    assert.ok(skills.includes(expected), `expected ${expected}`);
  }
});

test("preserves document order of first appearance", () => {
  const text = "Kubernetes first, then Python, then React.";
  const skills = extractSkillsFromText(text);
  assert.deepEqual(
    skills.filter((s) => ["Kubernetes", "Python", "React"].includes(s)),
    ["Kubernetes", "Python", "React"],
  );
});

test("matches punctuated names exactly (C++, C#, Node.js)", () => {
  const skills = extractSkillsFromText("Strong in C++, C# and Node.js backends.");
  assert.ok(skills.includes("C++"));
  assert.ok(skills.includes("C#"));
  assert.ok(skills.includes("Node.js"));
});

test("does not match a skill embedded inside another word", () => {
  // "Rust" must not match inside "trust"; "Go" must not match inside "Google" alone.
  const skills = extractSkillsFromText("We trust our process and value good rapport.");
  assert.ok(!skills.includes("Rust"));
  assert.ok(!skills.includes("Go"));
});

test("is case-insensitive but returns canonical casing", () => {
  const skills = extractSkillsFromText("worked with python and POSTGRESQL daily");
  assert.ok(skills.includes("Python"));
  assert.ok(skills.includes("PostgreSQL"));
});

test("de-duplicates repeated mentions", () => {
  const skills = extractSkillsFromText("React, React, and more React.");
  assert.equal(skills.filter((s) => s === "React").length, 1);
});

test("respects the limit", () => {
  const text = "Python Java Go Rust Kotlin Swift Ruby PHP Scala Elixir";
  assert.equal(extractSkillsFromText(text, 3).length, 3);
});

test("returns empty for empty or non-string input", () => {
  assert.deepEqual(extractSkillsFromText(""), []);
  // @ts-expect-error intentional bad input
  assert.deepEqual(extractSkillsFromText(null), []);
});

test("buildPortfolio wraps the skills", () => {
  const portfolio = buildPortfolio("Python and React developer");
  assert.ok(Array.isArray(portfolio.skills));
  assert.ok(portfolio.skills.includes("Python"));
});

import { detectRolesFromText, detectSeniorityFromText } from "./cv-portfolio.ts";

test("detects role families named in the CV", () => {
  const roles = detectRolesFromText("Senior Backend Engineer with DevOps experience. Also did some frontend development.");
  assert.ok(roles.includes("Backend Engineer"));
  assert.ok(roles.includes("DevOps / SRE"));
});

test("detects software engineer generically", () => {
  assert.ok(detectRolesFromText("Experienced Software Engineer").includes("Software Engineer"));
});

test("role detection returns empty when no role named", () => {
  assert.deepEqual(detectRolesFromText("I enjoy building things and solving problems."), []);
});

test("detects seniority labels", () => {
  assert.ok(detectSeniorityFromText("Senior Software Engineer").includes("Senior"));
  assert.ok(detectSeniorityFromText("Looking for a graduate / junior role").includes("Junior"));
});

test("seniority detection respects limit and order", () => {
  const s = detectSeniorityFromText("Tech Lead and Senior Engineer", 1);
  assert.equal(s.length, 1);
});
