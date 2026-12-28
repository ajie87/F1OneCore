import crypto from 'node:crypto';
import {
  AcknowledgeIncidentSchema,
  BackupEvidenceOperationSchema,
  BackupEvidenceStatusSchema,
  CancelJobRunSchema,
  ClaimJobRunSchema,
  CloseIncidentSchema,
  CompleteJobRunSchema,
  CreateIncidentSchema,
  CreateJobRunSchema,
  DomainError,
  IncidentCategorySchema,
  IncidentSeveritySchema,
  IncidentStatusSchema,
  JobRunStatusSchema,
  RecordBackupEvidenceSchema,
  ResolveIncidentSchema,
  RetryJobRunSchema,
  type ActorContext,
  type BackupEvidenceOperation,
  type BackupEvidenceStatus,
  type CancelJobRunInput,
  type ClaimJobRunInput,
  type CloseIncidentInput,
  type CompleteJobRunInput,
  type CreateIncidentInput,
  type CreateJobRunInput,
  type IncidentCategory,
  type IncidentSeverity,
  type IncidentStatus,
  type JobRunStatus,
  type RecordBackupEvidenceInput,
  type ResolveIncidentInput,
  type RetryJobRunInput,
  type AcknowledgeIncidentInput,
} from '@fincore/contracts';
import { assertAuthenticated, redactPii } from '../foundation/security.js';
import type { AuditEventEntity, OutboxEventEntity } from '../foundation/foundation.service.js';

export interface JobRunEntity {
  id: string;
  scopeKey: string;
  jobName: string;
  runKey: string;
  status: JobRunStatus;
  requestedBy: string | null;
  correlationId: string | null;
  checkpoint: Record<string, unknown> | null;
  attempt: number;
  leaseOwner: string | null;
  leaseExpiresAt: string | null;
  lastError: string | null;
  startedAt: string | null;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface IncidentEntity {
  id: string;
  scopeKey: string;
  severity: IncidentSeverity;
  category: IncidentCategory;
  status: IncidentStatus;
  title: string;
  summary: string | null;
  correlationId: string | null;
  openedBy: string;
  ownerUserId: string | null;
  acknowledgedBy: string | null;
  resolvedBy: string | null;
  containment: string | null;
  resolution: string | null;
  openedAt: string;
  acknowledgedAt: string | null;
  resolvedAt: string | null;
  closedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface BackupEvidenceEntity {
  id: string;
  scopeKey: string;
  operation: BackupEvidenceOperation;
  status: BackupEvidenceStatus;
  sourceReference: string | null;
  targetReference: string | null;
  artifactSha256: string | null;
  toolVersion: string | null;
  rowCount: number | null;
  durationMs: number | null;
  metadata: Record<string, unknown> | null;
  executedBy: string | null;
  correlationId: string | null;
  startedAt: string;
  completedAt: string | null;
  createdAt: string;
}

export interface OperationsOverview {
  scopeKey: string;
  generatedAt: string;
  jobRuns: {
    total: number;
    byStatus: Record<JobRunStatus, number>;
    recent: JobRunEntity[];
  };
  incidents: {
    total: number;
    byStatus: Record<IncidentStatus, number>;
    active: IncidentEntity[];
  };
  backupEvidence: {
    total: number;
    lastSuccessfulBackupAt: string | null;
    lastSuccessfulRestoreAt: string | null;
    recent: BackupEvidenceEntity[];
  };
}

export interface JobRunUpdateGuard {
  expectedStatus: JobRunStatus;
  expectedAttempt: number;
  leaseOwner?: string;
}

export interface IncidentUpdateGuard {
  expectedStatus: IncidentStatus;
}

export interface OperationsRepository {
  withTransaction<T>(fn: (tx: OperationsRepository) => Promise<T>): Promise<T>;
  insertJobRun(entity: JobRunEntity): Promise<void>;
  findJobRun(scopeKey: string, id: string): Promise<JobRunEntity | null>;
  findJobRunByRunKey(scopeKey: string, jobName: string, runKey: string): Promise<JobRunEntity | null>;
  listJobRuns(args: {
    scopeKey: string;
    status?: string;
    jobName?: string;
    limit?: number;
  }): Promise<JobRunEntity[]>;
  updateJobRun(entity: JobRunEntity, guard: JobRunUpdateGuard): Promise<boolean>;
  countJobRunsByStatus(scopeKey: string): Promise<Record<JobRunStatus, number>>;
  insertIncident(entity: IncidentEntity): Promise<void>;
  findIncident(scopeKey: string, id: string): Promise<IncidentEntity | null>;
  listIncidents(args: {
    scopeKey: string;
    status?: string;
    severity?: string;
    category?: string;
    limit?: number;
  }): Promise<IncidentEntity[]>;
  updateIncident(entity: IncidentEntity, guard: IncidentUpdateGuard): Promise<boolean>;
  countIncidentsByStatus(scopeKey: string): Promise<Record<IncidentStatus, number>>;
  insertBackupEvidence(entity: BackupEvidenceEntity): Promise<void>;
  listBackupEvidence(args: {
    scopeKey: string;
    operation?: string;
    status?: string;
    limit?: number;
  }): Promise<BackupEvidenceEntity[]>;
  countBackupEvidence(scopeKey: string): Promise<number>;
  latestBackupEvidence(
    scopeKey: string,
    operation: BackupEvidenceOperation,
    status: BackupEvidenceStatus
  ): Promise<BackupEvidenceEntity | null>;
  insertAuditEvent(entity: AuditEventEntity): Promise<void>;
  insertOutboxEvent(entity: OutboxEventEntity): Promise<void>;
}

export interface OperationsServiceOptions {
  scopeKey: string;
  now?: () => Date;
}

const READ_ROLES = ['system_admin', 'auditor'] as const;
const WRITE_ROLE = 'system_admin';
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const JOB_STATUSES: readonly JobRunStatus[] = ['QUEUED', 'RUNNING', 'SUCCEEDED', 'FAILED', 'CANCELLED'];
const INCIDENT_STATUSES: readonly IncidentStatus[] = ['OPEN', 'ACKNOWLEDGED', 'RESOLVED', 'CLOSED'];
const MAX_LIST_LIMIT = 200;

function emptyJobCounts(): Record<JobRunStatus, number> {
  return { QUEUED: 0, RUNNING: 0, SUCCEEDED: 0, FAILED: 0, CANCELLED: 0 };
}

function emptyIncidentCounts(): Record<IncidentStatus, number> {
  return { OPEN: 0, ACKNOWLEDGED: 0, RESOLVED: 0, CLOSED: 0 };
}

function sumCounts(record: Record<string, number>): number {
  return Object.values(record).reduce((total, value) => total + value, 0);
}

export class OperationsService {
  private readonly scopeKey: string;
  private readonly now: () => Date;

  constructor(
    private readonly repo: OperationsRepository,
    options: OperationsServiceOptions
  ) {
    if (!/^[A-Za-z0-9][A-Za-z0-9_.:-]{0,127}$/.test(options.scopeKey ?? '')) {
      throw new Error('OPS_SCOPE_KEY is required and must match [A-Za-z0-9][A-Za-z0-9_.:-]{0,127}.');
    }
    this.scopeKey = options.scopeKey;
    this.now = options.now ?? (() => new Date());
  }

  private authorizeRead(rawActor: ActorContext | null): ActorContext {
    const corr = rawActor?.correlationId ?? crypto.randomUUID();
    const actor = assertAuthenticated(rawActor, corr);
    if (!READ_ROLES.some((role) => actor.roles.includes(role))) {
      throw new DomainError(
        403,
        'FORBIDDEN_ROLE',
        'Operations endpoints require system_admin or auditor role.',
        actor.correlationId
      );
    }
    return actor;
  }

  private authorizeWrite(rawActor: ActorContext | null): ActorContext {
    const actor = this.authorizeRead(rawActor);
    if (!actor.roles.includes(WRITE_ROLE)) {
      throw new DomainError(403, 'FORBIDDEN_ROLE', 'Missing required role: system_admin.', actor.correlationId);
    }
    if (actor.officeIds.length === 0) {
      throw new DomainError(
        403,
        'FORBIDDEN_OFFICE_SCOPE',
        'Actor has no office attribution for operational audit records.',
        actor.correlationId
      );
    }
    return actor;
  }

  private auditOfficeId(actor: ActorContext): string {
    const officeId = actor.officeIds[0];
    if (!officeId) {
      throw new DomainError(
        403,
        'FORBIDDEN_OFFICE_SCOPE',
        'Actor has no office attribution for operational audit records.',
        actor.correlationId
      );
    }
    return officeId;
  }

  private validateId(id: string, actor: ActorContext): string {
    if (!UUID_PATTERN.test(id)) {
      throw new DomainError(403, 'FORBIDDEN_RECORD_SCOPE', 'Record not accessible.', actor.correlationId);
    }
    return id;
  }

  private parseOrThrow<T>(
    schema: {
      safeParse: (data: unknown) =>
        | { success: true; data: T }
        | { success: false; error: { message: string } };
    },
    raw: unknown,
    actor: ActorContext
  ): T {
    const result = schema.safeParse(raw);
    if (!result.success) {
      throw new DomainError(422, 'VALIDATION_ERROR', result.error.message, actor.correlationId);
    }
    return result.data;
  }

  async getOverview(rawActor: ActorContext | null): Promise<OperationsOverview> {
    const actor = this.authorizeRead(rawActor);
    this.auditOfficeId(actor);
    const scopeKey = this.scopeKey;

    const [jobCounts, incidentCounts, recentJobs, recentIncidents, recentEvidence, lastBackup, lastRestore] =
      await Promise.all([
        this.repo.countJobRunsByStatus(scopeKey),
        this.repo.countIncidentsByStatus(scopeKey),
        this.repo.listJobRuns({ scopeKey, limit: 10 }),
        this.repo.listIncidents({ scopeKey, limit: 100 }),
        this.repo.listBackupEvidence({ scopeKey, limit: 10 }),
        this.repo.latestBackupEvidence(scopeKey, 'BACKUP', 'SUCCEEDED'),
        this.repo.latestBackupEvidence(scopeKey, 'RESTORE', 'SUCCEEDED'),
      ]);

    const activeIncidents = recentIncidents
      .filter((incident) => incident.status === 'OPEN' || incident.status === 'ACKNOWLEDGED')
      .slice(0, 20);

    return {
      scopeKey,
      generatedAt: this.now().toISOString(),
      jobRuns: {
        total: sumCounts(jobCounts),
        byStatus: jobCounts,
        recent: recentJobs,
      },
      incidents: {
        total: sumCounts(incidentCounts),
        byStatus: incidentCounts,
        active: activeIncidents,
      },
      backupEvidence: {
        total: await this.countEvidence(scopeKey),
        lastSuccessfulBackupAt: lastBackup?.completedAt ?? null,
        lastSuccessfulRestoreAt: lastRestore?.completedAt ?? null,
        recent: recentEvidence,
      },
    };
  }

  private async countEvidence(scopeKey: string): Promise<number> {
    return this.repo.countBackupEvidence(scopeKey);
  }

  async listJobRuns(
    rawActor: ActorContext | null,
    filter?: { status?: JobRunStatus; jobName?: string; limit?: number }
  ): Promise<readonly JobRunEntity[]> {
    const actor = this.authorizeRead(rawActor);
    this.auditOfficeId(actor);
    const status = filter?.status ? this.parseOrThrow(JobRunStatusSchema, filter.status, actor) : undefined;
    const limit = this.resolveLimit(filter?.limit, actor);
    const jobName = filter?.jobName;
    if (jobName !== undefined && (jobName.length < 3 || jobName.length > 96)) {
      throw new DomainError(422, 'VALIDATION_ERROR', 'jobName filter must be 3-96 characters.', actor.correlationId);
    }
    const items = await this.repo.listJobRuns({
      scopeKey: this.scopeKey,
      ...(status ? { status } : {}),
      ...(jobName ? { jobName } : {}),
      limit,
    });
    return Object.freeze(items);
  }

  async getJobRun(rawActor: ActorContext | null, id: string): Promise<JobRunEntity> {
    const actor = this.authorizeRead(rawActor);
    this.auditOfficeId(actor);
    const entity = await this.repo.findJobRun(this.scopeKey, this.validateId(id, actor));
    if (!entity) {
      throw new DomainError(403, 'FORBIDDEN_RECORD_SCOPE', 'Record not accessible.', actor.correlationId);
    }
    return entity;
  }

  async createJobRun(rawActor: ActorContext | null, rawInput: CreateJobRunInput): Promise<JobRunEntity> {
    const actor = this.authorizeWrite(rawActor);
    const input = this.parseOrThrow(CreateJobRunSchema, rawInput, actor);
    const existing = await this.repo.findJobRunByRunKey(this.scopeKey, input.jobName, input.runKey);
    if (existing) {
      throw new DomainError(
        409,
        'IDEMPOTENCY_CONFLICT',
        'A job run with this jobName and runKey already exists in this scope.',
        actor.correlationId
      );
    }
    const now = this.now().toISOString();
    const entity: JobRunEntity = {
      id: crypto.randomUUID(),
      scopeKey: this.scopeKey,
      jobName: input.jobName,
      runKey: input.runKey,
      status: 'QUEUED',
      requestedBy: actor.userId,
      correlationId: actor.correlationId,
      checkpoint: input.checkpoint ? redactPii(input.checkpoint) : null,
      attempt: 0,
      leaseOwner: null,
      leaseExpiresAt: null,
      lastError: null,
      startedAt: null,
      completedAt: null,
      createdAt: now,
      updatedAt: now,
    };

    try {
      return await this.repo.withTransaction(async (tx) => {
        await tx.insertJobRun(entity);
        await tx.insertAuditEvent(
          this.buildAuditEvent(actor, {
            action: 'OPS_JOB_RUN_CREATED',
            resourceType: 'job_run',
            resourceId: entity.id,
            reason: input.reason ?? null,
            rawDiff: {
              jobName: entity.jobName,
              runKey: entity.runKey,
              status: entity.status,
              attempt: entity.attempt,
            },
          })
        );
        await tx.insertOutboxEvent(
          this.buildOutboxEvent('ops.job_run.created', `ops:job:${entity.id}:created`, {
            jobRunId: entity.id,
            scopeKey: entity.scopeKey,
            jobName: entity.jobName,
            runKey: entity.runKey,
            status: entity.status,
          })
        );
        return entity;
      });
    } catch (err) {
      if ((err as { code?: string }).code === 'P2002') {
        throw new DomainError(
          409,
          'IDEMPOTENCY_CONFLICT',
          'A job run with this jobName and runKey already exists in this scope.',
          actor.correlationId
        );
      }
      throw err;
    }
  }

  async claimJobRun(rawActor: ActorContext | null, id: string, rawInput: ClaimJobRunInput): Promise<JobRunEntity> {
    const actor = this.authorizeWrite(rawActor);
    const input = this.parseOrThrow(ClaimJobRunSchema, rawInput, actor);
    const existing = await this.requireJobRun(actor, id);
    const nowMs = this.now().getTime();

    if (existing.attempt !== input.expectedAttempt) {
      throw new DomainError(
        409,
        'INVALID_STATE_TRANSITION',
        'Job run attempt is stale; reload before claiming.',
        actor.correlationId
      );
    }
    const leaseActive =
      existing.status === 'RUNNING' &&
      existing.leaseExpiresAt !== null &&
      Date.parse(existing.leaseExpiresAt) > nowMs;
    if (existing.status === 'RUNNING' && leaseActive) {
      throw new DomainError(409, 'INVALID_STATE_TRANSITION', 'Job run is already leased.', actor.correlationId);
    }
    if (existing.status !== 'QUEUED' && existing.status !== 'RUNNING') {
      throw new DomainError(
        409,
        'INVALID_STATE_TRANSITION',
        `Job run in status ${existing.status} cannot be claimed.`,
        actor.correlationId
      );
    }

    const nowIso = new Date(nowMs).toISOString();
    const updated: JobRunEntity = {
      ...existing,
      status: 'RUNNING',
      attempt: existing.attempt + 1,
      leaseOwner: input.leaseOwner,
      leaseExpiresAt: new Date(nowMs + input.leaseSeconds * 1000).toISOString(),
      lastError: null,
      startedAt: nowIso,
      completedAt: null,
      updatedAt: nowIso,
    };

    return this.repo.withTransaction(async (tx) => {
      const changed = await tx.updateJobRun(updated, {
        expectedStatus: existing.status,
        expectedAttempt: existing.attempt,
      });
      if (!changed) {
        throw new DomainError(
          409,
          'INVALID_STATE_TRANSITION',
          'Job run was changed concurrently; reload before claiming.',
          actor.correlationId
        );
      }
      await tx.insertAuditEvent(
        this.buildAuditEvent(actor, {
          action: 'OPS_JOB_RUN_CLAIMED',
          resourceType: 'job_run',
          resourceId: updated.id,
          reason: null,
          rawDiff: {
            status: updated.status,
            attempt: updated.attempt,
            leaseOwner: updated.leaseOwner,
            leaseExpiresAt: updated.leaseExpiresAt,
          },
        })
      );
      await tx.insertOutboxEvent(
        this.buildOutboxEvent('ops.job_run.claimed', `ops:job:${updated.id}:claimed:${updated.attempt}`, {
          jobRunId: updated.id,
          scopeKey: updated.scopeKey,
          jobName: updated.jobName,
          attempt: updated.attempt,
          leaseOwner: updated.leaseOwner,
        })
      );
      return updated;
    });
  }

  async completeJobRun(
    rawActor: ActorContext | null,
    id: string,
    rawInput: CompleteJobRunInput
  ): Promise<JobRunEntity> {
    const actor = this.authorizeWrite(rawActor);
    const input = this.parseOrThrow(CompleteJobRunSchema, rawInput, actor);
    const existing = await this.requireJobRun(actor, id);
    const nowMs = this.now().getTime();

    if (existing.status !== 'RUNNING' || existing.attempt !== input.expectedAttempt) {
      throw new DomainError(
        409,
        'INVALID_STATE_TRANSITION',
        'Job run is not running at the expected attempt.',
        actor.correlationId
      );
    }
    if (existing.leaseOwner !== input.leaseOwner) {
      throw new DomainError(409, 'INVALID_STATE_TRANSITION', 'Job run lease owner mismatch.', actor.correlationId);
    }
    if (!existing.leaseExpiresAt || Date.parse(existing.leaseExpiresAt) <= nowMs) {
      throw new DomainError(409, 'INVALID_STATE_TRANSITION', 'Job run lease has expired.', actor.correlationId);
    }

    const nowIso = new Date(nowMs).toISOString();
    const updated: JobRunEntity = {
      ...existing,
      status: input.outcome,
      checkpoint: input.checkpoint ? redactPii(input.checkpoint) : existing.checkpoint,
      lastError: input.outcome === 'FAILED' ? (input.lastError ?? 'Job run failed') : null,
      leaseOwner: null,
      leaseExpiresAt: null,
      completedAt: nowIso,
      updatedAt: nowIso,
    };

    return this.repo.withTransaction(async (tx) => {
      const changed = await tx.updateJobRun(updated, {
        expectedStatus: 'RUNNING',
        expectedAttempt: input.expectedAttempt,
        leaseOwner: input.leaseOwner,
      });
      if (!changed) {
        throw new DomainError(
          409,
          'INVALID_STATE_TRANSITION',
          'Job run was changed concurrently; reload before completing.',
          actor.correlationId
        );
      }
      await tx.insertAuditEvent(
        this.buildAuditEvent(actor, {
          action: input.outcome === 'SUCCEEDED' ? 'OPS_JOB_RUN_SUCCEEDED' : 'OPS_JOB_RUN_FAILED',
          resourceType: 'job_run',
          resourceId: updated.id,
          reason: null,
          rawDiff: {
            status: updated.status,
            attempt: updated.attempt,
            hasError: input.outcome === 'FAILED',
          },
        })
      );
      await tx.insertOutboxEvent(
        this.buildOutboxEvent(
          input.outcome === 'SUCCEEDED' ? 'ops.job_run.succeeded' : 'ops.job_run.failed',
          `ops:job:${updated.id}:completed:${updated.attempt}:${updated.status}`,
          {
            jobRunId: updated.id,
            scopeKey: updated.scopeKey,
            jobName: updated.jobName,
            attempt: updated.attempt,
            status: updated.status,
          }
        )
      );
      return updated;
    });
  }

  async cancelJobRun(rawActor: ActorContext | null, id: string, rawInput: CancelJobRunInput): Promise<JobRunEntity> {
    const actor = this.authorizeWrite(rawActor);
    const input = this.parseOrThrow(CancelJobRunSchema, rawInput, actor);
    const existing = await this.requireJobRun(actor, id);

    if (existing.attempt !== input.expectedAttempt) {
      throw new DomainError(409, 'INVALID_STATE_TRANSITION', 'Job run attempt is stale.', actor.correlationId);
    }
    if (existing.status !== 'QUEUED' && existing.status !== 'RUNNING') {
      throw new DomainError(
        409,
        'INVALID_STATE_TRANSITION',
        `Job run in status ${existing.status} cannot be cancelled.`,
        actor.correlationId
      );
    }

    const nowIso = this.now().toISOString();
    const updated: JobRunEntity = {
      ...existing,
      status: 'CANCELLED',
      leaseOwner: null,
      leaseExpiresAt: null,
      completedAt: nowIso,
      updatedAt: nowIso,
    };

    return this.repo.withTransaction(async (tx) => {
      const changed = await tx.updateJobRun(updated, {
        expectedStatus: existing.status,
        expectedAttempt: existing.attempt,
      });
      if (!changed) {
        throw new DomainError(
          409,
          'INVALID_STATE_TRANSITION',
          'Job run was changed concurrently; reload before cancelling.',
          actor.correlationId
        );
      }
      await tx.insertAuditEvent(
        this.buildAuditEvent(actor, {
          action: 'OPS_JOB_RUN_CANCELLED',
          resourceType: 'job_run',
          resourceId: updated.id,
          reason: input.reason,
          rawDiff: {
            from: existing.status,
            to: updated.status,
            attempt: updated.attempt,
          },
        })
      );
      await tx.insertOutboxEvent(
        this.buildOutboxEvent('ops.job_run.cancelled', `ops:job:${updated.id}:cancelled:${updated.attempt}`, {
          jobRunId: updated.id,
          scopeKey: updated.scopeKey,
          jobName: updated.jobName,
          attempt: updated.attempt,
        })
      );
      return updated;
    });
  }

  async retryJobRun(rawActor: ActorContext | null, id: string, rawInput: RetryJobRunInput): Promise<JobRunEntity> {
    const actor = this.authorizeWrite(rawActor);
    const input = this.parseOrThrow(RetryJobRunSchema, rawInput, actor);
    const existing = await this.requireJobRun(actor, id);

    if (existing.attempt !== input.expectedAttempt) {
      throw new DomainError(409, 'INVALID_STATE_TRANSITION', 'Job run attempt is stale.', actor.correlationId);
    }
    if (existing.status !== 'FAILED' && existing.status !== 'CANCELLED') {
      throw new DomainError(
        409,
        'INVALID_STATE_TRANSITION',
        `Job run in status ${existing.status} cannot be retried.`,
        actor.correlationId
      );
    }

    const nowIso = this.now().toISOString();
    const updated: JobRunEntity = {
      ...existing,
      status: 'QUEUED',
      leaseOwner: null,
      leaseExpiresAt: null,
      lastError: null,
      completedAt: null,
      updatedAt: nowIso,
    };

    return this.repo.withTransaction(async (tx) => {
      const changed = await tx.updateJobRun(updated, {
        expectedStatus: existing.status,
        expectedAttempt: existing.attempt,
      });
      if (!changed) {
        throw new DomainError(
          409,
          'INVALID_STATE_TRANSITION',
          'Job run was changed concurrently; reload before retrying.',
          actor.correlationId
        );
      }
      await tx.insertAuditEvent(
        this.buildAuditEvent(actor, {
          action: 'OPS_JOB_RUN_RETRY_REQUESTED',
          resourceType: 'job_run',
          resourceId: updated.id,
          reason: input.reason,
          rawDiff: {
            from: existing.status,
            to: updated.status,
            attempt: updated.attempt,
          },
        })
      );
      await tx.insertOutboxEvent(
        this.buildOutboxEvent('ops.job_run.retry_requested', `ops:job:${updated.id}:retry:${updated.attempt}`, {
          jobRunId: updated.id,
          scopeKey: updated.scopeKey,
          jobName: updated.jobName,
          attempt: updated.attempt,
        })
      );
      return updated;
    });
  }

  async listIncidents(
    rawActor: ActorContext | null,
    filter?: {
      status?: IncidentStatus;
      severity?: IncidentSeverity;
      category?: IncidentCategory;
      limit?: number;
    }
  ): Promise<readonly IncidentEntity[]> {
    const actor = this.authorizeRead(rawActor);
    this.auditOfficeId(actor);
    const status = filter?.status ? this.parseOrThrow(IncidentStatusSchema, filter.status, actor) : undefined;
    const severity = filter?.severity
      ? this.parseOrThrow(IncidentSeveritySchema, filter.severity, actor)
      : undefined;
    const category = filter?.category
      ? this.parseOrThrow(IncidentCategorySchema, filter.category, actor)
      : undefined;
    const limit = this.resolveLimit(filter?.limit, actor);
    const items = await this.repo.listIncidents({
      scopeKey: this.scopeKey,
      ...(status ? { status } : {}),
      ...(severity ? { severity } : {}),
      ...(category ? { category } : {}),
      limit,
    });
    return Object.freeze(items);
  }

  async getIncident(rawActor: ActorContext | null, id: string): Promise<IncidentEntity> {
    const actor = this.authorizeRead(rawActor);
    this.auditOfficeId(actor);
    const entity = await this.repo.findIncident(this.scopeKey, this.validateId(id, actor));
    if (!entity) {
      throw new DomainError(403, 'FORBIDDEN_RECORD_SCOPE', 'Record not accessible.', actor.correlationId);
    }
    return entity;
  }

  async createIncident(rawActor: ActorContext | null, rawInput: CreateIncidentInput): Promise<IncidentEntity> {
    const actor = this.authorizeWrite(rawActor);
    const input = this.parseOrThrow(CreateIncidentSchema, rawInput, actor);
    const nowIso = this.now().toISOString();
    const entity: IncidentEntity = {
      id: crypto.randomUUID(),
      scopeKey: this.scopeKey,
      severity: input.severity,
      category: input.category,
      status: 'OPEN',
      title: input.title,
      summary: input.summary ?? null,
      correlationId: actor.correlationId,
      openedBy: actor.userId,
      ownerUserId: null,
      acknowledgedBy: null,
      resolvedBy: null,
      containment: null,
      resolution: null,
      openedAt: nowIso,
      acknowledgedAt: null,
      resolvedAt: null,
      closedAt: null,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    return this.repo.withTransaction(async (tx) => {
      await tx.insertIncident(entity);
      await tx.insertAuditEvent(
        this.buildAuditEvent(actor, {
          action: 'OPS_INCIDENT_OPENED',
          resourceType: 'incident',
          resourceId: entity.id,
          reason: null,
          rawDiff: { severity: entity.severity, category: entity.category, status: entity.status },
        })
      );
      await tx.insertOutboxEvent(
        this.buildOutboxEvent('ops.incident.opened', `ops:incident:${entity.id}:created`, {
          incidentId: entity.id,
          scopeKey: entity.scopeKey,
          severity: entity.severity,
          category: entity.category,
        })
      );
      return entity;
    });
  }

  async acknowledgeIncident(
    rawActor: ActorContext | null,
    id: string,
    rawInput: AcknowledgeIncidentInput
  ): Promise<IncidentEntity> {
    const actor = this.authorizeWrite(rawActor);
    const input = this.parseOrThrow(AcknowledgeIncidentSchema, rawInput, actor);
    const existing = await this.requireIncident(actor, id);
    if (existing.status !== 'OPEN') {
      throw new DomainError(
        409,
        'INVALID_STATE_TRANSITION',
        `Incident in status ${existing.status} cannot be acknowledged.`,
        actor.correlationId
      );
    }
    const nowIso = this.now().toISOString();
    const updated: IncidentEntity = {
      ...existing,
      status: 'ACKNOWLEDGED',
      acknowledgedBy: actor.userId,
      acknowledgedAt: nowIso,
      updatedAt: nowIso,
    };
    return this.applyIncidentTransition(actor, existing, updated, {
      action: 'OPS_INCIDENT_ACKNOWLEDGED',
      reason: input.reason,
    });
  }

  async resolveIncident(
    rawActor: ActorContext | null,
    id: string,
    rawInput: ResolveIncidentInput
  ): Promise<IncidentEntity> {
    const actor = this.authorizeWrite(rawActor);
    const input = this.parseOrThrow(ResolveIncidentSchema, rawInput, actor);
    const existing = await this.requireIncident(actor, id);
    if (existing.status !== 'OPEN' && existing.status !== 'ACKNOWLEDGED') {
      throw new DomainError(
        409,
        'INVALID_STATE_TRANSITION',
        `Incident in status ${existing.status} cannot be resolved.`,
        actor.correlationId
      );
    }
    const nowIso = this.now().toISOString();
    const updated: IncidentEntity = {
      ...existing,
      status: 'RESOLVED',
      resolvedBy: actor.userId,
      resolvedAt: nowIso,
      resolution: input.resolution,
      containment: input.containment ?? existing.containment,
      updatedAt: nowIso,
    };
    return this.applyIncidentTransition(actor, existing, updated, {
      action: 'OPS_INCIDENT_RESOLVED',
      reason: null,
      extraDiff: { containmentProvided: Boolean(input.containment) },
    });
  }

  async closeIncident(rawActor: ActorContext | null, id: string, rawInput: CloseIncidentInput): Promise<IncidentEntity> {
    const actor = this.authorizeWrite(rawActor);
    const input = this.parseOrThrow(CloseIncidentSchema, rawInput, actor);
    const existing = await this.requireIncident(actor, id);
    if (existing.status !== 'RESOLVED') {
      throw new DomainError(
        409,
        'INVALID_STATE_TRANSITION',
        `Incident in status ${existing.status} cannot be closed.`,
        actor.correlationId
      );
    }
    const nowIso = this.now().toISOString();
    const updated: IncidentEntity = {
      ...existing,
      status: 'CLOSED',
      closedAt: nowIso,
      updatedAt: nowIso,
    };
    return this.applyIncidentTransition(actor, existing, updated, {
      action: 'OPS_INCIDENT_CLOSED',
      reason: input.reason,
    });
  }

  private async applyIncidentTransition(
    actor: ActorContext,
    existing: IncidentEntity,
    updated: IncidentEntity,
    audit: { action: string; reason: string | null; extraDiff?: Record<string, unknown> }
  ): Promise<IncidentEntity> {
    return this.repo.withTransaction(async (tx) => {
      const changed = await tx.updateIncident(updated, { expectedStatus: existing.status });
      if (!changed) {
        throw new DomainError(
          409,
          'INVALID_STATE_TRANSITION',
          'Incident was changed concurrently; reload before continuing.',
          actor.correlationId
        );
      }
      await tx.insertAuditEvent(
        this.buildAuditEvent(actor, {
          action: audit.action,
          resourceType: 'incident',
          resourceId: updated.id,
          reason: audit.reason,
          rawDiff: {
            severity: updated.severity,
            category: updated.category,
            from: existing.status,
            to: updated.status,
            ...(audit.extraDiff ?? {}),
          },
        })
      );
      await tx.insertOutboxEvent(
        this.buildOutboxEvent(
          `ops.incident.${updated.status.toLowerCase()}`,
          `ops:incident:${updated.id}:status:${updated.status}`,
          {
            incidentId: updated.id,
            scopeKey: updated.scopeKey,
            severity: updated.severity,
            status: updated.status,
          }
        )
      );
      return updated;
    });
  }

  async listBackupEvidence(
    rawActor: ActorContext | null,
    filter?: { operation?: BackupEvidenceOperation; status?: BackupEvidenceStatus; limit?: number }
  ): Promise<readonly BackupEvidenceEntity[]> {
    const actor = this.authorizeRead(rawActor);
    this.auditOfficeId(actor);
    const operation = filter?.operation
      ? this.parseOrThrow(BackupEvidenceOperationSchema, filter.operation, actor)
      : undefined;
    const status = filter?.status
      ? this.parseOrThrow(BackupEvidenceStatusSchema, filter.status, actor)
      : undefined;
    const limit = this.resolveLimit(filter?.limit, actor);
    const items = await this.repo.listBackupEvidence({
      scopeKey: this.scopeKey,
      ...(operation ? { operation } : {}),
      ...(status ? { status } : {}),
      limit,
    });
    return Object.freeze(items);
  }

  async recordBackupEvidence(
    rawActor: ActorContext | null,
    rawInput: RecordBackupEvidenceInput
  ): Promise<BackupEvidenceEntity> {
    const actor = this.authorizeWrite(rawActor);
    const input = this.parseOrThrow(RecordBackupEvidenceSchema, rawInput, actor);
    const nowIso = this.now().toISOString();
    const entity: BackupEvidenceEntity = {
      id: crypto.randomUUID(),
      scopeKey: this.scopeKey,
      operation: input.operation,
      status: input.status,
      sourceReference: input.sourceReference ?? null,
      targetReference: input.targetReference ?? null,
      artifactSha256: input.artifactSha256?.toLowerCase() ?? null,
      toolVersion: input.toolVersion ?? null,
      rowCount: input.rowCount ?? null,
      durationMs: input.durationMs ?? null,
      metadata: input.metadata ? redactPii(input.metadata) : null,
      executedBy: actor.userId,
      correlationId: actor.correlationId,
      startedAt: input.startedAt,
      completedAt: input.completedAt,
      createdAt: nowIso,
    };

    return this.repo.withTransaction(async (tx) => {
      await tx.insertBackupEvidence(entity);
      await tx.insertAuditEvent(
        this.buildAuditEvent(actor, {
          action: 'OPS_BACKUP_EVIDENCE_RECORDED',
          resourceType: 'backup_restore_evidence',
          resourceId: entity.id,
          reason: null,
          rawDiff: {
            operation: entity.operation,
            status: entity.status,
            hasArtifactSha256: Boolean(entity.artifactSha256),
            rowCount: entity.rowCount,
            durationMs: entity.durationMs,
          },
        })
      );
      await tx.insertOutboxEvent(
        this.buildOutboxEvent('ops.backup_evidence.recorded', `ops:evidence:${entity.id}:recorded`, {
          evidenceId: entity.id,
          scopeKey: entity.scopeKey,
          operation: entity.operation,
          status: entity.status,
        })
      );
      return entity;
    });
  }

  private async requireJobRun(actor: ActorContext, id: string): Promise<JobRunEntity> {
    const entity = await this.repo.findJobRun(this.scopeKey, this.validateId(id, actor));
    if (!entity) {
      throw new DomainError(403, 'FORBIDDEN_RECORD_SCOPE', 'Record not accessible.', actor.correlationId);
    }
    return entity;
  }

  private async requireIncident(actor: ActorContext, id: string): Promise<IncidentEntity> {
    const entity = await this.repo.findIncident(this.scopeKey, this.validateId(id, actor));
    if (!entity) {
      throw new DomainError(403, 'FORBIDDEN_RECORD_SCOPE', 'Record not accessible.', actor.correlationId);
    }
    return entity;
  }

  private resolveLimit(limit: number | undefined, actor: ActorContext): number {
    if (limit === undefined) return 50;
    if (!Number.isInteger(limit) || limit < 1 || limit > MAX_LIST_LIMIT) {
      throw new DomainError(
        422,
        'VALIDATION_ERROR',
        `limit must be an integer between 1 and ${MAX_LIST_LIMIT}.`,
        actor.correlationId
      );
    }
    return limit;
  }

  private buildAuditEvent(
    actor: ActorContext,
    args: {
      action: string;
      resourceType: string;
      resourceId: string;
      reason: string | null;
      rawDiff: Record<string, unknown>;
    }
  ): AuditEventEntity {
    return {
      id: crypto.randomUUID(),
      officeId: this.auditOfficeId(actor),
      actorId: actor.userId,
      correlationId: actor.correlationId,
      action: args.action,
      resourceType: args.resourceType,
      resourceId: args.resourceId,
      reason: args.reason,
      redactedDiff: redactPii(args.rawDiff),
      createdAt: this.now().toISOString(),
    };
  }

  private buildOutboxEvent(topic: string, idempotencyKey: string, payloadJson: Record<string, unknown>): OutboxEventEntity {
    const payloadHash = crypto.createHash('sha256').update(JSON.stringify(payloadJson)).digest('hex');
    return {
      id: crypto.randomUUID(),
      topic,
      idempotencyKey,
      payloadHash,
      payloadJson,
      status: 'PENDING',
      createdAt: this.now().toISOString(),
    };
  }
}

export { emptyIncidentCounts, emptyJobCounts };
export type { JobRunStatus };
export { JOB_STATUSES, INCIDENT_STATUSES };
