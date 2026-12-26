import { randomUUID } from "node:crypto";

export type AuditOutcome = "success" | "denied" | "error";

export interface AuditRecord {
  schemaVersion: 1;
  timestamp: string;
  requestId: string;
  participantId: string;
  operation: string;
  repository: string;
  resource?: string;
  outcome: AuditOutcome;
  durationMs: number;
  errorType?: string;
}

export interface AuditContext {
  participantId: string;
  operation: string;
  repository: string;
  resource?: string;
}

export async function withAudit<T>(
  context: AuditContext,
  action: () => Promise<T>,
  write: (record: AuditRecord) => void = (record) => {
    // stderr is deliberate: stdout is reserved for the MCP stdio protocol.
    process.stderr.write(`${JSON.stringify(record)}\\n`);
  },
): Promise<T> {
  const started = Date.now();
  const base = {
    schemaVersion: 1 as const,
    timestamp: new Date().toISOString(),
    requestId: randomUUID(),
    participantId: context.participantId,
    operation: context.operation,
    repository: context.repository,
    ...(context.resource ? { resource: context.resource } : {}),
  };

  try {
    const result = await action();
    write({ ...base, outcome: "success", durationMs: Math.max(0, Date.now() - started) });
    return result;
  } catch (error) {
    const errorType = error instanceof Error ? error.name : "UnknownError";
    const outcome: AuditOutcome = errorType === "PolicyError" ? "denied" : "error";
    write({
      ...base,
      outcome,
      durationMs: Math.max(0, Date.now() - started),
      errorType,
    });
    throw error;
  }
}
