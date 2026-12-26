# Stage 1 Security and Test Plan

## Implemented in this branch

- TypeScript MCP server using stdio transport.
- Two read-only tools: repository metadata and file contents.
- Exact repository allowlist; empty allowlist denies all access.
- File path and Git reference validation.
- 10-second upstream timeout and redirect rejection.
- 256 KiB file response limit.
- No write, branch, pull-request, workflow, or settings tools.
- Token is read from the process environment and is never returned by a tool.
- Unit tests for allowlist and input-validation policy.
- CI workflow for typechecking and policy tests.

## Local verification

From `GITHUB-MCP-GATEWAY/server`:

```bash
npm install
npm run typecheck
npm test
npm run build
```

## Runtime configuration

Set `GITHUB_TOKEN` to a fine-grained token with only the read permissions required for the approved repositories. Set `GITHUB_ALLOWED_REPOSITORIES` to an explicit comma-separated allowlist. An empty allowlist denies every repository.

Do not put secrets in `.env.example`, source files, GitHub Actions variables printed to logs, or commit messages.

## Acceptance gates not yet satisfied

- Dependencies have not been installed and tests have not been run in this execution.
- No participant system has supplied recorded gateway authorization.
- No token has been provisioned or tested.
- No independent security review has been completed.
- No deployment or operational acceptance is authorized.

## Known scope limitation

This is a read-only gateway foundation, not a general-purpose proxy for every GitHub MCP tool. Write operations and cross-system data exchange require separate design, participant approval, tests, and review.
