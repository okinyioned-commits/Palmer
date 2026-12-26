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

Every tool request must pass both participant-registry authorization for an
approved, unexpired participant with exact repository and operation scopes,
and the exact repository allowlist enforced by the GitHub API client.

The registry starts empty. Suspended, revoked, expired, incomplete, or
unlisted participants are denied. `GATEWAY_PARTICIPANT_ID` selects a local
registry entry; it is an operator-supplied label, not authenticated caller
identity. One local stdio process shares that configured context. Remote and
multi-tenant use are prohibited. See
`IMPLEMENTATION/PARTICIPANT-IDENTITY-AND-DEPLOYMENT.md`.

## Audit and provenance

Each handled request emits a structured event to stderr. Events include schema
version, timestamp, request ID, configured participant label, operation,
repository/resource, outcome, duration, and error type. Response bodies,
tokens, and raw exception messages are excluded.

An optional local audit file is enabled with `GATEWAY_AUDIT_LOG_PATH`, an
absolute path. The writer uses owner-only permissions (0600), an exclusive
sidecar lock, streaming hash-chain verification, and per-event fsync. Startup
is bounded to a 256 MiB log and 1 MiB per record. A second writer fails closed.
A crash can leave a stale lock; verify no writer is active before removing it.
At the size limit, stop the gateway and archive the existing evidence through
a separately reviewed procedure. Automatic rotation is not implemented.

The local hash chain is not a signed or externally anchored ledger. An actor
able to rewrite the entire file can recompute the chain. Formal audit
acceptance requires protected centralized retention and independent integrity
anchoring, access control, monitoring, backup, and recovery.

If configured file-audit persistence fails, the tool request fails closed.
Without the file setting, stderr is diagnostic output only, not durable storage.

## Security controls

- Exact repository allowlist; empty means deny all.
- Participant/repository/operation scopes; empty registry means deny all.
- File path and Git reference validation.
- Upstream request timeout and redirect rejection.
- 256 KiB GitHub file-content limit.
- Fine-grained GitHub token supplied only through process environment.
- No secrets committed to the repository.

## Verification and acceptance

CI run #11 passed dependency installation, typecheck, tests, and build on
candidate commit `3e9b4d826debeda1d4a7585e1d7eff73547c2101`. This result applies
to that exact commit; later changes require fresh CI.

Independent security review, authenticated participant identity for remote
operation, externally protected audit retention, recorded participant
approvals, and deployment acceptance remain outstanding.

See `IMPLEMENTATION/SECURITY-AND-TEST-PLAN.md` and
`IMPLEMENTATION/PARTICIPANT-IDENTITY-AND-DEPLOYMENT.md`. The existing Palmer
repository license is preserved.
