# Gateway Security, Authorization, Audit, and Test Plan

## Implemented in the feature branch

- TypeScript MCP server using local stdio transport.
- Two read-only tools: repository metadata and bounded file contents.
- Exact repository allowlist; empty allowlist denies all access.
- Explicit participant registry with exact repository and operation scopes.
- Participant status and expiry enforcement; registry starts empty and denies all.
- File path and Git reference validation.
- 10-second upstream timeout, redirect rejection, and 256 KiB file limit.
- GitHub token supplied through process environment.
- Structured newline-delimited request audit events on stderr.
- Optional local JSONL audit file with owner-only permissions, SHA-256 hash chaining, streaming startup verification, an exclusive sidecar writer lock, and per-event fsync.
- Audit file is bounded to 256 MiB and individual records to 1 MiB; the writer fails closed at either limit.
- Tests cover policy, participant authorization, audit outcomes, chain continuity, tamper/truncation detection, writer exclusion, and the size bound.
- CI workflow runs typecheck, tests, and build.

## Participant identity limitations

The participant ID is selected through local operator configuration. It is not authenticated caller identity. This is suitable only for a local, single-operator stdio process boundary. All requests to one process share the same configured participant context. The server must not be exposed remotely or used for multi-tenant access.

Before remote operation, select and implement a reviewed authentication profile (for example, mTLS or OAuth 2.1/OIDC), bind the verified subject to the participant registry, and test expiry, revocation, key rotation, and replay resistance where applicable. Arbitrary caller headers and the environment label must never be treated as verified identity.

The registry is source-controlled policy data, not an independent approval workflow. Entries must be added only after the participant's authorized decision and evidence have been verified. The default registry is intentionally empty.

## Audit limitations and operating procedure

Stderr output is diagnostic and is not durable storage.

When `GATEWAY_AUDIT_LOG_PATH` is configured, the local audit writer:
- Requires an absolute file path.
- Opens a regular file and restricts it to mode 0600.
- Verifies the existing JSONL chain incrementally using a fixed-size read buffer and one bounded record in memory.
- Acquires an exclusive `.lock` sidecar before opening the log; a second writer fails closed.
- Hash-links records and fsyncs each completed event.
- Refuses malformed, modified, reordered, or truncated existing logs.
- Refuses startup or further writes once the 256 MiB log limit or 1 MiB record limit is reached.

A process crash may leave a stale `.lock` sidecar. Before removing it, an operator must verify that no gateway process is still writing that log. Never automatically steal a stale lock. Close the writer normally to release the lock. At the size limit, stop the gateway and perform a separately reviewed archival procedure before configuring a new log. Do not delete or silently reset the existing evidence.

The local hash chain is not a digital signature or external integrity anchor. An actor with sufficient access to rewrite the entire file can recompute the chain. The parent directory and host must be protected. This local file is not sufficient for formal audit acceptance; use protected centralized retention, independently anchored integrity, access controls, monitoring, backup, and recovery.

If a configured audit file cannot be verified or written, startup or the request fails closed. The optional file is not configured by default.

## Local verification

From `GITHUB-MCP-GATEWAY/server`:

```bash
npm install
npm run typecheck
npm test
npm run build
```

GitHub Actions runs these commands, but successful completion must be verified against the exact candidate commit.

## Required acceptance gates

- CI typecheck, tests, and build pass on the exact candidate commit.
- Independent security review completed and findings resolved.
- Authenticated caller identity implemented before any remote or multi-tenant operation.
- Durable, externally protected audit retention implemented before formal audit reliance.
- Each participant supplies an authorized, scoped approval record.
- Participant registry and repository allowlist are reconciled and reviewed.
- Fine-grained GitHub token is provisioned with minimum read-only permissions.
- Deployment and operational acceptance are separately approved.

No production credentials, participant approvals, participant connections, or deployment are configured by this stage.
