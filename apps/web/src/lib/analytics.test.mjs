import assert from "node:assert/strict";
import test from "node:test";

import {
  ALLOWED_EVENTS,
  sanitizeEvent,
  sanitizeHost,
  sanitizePath,
  sanitizeVisitorId,
} from "./analytics.ts";

test("sanitizeEvent accepts only allowlisted events", () => {
  for (const event of ALLOWED_EVENTS) {
    assert.equal(sanitizeEvent(event), event);
  }
  assert.equal(sanitizeEvent("PAGE_VIEW"), "page_view"); // case-insensitive
  assert.equal(sanitizeEvent("drop_table"), null);
  assert.equal(sanitizeEvent(""), null);
  assert.equal(sanitizeEvent(123), null);
  assert.equal(sanitizeEvent(null), null);
});

test("sanitizePath strips query and hash and requires a leading slash", () => {
  assert.equal(sanitizePath("/dashboard/discover"), "/dashboard/discover");
  assert.equal(sanitizePath("/dashboard?q=secret&token=abc"), "/dashboard");
  assert.equal(sanitizePath("/dashboard#section"), "/dashboard");
  assert.equal(sanitizePath("dashboard"), null); // no leading slash
  assert.equal(sanitizePath("https://evil.example/x"), null);
  assert.equal(sanitizePath(42), null);
  assert.equal(sanitizePath("/" + "a".repeat(400)).length, 255);
});

test("sanitizeVisitorId enforces an anonymous url-safe id format", () => {
  assert.equal(sanitizeVisitorId("abc123_DEF-456"), "abc123_DEF-456");
  assert.equal(sanitizeVisitorId("short"), null); // < 8 chars
  assert.equal(sanitizeVisitorId("has space 12345"), null);
  assert.equal(sanitizeVisitorId("x".repeat(65)), null); // > 64 chars
  assert.equal(sanitizeVisitorId(undefined), null);
});

test("sanitizeHost keeps a bare host and rejects full URLs", () => {
  assert.equal(sanitizeHost("www.linkedin.com"), "www.linkedin.com");
  assert.equal(sanitizeHost("Google.com"), "google.com");
  assert.equal(sanitizeHost("https://x.com/path"), null); // not a bare host
  assert.equal(sanitizeHost(""), null);
  assert.equal(sanitizeHost(null), null);
});
