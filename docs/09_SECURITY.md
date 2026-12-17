# Security and privacy | proposed controls

Threat model: cross-client/branch access, IDOR, self-approval, malicious uploads, replayed payment, insider log tampering, lost device, leaked secrets, supply chain, ransomware, data migration exposure. Security policy specifics TBD-12.

- Dedicated tenant database and storage, credentials scoped to deployment; verify company and office at API, query and export. Deny by default, least privilege, MFA, session revocation, no shared admin account. Service accounts scoped and rotated.
- Maker-checker, limits and delegated rights with expiry, no self-approval even via aliases. Server checks on every command. Audit append-only/tamper-evident with restricted write and read, evidence for admin access and sensitive export. Redact identifiers, payloads and secrets.
- Encrypt transport and storage, private buckets, short-lived signed URLs after scope check, MIME/size allowlist, malware scan/quarantine. PII minimization, retention and legal hold, rights request workflow. No production data to AI agent, no real keys in fixtures.
- Rate limiting, secure cookie/session and CSRF strategy where applicable, CORS allowlist, input/schema validation, parameterized SQL, callback signature and replay checks. Threat model reviewed per integration.
- SAST/SCA/license scan, secret scan, dependency lock, signed/reviewed build, least privilege CI. Independent pentest before pilot. Critical finding blocks pilot; high findings remediated or approved per policy. DR/incident response drill, evidence and client notification process TBD.

## Access matrix baseline
Admin manages identity not financial posting by default. Sales maker drafts only. Surveyor own tasks. Analyst recommends. Credit approver decides within limit, never own case. Operations requests agreement/disbursement; independent checker approves. Cashier receives; separate finance checker reverses. Collector only assigned cases, no balance mutation. Legal approves recovery clearance. Finance posts/close per mandate, auditor read-only scoped, compliance handles reports and rights. Management aggregated views; detail separately granted. Test all deny cases and cross-client isolation.
