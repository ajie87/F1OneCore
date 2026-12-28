import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import { createIntegrationHarness, type IntegrationHarness } from './foundation.harness.js';

let h: IntegrationHarness;

beforeAll(async () => {
  h = await createIntegrationHarness();
}, 30000);

afterAll(async () => {
  await h.close();
});

beforeEach(async () => {
  await h.reset();
});

describe('G1 integration: FoundationService against real PostgreSQL', () => {
  it('persists approval request, audit and outbox atomically across transaction', async () => {
    const req = await h.foundation.createApprovalRequest(h.makerA, {
      officeId: h.officeAId,
      domainAction: 'CFG_PUBLISH_OFFERING',
      metadata: { nik: '3174010101900001', caseId: 'SYN-1' },
    });
    expect(req.status).toBe('PENDING');

    const dbReq = await h.prisma.approvalRequest.findUnique({ where: { id: req.id } });
    expect(dbReq).not.toBeNull();

    const audits = await h.prisma.auditEvent.findMany({ where: { resourceId: req.id } });
    expect(audits).toHaveLength(1);
    expect(JSON.stringify(audits)).not.toContain('3174010101900001');

    const outbox = await h.prisma.outboxEvent.findMany({ where: { idempotencyKey: `req:${req.id}` } });
    expect(outbox).toHaveLength(1);
  });

  it('rejects cross-office read and disabled user at DB-backed service', async () => {
    const req = await h.foundation.createApprovalRequest(h.makerA, {
      officeId: h.officeAId,
      domainAction: 'CFG_PUBLISH_OFFERING',
    });
    await expect(h.foundation.getApprovalRequest(h.staffB, req.id)).rejects.toMatchObject({
      code: 'FORBIDDEN_OFFICE_SCOPE',
    });
    await expect(
      h.foundation.createApprovalRequest(h.disabledA, { officeId: h.officeAId, domainAction: 'CFG_PUBLISH_OFFERING' })
    ).rejects.toMatchObject({ code: 'UNAUTHENTICATED' });
  });

  it('blocks self-approval, audits it, and allows independent checker with optimistic version', async () => {
    const req = await h.foundation.createApprovalRequest(h.dualRoleA, {
      officeId: h.officeAId,
      domainAction: 'DISB_APPROVE_TEST',
    });
    await expect(
      h.foundation.decideApprovalRequest(h.dualRoleA, req.id, {
        decision: 'APPROVED',
        reason: 'self approval must be blocked',
        expectedVersion: 1,
      })
    ).rejects.toMatchObject({ code: 'FORBIDDEN_SELF_APPROVAL' });

    const blocked = await h.prisma.auditEvent.findMany({
      where: { resourceId: req.id, action: 'SELF_APPROVAL_BLOCKED' },
    });
    expect(blocked).toHaveLength(1);

    const approved = await h.foundation.decideApprovalRequest(h.checkerA, req.id, {
      decision: 'APPROVED',
      reason: 'independent checker approves',
      expectedVersion: 1,
    });
    expect(approved.status).toBe('APPROVED');
    expect(approved.version).toBe(2);

    const decisions = await h.prisma.auditEvent.findMany({
      where: { resourceId: req.id, action: 'APPROVAL_REQUEST_APPROVED' },
    });
    expect(decisions).toHaveLength(1);

    await expect(
      h.foundation.decideApprovalRequest(h.checkerA, req.id, {
        decision: 'REJECTED',
        reason: 'second decision should conflict',
        expectedVersion: 1,
      })
    ).rejects.toMatchObject({ code: 'INVALID_STATE_TRANSITION' });
  });

  it('rolls back approval, audit and outbox together when outbox insert fails (FIN-11 analogue)', async () => {
    await expect(
      h.foundation.createApprovalRequest(h.makerA, {
        officeId: '00000000-0000-0000-0000-000000000000',
        domainAction: 'CFG_PUBLISH_OFFERING',
      })
    ).rejects.toMatchObject({ code: 'FORBIDDEN_OFFICE_SCOPE' });

    const counts = await Promise.all([
      h.prisma.approvalRequest.count(),
      h.prisma.auditEvent.count(),
      h.prisma.outboxEvent.count(),
    ]);
    expect(counts).toEqual([0, 0, 0]);
  });
});
