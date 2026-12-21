import type { Prisma, PrismaClient } from '@fincore/database';
import type {
  ApprovalRequestEntity,
  AuditEventEntity,
  FoundationRepository,
  OutboxEventEntity,
} from './foundation.service.js';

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

  async insertApprovalRequest(entity: ApprovalRequestEntity): Promise<void> {
    await this.db.approvalRequest.create({
      data: {
        id: entity.id,
        officeId: entity.officeId,
        domainAction: entity.domainAction,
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
      makerUserId: row.makerUserId,
      checkerUserId: row.checkerUserId,
      status: row.status as ApprovalRequestEntity['status'],
      decisionReason: row.decisionReason,
      version: row.version,
      createdAt: toIso(row.createdAt),
      decidedAt: row.decidedAt ? toIso(row.decidedAt) : null,
    };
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

  async listAuditEvents(officeId?: string): Promise<AuditEventEntity[]> {
    const rows = await this.db.auditEvent.findMany({
      where: officeId ? { officeId } : undefined,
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
