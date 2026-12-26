# GitHub MCP Gateway

This is the controlled shared-infrastructure workstream hosted inside
`okinyioned-commits/Palmer`.

## Purpose and authority boundaries

The gateway provides a controlled integration point without transferring
repository ownership, identity, governance, or decision-making authority.
Each participant retains its own constitution, maintainers, records, and
acceptance decisions. The gateway is infrastructure, not a superior authority.

## Current operating boundary

- Runtime deployment: disabled.
- Transport: local MCP stdio only; no remote or multi-tenant endpoint.
- Access mode: read-only and deny-by-default.
- Available tools: `github_get_repository` and `github_get_file_contents`.
- Write, branch, pull-request, workflow, and settings operations: not implemented.
- Participant registry: empty; all participants are denied.
- Exact repository allowlist: empty by default; all repositories are denied.
- Production credentials: not configured.
- No participant repository is connected or approved.

## Authorization layers

Every tool request must pass both:
1. Participant registry authorization for an approved, unexpired participant,
   exact repository, and exact operation.
2. The exact repository allowlist enforced by the GitHub API client.

The registry is defined in `server/src/participants.ts` and intentionally
starts empty. An approval entry must include a participant ID, approved
status, explicit repository and operation scopes, an approval-record
reference, and an expiry. Suspended, revoked, expired, incomplete, or
unlisted participants are denied.

`GATEWAY_PARTICIPANT_ID` selects a locally configured registry entry. It is
an operator-supplied label, not authenticated caller identity. One local stdio
process shares that configured identity across its requests. Do not expose
this server remotely or use it as a multi-tenant identity mechanism.
See `IMPLEMENTATION/PARTICIPANT-IDENTITY-AND-DEPLOYMENT.md`.

## Audit and provenance

Each handled request emits a newline-delimited structured event to stderr.
Events include schema version, timestamp, request ID, configured participant
label, operation, repository/resource, outcome, duration, and error type.
Response bodies, tokens, and raw exception messages are excluded.

An optional local audit file can be enabled with
`GATEWAY_AUDIT_LOG_PATH`, which must be an absolute path. The writer sets
file permissions to owner read/write (0600), verifies existing events on
startup, records a SHA-256 hash chain, and flushes each event before returning.
It refuses to append to malformed, modified, or truncated logs. Use one
gateway process per audit file.

This local hash chain is tamper-evident against many accidental changes,
reordering, and truncation, but it is not a signed or externally anchored
ledger. An actor able to rewrite the entire file can recompute the chain.
The parent directory and host must be protected. Formal audit acceptance still
requires protected centralized retention, independently anchored integrity,
access control, monitoring, backup, and recovery procedures.

If configured file-audit persistence fails, the tool request fails closed
rather than returning an unrecorded result. Without the file setting, stderr
is diagnostic output only and is not durable audit storage.

## Security controls

- Exact repository allowlist; empty means deny all.
- Participant/repository/operation scope checks; empty registry means deny all.
- File path and Git reference validation.
- Upstream request timeout and redirect rejection.
- 256 KiB file limit.
- Fine-grained GitHub token supplied only through process environment.
- No secrets committed to the repository.

## Verification and acceptance

Automated tests cover policy, audit outcomes, participant authorization,
and local audit-chain verification. GitHub Actions runs typecheck, tests,
and build validation. These checks must be observed passing on the exact
candidate commit; they are not assumed to have passed.

Independent security review, authenticated participant identity for any
remote operation, externally protected audit retention, recorded participant
approvals, and deployment acceptance remain outstanding.

See `IMPLEMENTATION/SECURITY-AND-TEST-PLAN.md` and
`IMPLEMENTATION/PARTICIPANT-IDENTITY-AND-DEPLOYMENT.md` for controls and
acceptance gates. The existing Palmer repository license is preserved.
