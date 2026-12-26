import { createHash } from "node:crypto";
import {
  closeSync,
  constants,
  fchmodSync,
  fstatSync,
  fsyncSync,
  openSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { isAbsolute } from "node:path";
import type { AuditRecord } from "./audit.js";

const GENESIS_HASH = "0".repeat(64);

interface ChainedAuditEvent {
  schemaVersion: 1;
  previousHash: string;
  record: AuditRecord;
  recordHash: string;
}

export interface FileAuditWriter {
  write(record: AuditRecord): void;
  close(): void;
}

function calculateHash(previousHash: string, record: AuditRecord): string {
  return createHash("sha256")
    .update(JSON.stringify({ previousHash, record }), "utf8")
    .digest("hex");
}

function verifyExistingLog(contents: string): string {
  if (contents.length === 0) return GENESIS_HASH;
  if (!contents.endsWith("\n")) {
    throw new Error("Audit log has an incomplete final line; refusing to append.");
  }

  let expectedPreviousHash = GENESIS_HASH;
  const lines = contents.slice(0, -1).split("\n");

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];
    if (!line) {
      throw new Error(`Audit log contains an empty record at line ${index + 1}.`);
    }

    let parsed: ChainedAuditEvent;
    try {
      parsed = JSON.parse(line) as ChainedAuditEvent;
    } catch {
      throw new Error(`Audit log contains invalid JSON at line ${index + 1}.`);
    }

    if (
      parsed.schemaVersion !== 1 ||
      typeof parsed.previousHash !== "string" ||
      typeof parsed.recordHash !== "string" ||
      !/^[a-f0-9]{64}$/.test(parsed.recordHash) ||
      !parsed.record ||
      typeof parsed.record !== "object"
    ) {
      throw new Error(`Audit log record schema is invalid at line ${index + 1}.`);
    }

    if (parsed.previousHash !== expectedPreviousHash) {
      throw new Error(`Audit log hash-chain link is invalid at line ${index + 1}.`);
    }

    const calculated = calculateHash(parsed.previousHash, parsed.record);
    if (calculated !== parsed.recordHash) {
      throw new Error(`Audit log integrity verification failed at line ${index + 1}.`);
    }

    expectedPreviousHash = parsed.recordHash;
  }

  return expectedPreviousHash;
}

/**
 * Opens a single-process local JSONL audit file. Existing entries are verified
 * before appending. This detects edits/reordering/truncation unless an actor can
 * rewrite the entire file and recompute the chain; it is not a signed or
 * externally anchored audit ledger.
 */
export function createFileAuditWriter(filePath: string): FileAuditWriter {
  if (!isAbsolute(filePath)) {
    throw new Error("GATEWAY_AUDIT_LOG_PATH must be an absolute path.");
  }

  const noFollow = constants.O_NOFOLLOW ?? 0;
  const flags = constants.O_CREAT | constants.O_RDWR | constants.O_APPEND | noFollow;
  const fd = openSync(filePath, flags, 0o600);
  let closed = false;

  try {
    if (!fstatSync(fd).isFile()) {
      throw new Error("Configured audit log path must be a regular file.");
    }

    // Restrict the file even when it already existed with broader permissions.
    fchmodSync(fd, 0o600);
    const contents = readFileSync(fd, { encoding: "utf8" });
    let previousHash = verifyExistingLog(contents);

    return {
      write(record: AuditRecord): void {
        if (closed) throw new Error("Audit writer is closed.");
        const event: ChainedAuditEvent = {
          schemaVersion: 1,
          previousHash,
          record,
          recordHash: calculateHash(previousHash, record),
        };
        writeFileSync(fd, `${JSON.stringify(event)}\n`, { encoding: "utf8" });
        // Flush each completed event before acknowledging the MCP operation.
        fsyncSync(fd);
        previousHash = event.recordHash;
      },
      close(): void {
        if (closed) return;
        closeSync(fd);
        closed = true;
      },
    };
  } catch (error) {
    try {
      closeSync(fd);
    } catch {
      // Preserve the original initialization failure.
    }
    throw error;
  }
}
