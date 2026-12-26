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

The server uses stdio transport, a GitHub token supplied through the process environment, a strict repository allowlist, input validation, a request timeout, and a 256 KiB file limit. Each handled tool request emits a structured audit event to stderr. Audit events include request provenance metadata but exclude returned file contents, tokens, and raw error messages. The configured participant label is not authenticated identity.

It does not expose write, branch, pull-request, workflow, or settings operations.

## Delivery sequence

1. Governance and authority boundaries.
2. Threat model, authentication, authorization, and secrets handling.
3. System registry and explicit participant approval.
4. Read-only adapter and request audit/provenance.
5. Automated tests and independent security review.
6. Separately gated write adapter, only if explicitly approved.
7. Deployment and operational acceptance only after evidence is approved.

## Status

**Stage 2 implementation added on the feature branch.** Request audit/provenance code and tests are committed to the branch. CI and local test execution are still unverified. No production credentials have been configured, no participant repository has been authorized, and no server has been deployed.
