---
trigger: always_on
description: FinCore testing-rules
---

# testing-rules

Use independently reviewed golden cases; do not derive expected values from implementation. Unit, integration with real disposable PostgreSQL, concurrency and E2E. Negative auth and failure injection mandatory. Report actual command results, skipped checks and unresolved defects. No green status without evidence.
