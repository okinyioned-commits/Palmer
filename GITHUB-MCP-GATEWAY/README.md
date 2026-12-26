# GitHub MCP Gateway

This directory contains the controlled shared-infrastructure workstream for the GitHub MCP Gateway hosted in the `okinyioned-commits/Palmer` repository.

## Purpose

Provide a governed integration layer through which explicitly authorized systems can request GitHub operations without transferring their identity, ownership, repository governance, or decision-making authority to the gateway.

## Hosting decision

- Host repository: `okinyioned-commits/Palmer`
- Workstream: `GITHUB-MCP-GATEWAY/`
- Initial operating mode: design and documentation only
- Runtime deployment: disabled
- Repository write access through the gateway: disabled until authorization and security gates pass

The existing repository-level `LICENSE` is preserved. This workstream does not rename Palmer or claim that the gateway owns the host repository's wider purpose.

## Core principles

1. Each connected system retains its own governance, maintainers, records, and acceptance decisions.
2. No cross-repository operation is permitted without an explicit, scoped authorization.
3. Read-only access is the first integration milestone.
4. Write operations require separate authorization, policy checks, audit evidence, and tests.
5. Secrets must never be committed to this repository or written to logs.
6. The gateway is infrastructure, not a superior authority over connected systems.

## Initial delivery sequence

1. Governance and authority boundaries.
2. Threat model, authentication, authorization, and secrets handling.
3. System registry and explicit participant approval.
4. Read-only adapter and provenance recording.
5. Automated tests and independent security review.
6. Separately gated write adapter.
7. Deployment and operational acceptance only after evidence is approved.

## Status

**Foundational documentation established.** No server has been deployed, no credentials have been configured, and no connected repository has been granted gateway access.
