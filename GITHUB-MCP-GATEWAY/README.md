# GitHub MCP Gateway

This directory contains the controlled shared-infrastructure workstream for the GitHub MCP Gateway hosted in the `okinyioned-commits/Palmer` repository.

## Purpose

Provide a governed integration layer through which explicitly authorized systems can request GitHub operations without transferring their identity, ownership, repository governance, or decision-making authority to the gateway.

## Hosting decision

- Host repository: `okinyioned-commits/Palmer`
- Workstream: `GITHUB-MCP-GATEWAY/`
- Runtime deployment: disabled
- Initial access mode: read-only, deny-by-default
- Gateway write operations: not implemented

The existing repository-level `LICENSE` is preserved. This workstream does not rename Palmer or claim that the gateway owns the host repository's wider purpose.

## Core principles

1. Each connected system retains its own governance, maintainers, records, and acceptance decisions.
2. No cross-repository operation is permitted without explicit, scoped participant authorization.
3. The gateway uses an exact repository allowlist; an empty allowlist denies all repositories.
4. Read-only access is the first integration milestone.
5. Write operations require separate authorization, policy checks, audit evidence, and tests.
6. Secrets must never be committed to this repository or written to logs.
7. The gateway is infrastructure, not a superior authority over connected systems.

## Implementation

The TypeScript MCP server is in `server/`. It currently exposes only:
- `github_get_repository`: read metadata for an allowlisted repository.
- `github_get_file_contents`: read a bounded file from an allowlisted repository.

The server uses stdio transport, a GitHub token supplied through the process environment, a strict repository allowlist, input validation, a request timeout, and a 256 KiB file limit. It does not expose write, branch, pull-request, workflow, or settings operations.

## Initial delivery sequence

1. Governance and authority boundaries.
2. Threat model, authentication, authorization, and secrets handling.
3. System registry and explicit participant approval.
4. Read-only adapter and provenance recording.
5. Automated tests and independent security review.
6. Separately gated write adapter.
7. Deployment and operational acceptance only after evidence is approved.

## Status

**Stage 1 implementation scaffold committed on a feature branch.** Tests have not yet been executed in this environment. No production credentials have been configured, no participant repository has been authorized, and no server has been deployed.
