import assert from "node:assert/strict";
import test from "node:test";
import { compareProfileSkillsToListing, getCareerSkillSuggestions, hasSkillEvidence } from "./career-development.ts";

test("matches an explicitly labelled skill with case and whitespace normalization", () => {
  assert.equal(hasSkillEvidence("  TypeScript ", [
    { fact_key: "skill", fact_value: "typescript" },
  ]), true);
});

test("does not treat unrelated profile facts as skill evidence", () => {
  assert.equal(hasSkillEvidence("Kubernetes", [
    { fact_key: "experience", fact_value: "Used Kubernetes at work" },
  ]), false);
});

test("supports explicit skill arrays and comma-separated values", () => {
  assert.equal(hasSkillEvidence("Go", [
    { fact_key: "skills", fact_value: ["Python", "Go"] },
  ]), true);
  assert.equal(hasSkillEvidence("Rust", [
    { fact_key: "skill", fact_value: "Python, Rust" },
  ]), true);
});

test("does not use substring matching", () => {
  assert.equal(hasSkillEvidence("Go", [
    { fact_key: "skill", fact_value: "Golang" },
  ]), false);
});

test("a goal absent from explicit skill facts remains a review prompt", () => {
  assert.equal(hasSkillEvidence("Kubernetes", [
    { fact_key: "skill", fact_value: "Docker" },
  ]), false);
});



test("listing comparison returns only exact mentions from explicitly labelled skill facts", () => {
  const result = compareProfileSkillsToListing([
    { fact_key: "skill", fact_value: "TypeScript, Go" },
    { fact_key: "technical_skill", fact_value: ["C++", "Node.js"] },
    { fact_key: "experience", fact_value: "Kubernetes" },
  ], "We use TypeScript, GoLang, C++, and Node.js in production.");
  assert.deepEqual(result.listedSkills, ["TypeScript", "Go", "C++", "Node.js"]);
  assert.deepEqual(result.mentionedSkills, ["TypeScript", "C++", "Node.js"]);
});

test("an unmentioned listed skill is not returned as a gap", () => {
  const result = compareProfileSkillsToListing([
    { fact_key: "skills", fact_value: ["Docker", "Kubernetes"] },
  ], "Docker is used for local development.");
  assert.deepEqual(result.mentionedSkills, ["Docker"]);
  assert.equal(result.mentionedSkills.includes("Kubernetes"), false);
});

test("listing comparison handles short skill names without substring false positives", () => {
  const result = compareProfileSkillsToListing([
    { fact_key: "skill", fact_value: "Go, R" },
  ], "The team uses Golang and React.");
  assert.deepEqual(result.mentionedSkills, []);
});


test("curated skill suggestions follow only explicitly selected, supported target roles", () => {
  const suggestions = getCareerSkillSuggestions([
    "Backend Engineer",
    "Platform Engineer",
    "backend engineer",
    "Unmapped Specialist",
  ]);
  assert.equal(suggestions.length, 2);
  assert.deepEqual(suggestions[0].areas.slice(0, 2), ["API design", "Database design"]);
  assert.ok(suggestions[1].areas.includes("Observability"));
});

test("curated skill suggestions do not invent guidance for unknown or absent roles", () => {
  assert.deepEqual(getCareerSkillSuggestions([]), []);
  assert.deepEqual(getCareerSkillSuggestions(["Unmapped Specialist"]), []);
});
