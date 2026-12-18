export interface OutboxRecord {
  id: string;
  topic: string;
  idempotencyKey: string;
  payloadHash: string;
  payloadJson: Record<string, unknown>;
  status: 'PENDING' | 'DISPATCHED' | 'DEAD_LETTER';
  retryCount: number;
}

export interface OutboxDispatcher {
  dispatch(record: OutboxRecord): Promise<void>;
}

/**
 * Gate G1 skeleton: processes durable outbox rows without assuming
 * external production integrations (INT-01).
 */
export async function processOutboxBatch(
  records: readonly OutboxRecord[],
  dispatcher: OutboxDispatcher
): Promise<{ dispatched: number; failed: number }> {
  let dispatched = 0;
  let failed = 0;
  for (const rec of records) {
    if (rec.status !== 'PENDING') continue;
    try {
      await dispatcher.dispatch(rec);
      dispatched += 1;
    } catch {
      failed += 1;
    }
  }
  return { dispatched, failed };
}
