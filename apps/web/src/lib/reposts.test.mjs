import assert from "node:assert/strict";
import test from "node:test";
import { getPossibleRepostIds } from "./reposts.ts";

test("flags same company, title and location across distinct job URLs", () => {
  const ids = getPossibleRepostIds([
    { id: "one", company_name: "Acme", title: "Backend Engineer", location: "Berlin", canonical_url: "https://jobs.example/jobs/100" },
    { id: "two", company_name: " acme ", title: "Backend  Engineer", location: " berlin ", canonical_url: "https://jobs.example/jobs/200" },
  ]);
  assert.deepEqual([...ids].sort(), ["one", "two"]);
});

test("does not flag identical URLs that differ only by tracking parameters", () => {
  const ids = getPossibleRepostIds([
    { id: "one", company_name: "Acme", title: "Backend Engineer", location: "Berlin", canonical_url: "https://jobs.example/jobs/100?utm_source=mail" },
    { id: "two", company_name: "Acme", title: "Backend Engineer", location: "Berlin", canonical_url: "https://jobs.example/jobs/100?utm_campaign=spring" },
  ]);
  assert.deepEqual([...ids], []);
});

test("keeps different companies, titles and locations separate", () => {
  const ids = getPossibleRepostIds([
    { id: "one", company_name: "Acme", title: "Backend Engineer", location: "Berlin", canonical_url: "https://jobs.example/jobs/100" },
    { id: "two", company_name: "Other Co", title: "Backend Engineer", location: "Berlin", canonical_url: "https://jobs.example/jobs/200" },
    { id: "three", company_name: "Acme", title: "Platform Engineer", location: "Berlin", canonical_url: "https://jobs.example/jobs/300" },
    { id: "four", company_name: "Acme", title: "Backend Engineer", location: "Munich", canonical_url: "https://jobs.example/jobs/400" },
  ]);
  assert.deepEqual([...ids], []);
});

test("does not infer reposts when company, title, location or canonical URL is unknown", () => {
  const ids = getPossibleRepostIds([
    { id: "one", company_name: "Acme", title: "Backend Engineer", location: null, canonical_url: "https://jobs.example/jobs/100" },
    { id: "two", company_name: "Acme", title: "Backend Engineer", location: null, canonical_url: "https://jobs.example/jobs/200" },
    { id: "three", company_name: "Acme", title: "Backend Engineer", location: "Berlin", canonical_url: null },
  ]);
  assert.deepEqual([...ids], []);
});
