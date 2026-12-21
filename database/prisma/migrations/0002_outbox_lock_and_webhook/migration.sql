CREATE TABLE "webhook_delivery" (
    "id" UUID NOT NULL,
    "provider" VARCHAR(64) NOT NULL,
    "idempotency_key" VARCHAR(128) NOT NULL,
    "payload_hash" CHAR(64) NOT NULL,
    "ack_id" UUID NOT NULL,
    "correlation_id" VARCHAR(64) NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "webhook_delivery_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "webhook_delivery_provider_idempotency_key_key" ON "webhook_delivery"("provider", "idempotency_key");

ALTER TABLE "outbox_event" ADD COLUMN "locked_at" TIMESTAMPTZ(6),
ADD COLUMN "last_error" TEXT,
ADD COLUMN "dispatched_at" TIMESTAMPTZ(6);
