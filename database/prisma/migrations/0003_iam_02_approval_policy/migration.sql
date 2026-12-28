-- IAM-02 demo-only approval policy persistence.
-- Production limits, tiers, and delegation policy remain unresolved (TBD-06/TBD-12).

ALTER TABLE "approval_request"
  ADD COLUMN "amount" DECIMAL(20,2),
  ADD COLUMN "approval_rule_id" UUID,
  ADD COLUMN "approval_tier" VARCHAR(48),
  ADD COLUMN "approval_policy_version" VARCHAR(64),
  ADD COLUMN "approval_checker_role" VARCHAR(48);

CREATE TABLE "approval_rule" (
  "id" UUID NOT NULL,
  "office_id" UUID NOT NULL,
  "domain_action" VARCHAR(64) NOT NULL,
  "tier" VARCHAR(48) NOT NULL,
  "checker_role" VARCHAR(48) NOT NULL,
  "min_amount" DECIMAL(20,2) NOT NULL,
  "max_amount" DECIMAL(20,2) NOT NULL,
  "version" VARCHAR(64) NOT NULL,
  "active" BOOLEAN NOT NULL DEFAULT true,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "approval_rule_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "approval_delegation" (
  "id" UUID NOT NULL,
  "delegator_user_id" UUID NOT NULL,
  "delegate_user_id" UUID NOT NULL,
  "office_id" UUID NOT NULL,
  "role_code" VARCHAR(48) NOT NULL,
  "valid_from" TIMESTAMPTZ(6) NOT NULL,
  "valid_to" TIMESTAMPTZ(6) NOT NULL,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "approval_delegation_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "approval_rule_office_id_domain_action_active_idx"
  ON "approval_rule"("office_id", "domain_action", "active");
CREATE INDEX "approval_delegation_office_id_delegate_user_id_valid_from_valid_to_idx"
  ON "approval_delegation"("office_id", "delegate_user_id", "valid_from", "valid_to");

ALTER TABLE "approval_rule"
  ADD CONSTRAINT "approval_rule_office_id_fkey"
  FOREIGN KEY ("office_id") REFERENCES "office"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "approval_delegation"
  ADD CONSTRAINT "approval_delegation_office_id_fkey"
  FOREIGN KEY ("office_id") REFERENCES "office"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
