import assert from "node:assert/strict";
import test from "node:test";

import { getAdminEmails, isAdminEmail } from "./allowlist.ts";

test("empty/unset allowlist means nobody is admin (fail closed)", () => {
  assert.equal(isAdminEmail("a@b.com", undefined), false);
  assert.equal(isAdminEmail("a@b.com", ""), false);
  assert.equal(isAdminEmail("a@b.com", "   "), false);
  assert.deepEqual(getAdminEmails(""), []);
});

test("no email is never admin", () => {
  assert.equal(isAdminEmail(null, "a@b.com"), false);
  assert.equal(isAdminEmail(undefined, "a@b.com"), false);
  assert.equal(isAdminEmail("", "a@b.com"), false);
});

test("matching is case-insensitive and trims", () => {
  assert.equal(isAdminEmail("Owner@Example.com", "owner@example.com"), true);
  assert.equal(isAdminEmail("  owner@example.com  ", "owner@example.com"), true);
  assert.equal(isAdminEmail("owner@example.com", "  OWNER@EXAMPLE.COM  "), true);
});

test("parses multiple entries and ignores blanks", () => {
  const raw = "a@x.com, b@y.com ,, c@z.com";
  assert.deepEqual(getAdminEmails(raw), ["a@x.com", "b@y.com", "c@z.com"]);
  assert.equal(isAdminEmail("b@y.com", raw), true);
  assert.equal(isAdminEmail("d@w.com", raw), false);
});

test("non-listed email is denied", () => {
  assert.equal(isAdminEmail("intruder@evil.com", "owner@example.com"), false);
});
