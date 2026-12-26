# Independent Security Review Pack — GitHub MCP Gateway

**Status:** Prepared for an independent reviewer; no independent review has been performed.  
**Repository:** `okinyioned-commits/Palmer`  
**Pull request:** [PR #1](https://github.com/okinyioned-commits/Palmer/pull/1)  
**Review branch:** `feature/github-mcp-gateway-stage-1`

## Purpose

This pack defines the minimum scope and evidence for a reviewer who is
independent of the implementation author. It is a preparation artifact, not
a review report, certification, approval, or deployment authorization.

The reviewer must inspect the exact commit they record in their report. Any
code change after review invalidates the review's commit-level conclusion
until the affected changes are re-reviewed.

## Independence requirements

The reviewer must:
- Not be the author of the implementation being reviewed.
- Not have authored the preliminary internal security review as a substitute
  for independent review.
- Disclose relevant employment, financial, operational, or other conflicts.
- Have demonstrable experience in application security and the relevant
  Node.js/TypeScript, MCP, GitHub API, and local process/file-security areas.
- Record their identity, role, date, scope, limitations, and exact commit SHA.
- Be able to report unresolved findings without implementation-owner editing
  or suppression.

## Required scope

1. MCP server tool registration, schemas, transport, and error handling.
2. Participant authorization registry, default-deny behavior, expiry,
   revocation, and approval-record semantics.
3. Exact repository allowlist and its enforcement independent of the registry.
4. GitHub API client: token handling, URL construction, redirect policy,
   timeout, response parsing, file-size enforcement, and error handling.
5. Audit event content: secrets/response data exclusion, request correlation,
   outcome coverage, and failure behavior.
6. Local audit file: path handling, symlink behavior, permissions, lock
   acquisition/release, stale-lock handling, streaming verification,
   truncation/tamper detection, size bounds, write atomicity, fsync behavior,
   and crash scenarios.
7. Dependency and CI configuration, install scripts, lockfile integrity,
   workflow permissions, and supply-chain exposure.
8. Tests: meaningful coverage, negative cases, race conditions, malformed
   inputs, resource limits, and exact candidate execution.
9. Sovereignty boundaries: ensure the gateway does not claim authority over
   RAID111/MK, EAST-BLUE/Luffy, or any other participant repository.

## Mandatory adversarial scenarios

- Unknown, suspended, revoked, expired, and incompletely approved participant.
- Approved participant attempting an unlisted repository or operation.
- Empty registry and empty repository allowlist.
- Malformed owner/repository/path/ref inputs and path traversal attempts.
- Redirect response, timeout, oversized response, malformed GitHub API body.
- Token absent, invalid, and never echoed into logs or errors.
- Audit write failure, disk-full behavior, process crash during write,
  incomplete final line, altered record, reordered record, invalid chain.
- Two processes attempting to acquire the same audit lock.
- Stale lock after process termination and the documented manual recovery.
- Log at and beyond the configured byte limit.
- UTF-8 multi-byte character split at a read-buffer boundary.
- Audit file replaced with a symlink or non-regular file where supported.

## Evidence to capture

- Exact commit SHA and branch.
- CI run URL and successful install, typecheck, test, and build steps for
  that exact commit.
- Commands and environment assumptions used for any independent local tests.
- Test outputs, relevant logs, and reproducible failure details.
- Findings with severity, affected file/line, exploitability, impact,
  reproduction steps, and recommended remediation.
- Retest evidence and disposition for every finding.

Do not include real GitHub tokens, secrets, private repository contents, or
personal data in the review package.

## Required report structure

1. Reviewer identity, qualifications, independence statement, and conflicts.
2. Exact reviewed commit and review dates.
3. Scope, methods, tools, and limitations.
4. Executive risk assessment.
5. Findings register with severity and evidence.
6. Positive controls and verified test evidence.
7. Remediation and retest outcomes.
8. Residual risks and explicit exclusions.
9. Final recommendation: reject, conditional, or accept for the narrowly
   stated next stage.
10. Signature or equivalent accountable attestation.

## Current known residual risks

- Participant identity is an operator-selected local label, not an
  authenticated caller identity. Remote and multi-tenant operation remains
  prohibited.
- Local hash chaining is not signed or externally anchored; it is not suitable
  as formal audit evidence against a privileged host attacker.
- A process crash can leave a stale lock. Automatic lock stealing is
  intentionally not implemented; manual verification is required.
- Audit rotation is not automatic. The writer fails closed at the configured
  size limit; archival must be separately reviewed.
- No participant is approved or connected. Registry and repository allowlist
  remain empty.
- No production credentials, deployment, write tools, or operational
  acceptance are authorized.

## Acceptance rule

The gateway remains a non-deployed, local, read-only foundation until the
independent review is complete, findings are resolved or formally accepted by
the proper authority, CI passes on the exact reviewed commit, and separate
participant and operational approvals are recorded. A successful CI run alone
does not satisfy this gate.
