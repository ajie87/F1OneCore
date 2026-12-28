# ADR-007 | Document Storage, Privacy, and Retention
Status: PROPOSED. Date: 2026-12-17. Owner: Security / Compliance. Related FR/TBD: DOC-01, CMP-02 / TBD-07, TBD-12.

## Context
KYC documents, survey photos, BPKB scans, and insurance policies contain sensitive PII regulated under UU 27/2022 PDP and POJK 8/2023.

## Options and tradeoffs
1. **Public cloud S3 or MinIO AGPL:** Vendor lock-in/cost or AGPL licensing friction.
2. **Dedicated Private SeaweedFS (S3-compatible, Apache-2.0) per client (Selected):** Self-hosted, permissive license, S3 API compatible.

## Proposed decision
- Store all binary documents in a private per-client SeaweedFS bucket; store metadata, SHA256 hash, version, `office_id`, and `legal_hold` flag in PostgreSQL.
- Every upload enters quarantine for MIME/size allowlist and malware scanning before authorized download via short-lived signed URLs.
- Redact PII from application logs, audit payloads, and AI workspaces.

## Consequences and failure modes
- Legal hold blocks premature deletion requests without violating statutory retention.

## Tests and migration/rollback
- `SEC-03` (malware quarantine), `SEC-01` (cross-branch download denied), `TC-CMP-02`.

## Evidence and human approvals
Pending G1/G2 sign-off. Do not mark accepted without explicit authorized sign-off.
