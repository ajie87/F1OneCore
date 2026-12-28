-- OPS-01 operational control records.
-- Scope is deployment/client-local because production uses a dedicated database per client.
-- Operational policy values and retention remain subject to TBD-12.

CREATE TABLE "job_run" (
  "id" UUID NOT NULL,
  "scope_key" VARCHAR(128) NOT NULL,
  "job_name" VARCHAR(96) NOT NULL,
  "run_key" VARCHAR(128) NOT NULL,
  "status" VARCHAR(24) NOT NULL,
  "requested_by" VARCHAR(128),
  "correlation_id" VARCHAR(64),
  "checkpoint" JSONB,
  "attempt" INTEGER NOT NULL DEFAULT 0,
  "lease_owner" VARCHAR(128),
  "lease_expires_at" TIMESTAMPTZ(6),
  "last_error" VARCHAR(500),
  "started_at" TIMESTAMPTZ(6),
  "completed_at" TIMESTAMPTZ(6),
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "job_run_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "incident" (
  "id" UUID NOT NULL,
  "scope_key" VARCHAR(128) NOT NULL,
  "severity" VARCHAR(16) NOT NULL,
  "category" VARCHAR(48) NOT NULL,
  "status" VARCHAR(24) NOT NULL,
  "title" VARCHAR(200) NOT NULL,
  "summary" TEXT,
  "correlation_id" VARCHAR(64),
  "opened_by" VARCHAR(128) NOT NULL,
  "owner_user_id" VARCHAR(128),
  "acknowledged_by" VARCHAR(128),
  "resolved_by" VARCHAR(128),
  "containment" TEXT,
  "resolution" TEXT,
  "opened_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "acknowledged_at" TIMESTAMPTZ(6),
  "resolved_at" TIMESTAMPTZ(6),
  "closed_at" TIMESTAMPTZ(6),
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "incident_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "backup_restore_evidence" (
  "id" UUID NOT NULL,
  "scope_key" VARCHAR(128) NOT NULL,
  "operation" VARCHAR(16) NOT NULL,
  "status" VARCHAR(16) NOT NULL,
  "source_reference" VARCHAR(200),
  "target_reference" VARCHAR(200),
  "artifact_sha256" CHAR(64),
  "tool_version" VARCHAR(128),
  "row_count" INTEGER,
  "duration_ms" INTEGER,
  "metadata" JSONB,
  "executed_by" VARCHAR(128),
  "correlation_id" VARCHAR(64),
  "started_at" TIMESTAMPTZ(6) NOT NULL,
  "completed_at" TIMESTAMPTZ(6),
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "backup_restore_evidence_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "job_run_scope_key_job_name_run_key_key"
  ON "job_run"("scope_key", "job_name", "run_key");
CREATE INDEX "job_run_scope_key_status_created_at_idx"
  ON "job_run"("scope_key", "status", "created_at");
CREATE INDEX "job_run_scope_key_job_name_status_idx"
  ON "job_run"("scope_key", "job_name", "status");

CREATE INDEX "incident_scope_key_status_severity_idx"
  ON "incident"("scope_key", "status", "severity");
CREATE INDEX "incident_scope_key_opened_at_idx"
  ON "incident"("scope_key", "opened_at");
CREATE INDEX "incident_correlation_id_idx"
  ON "incident"("correlation_id");

CREATE INDEX "backup_restore_evidence_scope_key_operation_created_at_idx"
  ON "backup_restore_evidence"("scope_key", "operation", "created_at");
CREATE INDEX "backup_restore_evidence_scope_key_status_created_at_idx"
  ON "backup_restore_evidence"("scope_key", "status", "created_at");
CREATE INDEX "backup_restore_evidence_correlation_id_idx"
  ON "backup_restore_evidence"("correlation_id");
