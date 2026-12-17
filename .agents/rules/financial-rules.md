---
trigger: always_on
description: FinCore financial-rules
---

# financial-rules

Money as decimal strings at API boundary and NUMERIC in DB; no binary float for money/rates. Posted events immutable. Balanced journal per currency, transaction + outbox atomic, idempotency payload hash and row locks/version checks. Never invent allocation, rate, rounding, accrual or COA. Demo rules gated.
