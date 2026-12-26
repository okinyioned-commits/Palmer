import test from "node:test";
import assert from "node:assert/strict";
import {
  closeSync,
  ftruncateSync,
  existsSync,
  mkdtempSync,
  openSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { createFileAuditWriter } from "../src/audit-store.js";
import type { AuditRecord } from "../src/audit.js";

function sampleRecord(requestId: string): AuditRecord {
  return {
    schemaVersion: 1,
    timestamp: "2026-12-26T00:00:00.000Z",
    requestId,
    participantId: "local-test",
    operation: "github_get_repository",
    repository: "example/docs",
    outcome: "success",
    durationMs: 4,
  };
}

test("file audit appends a verifiable hash chain across restarts", () => {
  const directory = mkdtempSync(join(tmpdir(), "github-mcp-audit-"));
  const filePath = join(directory, "events.jsonl");
  try {
    const first = createFileAuditWriter(filePath);
    first.write(sampleRecord("request-1"));
    first.close();
    const second = createFileAuditWriter(filePath);
    second.write(sampleRecord("request-2"));
    second.close();
    const events = readFileSync(filePath, "utf8").trimEnd().split("\n")
      .map((line) => JSON.parse(line) as { previousHash: string; recordHash: string });
    assert.equal(events.length, 2);
    assert.equal(events[0]?.previousHash, "0".repeat(64));
    assert.equal(events[1]?.previousHash, events[0]?.recordHash);
    assert.match(events[1]?.recordHash ?? "", /^[a-f0-9]{64}$/);
    assert.equal(existsSync(`${filePath}.lock`), false);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("file audit refuses a modified record", () => {
  const directory = mkdtempSync(join(tmpdir(), "github-mcp-audit-"));
  const filePath = join(directory, "events.jsonl");
  try {
    const writer = createFileAuditWriter(filePath);
    writer.write(sampleRecord("request-1"));
    writer.close();
    const event = JSON.parse(readFileSync(filePath, "utf8")) as { record: AuditRecord; [key: string]: unknown };
    event.record.outcome = "error";
    writeFileSync(filePath, `${JSON.stringify(event)}\n`, { mode: 0o600 });
    assert.throws(() => createFileAuditWriter(filePath), /integrity verification failed/);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("file audit refuses a truncated final record and relative paths", () => {
  const directory = mkdtempSync(join(tmpdir(), "github-mcp-audit-"));
  const filePath = join(directory, "events.jsonl");
  try {
    assert.throws(() => createFileAuditWriter("relative/events.jsonl"), /absolute path/);
    const writer = createFileAuditWriter(filePath);
    writer.write(sampleRecord("request-1"));
    writer.close();
    const contents = readFileSync(filePath, "utf8");
    writeFileSync(filePath, contents.slice(0, -1), { mode: 0o600 });
    assert.throws(() => createFileAuditWriter(filePath), /incomplete final line/);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("exclusive lock prevents two writers from opening the same audit log", () => {
  const directory = mkdtempSync(join(tmpdir(), "github-mcp-audit-"));
  const filePath = join(directory, "events.jsonl");
  try {
    const first = createFileAuditWriter(filePath);
    assert.throws(() => createFileAuditWriter(filePath), /EEXIST/);
    first.close();
    const next = createFileAuditWriter(filePath);
    next.close();
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("startup refuses a log above the bounded size limit", () => {
  const directory = mkdtempSync(join(tmpdir(), "github-mcp-audit-"));
  const filePath = join(directory, "events.jsonl");
  try {
    const fd = openSync(filePath, "w");
    ftruncateSync(fd, 256 * 1024 * 1024 + 1);
    closeSync(fd);
    assert.throws(() => createFileAuditWriter(filePath), /safety limit/);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("stream verification preserves UTF-8 characters split across read chunks", () => {
  const directory = mkdtempSync(join(tmpdir(), "github-mcp-audit-"));
  const filePath = join(directory, "events.jsonl");
  try {
    const base = sampleRecord("utf8-boundary");
    const prefix = JSON.stringify({
      schemaVersion: 1,
      previousHash: "0".repeat(64),
      record: { ...base, resource: "" },
      recordHash: "0".repeat(64),
    }).split('""')[0] ?? "";
    const paddingLength = 65_534 - Buffer.byteLength(prefix, "utf8");
    assert.ok(paddingLength > 0);
    const record: AuditRecord = {
      ...base,
      resource: `${"a".repeat(paddingLength)}🌍`,
    };
    const writer = createFileAuditWriter(filePath);
    writer.write(record);
    writer.close();

    const verifier = createFileAuditWriter(filePath);
    verifier.write(sampleRecord("after-utf8-boundary"));
    verifier.close();
    assert.equal(readFileSync(filePath, "utf8").split("\n").length, 3);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});
