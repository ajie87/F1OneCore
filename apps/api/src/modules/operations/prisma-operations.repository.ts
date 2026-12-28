import { Prisma, type PrismaClient } from '@fincore/database';
import type {
  BackupEvidenceEntity,
  IncidentEntity,
  IncidentUpdateGuard,
  JobRunEntity,
  JobRunUpdateGuard,
  OperationsRepository,
} from './operations.service.js';
import type { AuditEventEntity, OutboxEventEntity } from '../foundation/foundation.service.js';
import type {
  BackupEvidenceOperation,
  BackupEvidenceStatus,
  IncidentCategory,
  IncidentSeverity,
  IncidentStatus,
  JobRunStatus,
} from '@fincore/contracts';

type DbClient = PrismaClient | Prisma.TransactionClient;

function toIso(value: Date): string {
  return value.toISOString();
}

function jsonOrDbNull(
  value: Record<string, unknown> | null
): Prisma.InputJsonValue | typeof Prisma.DbNull {
  return value === null ? Prisma.DbNull : (value as Prisma.InputJsonValue);
}

function mapJobRun(row: {
  id: string;
  scopeKey: string;
  jobName: string;
  runKey: string;
  status: string;
  requestedBy: string | null;
  correlationId: string | null;
  checkpoint: Prisma.JsonValue | null;
  attempt: number;
  leaseOwner: string | null;
  leaseExpiresAt: Date | null;
  lastError: string | null;
  startedAt: Date | null;
  completedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}): JobRunEntity {
  return {
    id: row.id,
    scopeKey: row.scopeKey,
    jobName: row.jobName,
    runKey: row.runKey,
    status: row.status as JobRunStatus,
    requestedBy: row.requestedBy,
    correlationId: row.correlationId,
    checkpoint: (row.checkpoint as Record<string, unknown> | null) ?? null,
    attempt: row.attempt,
    leaseOwner: row.leaseOwner,
    leaseExpiresAt: row.leaseExpiresAt ? toIso(row.leaseExpiresAt) : null,
    lastError: row.lastError,
    startedAt: row.startedAt ? toIso(row.startedAt) : null,
    completedAt: row.completedAt ? toIso(row.completedAt) : null,
    createdAt: toIso(row.createdAt),
    updatedAt: toIso(row.updatedAt),
  };
}

function mapIncident(row: {
  id: string;
  scopeKey: string;
  severity: string;
  category: string;
  status: string;
  title: string;
  summary: string | null;
  correlationId: string | null;
  openedBy: string;
  ownerUserId: string | null;
  acknowledgedBy: string | null;
  resolvedBy: string | null;
  containment: string | null;
  resolution: string | null;
  openedAt: Date;
  acknowledgedAt: Date | null;
  resolvedAt: Date | null;
  closedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}): IncidentEntity {
  return {
    id: row.id,
    scopeKey: row.scopeKey,
    severity: row.severity as IncidentSeverity,
    category: row.category as IncidentCategory,
    status: row.status as IncidentStatus,
    title: row.title,
    summary: row.summary,
    correlationId: row.correlationId,
    openedBy: row.openedBy,
    ownerUserId: row.ownerUserId,
    acknowledgedBy: row.acknowledgedBy,
    resolvedBy: row.resolvedBy,
    containment: row.containment,
    resolution: row.resolution,
    openedAt: toIso(row.openedAt),
    acknowledgedAt: row.acknowledgedAt ? toIso(row.acknowledgedAt) : null,
    resolvedAt: row.resolvedAt ? toIso(row.resolvedAt) : null,
    closedAt: row.closedAt ? toIso(row.closedAt) : null,
    createdAt: toIso(row.createdAt),
    updatedAt: toIso(row.updatedAt),
  };
}

function mapEvidence(row: {
  id: string;
  scopeKey: string;
  operation: string;
  status: string;
  sourceReference: string | null;
  targetReference: string | null;
  artifactSha256: string | null;
  toolVersion: string | null;
  rowCount: number | null;
  durationMs: number | null;
  metadata: Prisma.JsonValue | null;
  executedBy: string | null;
  correlationId: string | null;
  startedAt: Date;
  completedAt: Date | null;
  createdAt: Date;
}): BackupEvidenceEntity {
  return {
    id: row.id,
    scopeKey: row.scopeKey,
    operation: row.operation as BackupEvidenceOperation,
    status: row.status as BackupEvidenceStatus,
    sourceReference: row.sourceReference,
    targetReference: row.targetReference,
    artifactSha256: row.artifactSha256,
    toolVersion: row.toolVersion,
    rowCount: row.rowCount,
    durationMs: row.durationMs,
    metadata: (row.metadata as Record<string, unknown> | null) ?? null,
    executedBy: row.executedBy,
    correlationId: row.correlationId,
    startedAt: toIso(row.startedAt),
    completedAt: row.completedAt ? toIso(row.completedAt) : null,
    createdAt: toIso(row.createdAt),
  };
}

function countByStatus<K extends string>(keys: readonly K[], rows: readonly { status: string; count: number }[]): Record<K, number> {
  const out = Object.fromEntries(keys.map((key) => [key, 0])) as Record<K, number>;
  for (const row of rows) {
    if ((keys as readonly string[]).includes(row.status)) {
      out[row.status as K] = row.count;
    }
  }
  return out;
}

export class PrismaOperationsRepository implements OperationsRepository {
  constructor(private readonly db: DbClient) {}

  async withTransaction<T>(fn: (tx: OperationsRepository) => Promise<T>): Promise<T> {
    if ('$transaction' in this.db) {
      const client = this.db as PrismaClient;
      return client.$transaction((tx) => fn(new PrismaOperationsRepository(tx)));
    }
    return fn(this);
  }

  async insertJobRun(entity: JobRunEntity): Promise<void> {
    await this.db.jobRun.create({
      data: {
        id: entity.id,
        scopeKey: entity.scopeKey,
        jobName: entity.jobName,
        runKey: entity.runKey,
        status: entity.status,
        requestedBy: entity.requestedBy,
        correlationId: entity.correlationId,
        checkpoint: jsonOrDbNull(entity.checkpoint),
        attempt: entity.attempt,
        leaseOwner: entity.leaseOwner,
        leaseExpiresAt: entity.leaseExpiresAt ? new Date(entity.leaseExpiresAt) : null,
        lastError: entity.lastError,
        startedAt: entity.startedAt ? new Date(entity.startedAt) : null,
        completedAt: entity.completedAt ? new Date(entity.completedAt) : null,
        createdAt: new Date(entity.createdAt),
        updatedAt: new Date(entity.updatedAt),
      },
    });
  }

  async findJobRun(scopeKey: string, id: string): Promise<JobRunEntity | null> {
    const row = await this.db.jobRun.findFirst({ where: { id, scopeKey } });
    return row ? mapJobRun(row) : null;
  }

  async findJobRunByRunKey(scopeKey: string, jobName: string, runKey: string): Promise<JobRunEntity | null> {
    const row = await this.db.jobRun.findUnique({
      where: { scopeKey_jobName_runKey: { scopeKey, jobName, runKey } },
    });
    return row ? mapJobRun(row) : null;
  }

  async listJobRuns(args: {
    scopeKey: string;
    status?: string;
    jobName?: string;
    limit?: number;
  }): Promise<JobRunEntity[]> {
    const rows = await this.db.jobRun.findMany({
      where: {
        scopeKey: args.scopeKey,
        ...(args.status ? { status: args.status } : {}),
        ...(args.jobName ? { jobName: args.jobName } : {}),
      },
      orderBy: { createdAt: 'desc' },
      take: args.limit ?? 50,
    });
    return rows.map(mapJobRun);
  }

  async updateJobRun(entity: JobRunEntity, guard: JobRunUpdateGuard): Promise<boolean> {
    const result = await this.db.jobRun.updateMany({
      where: {
        id: entity.id,
        scopeKey: entity.scopeKey,
        status: guard.expectedStatus,
        attempt: guard.expectedAttempt,
        ...(guard.leaseOwner !== undefined ? { leaseOwner: guard.leaseOwner } : {}),
      },
      data: {
        status: entity.status,
        checkpoint: jsonOrDbNull(entity.checkpoint),
        attempt: entity.attempt,
        leaseOwner: entity.leaseOwner,
        leaseExpiresAt: entity.leaseExpiresAt ? new Date(entity.leaseExpiresAt) : null,
        lastError: entity.lastError,
        startedAt: entity.startedAt ? new Date(entity.startedAt) : null,
        completedAt: entity.completedAt ? new Date(entity.completedAt) : null,
        updatedAt: new Date(entity.updatedAt),
      },
    });
    return result.count === 1;
  }

  async countJobRunsByStatus(scopeKey: string): Promise<Record<JobRunStatus, number>> {
    const rows = await this.db.jobRun.groupBy({
      by: ['status'],
      where: { scopeKey },
      _count: { _all: true },
    });
    return countByStatus(
      ['QUEUED', 'RUNNING', 'SUCCEEDED', 'FAILED', 'CANCELLED'],
      rows.map((row) => ({ status: row.status, count: row._count._all }))
    );
  }

  async insertIncident(entity: IncidentEntity): Promise<void> {
    await this.db.incident.create({
      data: {
        id: entity.id,
        scopeKey: entity.scopeKey,
        severity: entity.severity,
        category: entity.category,
        status: entity.status,
        title: entity.title,
        summary: entity.summary,
        correlationId: entity.correlationId,
        openedBy: entity.openedBy,
        ownerUserId: entity.ownerUserId,
        acknowledgedBy: entity.acknowledgedBy,
        resolvedBy: entity.resolvedBy,
        containment: entity.containment,
        resolution: entity.resolution,
        openedAt: new Date(entity.openedAt),
        acknowledgedAt: entity.acknowledgedAt ? new Date(entity.acknowledgedAt) : null,
        resolvedAt: entity.resolvedAt ? new Date(entity.resolvedAt) : null,
        closedAt: entity.closedAt ? new Date(entity.closedAt) : null,
        createdAt: new Date(entity.createdAt),
        updatedAt: new Date(entity.updatedAt),
      },
    });
  }

  async findIncident(scopeKey: string, id: string): Promise<IncidentEntity | null> {
    const row = await this.db.incident.findFirst({ where: { id, scopeKey } });
    return row ? mapIncident(row) : null;
  }

  async listIncidents(args: {
    scopeKey: string;
    status?: string;
    severity?: string;
    category?: string;
    limit?: number;
  }): Promise<IncidentEntity[]> {
    const rows = await this.db.incident.findMany({
      where: {
        scopeKey: args.scopeKey,
        ...(args.status ? { status: args.status } : {}),
        ...(args.severity ? { severity: args.severity } : {}),
        ...(args.category ? { category: args.category } : {}),
      },
      orderBy: { openedAt: 'desc' },
      take: args.limit ?? 50,
    });
    return rows.map(mapIncident);
  }

  async updateIncident(entity: IncidentEntity, guard: IncidentUpdateGuard): Promise<boolean> {
    const result = await this.db.incident.updateMany({
      where: {
        id: entity.id,
        scopeKey: entity.scopeKey,
        status: guard.expectedStatus,
      },
      data: {
        status: entity.status,
        ownerUserId: entity.ownerUserId,
        acknowledgedBy: entity.acknowledgedBy,
        resolvedBy: entity.resolvedBy,
        containment: entity.containment,
        resolution: entity.resolution,
        acknowledgedAt: entity.acknowledgedAt ? new Date(entity.acknowledgedAt) : null,
        resolvedAt: entity.resolvedAt ? new Date(entity.resolvedAt) : null,
        closedAt: entity.closedAt ? new Date(entity.closedAt) : null,
        updatedAt: new Date(entity.updatedAt),
      },
    });
    return result.count === 1;
  }

  async countIncidentsByStatus(scopeKey: string): Promise<Record<IncidentStatus, number>> {
    const rows = await this.db.incident.groupBy({
      by: ['status'],
      where: { scopeKey },
      _count: { _all: true },
      orderBy: { status: 'asc' },
    });
    return countByStatus(
      ['OPEN', 'ACKNOWLEDGED', 'RESOLVED', 'CLOSED'],
      rows.map((row) => ({ status: row.status, count: row._count._all }))
    );
  }

  async insertBackupEvidence(entity: BackupEvidenceEntity): Promise<void> {
    await this.db.backupRestoreEvidence.create({
      data: {
        id: entity.id,
        scopeKey: entity.scopeKey,
        operation: entity.operation,
        status: entity.status,
        sourceReference: entity.sourceReference,
        targetReference: entity.targetReference,
        artifactSha256: entity.artifactSha256,
        toolVersion: entity.toolVersion,
        rowCount: entity.rowCount,
        durationMs: entity.durationMs,
        metadata: jsonOrDbNull(entity.metadata),
        executedBy: entity.executedBy,
        correlationId: entity.correlationId,
        startedAt: new Date(entity.startedAt),
        completedAt: entity.completedAt ? new Date(entity.completedAt) : null,
        createdAt: new Date(entity.createdAt),
      },
    });
  }

  async listBackupEvidence(args: {
    scopeKey: string;
    operation?: string;
    status?: string;
    limit?: number;
  }): Promise<BackupEvidenceEntity[]> {
    const rows = await this.db.backupRestoreEvidence.findMany({
      where: {
        scopeKey: args.scopeKey,
        ...(args.operation ? { operation: args.operation } : {}),
        ...(args.status ? { status: args.status } : {}),
      },
      orderBy: { createdAt: 'desc' },
      take: args.limit ?? 50,
    });
    return rows.map(mapEvidence);
  }

  async countBackupEvidence(scopeKey: string): Promise<number> {
    return this.db.backupRestoreEvidence.count({ where: { scopeKey } });
  }

  async latestBackupEvidence(
    scopeKey: string,
    operation: BackupEvidenceOperation,
    status: BackupEvidenceStatus
  ): Promise<BackupEvidenceEntity | null> {
    const row = await this.db.backupRestoreEvidence.findFirst({
      where: { scopeKey, operation, status },
      orderBy: { createdAt: 'desc' },
    });
    return row ? mapEvidence(row) : null;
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
}
