import test from "node:test";
import assert from "node:assert/strict";
import { assertParticipantAuthorized, type ParticipantAuthorization } from "../src/participants.js";
import { PolicyError } from "../src/policy.js";

const approved: ParticipantAuthorization = {
  participantId: "system-alpha",
  status: "approved",
  repositories: ["owner/repo"],
  operations: ["github_get_repository"],
  approvalRecord: "APPROVAL-001",
  expiresAt: "2099-01-01T00:00:00.000Z",
};

test("empty registry denies all participants", () => {
  assert.throws(() => assertParticipantAuthorized("system-alpha", "owner/repo", "github_get_repository", []), PolicyError);
});

test("approved participant is restricted to recorded repository and operation", () => {
  assert.doesNotThrow(() => assertParticipantAuthorized("system-alpha", "OWNER/REPO", "github_get_repository", [approved]));
  assert.throws(() => assertParticipantAuthorized("system-alpha", "owner/other", "github_get_repository", [approved]), PolicyError);
  assert.throws(() => assertParticipantAuthorized("system-alpha", "owner/repo", "github_get_file_contents", [approved]), PolicyError);
});

test("suspended, revoked, expired, and unrecorded approvals are denied", () => {
  for (const entry of [
    { ...approved, status: "suspended" as const },
    { ...approved, status: "revoked" as const },
    { ...approved, expiresAt: "2000-01-01T00:00:00.000Z" },
    { ...approved, approvalRecord: "" },
  ]) {
    assert.throws(() => assertParticipantAuthorized("system-alpha", "owner/repo", "github_get_repository", [entry]), PolicyError);
  }
});
