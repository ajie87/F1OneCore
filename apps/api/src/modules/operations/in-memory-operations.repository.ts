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
  IncidentStatus,
  JobRunStatus,
} from '@fincore/contracts';

/**
 * Test-only in-memory repository mirroring the scope/optimistic-lock semantics of
 * PrismaOperationsRepository. Forbidden in production (fail-closed).
 */
export class InMemoryOperationsRepository implements OperationsRepository {
  private readonly jobRuns = new Map<string, JobRunEntity>();
  private readonly incidents = new Map<string, IncidentEntity>();
  private readonly evidence: BackupEvidenceEntity[] = [];
  private readonly audits: AuditEventEntity[] = [];
  private readonly outbox: OutboxEventEntity[] = [];

  constructor() {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('InMemoryOperationsRepository is FORBIDDEN in production.');
    }
  }

  async withTransaction<T>(fn: (tx: OperationsRepository) => Promise<T>): Promise<T> {
    const snapshot = {
      jobRuns: new Map(this.jobRuns),
      incidents: new Map(this.incidents),
      evidence: this.evidence.length,
      audits: this.audits.length,
      outbox: this.outbox.length,
    };
    try {
      return await fn(this);
    } catch (err) {
      this.jobRuns.clear();
      snapshot.jobRuns.forEach((value, key) => this.jobRuns.set(key, value));
      this.incidents.clear();
      snapshot.incidents.forEach((value, key) => this.incidents.set(key, value));
      this.evidence.length = snapshot.evidence;
      this.audits.length = snapshot.audits;
      this.outbox.length = snapshot.outbox;
      throw err;
    }
  }

  async insertJobRun(entity: JobRunEntity): Promise<void> {
    this.jobRuns.set(entity.id, entity);
  }

  async findJobRun(scopeKey: string, id: string): Promise<JobRunEntity | null> {
    const entity = this.jobRuns.get(id);
    return entity && entity.scopeKey === scopeKey ? entity : null;
  }

  async findJobRunByRunKey(scopeKey: string, jobName: string, runKey: string): Promise<JobRunEntity | null> {
    for (const entity of this.jobRuns.values()) {
      if (entity.scopeKey === scopeKey && entity.jobName === jobName && entity.runKey === runKey) {
        return entity;
      }
    }
    return null;
  }

  async listJobRuns(args: {
    scopeKey: string;
    status?: string;
    jobName?: string;
    limit?: number;
  }): Promise<JobRunEntity[]> {
    return [...this.jobRuns.values()]
      .filter((entity) => entity.scopeKey === args.scopeKey)
      .filter((entity) => (args.status ? entity.status === args.status : true))
      .filter((entity) => (args.jobName ? entity.jobName === args.jobName : true))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, args.limit ?? 50);
  }

  async updateJobRun(entity: JobRunEntity, guard: JobRunUpdateGuard): Promise<boolean> {
    const current = this.jobRuns.get(entity.id);
    if (
      !current ||
      current.scopeKey !== entity.scopeKey ||
      current.status !== guard.expectedStatus ||
      current.attempt !== guard.expectedAttempt ||
      (guard.leaseOwner !== undefined && current.leaseOwner !== guard.leaseOwner)
    ) {
      return false;
    }
    this.jobRuns.set(entity.id, entity);
    return true;
  }

  async countJobRunsByStatus(scopeKey: string): Promise<Record<JobRunStatus, number>> {
    const counts: Record<JobRunStatus, number> = {
      QUEUED: 0,
      RUNNING: 0,
      SUCCEEDED: 0,
      FAILED: 0,
      CANCELLED: 0,
    };
    for (const entity of this.jobRuns.values()) {
      if (entity.scopeKey === scopeKey) {
        counts[entity.status] += 1;
      }
    }
    return counts;
  }

  async insertIncident(entity: IncidentEntity): Promise<void> {
    this.incidents.set(entity.id, entity);
  }

  async findIncident(scopeKey: string, id: string): Promise<IncidentEntity | null> {
    const entity = this.incidents.get(id);
    return entity && entity.scopeKey === scopeKey ? entity : null;
  }

  async listIncidents(args: {
    scopeKey: string;
    status?: string;
    severity?: string;
    category?: string;
    limit?: number;
  }): Promise<IncidentEntity[]> {
    return [...this.incidents.values()]
      .filter((entity) => entity.scopeKey === args.scopeKey)
      .filter((entity) => (args.status ? entity.status === args.status : true))
      .filter((entity) => (args.severity ? entity.severity === args.severity : true))
      .filter((entity) => (args.category ? entity.category === args.category : true))
      .sort((a, b) => b.openedAt.localeCompare(a.openedAt))
      .slice(0, args.limit ?? 50);
  }

  async updateIncident(entity: IncidentEntity, guard: IncidentUpdateGuard): Promise<boolean> {
    const current = this.incidents.get(entity.id);
    if (!current || current.scopeKey !== entity.scopeKey || current.status !== guard.expectedStatus) {
      return false;
    }
    this.incidents.set(entity.id, entity);
    return true;
  }

  async countIncidentsByStatus(scopeKey: string): Promise<Record<IncidentStatus, number>> {
    const counts: Record<IncidentStatus, number> = {
      OPEN: 0,
      ACKNOWLEDGED: 0,
      RESOLVED: 0,
      CLOSED: 0,
    };
    for (const entity of this.incidents.values()) {
      if (entity.scopeKey === scopeKey) {
        counts[entity.status] += 1;
      }
    }
    return counts;
  }

  async insertBackupEvidence(entity: BackupEvidenceEntity): Promise<void> {
    this.evidence.push(entity);
  }

  async listBackupEvidence(args: {
    scopeKey: string;
    operation?: string;
    status?: string;
    limit?: number;
  }): Promise<BackupEvidenceEntity[]> {
    return this.evidence
      .filter((entity) => entity.scopeKey === args.scopeKey)
      .filter((entity) => (args.operation ? entity.operation === args.operation : true))
      .filter((entity) => (args.status ? entity.status === args.status : true))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, args.limit ?? 50);
  }

  async countBackupEvidence(scopeKey: string): Promise<number> {
    return this.evidence.filter((entity) => entity.scopeKey === scopeKey).length;
  }

  async latestBackupEvidence(
    scopeKey: string,
    operation: BackupEvidenceOperation,
    status: BackupEvidenceStatus
  ): Promise<BackupEvidenceEntity | null> {
    const matches = this.evidence
      .filter((entity) => entity.scopeKey === scopeKey && entity.operation === operation && entity.status === status)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return matches[0] ?? null;
  }

  async insertAuditEvent(entity: AuditEventEntity): Promise<void> {
    this.audits.push(entity);
  }

  async insertOutboxEvent(entity: OutboxEventEntity): Promise<void> {
    this.outbox.push(entity);
  }

  auditsList(): readonly AuditEventEntity[] {
    return this.audits;
  }

  outboxList(): readonly OutboxEventEntity[] {
    return this.outbox;
  }
}
