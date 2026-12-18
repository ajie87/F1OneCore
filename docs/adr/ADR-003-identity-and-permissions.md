# ADR-003 | Identity, RBAC, Branch Scope, and Maker-Checker
Status: PROPOSED. Date: 2026-12-17. Owner: Security / Risk. Related FR/TBD: IAM-01, IAM-02, AUD-01 / TBD-06, TBD-12.

## Context
Multifinance operations require strict Segregation of Duties (Maker-Checker), branch-level data isolation, MFA on privileged accounts, and tamper-evident audit logging.

## Options and tradeoffs
1. **SaaS Auth (Auth0/Clerk):** Recurring MAU cost and external PII dependency.
2. **Self-hosted Keycloak (OIDC + MFA) + Server-Side Guards (Selected):** Apache-2.0, supports MFA, RBAC, session revocation, and on-premise/private cloud deployment.

## Proposed decision
- Authenticate via **Keycloak OIDC** (`jose` JWKS verification). Local/test OIDC mock is allowed only when `NODE_ENV !== 'production'` (fail-closed).
- Enforce **deny-by-default** server-side `AuthGuard`, `BranchScopeGuard` (`office_id`), and `MakerCheckerGuard` (actor approving must differ from maker).
- Prohibit generic `PATCH /status` endpoints; all transitions go through explicit audited commands.

## Consequences and failure modes
- Misconfigured realm or missing guard fails closed with `401`/`403`.

## Tests and migration/rollback
- Mandatory negative tests `SEC-01` (cross-branch read/write denied) and `SEC-02` (self-approval denied & audited).

## Evidence and human approvals
Pending G1 sign-off. Do not mark accepted without explicit authorized sign-off.
