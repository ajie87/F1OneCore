import 'reflect-metadata';
import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import { randomUUID } from 'node:crypto';
import { createPrismaClient, type PrismaClient } from '@fincore/database';
import { FoundationService } from '../../apps/api/src/modules/foundation/foundation.service.js';
import { PrismaFoundationRepository } from '../../apps/api/src/modules/foundation/prisma-foundation.repository.js';
import { OutboxWorker, type OutboxDispatcher } from '../../apps/worker/src/outbox-worker.js';
import { TEST_DB_URL } from './foundation.harness.js';

let prisma: PrismaClient;
let officeId: string;
let makerId: string;
let maker: Parameters<FoundationService['createApprovalRequest']>[0];

async function seed(): Promise<void> {
  await prisma.$executeRawUnsafe(
    'TRUNCATE TABLE "webhook_delivery", "outbox_event", "audit_event", "approval_request", "user_office", "iam_user", "office" CASCADE'
  );
  officeId = randomUUID();
  makerId = randomUUID();
  const repo = new PrismaFoundationRepository(prisma);
  await repo.insertOffice({ id: officeId, code: `W-${officeId.slice(0, 8)}`, name: 'Cabang Worker Synthetic', timezone: 'Asia/Jakarta' });
  await repo.insertUser({ id: makerId, oidcSubject: `oidc-${makerId}`, status: 'ACTIVE', mfaEnforced: true });
  await repo.insertUserOffice({ id: randomUUID(), userId: makerId, officeId, roleCode: 'branch_maker' });
  maker = {
    userId: makerId,
    oidcSubject: `oidc-${makerId}`,
    status: 'ACTIVE',
    officeIds: [officeId],
    roles: ['branch_maker'],
    correlationId: 'corr-worker-maker',
  };
}

beforeAll(async () => {
  prisma = createPrismaClient(TEST_DB_URL);
}, 30000);

afterAll(async () => {
  await prisma.$disconnect();
});

beforeEach(async () => {
  await seed();
});

describe('G1 outbox worker against real PostgreSQL (INT-01)', () => {
  it('claims pending outbox rows, dispatches once, marks DISPATCHED', async () => {
    const foundation = new FoundationService(new PrismaFoundationRepository(prisma));
    await foundation.createApprovalRequest(maker, { officeId, domainAction: 'CFG_PUBLISH_OFFERING' });

    const seen: string[] = [];
    const dispatcher: OutboxDispatcher = {
      async dispatch(rec) {
        seen.push(rec.idempotencyKey);
      },
    };
    const worker = new OutboxWorker(prisma, dispatcher);
    const first = await worker.runOnce();
    expect(first).toEqual({ claimed: 1, dispatched: 1, failed: 0, deadLettered: 0 });

    const second = await worker.runOnce();
    expect(second).toEqual({ claimed: 0, dispatched: 0, failed: 0, deadLettered: 0 });
    expect(seen).toHaveLength(1);

    const row = await prisma.outboxEvent.findFirstOrThrow();
    expect(row.status).toBe('DISPATCHED');
    expect(row.dispatchedAt).not.toBeNull();
    expect(row.lockedAt).toBeNull();
  });

  it('never double-dispatches when two workers run concurrently (SKIP LOCKED)', async () => {
    const foundation = new FoundationService(new PrismaFoundationRepository(prisma));
    for (let i = 0; i < 6; i += 1) {
      await foundation.createApprovalRequest(maker, { officeId, domainAction: `CFG_ACTION_${i}` });
    }

    const seen: string[] = [];
    let gate: (() => void) | undefined;
    const released = new Promise<void>((resolve) => {
      gate = resolve;
    });
    const makeDispatcher = (): OutboxDispatcher => ({
      async dispatch(rec) {
        seen.push(rec.idempotencyKey);
        await released;
      },
    });

    const w1 = new OutboxWorker(prisma, makeDispatcher(), { batchSize: 3 });
    const w2 = new OutboxWorker(prisma, makeDispatcher(), { batchSize: 3 });

    const p1 = w1.runOnce();
    const p2 = w2.runOnce();
    await new Promise((resolve) => setTimeout(resolve, 200));
    gate?.();
    const [r1, r2] = await Promise.all([p1, p2]);

    expect(r1.claimed + r2.claimed).toBe(6);
    expect(new Set(seen).size).toBe(6);

    const pending = await prisma.outboxEvent.count({ where: { status: 'PENDING' } });
    expect(pending).toBe(0);
  });

  it('retries failed dispatch, then dead-letters after maxRetries', async () => {
    const foundation = new FoundationService(new PrismaFoundationRepository(prisma));
    await foundation.createApprovalRequest(maker, { officeId, domainAction: 'CFG_PUBLISH_OFFERING' });

    const failing: OutboxDispatcher = {
      async dispatch() {
        throw new Error('sandbox adapter down');
      },
    };
    const worker = new OutboxWorker(prisma, failing, { maxRetries: 3 });

    const r1 = await worker.runOnce();
    expect(r1).toEqual({ claimed: 1, dispatched: 0, failed: 1, deadLettered: 0 });
    let row = await prisma.outboxEvent.findFirstOrThrow();
    expect(row.status).toBe('PENDING');
    expect(row.retryCount).toBe(1);
    expect(row.lastError).toBe('OUTBOX_DISPATCH_FAILED:Error');
    expect(row.lockedAt).toBeNull();

    await worker.runOnce();
    const r3 = await worker.runOnce();
    expect(r3).toEqual({ claimed: 1, dispatched: 0, failed: 1, deadLettered: 1 });
    row = await prisma.outboxEvent.findFirstOrThrow();
    expect(row.status).toBe('DEAD_LETTER');
    expect(row.retryCount).toBe(3);

    const r4 = await worker.runOnce();
    expect(r4.claimed).toBe(0);
  });
});
