import { randomUUID } from 'node:crypto';
import type { ActorContext, CreateApprovalRequestInput, DecideApprovalRequestInput } from '@fincore/contracts';
import { DomainError } from '@fincore/contracts';
import { createPrismaClient, type PrismaClient } from '@fincore/database';
import { FoundationService, type FoundationRepository } from '../../apps/api/src/modules/foundation/foundation.service.js';
import type { ApprovalRule } from '../../apps/api/src/modules/foundation/approval-policy.js';
import { PrismaFoundationRepository } from '../../apps/api/src/modules/foundation/prisma-foundation.repository.js';
import { WebhookService } from '../../apps/api/src/modules/integration/webhook.service.js';
import { PrismaWebhookRepository } from '../../apps/api/src/modules/integration/prisma-webhook.repository.js';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { createApp } from '../../apps/api/src/main.js';

export const TEST_DB_URL =
  process.env.TEST_DATABASE_URL ??
  'postgresql://fincore_test:fincore_test_disposable@127.0.0.1:5433/fincore_test?schema=public';

export interface IntegrationHarness {
  prisma: PrismaClient;
  foundation: FoundationService;
  webhook: WebhookService;
  officeAId: string;
  officeBId: string;
  makerA: ActorContext;
  checkerA: ActorContext;
  dualRoleA: ActorContext;
  staffB: ActorContext;
  disabledA: ActorContext;
  opsAdminA: ActorContext;
  auditorA: ActorContext;
  close(): Promise<void>;
  reset(): Promise<void>;
}

export const TEST_OPS_SCOPE = 'scope-int-test';

async function truncateAll(prisma: PrismaClient): Promise<void> {
  await prisma.$executeRawUnsafe(
    'TRUNCATE TABLE "backup_restore_evidence", "incident", "job_run", "webhook_delivery", "outbox_event", "audit_event", "approval_request", "approval_delegation", "approval_rule", "user_office", "iam_user", "office" CASCADE'
  );
}

export async function createIntegrationHarness(): Promise<IntegrationHarness> {
  const prisma = createPrismaClient(TEST_DB_URL);
  const repo = new PrismaFoundationRepository(prisma);

  const officeA = randomUUID();
  const officeB = randomUUID();
  const makerUserId = randomUUID();
  const checkerUserId = randomUUID();
  const staffBUserId = randomUUID();
  const disabledUserId = randomUUID();
  const dualRoleUserId = randomUUID();
  const opsAdminUserId = randomUUID();
  const auditorUserId = randomUUID();

  async function seed(): Promise<void> {
    await truncateAll(prisma);
    await repo.insertOffice({ id: officeA, code: `A-${officeA.slice(0, 8)}`, name: 'Cabang A Synthetic', timezone: 'Asia/Jakarta' });
    await repo.insertOffice({ id: officeB, code: `B-${officeB.slice(0, 8)}`, name: 'Cabang B Synthetic', timezone: 'Asia/Jakarta' });

    await repo.insertUser({ id: makerUserId, oidcSubject: `oidc-${makerUserId}`, status: 'ACTIVE', mfaEnforced: true });
    await repo.insertUser({ id: checkerUserId, oidcSubject: `oidc-${checkerUserId}`, status: 'ACTIVE', mfaEnforced: true });
    await repo.insertUser({ id: staffBUserId, oidcSubject: `oidc-${staffBUserId}`, status: 'ACTIVE', mfaEnforced: true });
    await repo.insertUser({ id: disabledUserId, oidcSubject: `oidc-${disabledUserId}`, status: 'DISABLED', mfaEnforced: true });
    await repo.insertUser({ id: dualRoleUserId, oidcSubject: `oidc-${dualRoleUserId}`, status: 'ACTIVE', mfaEnforced: true });
    await repo.insertUser({ id: opsAdminUserId, oidcSubject: `oidc-${opsAdminUserId}`, status: 'ACTIVE', mfaEnforced: true });
    await repo.insertUser({ id: auditorUserId, oidcSubject: `oidc-${auditorUserId}`, status: 'ACTIVE', mfaEnforced: true });

    await repo.insertUserOffice({ id: randomUUID(), userId: makerUserId, officeId: officeA, roleCode: 'branch_maker' });
    await repo.insertUserOffice({ id: randomUUID(), userId: checkerUserId, officeId: officeA, roleCode: 'branch_checker' });
    await repo.insertUserOffice({ id: randomUUID(), userId: dualRoleUserId, officeId: officeA, roleCode: 'branch_maker' });
    await repo.insertUserOffice({ id: randomUUID(), userId: dualRoleUserId, officeId: officeA, roleCode: 'branch_checker' });
    await repo.insertUserOffice({ id: randomUUID(), userId: staffBUserId, officeId: officeB, roleCode: 'branch_maker' });
    await repo.insertUserOffice({ id: randomUUID(), userId: staffBUserId, officeId: officeB, roleCode: 'branch_checker' });
    await repo.insertUserOffice({ id: randomUUID(), userId: opsAdminUserId, officeId: officeA, roleCode: 'system_admin' });
    await repo.insertUserOffice({ id: randomUUID(), userId: auditorUserId, officeId: officeA, roleCode: 'auditor' });

    const approvalRule: ApprovalRule = {
      id: randomUUID(),
      officeId: officeA,
      domainAction: 'DISB_APPROVE_TEST',
      tier: 'TIER-1',
      checkerRole: 'branch_checker',
      minAmount: '0',
      maxAmount: '15000000',
      version: 'demo-v1',
      active: true,
    };
    await repo.insertApprovalRule(approvalRule);
  }

  await seed();

  const foundation = new FoundationService(new PrismaFoundationRepository(prisma));
  const webhook = new WebhookService('synthetic-integration-secret-0123456789', new PrismaWebhookRepository(prisma));

  return {
    prisma,
    foundation,
    webhook,
    officeAId: officeA,
    officeBId: officeB,
    makerA: {
      userId: makerUserId,
      oidcSubject: `oidc-${makerUserId}`,
      status: 'ACTIVE',
      officeIds: [officeA],
      roles: ['branch_maker'],
      correlationId: 'corr-int-maker-a',
    },
    checkerA: {
      userId: checkerUserId,
      oidcSubject: `oidc-${checkerUserId}`,
      status: 'ACTIVE',
      officeIds: [officeA],
      roles: ['branch_checker'],
      correlationId: 'corr-int-checker-a',
    },
    dualRoleA: {
      userId: dualRoleUserId,
      oidcSubject: `oidc-${dualRoleUserId}`,
      status: 'ACTIVE',
      officeIds: [officeA],
      roles: ['branch_maker', 'branch_checker'],
      correlationId: 'corr-int-dual-a',
    },
    staffB: {
      userId: staffBUserId,
      oidcSubject: `oidc-${staffBUserId}`,
      status: 'ACTIVE',
      officeIds: [officeB],
      roles: ['branch_maker', 'branch_checker'],
      correlationId: 'corr-int-staff-b',
    },
    disabledA: {
      userId: disabledUserId,
      oidcSubject: `oidc-${disabledUserId}`,
      status: 'DISABLED',
      officeIds: [officeA],
      roles: ['branch_maker'],
      correlationId: 'corr-int-disabled-a',
    },
    opsAdminA: {
      userId: opsAdminUserId,
      oidcSubject: `oidc-${opsAdminUserId}`,
      status: 'ACTIVE',
      officeIds: [officeA],
      roles: ['system_admin'],
      correlationId: 'corr-int-ops-admin',
    },
    auditorA: {
      userId: auditorUserId,
      oidcSubject: `oidc-${auditorUserId}`,
      status: 'ACTIVE',
      officeIds: [officeA],
      roles: ['auditor'],
      correlationId: 'corr-int-auditor',
    },
    async reset(): Promise<void> {
      await seed();
    },
    async close(): Promise<void> {
      await prisma.$disconnect();
    },
  };
}

export function mockBearerToken(actor: ActorContext): string {
  return `Bearer ${actor.userId}|${actor.officeIds.join(',')}|${actor.roles.join(',')}|${actor.status}`;
}

export async function createHttpApp(harness: IntegrationHarness): Promise<INestApplication> {
  process.env.NODE_ENV = 'test';
  return createApp({
    databaseUrl: TEST_DB_URL,
    webhookSigningSecret: 'synthetic-integration-secret-0123456789',
    opsScopeKey: TEST_OPS_SCOPE,
    oidc: { mockMode: true },
  });
}

export { request, DomainError, randomUUID };
export type { ActorContext, CreateApprovalRequestInput, DecideApprovalRequestInput };
export type { FoundationRepository };
