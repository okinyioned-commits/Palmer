# Preliminary Internal Security Review — GitHub MCP Gateway

**Review type:** Developer-side internal review, not independent assurance  
**Repository:** `okinyioned-commits/Palmer`  
**Candidate:** `feature/github-mcp-gateway-stage-1`  
**Review date:** 2026-12-26  
**Operational state:** Draft PR; not merged or deployed

## Scope

Reviewed the read-only MCP server, participant authorization, repository allowlist,
GitHub API client, request audit wrapper, local hash-chained audit file, tests,
and CI workflow in the current feature branch.

This review is not a penetration test, formal threat-model approval, code-owner
approval, or independent security assessment. It does not authorize deployment,
participant access, or merging.

## Positive controls observed

- Only repository metadata and bounded file-content reads are exposed.
- Participant authorization is checked before GitHub API access.
- Participant registry and exact repository allowlist are empty by default.
- Participant scopes include repository, operation, approval reference, status,
  and expiry.
- GitHub API requests use a timeout, reject redirects, validate paths/refs,
  and limit decoded file content.
- Secrets are supplied through process environment and excluded from audit events.
- Optional local audit storage uses owner-only permissions, an exclusive
  sidecar lock, streaming chain verification, a bounded log/record size, and
  per-event fsync.
- CI run #18 passed dependency installation, typecheck, tests, and build on
  exact candidate commit `3ffdfce2fcc0a6093212d1fbd33532fb4f70ca41`.

## Findings and required treatment

### IR-01 — Caller identity is not authenticated

**Severity:** High before any remote or multi-tenant exposure

**Current behavior:** `GATEWAY_PARTICIPANT_ID` selects one local policy entry.
It does not authenticate an individual caller. All requests handled by one
stdio process share that configured identity.

**Required treatment:** Keep local stdio only. Before remote or multi-tenant
operation, approve and implement an authentication profile, bind a verified
subject to a participant record, and test expiry, revocation, key rotation,
and replay resistance where applicable.

**Disposition:** Open; documented limitation. Remote operation prohibited.

### IR-02 — Local audit writer requires operational stale-lock handling

**Severity:** Medium if a process crashes while holding the audit lock

**Original risk:** Concurrent processes could calculate their next event from
the same previous hash and corrupt the chain.

**Implemented mitigation:** An exclusive `.lock` sidecar prevents a second
process from opening the same audit log. Normal close releases the lock.
The test suite verifies writer exclusion and lock release.

**Residual limitation:** A process crash can leave a stale lock. The system
does not automatically steal it because doing so could allow two live writers.
An operator must verify that no writer is active before removing a stale lock.

**Disposition:** Concurrent-writer risk mitigated for cooperating local
processes; stale-lock recovery remains a documented manual operation. Do not
share the audit path across hosts or untrusted writers.

### IR-03 — Audit file startup resource exhaustion

**Original risk:** Startup loaded the entire JSONL file into memory.

**Implemented mitigation:** Startup now verifies the chain incrementally with
a fixed-size read buffer and one bounded record in memory. A 256 MiB maximum
log size and 1 MiB maximum record size are enforced. The test suite covers the
log-size refusal and existing-chain verification.

**Residual limitation:** Automatic rotation is intentionally not implemented.
At the size limit, the gateway fails closed. An operator must stop the service
and perform a separately reviewed archival procedure before configuring a new
audit file. The original log must be retained as evidence.

**Disposition:** Unbounded startup-memory risk mitigated; automatic rotation
and long-term retention remain operational work.

### IR-04 — Local hash chain is not an independent integrity anchor

**Severity:** High if treated as formal or evidentiary audit storage

**Current behavior:** An actor able to rewrite the complete file can recompute
the chain. The chain is not signed and is not anchored outside the host.

**Required treatment:** Use protected centralized append-only retention with
independently controlled integrity anchoring, access control, monitoring,
backup, and recovery. Do not treat the local chain as proof against a
privileged host attacker.

**Disposition:** Open; formal audit reliance prohibited.

### IR-05 — Independent review and operational acceptance remain outstanding

**Severity:** Release blocker

**Current behavior:** No independent security reviewer or participant approval
has been recorded. Passing CI verifies only the automated checks in the
workflow.

**Required treatment:** Obtain an independent review, record findings and
resolutions, verify the exact reviewed commit, and obtain separate deployment
and participant approvals before enabling access.

**Disposition:** Open; PR remains draft.

## Overall assessment

**Internal assessment: suitable only as a non-deployed, local, read-only
foundation with deny-by-default configuration. Not approved for production,
remote exposure, multi-tenant use, formal audit reliance, or participant
repository connections.**

The participant registry and repository allowlist must remain empty. Do not
configure production credentials, connect RAID111/MK or EAST-BLUE/Luffy,
enable write operations, deploy, or merge on the basis of this internal review.

## Next engineering work

1. Obtain independent security review using
   `IMPLEMENTATION/INDEPENDENT-SECURITY-REVIEW-PACK.md`.
2. Define externally protected audit retention and integrity anchoring.
3. Define the remote authentication threat model only if remote transport is
   later requested and separately approved.
4. Re-run CI and bind all evidence to the exact reviewed candidate commit.
