import { createHash } from "node:crypto";
import {
  closeSync, constants, fchmodSync, fstatSync, fsyncSync, openSync,
  readSync, unlinkSync, writeFileSync,
} from "node:fs";
import { isAbsolute } from "node:path";
import { StringDecoder } from "node:string_decoder";
import type { AuditRecord } from "./audit.js";

const GENESIS_HASH = "0".repeat(64);
const READ_CHUNK_BYTES = 64 * 1024;
const MAX_RECORD_BYTES = 1024 * 1024;
const MAX_LOG_BYTES = 256 * 1024 * 1024;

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

function verifyLine(line: string, lineNumber: number, expectedPreviousHash: string): string {
  if (!line) throw new Error(`Audit log contains an empty record at line ${lineNumber}.`);
  let parsed: ChainedAuditEvent;
  try {
    parsed = JSON.parse(line) as ChainedAuditEvent;
  } catch {
    throw new Error(`Audit log contains invalid JSON at line ${lineNumber}.`);
  }
  if (
    parsed.schemaVersion !== 1 ||
    typeof parsed.previousHash !== "string" ||
    typeof parsed.recordHash !== "string" ||
    !/^[a-f0-9]{64}$/.test(parsed.recordHash) ||
    !parsed.record ||
    typeof parsed.record !== "object"
  ) {
    throw new Error(`Audit log record schema is invalid at line ${lineNumber}.`);
  }
  if (parsed.previousHash !== expectedPreviousHash) {
    throw new Error(`Audit log hash-chain link is invalid at line ${lineNumber}.`);
  }
  const calculated = calculateHash(parsed.previousHash, parsed.record);
  if (calculated !== parsed.recordHash) {
    throw new Error(`Audit log integrity verification failed at line ${lineNumber}.`);
  }
  return parsed.recordHash;
}

/** Stream-verifies JSONL with a fixed read buffer and one bounded record in memory. */
function verifyExistingLog(fd: number, size: number): string {
  if (size > MAX_LOG_BYTES) {
    throw new Error(`Audit log exceeds the ${MAX_LOG_BYTES}-byte safety limit; archive and review it before starting a new log.`);
  }
  let previousHash = GENESIS_HASH;
  let lineNumber = 0;
  let pending = "";
  let pendingBytes = 0;
  let sawFinalNewline = size === 0;
  const buffer = Buffer.allocUnsafe(READ_CHUNK_BYTES);
  const decoder = new StringDecoder("utf8");
  let offset = 0;

  while (offset < size) {
    const bytesRead = readSync(fd, buffer, 0, Math.min(buffer.length, size - offset), offset);
    if (bytesRead === 0) throw new Error("Audit log changed or ended during verification.");
    offset += bytesRead;
    const chunk = decoder.write(buffer.subarray(0, bytesRead));
    let start = 0;
    for (let index = 0; index < chunk.length; index += 1) {
      if (chunk.charCodeAt(index) !== 10) continue;
      const segment = chunk.slice(start, index);
      pending += segment;
      pendingBytes += Buffer.byteLength(segment, "utf8");
      if (pendingBytes > MAX_RECORD_BYTES) throw new Error(`Audit record exceeds ${MAX_RECORD_BYTES} bytes at line ${lineNumber + 1}.`);
      lineNumber += 1;
      previousHash = verifyLine(pending, lineNumber, previousHash);
      pending = "";
      pendingBytes = 0;
      start = index + 1;
      sawFinalNewline = offset === size && index === chunk.length - 1;
    }
    const tail = chunk.slice(start);
    pending += tail;
    pendingBytes += Buffer.byteLength(tail, "utf8");
    if (pendingBytes > MAX_RECORD_BYTES) throw new Error(`Audit record exceeds ${MAX_RECORD_BYTES} bytes at line ${lineNumber + 1}.`);
  }

  const finalText = decoder.end();
  pending += finalText;
  pendingBytes += Buffer.byteLength(finalText, "utf8");
  if (pendingBytes > 0 || (size > 0 && !sawFinalNewline)) {
    throw new Error("Audit log has an incomplete final line; refusing to append.");
  }
  return previousHash;
}

/**
 * Opens a local JSONL audit file with an exclusive sidecar lock. A crash may
 * leave a stale .lock file; operators must verify no writer is alive before
 * removing it. The hash chain is not signed or externally anchored.
 */
export function createFileAuditWriter(filePath: string): FileAuditWriter {
  if (!isAbsolute(filePath)) throw new Error("GATEWAY_AUDIT_LOG_PATH must be an absolute path.");

  const lockPath = `${filePath}.lock`;
  const noFollow = constants.O_NOFOLLOW ?? 0;
  let lockFd: number | undefined;
  let fd: number | undefined;
  let lockCreated = false;
  let closed = false;
  try {
    lockFd = openSync(lockPath, constants.O_CREAT | constants.O_EXCL | constants.O_WRONLY | noFollow, 0o600);
    lockCreated = true;
    writeFileSync(lockFd, `pid=${process.pid}\n`, { encoding: "utf8" });
    fsyncSync(lockFd);

    fd = openSync(filePath, constants.O_CREAT | constants.O_RDWR | constants.O_APPEND | noFollow, 0o600);
    if (!fstatSync(fd).isFile()) throw new Error("Configured audit log path must be a regular file.");
    fchmodSync(fd, 0o600);
    let previousHash = verifyExistingLog(fd, fstatSync(fd).size);

    const release = (): void => {
      if (closed) return;
      if (fd !== undefined) closeSync(fd);
      if (lockFd !== undefined) closeSync(lockFd);
      if (lockCreated) unlinkSync(lockPath);
      closed = true;
    };

    return {
      write(record: AuditRecord): void {
        if (closed || fd === undefined) throw new Error("Audit writer is closed.");
        const serialized = JSON.stringify({
          schemaVersion: 1,
          previousHash,
          record,
          recordHash: calculateHash(previousHash, record),
        } satisfies ChainedAuditEvent) + "\n";
        const eventBytes = Buffer.byteLength(serialized, "utf8");
        const currentSize = fstatSync(fd).size;
        if (eventBytes > MAX_RECORD_BYTES) throw new Error(`Audit event exceeds ${MAX_RECORD_BYTES} bytes.`);
        if (currentSize + eventBytes > MAX_LOG_BYTES) {
          throw new Error(`Audit log would exceed the ${MAX_LOG_BYTES}-byte safety limit; refusing unaudited continuation.`);
        }
        writeFileSync(fd, serialized, { encoding: "utf8" });
        fsyncSync(fd);
        previousHash = calculateHash(previousHash, record);
      },
      close(): void {
        release();
      },
    };
  } catch (error) {
    try { if (fd !== undefined) closeSync(fd); } catch { /* preserve original error */ }
    try { if (lockFd !== undefined) closeSync(lockFd); } catch { /* preserve original error */ }
    if (lockCreated) {
      try { unlinkSync(lockPath); } catch { /* preserve original error */ }
    }
    throw error;
  }
}
