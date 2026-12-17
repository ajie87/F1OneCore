---
trigger: always_on
description: FinCore database-rules
---

# database-rules

ERD is partial key inventory, not DDL. Never infer nullability or uniqueness from absence. Separate database and object storage per client. Review FK, office scope and indexes. No destructive migrations or DB resets without explicit approval; no production connections. Test migrations on disposable DB.
