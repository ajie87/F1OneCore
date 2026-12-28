import type { PrismaClient } from '@fincore/database';

export interface OutboxRecord {
  id: string;
  topic: string;
  idempotencyKey: string;
  payloadHash: string;
  payloadJson: Record<string, unknown>;
  retryCount: number;
}

export interface OutboxDispatcher {
  dispatch(record: OutboxRecord): Promise<void>;
}

export interface OutboxRunResult {
  claimed: number;
  dispatched: number;
  failed: number;
  deadLettered: number;
}

interface ClaimedRow {
  id: string;
  topic: string;
  idempotency_key: string;
  payload_hash: string;
  payload_json: Record<string, unknown>;
  retry_count: number;
}

function safeDispatchError(error: unknown): string {
  const name = error instanceof Error && error.name ? error.name : 'UnknownError';
  return `OUTBOX_DISPATCH_FAILED:${name}`;
}

export interface OutboxWorkerOptions {
  batchSize?: number;
  maxRetries?: number;
  leaseSeconds?: number;
}

/**
 * Gate G1 durable outbox worker (INT-01 / ADR-006).
 * Claims rows with FOR UPDATE SKIP LOCKED so parallel workers never double-dispatch.
 * Lease (locked_at) recovers rows abandoned by a crashed worker.
 */
export class OutboxWorker {
  private readonly batchSize: number;
  private readonly maxRetries: number;
  private readonly leaseSeconds: number;

  constructor(
    private readonly prisma: PrismaClient,
    private readonly dispatcher: OutboxDispatcher,
    options: OutboxWorkerOptions = {}
  ) {
    this.batchSize = options.batchSize ?? 50;
    this.maxRetries = options.maxRetries ?? 5;
    this.leaseSeconds = options.leaseSeconds ?? 60;
  }

  async runOnce(): Promise<OutboxRunResult> {
    const claimedRows = await this.prisma.$transaction(async (tx) => {
      return tx.$queryRawUnsafe<ClaimedRow[]>(
        `WITH claimed AS (
           SELECT id FROM outbox_event
           WHERE status = 'PENDING'
             AND (locked_at IS NULL OR locked_at < now() - ($2 || ' seconds')::interval)
           ORDER BY created_at
           FOR UPDATE SKIP LOCKED
           LIMIT $1
         )
         UPDATE outbox_event o
         SET locked_at = now()
         FROM claimed c
         WHERE o.id = c.id
         RETURNING o.id, o.topic, o.idempotency_key, o.payload_hash, o.payload_json, o.retry_count`,
        this.batchSize,
        this.leaseSeconds
      );
    });

    let dispatched = 0;
    let failed = 0;
    let deadLettered = 0;

    for (const row of claimedRows) {
      const record: OutboxRecord = {
        id: row.id,
        topic: row.topic,
        idempotencyKey: row.idempotency_key,
        payloadHash: row.payload_hash,
        payloadJson: row.payload_json,
        retryCount: row.retry_count,
      };
      try {
        await this.dispatcher.dispatch(record);
        await this.prisma.$executeRawUnsafe(
          `UPDATE outbox_event SET status = 'DISPATCHED', dispatched_at = now(), locked_at = NULL, last_error = NULL WHERE id = $1::uuid`,
          row.id
        );
        dispatched += 1;
      } catch (err) {
        failed += 1;
        const nextRetry = row.retry_count + 1;
        const dead = nextRetry >= this.maxRetries;
        if (dead) deadLettered += 1;
        const message = safeDispatchError(err);
        await this.prisma.$executeRawUnsafe(
          `UPDATE outbox_event SET status = $2, retry_count = $3, last_error = $4, locked_at = NULL WHERE id = $1::uuid`,
          row.id,
          dead ? 'DEAD_LETTER' : 'PENDING',
          nextRetry,
          message
        );
      }
    }

    return { claimed: claimedRows.length, dispatched, failed, deadLettered };
  }
}
