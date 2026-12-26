# Authority Boundaries

## Status

Draft baseline. This document does not grant operational authority.

## Gateway mandate

The GitHub MCP Gateway may provide transport, policy enforcement, request validation, and audit recording for operations explicitly authorized by a participating system.

## Reserved authority

The gateway does not:
- own or govern participating systems;
- alter a participant's constitution, mandate, branch rules, or acceptance criteria;
- approve its own access requests;
- merge pull requests or change protected settings by default;
- infer permission from repository visibility, prior interaction, or technical connectivity;
- transfer records or decisions between systems without authorization.

## Participant authorization

Every participant must have a recorded approval specifying:
- participant system and repository;
- authorized operation class;
- resource scope (repository, branch, and paths where applicable);
- approving authority;
- validity period or review condition;
- revocation method.

Authorization is deny-by-default. Missing, expired, ambiguous, or revoked approval means deny.

## Separation of duties

Gateway implementation, security review, participant authorization, and operational acceptance must be recorded as distinct activities. A successful automated test is not independent assurance or operational acceptance.

## Change control

Changes to this mandate require documented review. No authority boundary is changed merely by implementing a technical feature.
