# Gateway Security, Authorization, Audit, and Test Plan

## Implemented in the feature branch

- TypeScript MCP server using stdio transport.
- Two read-only tools: repository metadata and bounded file contents.
- Exact repository allowlist; empty allowlist denies all access.
- Explicit participant registry with exact repository and operation scopes.
- Participant status and expiry enforcement; registry starts empty and denies all.
- File path and Git reference validation.
- 10-second upstream timeout, redirect rejection, and 256 KiB file limit.
- GitHub token supplied through process environment.
- Structured newline-delimited request audit events on stderr.
- Audit fields: schema version, timestamp, request ID, configured participant label, operation, repository/resource, outcome, duration, and error type.
- Audit records exclude response bodies, token values, and raw exception messages.
- Tests for allowlist, input validation, audit outcomes, and participant authorization.

## Identity and authorization limitations

The participant ID is selected through local operator configuration. It is not authenticated caller identity. This is suitable only as a local, single-operator policy selector; it is not adequate proof of identity for remote or multi-tenant access. Before such deployment, add authenticated client identity (for example, mutually authenticated transport or short-lived signed credentials), bind the authenticated identity to the registry entry, and test replay, expiry, revocation, and key rotation.

The registry is source-controlled policy data, not an independent approval workflow. Entries must be added only after the participant's authorized decision and evidence have been verified. The default registry is intentionally empty.

## Audit limitations

Events are written to stderr as newline-delimited JSON so stdout remains reserved for MCP protocol messages. This output is not durable, centrally retained, or tamper-evident. Production audit acceptance requires protected storage, retention and access policy, integrity verification, monitoring, and recovery procedures. Do not rely on process logs alone as formal evidence.

## Local verification

From `GITHUB-MCP-GATEWAY/server`:

```bash
npm install
npm run typecheck
npm test
npm run build
```

## Required acceptance gates

- CI typecheck and all tests pass on the exact candidate commit.
- Independent security review completed and findings resolved.
- Authenticated client identity implemented before remote/multi-tenant operation.
- Durable, integrity-protected audit retention implemented before formal audit reliance.
- Each participant supplies an authorized, scoped approval record.
- Participant registry and repository allowlist are reconciled and reviewed.
- Fine-grained GitHub token is provisioned with minimum read-only permissions.
- Deployment and operational acceptance are separately approved.

No production credentials, participant approvals, or deployment are currently configured.
