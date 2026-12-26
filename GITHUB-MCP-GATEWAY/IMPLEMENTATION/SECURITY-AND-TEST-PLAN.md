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
- Optional local JSONL audit file with owner-only permissions, startup chain
  verification, SHA-256 hash chaining, and per-event fsync.
- Audit records exclude response bodies, token values, and raw exception
  messages.
- Tests for allowlist, input validation, audit outcomes, participant
  authorization, audit chain continuity, changed-record detection, and
  truncated-log rejection.
- CI workflow includes typecheck, test, and build commands.

## Participant identity limitations

The participant ID is selected through local operator configuration. It is not
authenticated caller identity. This is suitable only for a local, single-
operator stdio process boundary. All requests to one process share the same
configured participant context. The server must not be exposed remotely or
used for multi-tenant access.

Before remote operation, select and implement a reviewed authentication
profile (for example, mTLS or OAuth 2.1/OIDC), bind the verified subject to
the participant registry, and test expiry, revocation, key rotation, and
replay resistance where applicable. Arbitrary caller headers and the
environment label must never be treated as verified identity.

The registry is source-controlled policy data, not an independent approval
workflow. Entries must be added only after the participant's authorized
decision and evidence have been verified. The default registry is
intentionally empty.

## Audit limitations

Stderr output is diagnostic and is not durable storage.

When `GATEWAY_AUDIT_LOG_PATH` is configured, the local audit writer:
- Requires an absolute file path.
- Opens a regular file and restricts it to mode 0600.
- Verifies every existing JSONL record before accepting new writes.
- Links records with SHA-256 hashes and fsyncs each completed event.
- Refuses malformed, modified, reordered, or truncated existing logs.

The local hash chain is not a digital signature or external integrity anchor.
An actor with sufficient access to rewrite the entire file can recompute the
chain. The parent directory and host must be protected. Only one gateway
process may write a given audit file. This local file is not sufficient for
formal audit acceptance; use protected centralized retention, independently
anchored integrity, access controls, monitoring, backup, and recovery.

If a configured audit file cannot be verified or written, startup or the
request fails closed. The optional file is not configured by default.

## Local verification

From `GITHUB-MCP-GATEWAY/server`:

```bash
npm install
npm run typecheck
npm test
npm run build
```

GitHub Actions runs these commands, but successful completion must be
verified against the exact candidate commit.

## Required acceptance gates

- CI typecheck, tests, and build pass on the exact candidate commit.
- Independent security review completed and findings resolved.
- Authenticated caller identity implemented before remote/multi-tenant use.
- Durable, externally protected audit retention implemented before formal
  audit reliance.
- Each participant supplies an authorized, scoped approval record.
- Participant registry and repository allowlist are reconciled and reviewed.
- Fine-grained GitHub token is provisioned with minimum read-only permissions.
- Deployment and operational acceptance are separately approved.

No production credentials, participant approvals, participant connections,
or deployment are configured by this stage.
