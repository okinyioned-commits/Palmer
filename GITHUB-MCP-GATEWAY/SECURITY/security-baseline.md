# Security Baseline

## Status

Draft baseline. Runtime access remains disabled.

## Minimum controls

- Deny-by-default authorization.
- Least-privilege GitHub tokens or app permissions.
- Separate credentials per environment and participant where practical.
- No secrets in source control, fixtures, logs, issues, or pull-request output.
- Input validation and strict allowlists for repositories, branches, paths, and operations.
- Audit events for accepted and rejected requests.
- Rate limits, request timeouts, and bounded payload sizes.
- Dependency and static-analysis checks in CI.
- Rotation and revocation procedures for credentials.
- Security incident and credential-compromise response procedures.

## Authentication versus authorization

Authentication establishes which caller is presenting a request. Authorization independently determines whether that caller may perform the requested operation on the specified resource.

A valid identity alone never grants repository access.

## Initial access posture

1. No production credentials.
2. No write scopes.
3. No deployment.
4. Read-only integration only after participant approval and security tests.
5. Write operations remain separately disabled until a reviewed policy and evidence package are accepted.

## Required evidence before activation

- threat model and abuse-case review;
- permission matrix;
- secrets-handling test evidence;
- authorization-negative tests;
- audit-log integrity and provenance tests;
- dependency and static-analysis results;
- independent security review;
- explicit operational acceptance.
