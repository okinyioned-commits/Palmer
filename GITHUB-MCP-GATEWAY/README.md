# GitHub MCP Gateway

This is the controlled shared-infrastructure workstream hosted inside `okinyioned-commits/Palmer`.

## Purpose and authority boundaries

The gateway provides a controlled integration point without transferring repository ownership, identity, governance, or decision-making authority. Each participant retains its own constitution, maintainers, records, and acceptance decisions. The gateway is infrastructure, not a superior authority.

## Current operating boundary

- Runtime deployment: disabled.
- Access mode: read-only and deny-by-default.
- Available tools: `github_get_repository` and `github_get_file_contents`.
- Write, branch, pull-request, workflow, and settings operations: not implemented.
- Participant registry: empty; all participants are denied.
- Exact repository allowlist: empty by default; all repositories are denied unless separately configured.
- Production credentials: not configured.

## Authorization layers

Every tool request must pass both:
1. Participant registry authorization for an approved, unexpired participant, exact repository, and exact operation.
2. The exact repository allowlist enforced by the GitHub API client.

The registry is defined in `server/src/participants.ts` and intentionally starts empty. An approval entry must include a participant ID, approved status, explicit repository and operation scopes, an approval-record reference, and an expiry. Suspended, revoked, expired, incomplete, or unlisted participants are denied.

`GATEWAY_PARTICIPANT_ID` selects a locally configured registry entry. It is an operator-supplied label, not authenticated caller identity. Do not treat it as cryptographic proof of who initiated a request. Remote or multi-tenant deployment requires a separate authenticated client-identity design before participant attribution can be trusted.

## Audit and provenance

Each handled request emits a newline-delimited structured event to stderr. Events include schema version, timestamp, request ID, configured participant label, operation, repository/resource, outcome, duration, and error type. Response bodies, tokens, and raw exception messages are excluded. Stderr is not durable or tamper-evident storage; formal audit acceptance requires protected centralized storage, retention policy, integrity controls, and monitoring.

## Security controls

- Exact repository allowlist; empty means deny all.
- Participant/repository/operation scope checks; empty registry means deny all.
- File path and Git reference validation.
- Upstream request timeout and redirect rejection.
- 256 KiB file limit.
- Fine-grained GitHub token supplied only through process environment.
- No secrets committed to the repository.

## Verification and acceptance

Automated tests cover policy, audit event outcomes, and participant authorization boundaries. Tests and typechecking have been added to GitHub Actions, but they have not yet been observed passing for this branch. Independent security review, authenticated participant identity, durable audit storage, recorded participant approvals, and deployment acceptance remain outstanding.

See `IMPLEMENTATION/SECURITY-AND-TEST-PLAN.md` for verification commands and the outstanding gates. The existing Palmer repository license is preserved.
