import test from "node:test";
import assert from "node:assert/strict";
import { withAudit, type AuditRecord } from "../src/audit.js";

test("successful requests emit structured provenance without response content", async () => {
  const records: AuditRecord[] = [];
  const result = await withAudit(
    { participantId: "test-participant", operation: "github_get_repository", repository: "octo/docs" },
    async () => ({ privateContent: "must-not-be-logged" }),
    (record) => records.push(record),
  );

  assert.deepEqual(result, { privateContent: "must-not-be-logged" });
  assert.equal(records.length, 1);
  assert.equal(records[0]?.outcome, "success");
  assert.equal(records[0]?.participantId, "test-participant");
  assert.match(records[0]?.requestId ?? "", /^[0-9a-f-]{36}$/);
  assert.equal(JSON.stringify(records[0]).includes("must-not-be-logged"), false);
});

test("policy denials are recorded and the original error is rethrown", async () => {
  const records: AuditRecord[] = [];
  await assert.rejects(
    withAudit(
      { participantId: "unapproved", operation: "github_get_file_contents", repository: "octo/private", resource: "docs/a.md" },
      async () => { const error = new Error("blocked"); error.name = "PolicyError"; throw error; },
      (record) => records.push(record),
    ),
    { name: "PolicyError" },
  );
  assert.equal(records[0]?.outcome, "denied");
  assert.equal(records[0]?.errorType, "PolicyError");
  assert.equal(records[0]?.resource, "docs/a.md");
});

test("unexpected failures are recorded without logging error messages", async () => {
  const records: AuditRecord[] = [];
  await assert.rejects(
    withAudit(
      { participantId: "test", operation: "github_get_repository", repository: "octo/docs" },
      async () => { throw new Error("token=secret-value"); },
      (record) => records.push(record),
    ),
  );
  assert.equal(records[0]?.outcome, "error");
  assert.equal(JSON.stringify(records[0]).includes("secret-value"), false);
});
