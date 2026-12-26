import test from "node:test";
import assert from "node:assert/strict";
import {
  PolicyError,
  assertRepositoryAllowed,
  parseAllowedRepositories,
  validateFilePath,
  validateRef,
} from "../src/policy.js";

test("empty allowlist authorizes no repositories", () => {
  const allowed = parseAllowedRepositories(undefined);
  assert.equal(allowed.size, 0);
  assert.throws(() => assertRepositoryAllowed("octo", "repo", allowed), PolicyError);
});

test("repository matching is case-insensitive and exact", () => {
  const allowed = parseAllowedRepositories("Octo/Docs");
  assert.doesNotThrow(() => assertRepositoryAllowed("octo", "docs", allowed));
  assert.throws(() => assertRepositoryAllowed("octo", "docs-extra", allowed), PolicyError);
});

test("invalid allowlist entries are rejected", () => {
  assert.throws(() => parseAllowedRepositories("owner/repo,not-a-repository"), PolicyError);
});

test("safe nested file paths are accepted", () => {
  assert.equal(validateFilePath("docs/README.md"), "docs/README.md");
});

test("absolute, traversal, and malformed paths are rejected", () => {
  for (const path of ["/etc/passwd", "../secret", "docs/../secret", "docs//file", "a\\b"]) {
    assert.throws(() => validateFilePath(path), PolicyError);
  }
});

test("refs reject option-like and malformed values", () => {
  assert.equal(validateRef("main"), "main");
  assert.throws(() => validateRef("-main"), PolicyError);
  assert.throws(() => validateRef("feature..branch"), PolicyError);
});
