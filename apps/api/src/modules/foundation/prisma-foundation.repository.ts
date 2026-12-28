import { randomUUID } from 'node:crypto';
import { Prisma, type PrismaClient } from '@fincore/database';
import type {
  ApprovalRequestEntity,
  AuditEventEntity,
  FoundationRepository,
  OutboxEventEntity,
} from './foundation.service.js';
import type { ApprovalDelegation, ApprovalRule } from './approval-policy.js';

type DbClient = PrismaClient | Prisma.TransactionClient;

function toIso(value: Date): string {
  return value.toISOString();
}

export class PrismaFoundationRepository implements FoundationRepository {
  constructor(private readonly db: DbClient) {}

  async withTransaction<T>(fn: (tx: FoundationRepository) => Promise<T>): Promise<T> {
    if ('$transaction' in this.db) {
      const client = this.db as PrismaClient;
      return client.$transaction((tx) => fn(new PrismaFoundationRepository(tx)));
    }
    return fn(this);
  }

  async insertOffice(args: { id: string; code: string; name: string; timezone: string }): Promise<void> {
    await this.db.office.create({
      data: {
        id: args.id,
        code: args.code,
        name: args.name,
        timezone: args.timezone,
        isActive: true,
      },
    });
  }

  async insertUser(args: { id: string; oidcSubject: string; status: string; mfaEnforced: boolean }): Promise<void> {
    await this.db.user.create({
      data: {
        id: args.id,
        oidcSubject: args.oidcSubject,
        status: args.status,
        mfaEnforced: args.mfaEnforced,
      },
    });
  }

  async insertUserOffice(args: { id: string; userId: string; officeId: string; roleCode: string }): Promise<void> {
    await this.db.userOffice.create({
      data: args,
    });
  }

  async insertApprovalRule(rule: ApprovalRule): Promise<void> {
    await this.db.approvalRule.create({
      data: {
        id: rule.id,
        officeId: rule.officeId,
        domainAction: rule.domainAction,
        tier: rule.tier,
        checkerRole: rule.checkerRole,
        minAmount: new Prisma.Decimal(rule.minAmount),
        maxAmount: new Prisma.Decimal(rule.maxAmount),
        version: rule.version,
        active: rule.active,
      },
    });
  }

  async insertApprovalDelegation(delegation: ApprovalDelegation): Promise<void> {
    await this.db.approvalDelegation.create({
      data: {
        id: randomUUID(),
        delegatorUserId: delegation.delegatorUserId,
        delegateUserId: delegation.delegateUserId,
        officeId: delegation.officeId,
        roleCode: delegation.roleCode,
        validFrom: new Date(delegation.validFrom),
        validTo: new Date(delegation.validTo),
      },
    });
  }

  async listApprovalRules(args: { officeId: string; domainAction: string }): Promise<ApprovalRule[]> {
    const rows = await this.db.approvalRule.findMany({
      where: { officeId: args.officeId, domainAction: args.domainAction },
      orderBy: { createdAt: 'asc' },
    });
    return rows.map((row) => ({
      id: row.id,
      officeId: row.officeId,
      domainAction: row.domainAction,
      tier: row.tier,
      checkerRole: row.checkerRole,
      minAmount: row.minAmount.toString(),
      maxAmount: row.maxAmount.toString(),
      version: row.version,
      active: row.active,
    }));
  }

  async listApprovalDelegations(args: { officeId: string; delegateUserId: string }): Promise<ApprovalDelegation[]> {
    const rows = await this.db.approvalDelegation.findMany({
      where: { officeId: args.officeId, delegateUserId: args.delegateUserId },
      orderBy: { validFrom: 'asc' },
    });
    return rows.map((row) => ({
      delegatorUserId: row.delegatorUserId,
      delegateUserId: row.delegateUserId,
      officeId: row.officeId,
      roleCode: row.roleCode,
      validFrom: toIso(row.validFrom),
      validTo: toIso(row.validTo),
    }));
  }

  async insertApprovalRequest(entity: ApprovalRequestEntity): Promise<void> {
    await this.db.approvalRequest.create({
      data: {
        id: entity.id,
        officeId: entity.officeId,
        domainAction: entity.domainAction,
        amount: entity.amount === null ? null : new Prisma.Decimal(entity.amount),
        approvalRuleId: entity.approvalRuleId,
        approvalTier: entity.approvalTier,
        approvalPolicyVersion: entity.approvalPolicyVersion,
        approvalCheckerRole: entity.approvalCheckerRole,
        makerUserId: entity.makerUserId,
        checkerUserId: entity.checkerUserId,
        status: entity.status,
        decisionReason: entity.decisionReason,
        version: entity.version,
        createdAt: new Date(entity.createdAt),
        decidedAt: entity.decidedAt ? new Date(entity.decidedAt) : null,
      },
    });
  }

  async findApprovalRequest(id: string): Promise<ApprovalRequestEntity | null> {
    const row = await this.db.approvalRequest.findUnique({ where: { id } });
    if (!row) return null;
    return {
      id: row.id,
      officeId: row.officeId,
      domainAction: row.domainAction,
      amount: row.amount?.toString() ?? null,
      approvalRuleId: row.approvalRuleId,
      approvalTier: row.approvalTier,
      approvalPolicyVersion: row.approvalPolicyVersion,
      approvalCheckerRole: row.approvalCheckerRole,
      makerUserId: row.makerUserId,
      checkerUserId: row.checkerUserId,
      status: row.status as ApprovalRequestEntity['status'],
      decisionReason: row.decisionReason,
      version: row.version,
      createdAt: toIso(row.createdAt),
      decidedAt: row.decidedAt ? toIso(row.decidedAt) : null,
    };
  }

  async listApprovalRequests(args: {
    officeIds: readonly string[];
    status?: ApprovalRequestEntity['status'];
  }): Promise<ApprovalRequestEntity[]> {
    if (args.officeIds.length === 0) return [];
    const rows = await this.db.approvalRequest.findMany({
      where: {
        officeId: { in: [...args.officeIds] },
        ...(args.status ? { status: args.status } : {}),
      },
      orderBy: { createdAt: 'desc' },
    });
    return rows.map((row) => ({
      id: row.id,
      officeId: row.officeId,
      domainAction: row.domainAction,
      amount: row.amount?.toString() ?? null,
      approvalRuleId: row.approvalRuleId,
      approvalTier: row.approvalTier,
      approvalPolicyVersion: row.approvalPolicyVersion,
      approvalCheckerRole: row.approvalCheckerRole,
      makerUserId: row.makerUserId,
      checkerUserId: row.checkerUserId,
      status: row.status as ApprovalRequestEntity['status'],
      decisionReason: row.decisionReason,
      version: row.version,
      createdAt: toIso(row.createdAt),
      decidedAt: row.decidedAt ? toIso(row.decidedAt) : null,
    }));
  }

  async updateApprovalRequest(entity: ApprovalRequestEntity): Promise<boolean> {
    const result = await this.db.approvalRequest.updateMany({
      where: {
        id: entity.id,
        version: entity.version - 1,
        status: 'PENDING',
      },
      data: {
        checkerUserId: entity.checkerUserId,
        status: entity.status,
        decisionReason: entity.decisionReason,
        version: entity.version,
        decidedAt: entity.decidedAt ? new Date(entity.decidedAt) : null,
      },
    });
    return result.count === 1;
  }

  async insertAuditEvent(entity: AuditEventEntity): Promise<void> {
    await this.db.auditEvent.create({
      data: {
        id: entity.id,
        officeId: entity.officeId,
        actorId: entity.actorId,
        correlationId: entity.correlationId,
        action: entity.action,
        resourceType: entity.resourceType,
        resourceId: entity.resourceId,
        reason: entity.reason,
        redactedDiff: (entity.redactedDiff ?? undefined) as Prisma.InputJsonValue | undefined,
        createdAt: new Date(entity.createdAt),
      },
    });
  }

  async listAuditEvents(args: {
    officeIds: readonly string[];
    officeId?: string;
    action?: string;
    resourceType?: string;
  }): Promise<AuditEventEntity[]> {
    const officeIds = args.officeId ? [args.officeId] : [...args.officeIds];
    if (officeIds.length === 0) return [];
    const rows = await this.db.auditEvent.findMany({
      where: {
        officeId: { in: officeIds },
        ...(args.action ? { action: args.action } : {}),
        ...(args.resourceType ? { resourceType: args.resourceType } : {}),
      },
      orderBy: { createdAt: 'asc' },
    });
    return rows.map((row) => ({
      id: row.id,
      officeId: row.officeId,
      actorId: row.actorId,
      correlationId: row.correlationId,
      action: row.action,
      resourceType: row.resourceType,
      resourceId: row.resourceId,
      reason: row.reason,
      redactedDiff: (row.redactedDiff as Record<string, unknown> | null) ?? null,
      createdAt: toIso(row.createdAt),
    }));
  }

  async insertOutboxEvent(entity: OutboxEventEntity): Promise<void> {
    await this.db.outboxEvent.create({
      data: {
        id: entity.id,
        topic: entity.topic,
        idempotencyKey: entity.idempotencyKey,
        payloadHash: entity.payloadHash,
        payloadJson: entity.payloadJson as Prisma.InputJsonValue,
        status: entity.status,
        createdAt: new Date(entity.createdAt),
      },
    });
  }

  async listOutboxEvents(): Promise<OutboxEventEntity[]> {
    const rows = await this.db.outboxEvent.findMany({ orderBy: { createdAt: 'asc' } });
    return rows.map((row) => ({
      id: row.id,
      topic: row.topic,
      idempotencyKey: row.idempotencyKey,
      payloadHash: row.payloadHash,
      payloadJson: row.payloadJson as Record<string, unknown>,
      status: row.status as OutboxEventEntity['status'],
      createdAt: toIso(row.createdAt),
    }));
  }
}
