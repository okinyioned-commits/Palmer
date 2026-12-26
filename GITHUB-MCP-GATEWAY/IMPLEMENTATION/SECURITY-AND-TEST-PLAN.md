# Stage 2 Security, Audit, and Test Plan

## Implemented in this branch

- TypeScript MCP server using stdio transport.
- Two read-only tools: repository metadata and file contents.
- Exact repository allowlist; empty allowlist denies all access.
- File path and Git reference validation.
- 10-second upstream timeout and redirect rejection.
- 256 KiB file response limit.
- No write, branch, pull-request, workflow, or settings tools.
- Token is read from the process environment and is never returned by a tool.
- Structured request audit records written to stderr, preserving stdout for MCP protocol traffic.
- Audit fields: schema version, timestamp, request ID, configured participant label, operation, repository, optional resource, outcome, duration, and error type.
- Audit records omit response bodies, token values, and raw exception messages.
- Unit tests for allowlist, input validation, audit success, denial, and error handling.
- CI workflow for typechecking and automated tests.

## Audit identity limitation

`GATEWAY_PARTICIPANT_ID` is an operator-supplied label for traceability. It does not authenticate the caller and must not be treated as proof that a particular system or person made a request. A future remote deployment must add authenticated client identity, signed or otherwise tamper-evident log storage, retention controls, and clock/log integrity monitoring before relying on audit records for formal assurance.

## Local verification

From `GITHUB-MCP-GATEWAY/server`:

```bash
npm install
npm run typecheck
npm test
npm run build
```

## Runtime configuration

Set `GITHUB_TOKEN` to a fine-grained token with only the read permissions required for approved repositories. Set `GITHUB_ALLOWED_REPOSITORIES` to an explicit comma-separated allowlist. An empty allowlist denies every repository. Set `GATEWAY_PARTICIPANT_ID` to a non-secret participant label; the default is `unidentified`.

Do not put secrets in `.env.example`, source files, GitHub Actions variables printed to logs, or commit messages.

## Acceptance gates not yet satisfied

- Dependencies have not been installed and tests have not been run in this execution.
- No participant system has supplied recorded gateway authorization.
- No token has been provisioned or tested.
- Audit logs are process stderr output only; durable, tamper-evident retention is not implemented.
- Participant labels are not authenticated identities.
- No independent security review has been completed.
- No deployment or operational acceptance is authorized.

## Known scope limitation

This is a read-only gateway foundation, not a general-purpose proxy for every GitHub MCP tool. Write operations and cross-system data exchange require separate design, participant approval, tests, and review.
