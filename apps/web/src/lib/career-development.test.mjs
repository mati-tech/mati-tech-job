import assert from "node:assert/strict";
import test from "node:test";
import { hasSkillEvidence } from "./career-development.ts";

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
