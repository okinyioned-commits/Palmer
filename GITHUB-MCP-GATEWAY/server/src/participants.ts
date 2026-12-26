import { PolicyError } from "./policy.js";

export type GatewayOperation = "github_get_repository" | "github_get_file_contents";

export interface ParticipantAuthorization {
  participantId: string;
  status: "approved" | "suspended" | "revoked";
  repositories: string[];
  operations: GatewayOperation[];
  approvalRecord: string;
  expiresAt: string;
}

// Deliberately empty. Add a participant only after its own authorized approval
// is recorded and independently verified. Never infer approval from an env var.
export const PARTICIPANT_REGISTRY: readonly ParticipantAuthorization[] = [];

export function assertParticipantAuthorized(
  participantId: string,
  repository: string,
  operation: GatewayOperation,
  registry: readonly ParticipantAuthorization[] = PARTICIPANT_REGISTRY,
  now = new Date(),
): void {
  const entry = registry.find((candidate) => candidate.participantId === participantId);
  if (!entry || entry.status !== "approved") {
    throw new PolicyError("Participant is not approved for gateway access.");
  }
  if (!entry.approvalRecord.trim()) {
    throw new PolicyError("Participant approval record is missing.");
  }
  const expiry = Date.parse(entry.expiresAt);
  if (!Number.isFinite(expiry) || expiry <= now.getTime()) {
    throw new PolicyError("Participant authorization is expired or invalid.");
  }
  if (!entry.repositories.map((value) => value.toLowerCase()).includes(repository.toLowerCase())) {
    throw new PolicyError("Participant is not authorized for this repository.");
  }
  if (!entry.operations.includes(operation)) {
    throw new PolicyError("Participant is not authorized for this operation.");
  }
}
