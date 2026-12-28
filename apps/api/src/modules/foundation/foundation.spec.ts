import { describe, expect, it } from 'vitest';
import { DomainError, type ActorContext } from '@fincore/contracts';
import { assertDemoModeAllowed, parseDecimalString } from '@fincore/domain-finance';
import { FoundationService } from './foundation.service.js';
import { InMemoryFoundationRepository } from './in-memory-foundation.repository.js';
import { WebhookService, InMemoryWebhookRepository } from '../integration/webhook.service.js';
import { resolveApprovalPolicy } from './approval-policy.js';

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
    const health = svc.getHealth('corr-health-1', 'unavailable');
    expect(health.status).toBe('degraded');
    expect(health.database).toBe('unavailable');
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

  it('IAM-01: filters approval list by actor office scope and rejects missing maker role', async () => {
    const svc = newService();
    const officeARequest = await svc.createApprovalRequest(makerA, {
      officeId: 'OFFICE-A',
      domainAction: 'CFG_PUBLISH_OFFERING',
    });

    await expect(
      svc.createApprovalRequest(checkerA, {
        officeId: 'OFFICE-A',
        domainAction: 'CFG_PUBLISH_OFFERING',
      })
    ).rejects.toMatchObject({ code: 'FORBIDDEN_ROLE' });

    const officeAItems = await svc.listApprovalRequests(makerA);
    expect(officeAItems).toHaveLength(1);
    expect(officeAItems[0]?.id).toBe(officeARequest.id);

    const officeBItems = await svc.listApprovalRequests(staffB);
    expect(officeBItems).toHaveLength(0);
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

    const audits = await svc.listAuditEvents(dualRoleMakerA);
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

  it('IAM-02: resolves an active approval tier within decimal amount limits', () => {
    const decision = resolveApprovalPolicy({
      actor: checkerA,
      officeId: 'OFFICE-A',
      domainAction: 'DISB_APPROVE_TEST',
      amount: '12000000.50',
      rules: [
        {
          id: 'RULE-A-TIER-1',
          officeId: 'OFFICE-A',
          domainAction: 'DISB_APPROVE_TEST',
          tier: 'TIER-1',
          checkerRole: 'branch_checker',
          minAmount: '0',
          maxAmount: '15000000',
          version: 'demo-v1',
          active: true,
        },
      ],
    });

    expect(decision.tier).toBe('TIER-1');
    expect(decision.version).toBe('demo-v1');
  });

  it('IAM-02: fails closed when amount exceeds the active approval limit', () => {
    let error: unknown;
    try {
      resolveApprovalPolicy({
        actor: checkerA,
        officeId: 'OFFICE-A',
        domainAction: 'DISB_APPROVE_TEST',
        amount: '15000000.01',
        rules: [
          {
            id: 'RULE-A-TIER-1',
            officeId: 'OFFICE-A',
            domainAction: 'DISB_APPROVE_TEST',
            tier: 'TIER-1',
            checkerRole: 'branch_checker',
            minAmount: '0',
            maxAmount: '15000000',
            version: 'demo-v1',
            active: true,
          },
        ],
      });
    } catch (err) {
      error = err;
    }
    expect(error).toMatchObject({ code: 'FORBIDDEN_APPROVAL_LIMIT' });
  });

  it('IAM-02: accepts active delegation and rejects expired delegation', () => {
    const delegatedStaffB: ActorContext = { ...staffB, roles: ['branch_maker'] };
    const args = {
      actor: delegatedStaffB,
      officeId: 'OFFICE-B',
      domainAction: 'DISB_APPROVE_TEST',
      amount: '1000',
      rules: [
        {
          id: 'RULE-B-TIER-1',
          officeId: 'OFFICE-B',
          domainAction: 'DISB_APPROVE_TEST',
          tier: 'TIER-1',
          checkerRole: 'branch_checker',
          minAmount: '0',
          maxAmount: '10000',
          version: 'demo-v1',
          active: true,
        },
      ],
      delegations: [
        {
          delegatorUserId: 'manager-b',
          delegateUserId: delegatedStaffB.userId,
          officeId: 'OFFICE-B',
          roleCode: 'branch_checker',
          validFrom: '2026-12-01T00:00:00.000Z',
          validTo: '2027-01-01T00:00:00.000Z',
        },
      ],
      now: '2026-12-21T00:00:00.000Z',
    };

    expect(resolveApprovalPolicy(args).tier).toBe('TIER-1');
    let expiredError: unknown;
    try {
      resolveApprovalPolicy({ ...args, now: '2027-01-01T00:00:00.000Z' });
    } catch (err) {
      expiredError = err;
    }
    expect(expiredError).toMatchObject({ code: 'FORBIDDEN_APPROVAL_TIER' });
  });

  it('IAM-02: permits an active delegated checker to decide an amount approval', async () => {
    const repo = new InMemoryFoundationRepository();
    await repo.insertApprovalRule({
      id: 'RULE-B-TIER-1',
      officeId: 'OFFICE-B',
      domainAction: 'DISB_APPROVE_TEST',
      tier: 'TIER-1',
      checkerRole: 'branch_checker',
      minAmount: '0',
      maxAmount: '10000',
      version: 'demo-v1',
      active: true,
    });
    await repo.insertApprovalDelegation({
      delegatorUserId: 'manager-b',
      delegateUserId: staffB.userId,
      officeId: 'OFFICE-B',
      roleCode: 'branch_checker',
      validFrom: '2026-12-01T00:00:00.000Z',
      validTo: '2027-01-01T00:00:00.000Z',
    });
    const svc = new FoundationService(repo);
    const makerB: ActorContext = { ...staffB, userId: 'maker-b', roles: ['branch_maker'] };
    const delegatedChecker: ActorContext = { ...staffB, roles: ['branch_maker'] };
    const req = await svc.createApprovalRequest(makerB, {
      officeId: 'OFFICE-B',
      domainAction: 'DISB_APPROVE_TEST',
      amount: '1000',
    });

    const decided = await svc.decideApprovalRequest(delegatedChecker, req.id, {
      decision: 'APPROVED',
      reason: 'Active delegated checker review',
      expectedVersion: 1,
    });

    expect(decided.status).toBe('APPROVED');
    expect(decided.checkerUserId).toBe(delegatedChecker.userId);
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

    const audit = (await svc.listAuditEvents(makerA))[0];
    expect(audit).toBeDefined();
    const serialized = JSON.stringify(audit);
    expect(serialized).not.toContain('3174010101900001');
    expect(serialized).not.toContain('synthetic@example.local');
    expect(serialized).toContain('[REDACTED]');
    expect(serialized).toContain('branch-ok');
  });

  it('AUD-01: records sensitive reads, denied reads, and audit-log access without raw filter data', async () => {
    const svc = newService();
    const req = await svc.createApprovalRequest(makerA, {
      officeId: 'OFFICE-A',
      domainAction: 'CFG_PUBLISH_OFFERING',
    });

    await svc.getApprovalRequest(makerA, req.id);
    await expect(svc.getApprovalRequest(staffB, req.id)).rejects.toMatchObject({
      code: 'FORBIDDEN_OFFICE_SCOPE',
    });

    const readEvents = await svc.listAuditEvents(makerA, { action: 'APPROVAL_REQUEST_READ' });
    expect(readEvents.some((event) => event.resourceId === req.id)).toBe(true);

    const allEvents = await svc.listAuditEvents(makerA);
    expect(allEvents.some((event) => event.action === 'APPROVAL_REQUEST_READ_DENIED')).toBe(true);
    expect(allEvents.some((event) => event.action === 'AUDIT_EVENTS_READ')).toBe(true);
    expect(JSON.stringify(allEvents)).not.toContain('password');
    expect(JSON.stringify(allEvents)).not.toContain('authorization');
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
