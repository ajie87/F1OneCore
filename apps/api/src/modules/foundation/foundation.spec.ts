import { describe, expect, it } from 'vitest';
import { DomainError, type ActorContext } from '@fincore/contracts';
import { assertDemoModeAllowed, parseDecimalString } from '@fincore/domain-finance';
import { FoundationService } from './foundation.service.js';
import { InMemoryFoundationRepository } from './in-memory-foundation.repository.js';
import { WebhookService, InMemoryWebhookRepository } from '../integration/webhook.service.js';

const makerA: ActorContext = {
  userId: 'user-maker-a',
  oidcSubject: 'oidc-maker-a',
  status: 'ACTIVE',
  officeIds: ['OFFICE-A'],
  roles: ['branch_maker'],
  correlationId: 'corr-001',
};

const checkerA: ActorContext = {
  userId: 'user-checker-a',
  oidcSubject: 'oidc-checker-a',
  status: 'ACTIVE',
  officeIds: ['OFFICE-A'],
  roles: ['branch_checker'],
  correlationId: 'corr-002',
};

const dualRoleMakerA: ActorContext = {
  ...makerA,
  roles: ['branch_maker', 'branch_checker'],
  correlationId: 'corr-003',
};

const staffB: ActorContext = {
  userId: 'user-staff-b',
  oidcSubject: 'oidc-staff-b',
  status: 'ACTIVE',
  officeIds: ['OFFICE-B'],
  roles: ['branch_maker', 'branch_checker'],
  correlationId: 'corr-004',
};

const disabledUser: ActorContext = {
  ...makerA,
  status: 'DISABLED',
  correlationId: 'corr-005',
};

function newService(): FoundationService {
  return new FoundationService(new InMemoryFoundationRepository());
}

describe('Gate G1 Foundation Vertical Slice (IAM-01, IAM-02, AUD-01, OPS-01, INT-01)', () => {
  it('OPS-01: returns health status with Asia/Jakarta timezone and correlationId', () => {
    const svc = newService();
    const health = svc.getHealth('corr-health-1', false);
    expect(health.status).toBe('ok');
    expect(health.timezone).toBe('Asia/Jakarta');
    expect(health.correlationId).toBe('corr-health-1');
  });

  it('TC-IAM-01 / SEC-01: denies cross-office read/write and disabled users', async () => {
    const svc = newService();
    const req = await svc.createApprovalRequest(makerA, {
      officeId: 'OFFICE-A',
      domainAction: 'CFG_PUBLISH_OFFERING',
    });

    await expect(svc.getApprovalRequest(staffB, req.id)).rejects.toMatchObject({
      code: 'FORBIDDEN_OFFICE_SCOPE',
    });

    await expect(
      svc.createApprovalRequest(disabledUser, {
        officeId: 'OFFICE-A',
        domainAction: 'CFG_PUBLISH_OFFERING',
      })
    ).rejects.toBeInstanceOf(DomainError);
  });

  it('TC-IAM-02 / SEC-02: blocks self-approval even with dual roles and records audit evidence', async () => {
    const svc = newService();
    const req = await svc.createApprovalRequest(dualRoleMakerA, {
      officeId: 'OFFICE-A',
      domainAction: 'DISB_APPROVE_TEST',
    });

    await expect(
      svc.decideApprovalRequest(dualRoleMakerA, req.id, {
        decision: 'APPROVED',
        reason: 'Attempting self approval',
        expectedVersion: 1,
      })
    ).rejects.toMatchObject({ code: 'FORBIDDEN_SELF_APPROVAL' });

    const audits = await svc.listAuditEvents();
    expect(audits.some((a) => a.action === 'SELF_APPROVAL_BLOCKED')).toBe(true);

    const approved = await svc.decideApprovalRequest(checkerA, req.id, {
      decision: 'APPROVED',
      reason: 'Verified independently by checker',
      expectedVersion: 1,
    });
    expect(approved.status).toBe('APPROVED');
    expect(approved.checkerUserId).toBe(checkerA.userId);
    expect((await svc.listOutboxEvents()).length).toBe(2);
  });

  it('TC-AUD-01 / SEC-05: redacts PII fields from audit event diffs', async () => {
    const svc = newService();
    await svc.createApprovalRequest(makerA, {
      officeId: 'OFFICE-A',
      domainAction: 'CUS_KYC_REVIEW',
      metadata: {
        nik: '3174010101900001',
        email: 'synthetic@example.local',
        safeField: 'branch-ok',
      },
    });

    const audit = (await svc.listAuditEvents())[0];
    expect(audit).toBeDefined();
    const serialized = JSON.stringify(audit);
    expect(serialized).not.toContain('3174010101900001');
    expect(serialized).not.toContain('synthetic@example.local');
    expect(serialized).toContain('[REDACTED]');
    expect(serialized).toContain('branch-ok');
  });

  it('TC-INT-01 / SEC-04: rejects invalid webhook signature, deduplicates replay, and rejects payload mismatch', async () => {
    const wh = new WebhookService('synthetic-test-secret-key-0123456789', new InMemoryWebhookRepository());
    const body = JSON.stringify({ ref: 'DEMO-001', amount: '500000' });
    const sig = wh.signForTest(body);

    await expect(
      wh.acceptCallback({
        provider: 'sandbox-bank',
        idempotencyKey: 'key-1',
        rawBody: body,
        signatureHex: '0000deadbeef',
        correlationId: 'corr-wh-1',
      })
    ).rejects.toMatchObject({ code: 'INVALID_WEBHOOK_SIGNATURE' });

    const first = await wh.acceptCallback({
      provider: 'sandbox-bank',
      idempotencyKey: 'key-1',
      rawBody: body,
      signatureHex: sig,
      correlationId: 'corr-wh-2',
    });
    expect(first.replayed).toBe(false);

    const replay = await wh.acceptCallback({
      provider: 'sandbox-bank',
      idempotencyKey: 'key-1',
      rawBody: body,
      signatureHex: sig,
      correlationId: 'corr-wh-3',
    });
    expect(replay.replayed).toBe(true);
    expect(replay.ackId).toBe(first.ackId);

    const diffBody = JSON.stringify({ ref: 'DEMO-001', amount: '999999' });
    const diffSig = wh.signForTest(diffBody);
    await expect(
      wh.acceptCallback({
        provider: 'sandbox-bank',
        idempotencyKey: 'key-1',
        rawBody: diffBody,
        signatureHex: diffSig,
        correlationId: 'corr-wh-4',
      })
    ).rejects.toMatchObject({ statusCode: 409, code: 'IDEMPOTENCY_CONFLICT' });
  });

  it('ADR-004 guard: parses decimal strings and blocks DEMO_MODE in production', () => {
    expect(parseDecimalString('12000000.50').toFixed(2)).toBe('12000000.50');
    expect(() => parseDecimalString('12,000')).toThrow();
    expect(() => assertDemoModeAllowed('production', true)).toThrow();
  });
});