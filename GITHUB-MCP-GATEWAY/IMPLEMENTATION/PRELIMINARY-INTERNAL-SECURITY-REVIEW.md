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

- The server exposes only repository metadata and bounded file-content reads.
- Participant authorization is checked before GitHub API access.
- The participant registry is empty by default and denies unknown participants.
- The exact repository allowlist is empty by default and independently enforced.
- Participant scopes include repository, operation, approval reference, status,
  and expiry.
- The GitHub API client rejects redirects, uses a request timeout, validates
  paths and refs, and limits decoded file content.
- Secrets are supplied through process environment and excluded from audit
  event fields.
- The optional local audit file uses owner-only permissions, verifies the
  existing hash chain before append, and fsyncs each event.
- The CI run on candidate commit
  `59aa40d8d0b8ff6d44fd76cd83c2fdec5bd5eb34` passed dependency installation,
  typecheck, tests, and build.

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

**Current disposition:** Documented limitation; remote operation prohibited.

### IR-02 — Local audit file has no inter-process writer lock

**Severity:** Medium if multiple gateway processes are configured to use the
same audit path  
**Current behavior:** Each process independently reads the last chain hash and
then appends. Two processes sharing one file could both calculate a next event
from the same previous hash and produce an invalid chain.

**Required treatment:** Enforce a single-writer lock with safe lifecycle and
stale-lock handling, or replace the local file sink with a centralized
serialized audit service. Until then, operate only one process per audit file
as documented and do not share the path across instances.

**Current disposition:** Operational restriction documented; additional
enforcement required before multi-process use.

### IR-03 — Audit file startup reads the entire log into memory

**Severity:** Medium for long-lived or externally writable audit paths  
**Current behavior:** Startup reads the complete JSONL file before verifying
it. A very large file can cause excessive memory use or startup failure.

**Required treatment:** Implement streaming verification and a documented
rotation/retention strategy, or enforce a conservative maximum size and rotate
before reaching it. Protect the parent directory and file from untrusted
writers.

**Current disposition:** Open implementation improvement; local single-operator
use only.

### IR-04 — Local hash chain is not an independent integrity anchor

**Severity:** High if treated as formal or evidentiary audit storage  
**Current behavior:** An actor able to rewrite the complete file can recompute
the chain. The chain is not signed and is not anchored outside the host.

**Required treatment:** Send events to protected centralized append-only
retention with independently controlled integrity anchoring, access control,
monitoring, backup, and recovery. Do not treat the local chain as proof against
a privileged host attacker.

**Current disposition:** Limitation documented; formal audit reliance prohibited.

### IR-05 — Independent review and operational acceptance remain outstanding

**Severity:** Release blocker  
**Current behavior:** No independent security reviewer or participant approval
has been recorded. Passing CI verifies only the automated checks in the
workflow.

**Required treatment:** Obtain an independent review, record findings and
resolutions, verify the exact reviewed commit, and obtain separate deployment
and participant approvals before enabling access.

**Current disposition:** Open; PR remains draft.

## Overall assessment

**Internal assessment: suitable only as a non-deployed, local, read-only
foundation with deny-by-default configuration. Not approved for production,
remote exposure, multi-tenant use, formal audit reliance, or participant
repository connections.**

The current participant registry and repository allowlist must remain empty.
Do not configure production credentials, connect RAID111/MK or EAST-BLUE/Luffy,
enable write operations, deploy, or merge on the basis of this internal review.

## Next engineering work

1. Implement streaming audit-chain verification and a tested rotation policy.
2. Enforce a single-writer audit file lock or replace the local sink.
3. Define the remote authentication threat model only if a remote transport is
   later requested and separately approved.
4. Obtain independent security review and record evidence against the exact
   candidate commit.
