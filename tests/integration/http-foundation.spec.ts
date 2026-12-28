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

  it('IAM-01: denies cross-office create and isolates approval list by office', async () => {
    await request(app.getHttpServer())
      .post('/api/v1/approval-requests')
      .set('Authorization', mockBearerToken(h.makerA))
      .send({ officeId: h.officeBId, domainAction: 'CFG_PUBLISH_OFFERING' })
      .expect(403)
      .expect((res) => expect(res.body.code).toBe('FORBIDDEN_OFFICE_SCOPE'));

    const officeARequest = await request(app.getHttpServer())
      .post('/api/v1/approval-requests')
      .set('Authorization', mockBearerToken(h.makerA))
      .send({ officeId: h.officeAId, domainAction: 'CFG_PUBLISH_OFFERING' })
      .expect(201);

    await request(app.getHttpServer())
      .post('/api/v1/approval-requests')
      .set('Authorization', mockBearerToken(h.staffB))
      .send({ officeId: h.officeBId, domainAction: 'CFG_PUBLISH_OFFERING' })
      .expect(201);

    const officeAList = await request(app.getHttpServer())
      .get('/api/v1/approval-requests')
      .set('Authorization', mockBearerToken(h.makerA))
      .expect(200);
    expect(officeAList.body.items).toHaveLength(1);
    expect(officeAList.body.items[0].id).toBe(officeARequest.body.id);
    expect(officeAList.body.items[0].officeId).toBe(h.officeAId);

    const officeBList = await request(app.getHttpServer())
      .get('/api/v1/approval-requests')
      .set('Authorization', mockBearerToken(h.staffB))
      .expect(200);
    expect(officeBList.body.items).toHaveLength(1);
    expect(officeBList.body.items[0].officeId).toBe(h.officeBId);
  });

  it('IAM-01: denies create when actor lacks branch_maker role', async () => {
    await request(app.getHttpServer())
      .post('/api/v1/approval-requests')
      .set('Authorization', mockBearerToken(h.checkerA))
      .send({ officeId: h.officeAId, domainAction: 'CFG_PUBLISH_OFFERING' })
      .expect(403)
      .expect((res) => expect(res.body.code).toBe('FORBIDDEN_ROLE'));
  });

  it('IAM-01: ignores forged office and role claims and resolves authorization from IAM database', async () => {
    const forgedOfficeToken = mockBearerToken({
      ...h.makerA,
      officeIds: [h.officeBId],
    });
    await request(app.getHttpServer())
      .post('/api/v1/approval-requests')
      .set('Authorization', forgedOfficeToken)
      .send({ officeId: h.officeBId, domainAction: 'CFG_PUBLISH_OFFERING' })
      .expect(403)
      .expect((res) => expect(res.body.code).toBe('FORBIDDEN_OFFICE_SCOPE'));

    const forgedRoleToken = mockBearerToken({
      ...h.makerA,
      roles: ['branch_checker'],
    });
    await request(app.getHttpServer())
      .post('/api/v1/approval-requests')
      .set('Authorization', forgedRoleToken)
      .send({ officeId: h.officeAId, domainAction: 'CFG_PUBLISH_OFFERING' })
      .expect(201);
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
      .set('Idempotency-Key', 'invalid key with spaces')
      .set('X-Signature', sig)
      .send(rawBody)
      .expect(422)
      .expect((res) => expect(res.body.code).toBe('VALIDATION_ERROR'));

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

  it('IAM-02: enforces decimal approval limit and persists immutable policy snapshot', async () => {
    const created = await request(app.getHttpServer())
      .post('/api/v1/approval-requests')
      .set('Authorization', mockBearerToken(h.dualRoleA))
      .send({ officeId: h.officeAId, domainAction: 'DISB_APPROVE_TEST', amount: '12000000.50' })
      .expect(201);

    expect(created.body.amount).toBe('12000000.50');
    expect(created.body.approvalTier).toBe('TIER-1');
    expect(created.body.approvalPolicyVersion).toBe('demo-v1');
    expect(created.body.approvalCheckerRole).toBe('branch_checker');

    const row = await h.prisma.approvalRequest.findUnique({ where: { id: created.body.id } });
    expect(row?.amount?.toFixed(2)).toBe('12000000.50');
    expect(row?.approvalTier).toBe('TIER-1');

    await request(app.getHttpServer())
      .post('/api/v1/approval-requests')
      .set('Authorization', mockBearerToken(h.makerA))
      .send({ officeId: h.officeAId, domainAction: 'DISB_APPROVE_TEST', amount: '15000000.01' })
      .expect(403)
      .expect((res) => expect(res.body.code).toBe('FORBIDDEN_APPROVAL_LIMIT'));

    await request(app.getHttpServer())
      .post(`/api/v1/approval-requests/${created.body.id}/decisions`)
      .set('Authorization', mockBearerToken(h.dualRoleA))
      .send({ decision: 'APPROVED', reason: 'self approval attempt', expectedVersion: 1 })
      .expect(403)
      .expect((res) => expect(res.body.code).toBe('FORBIDDEN_SELF_APPROVAL'));

    const approved = await request(app.getHttpServer())
      .post(`/api/v1/approval-requests/${created.body.id}/decisions`)
      .set('Authorization', mockBearerToken(h.checkerA))
      .send({ decision: 'APPROVED', reason: 'independent policy check', expectedVersion: 1 })
      .expect(200);
    expect(approved.body.status).toBe('APPROVED');

    const auditCount = await h.prisma.auditEvent.count({ where: { resourceId: created.body.id } });
    expect(auditCount).toBe(3);
    const auditPayloads = await h.prisma.outboxEvent.findMany({ where: { topic: { startsWith: 'foundation.approval.' } } });
    expect(auditPayloads.filter((event) => (event.payloadJson as { approvalRequestId?: string }).approvalRequestId === created.body.id)).toHaveLength(2);
  });

  it('AUD-01: exposes actor-scoped audit events with filters and redacted PII', async () => {
    await request(app.getHttpServer())
      .post('/api/v1/approval-requests')
      .set('Authorization', mockBearerToken(h.makerA))
      .send({
        officeId: h.officeAId,
        domainAction: 'CUS_KYC_REVIEW',
        metadata: { nik: '3174010101900001', email: 'synthetic@example.local', safeField: 'audit-safe' },
      })
      .expect(201);

    await request(app.getHttpServer())
      .post('/api/v1/approval-requests')
      .set('Authorization', mockBearerToken(h.staffB))
      .send({ officeId: h.officeBId, domainAction: 'CFG_PUBLISH_OFFERING' })
      .expect(201);

    const officeAEvents = await request(app.getHttpServer())
      .get('/api/v1/audit-events')
      .set('Authorization', mockBearerToken(h.makerA))
      .expect(200);
    expect(officeAEvents.body.items).toHaveLength(1);
    expect(officeAEvents.body.items[0].officeId).toBe(h.officeAId);
    expect(JSON.stringify(officeAEvents.body)).not.toContain('3174010101900001');
    expect(JSON.stringify(officeAEvents.body)).not.toContain('synthetic@example.local');
    expect(JSON.stringify(officeAEvents.body)).toContain('[REDACTED]');

    await request(app.getHttpServer())
      .get('/api/v1/audit-events')
      .query({ officeId: h.officeBId })
      .set('Authorization', mockBearerToken(h.makerA))
      .expect(403)
      .expect((res) => expect(res.body.code).toBe('FORBIDDEN_OFFICE_SCOPE'));

    const filtered = await request(app.getHttpServer())
      .get('/api/v1/audit-events')
      .query({ action: 'APPROVAL_REQUEST_CREATED', resourceType: 'approval_request' })
      .set('Authorization', mockBearerToken(h.makerA))
      .expect(200);
    expect(filtered.body.items).toHaveLength(1);
    expect(filtered.body.items[0].action).toBe('APPROVAL_REQUEST_CREATED');

    await request(app.getHttpServer())
      .get('/api/v1/audit-events')
      .set('Authorization', mockBearerToken(h.disabledA))
      .expect(401);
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
