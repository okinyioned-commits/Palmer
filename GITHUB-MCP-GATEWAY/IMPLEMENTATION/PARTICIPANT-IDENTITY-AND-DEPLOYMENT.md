# Participant Identity and Deployment Boundary

## Current transport

The gateway currently uses MCP over local standard input/output (stdio). The
process environment selects one configured participant policy entry through
`GATEWAY_PARTICIPANT_ID`. This value is an operator-controlled selector, not
proof of the identity of an individual caller.

All requests received by one running stdio server share the same configured
participant context. The current design is therefore limited to a local,
single-operator process boundary. It is not a remote or multi-tenant identity
system, and it must not be exposed as a network service.

## Required identity model before remote or multi-tenant operation

A future remote transport must derive participant identity from a verified
credential, not from a caller-supplied participant label or arbitrary header.
The design must select and document one supported authentication profile,
such as:

- Mutual TLS, with client certificate identity mapped to a registered
  participant and a defined issuance, rotation, expiry, and revocation process.
- OAuth 2.1/OIDC access tokens, with verified signature, issuer, audience,
  expiry, and required scopes; key rotation and revocation behavior must be
  tested.

The authenticated subject must be bound to the participant registry entry
before repository or operation scopes are evaluated. Missing, invalid,
expired, revoked, or unrecognized credentials must deny access. Credentials
must not be logged. Authentication failures and authorization denials must
produce appropriately redacted audit events.

The exact mechanism is intentionally not selected or implemented by this
stage. Do not add a remote transport, trust proxy headers, or treat
`GATEWAY_PARTICIPANT_ID` as authenticated identity without a separate reviewed
design and implementation.

## Approval and sovereignty

Authentication proves which participant is calling; it does not grant that
participant permission to access another participant's repository. Each
participant must separately approve exact repositories, operations, validity
period, and purpose through its own authorized governance process. The
gateway registry must reference that approval evidence.

The gateway does not acquire ownership, constitutional authority, maintainer
rights, or acceptance power over participating systems. RAID111/MK,
EAST-BLUE/Luffy, and other participants remain independent. No participant
is connected or approved by this design document.

## Deployment gates

Before a remote or multi-tenant deployment:

1. Approve an authentication profile and threat model.
2. Implement identity verification and subject-to-participant binding.
3. Test expiry, revocation, key rotation, replay resistance where applicable,
   and denial behavior.
4. Complete independent security review.
5. Provision least-privilege credentials and protected secret handling.
6. Obtain each participant's explicit scoped approval.
7. Complete deployment and operational acceptance separately.

Until these gates are met, retain local stdio only and keep the participant
registry and repository allowlist empty.
