import assert from "node:assert/strict";
import test from "node:test";
import { extractVacancyEmailContacts } from "./vacancy-contacts.ts";

test("extracts literal email addresses with the pasted line as provenance", () => {
  const result = extractVacancyEmailContacts(
    "Apply by sending your CV to Hiring.Team@example.com.\nQuestions: hr@example.org"
  );
  assert.deepEqual(result, [
    {
      email: "Hiring.Team@example.com",
      sourceExcerpt: "Apply by sending your CV to Hiring.Team@example.com.",
    },
    { email: "hr@example.org", sourceExcerpt: "Questions: hr@example.org" },
  ]);
});

test("deduplicates addresses case-insensitively and preserves first occurrence", () => {
  const result = extractVacancyEmailContacts(
    "HR@example.com\nContact hr@EXAMPLE.com for details"
  );
  assert.equal(result.length, 1);
  assert.equal(result[0].email, "HR@example.com");
});

test("does not convert obfuscated addresses into email contacts", () => {
  const result = extractVacancyEmailContacts(
    "Send your CV to name at company dot com or use the contact form."
  );
  assert.deepEqual(result, []);
});

test("ignores malformed addresses and handles empty input", () => {
  assert.deepEqual(extractVacancyEmailContacts("not-an-email @example.com a@b"), []);
  assert.deepEqual(extractVacancyEmailContacts(""), []);
});
