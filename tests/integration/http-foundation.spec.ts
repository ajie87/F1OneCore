import 'reflect-metadata';
import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import type { INestApplication } from '@nestjs/common';
import {
  createIntegrationHarness,
  createHttpApp,
  mockBearerToken,
  request,
  type IntegrationHarness,
} from './foundation.harness.js';

let h: IntegrationHarness;
let app: INestApplication;

beforeAll(async () => {
  h = await createIntegrationHarness();
  app = await createHttpApp(h);
  await app.init();
}, 30000);

afterAll(async () => {
  await app.close();
  await h.close();
});

beforeEach(async () => {
  await h.reset();
});

describe('G1 HTTP API (NestJS) against real PostgreSQL', () => {
  it('GET /api/v1/health requires auth and reports DB connected', async () => {
    await request(app.getHttpServer()).get('/api/v1/health').expect(401);

    const res = await request(app.getHttpServer())
      .get('/api/v1/health')
      .set('Authorization', mockBearerToken(h.makerA))
      .set('X-Correlation-Id', 'corr-http-health')
      .expect(200);
    expect(res.body.timezone).toBe('Asia/Jakarta');
    expect(res.body.database).toBe('connected');
    expect(res.body.correlationId).toBe('corr-http-health');
  });

  it('SEC-01: denies cross-office read (403) and disabled user (401)', async () => {
    const created = await request(app.getHttpServer())
      .post('/api/v1/approval-requests')
      .set('Authorization', mockBearerToken(h.makerA))
      .send({ officeId: h.officeAId, domainAction: 'CFG_PUBLISH_OFFERING' })
      .expect(201);

    await request(app.getHttpServer())
      .get(`/api/v1/approval-requests/${created.body.id}`)
      .set('Authorization', mockBearerToken(h.staffB))
      .expect(403)
      .expect((res) => expect(res.body.code).toBe('FORBIDDEN_OFFICE_SCOPE'));

    await request(app.getHttpServer())
      .get(`/api/v1/approval-requests/${created.body.id}`)
      .set('Authorization', mockBearerToken(h.disabledA))
      .expect(401);
  });

  it('SEC-02: forbids self-approval (403), allows checker, then conflicts on stale version', async () => {
    const created = await request(app.getHttpServer())
      .post('/api/v1/approval-requests')
      .set('Authorization', mockBearerToken(h.dualRoleA))
      .send({ officeId: h.officeAId, domainAction: 'DISB_APPROVE_TEST' })
      .expect(201);

    await request(app.getHttpServer())
      .post(`/api/v1/approval-requests/${created.body.id}/decisions`)
      .set('Authorization', mockBearerToken(h.dualRoleA))
      .send({ decision: 'APPROVED', reason: 'self approval attempt', expectedVersion: 1 })
      .expect(403)
      .expect((res) => expect(res.body.code).toBe('FORBIDDEN_SELF_APPROVAL'));

    const approved = await request(app.getHttpServer())
      .post(`/api/v1/approval-requests/${created.body.id}/decisions`)
      .set('Authorization', mockBearerToken(h.checkerA))
      .send({ decision: 'APPROVED', reason: 'independent decision', expectedVersion: 1 })
      .expect(200);
    expect(approved.body.status).toBe('APPROVED');

    await request(app.getHttpServer())
      .post(`/api/v1/approval-requests/${created.body.id}/decisions`)
      .set('Authorization', mockBearerToken(h.checkerA))
      .send({ decision: 'APPROVED', reason: 'stale version conflict', expectedVersion: 1 })
      .expect(409)
      .expect((res) => expect(res.body.code).toBe('INVALID_STATE_TRANSITION'));
  });

  it('SEC-04: webhook signature validation and idempotent replay persist in PostgreSQL', async () => {
    const body = { ref: 'DEMO-001', amount: '500000' };
    const rawBody = JSON.stringify(body);
    const sig = h.webhook.signForTest(rawBody);

    await request(app.getHttpServer())
      .post('/api/v1/integrations/sandbox-bank/callbacks')
      .set('Idempotency-Key', 'key-http-1')
      .set('X-Signature', '0000deadbeef')
      .send(rawBody)
      .expect(401);

    const first = await request(app.getHttpServer())
      .post('/api/v1/integrations/sandbox-bank/callbacks')
      .set('Idempotency-Key', 'key-http-1')
      .set('X-Signature', sig)
      .send(rawBody)
      .expect(202);
    expect(first.body.replayed).toBe(false);

    const replay = await request(app.getHttpServer())
      .post('/api/v1/integrations/sandbox-bank/callbacks')
      .set('Idempotency-Key', 'key-http-1')
      .set('X-Signature', sig)
      .send(rawBody)
      .expect(202);
    expect(replay.body.replayed).toBe(true);
    expect(replay.body.ackId).toBe(first.body.ackId);

    const count = await h.prisma.webhookDelivery.count();
    expect(count).toBe(1);
  });

  it('returns 422 on invalid request body without leaking internals', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/v1/approval-requests')
      .set('Authorization', mockBearerToken(h.makerA))
      .send({ officeId: '', domainAction: 'x' })
      .expect(422);
    expect(res.body.code).toBe('VALIDATION_ERROR');
    expect(res.body.correlationId).toBeTruthy();
    expect(JSON.stringify(res.body)).not.toContain('at Object');
  });
});