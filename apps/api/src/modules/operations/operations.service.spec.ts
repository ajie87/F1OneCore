import { describe, expect, it } from 'vitest';
import { DomainError, type ActorContext } from '@fincore/contracts';
import { OperationsService } from './operations.service.js';
import { InMemoryOperationsRepository } from './in-memory-operations.repository.js';

const opsAdmin: ActorContext = {
  userId: 'user-ops-admin-a',
  oidcSubject: 'oidc-ops-admin-a',
  status: 'ACTIVE',
  officeIds: ['OFFICE-A'],
  roles: ['system_admin'],
  correlationId: 'corr-ops-admin',
};

const auditor: ActorContext = {
  userId: 'user-auditor-a',
  oidcSubject: 'oidc-auditor-a',
  status: 'ACTIVE',
  officeIds: ['OFFICE-A'],
  roles: ['auditor'],
  correlationId: 'corr-ops-auditor',
};

const makerA: ActorContext = {
  userId: 'user-maker-a',
  oidcSubject: 'oidc-maker-a',
  status: 'ACTIVE',
  officeIds: ['OFFICE-A'],
  roles: ['branch_maker'],
  correlationId: 'corr-ops-maker',
};

const disabledAdmin: ActorContext = {
  ...opsAdmin,
  status: 'DISABLED',
  correlationId: 'corr-ops-disabled',
};

const adminWithoutOffice: ActorContext = {
  ...opsAdmin,
  officeIds: [],
  correlationId: 'corr-ops-no-office',
};

const SHA256_A = 'a'.repeat(64);
const SHA256_B = 'b'.repeat(64);
const START = '2026-12-22T03:00:00.000Z';
const END = '2026-12-22T03:05:00.000Z';

function setup() {
  let nowMs = Date.parse(START);
  const repo = new InMemoryOperationsRepository();
  const service = new OperationsService(repo, {
    scopeKey: 'scope-A',
    now: () => new Date(nowMs),
  });
  return {
    repo,
    service,
    nowIso: () => new Date(nowMs).toISOString(),
    advanceMs: (ms: number) => {
      nowMs += ms;
    },
  };
}

async function expectDomainError(promise: Promise<unknown>, expected: { statusCode?: number; code: string }) {
  let caught: unknown;
  try {
    await promise;
  } catch (err) {
    caught = err;
  }
  expect(caught).toBeInstanceOf(DomainError);
  if (expected.statusCode !== undefined) {
    expect((caught as DomainError).statusCode).toBe(expected.statusCode);
  }
  expect((caught as DomainError).code).toBe(expected.code);
}

describe('OPS-01 OperationsService (unit, in-memory repository)', () => {
  it('returns an empty scoped overview before any operational record exists', async () => {
    const { service } = setup();
    const overview = await service.getOverview(auditor);
    expect(overview.scopeKey).toBe('scope-A');
    expect(overview.jobRuns.total).toBe(0);
    expect(overview.jobRuns.byStatus).toEqual({
      QUEUED: 0,
      RUNNING: 0,
      SUCCEEDED: 0,
      FAILED: 0,
      CANCELLED: 0,
    });
    expect(overview.incidents.byStatus).toEqual({
      OPEN: 0,
      ACKNOWLEDGED: 0,
      RESOLVED: 0,
      CLOSED: 0,
    });
    expect(overview.backupEvidence.lastSuccessfulBackupAt).toBeNull();
    expect(overview.backupEvidence.lastSuccessfulRestoreAt).toBeNull();
  });

  it('enforces role and authentication on read and write operations', async () => {
    const { service } = setup();
    await expectDomainError(
      service.createJobRun(makerA, { jobName: 'EOD_SIMULATION', runKey: 'run-1' }),
      { code: 'FORBIDDEN_ROLE' }
    );
    await expectDomainError(service.getOverview(makerA), { code: 'FORBIDDEN_ROLE' });
    await expectDomainError(service.listIncidents(makerA), { code: 'FORBIDDEN_ROLE' });
    await expectDomainError(service.listBackupEvidence(makerA), { code: 'FORBIDDEN_ROLE' });
    await expectDomainError(service.getOverview(disabledAdmin), { code: 'UNAUTHENTICATED' });
    await expectDomainError(service.getOverview(adminWithoutOffice), {
      code: 'FORBIDDEN_OFFICE_SCOPE',
    });
    await expectDomainError(
      service.createJobRun(auditor, { jobName: 'EOD_SIMULATION', runKey: 'aud-run' }),
      { code: 'FORBIDDEN_ROLE' }
    );
    const overview = await service.getOverview(auditor);
    expect(overview.scopeKey).toBe('scope-A');
  });

  it('creates job run with audit and outbox, rejects duplicate runKey in scope', async () => {
    const { service, repo } = setup();
    const job = await service.createJobRun(opsAdmin, {
      jobName: 'EOD_SIMULATION',
      runKey: '2026-12-22',
      checkpoint: { token: 'secret-token', safeField: 'visible', stage: 1 },
      reason: 'Monthly EOD demo',
    });
    expect(job.status).toBe('QUEUED');
    expect(job.attempt).toBe(0);
    expect(job.requestedBy).toBe(opsAdmin.userId);
    expect(job.correlationId).toBe(opsAdmin.correlationId);
    expect(job.checkpoint).toEqual({ token: '[REDACTED]', safeField: 'visible', stage: 1 });

    expect(repo.auditsList().map((a) => a.action)).toEqual(['OPS_JOB_RUN_CREATED']);
    expect(repo.outboxList().map((o) => o.topic)).toEqual(['ops.job_run.created']);

    await expectDomainError(
      service.createJobRun(opsAdmin, { jobName: 'EOD_SIMULATION', runKey: '2026-12-22' }),
      { statusCode: 409, code: 'IDEMPOTENCY_CONFLICT' }
    );
  });

  it('claims, prevents concurrent lease, validates lease owner, completes, and requires attempt guards', async () => {
    const { service, repo, advanceMs } = setup();
    const job = await service.createJobRun(opsAdmin, { jobName: 'EOD_SIMULATION', runKey: 'run-1' });

    await expectDomainError(
      service.claimJobRun(opsAdmin, job.id, { leaseOwner: 'worker-1', leaseSeconds: 60, expectedAttempt: 5 }),
      { statusCode: 409, code: 'INVALID_STATE_TRANSITION' }
    );

    const claimed = await service.claimJobRun(opsAdmin, job.id, {
      leaseOwner: 'worker-1',
      leaseSeconds: 60,
      expectedAttempt: 0,
    });
    expect(claimed.status).toBe('RUNNING');
    expect(claimed.attempt).toBe(1);
    expect(claimed.leaseOwner).toBe('worker-1');

    await expectDomainError(
      service.claimJobRun(opsAdmin, job.id, { leaseOwner: 'worker-2', leaseSeconds: 60, expectedAttempt: 1 }),
      { statusCode: 409, code: 'INVALID_STATE_TRANSITION' }
    );
    await expectDomainError(
      service.completeJobRun(opsAdmin, job.id, {
        outcome: 'SUCCEEDED',
        expectedAttempt: 1,
        leaseOwner: 'worker-2',
      }),
      { statusCode: 409, code: 'INVALID_STATE_TRANSITION' }
    );

    const completed = await service.completeJobRun(opsAdmin, job.id, {
      outcome: 'SUCCEEDED',
      expectedAttempt: 1,
      leaseOwner: 'worker-1',
      checkpoint: { stage: 2, safe: true },
    });
    expect(completed.status).toBe('SUCCEEDED');
    expect(completed.attempt).toBe(1);
    expect(completed.leaseOwner).toBeNull();
    expect(completed.leaseExpiresAt).toBeNull();
    expect(completed.completedAt).not.toBeNull();
    expect(completed.checkpoint).toEqual({ stage: 2, safe: true });

    await expectDomainError(
      service.cancelJobRun(opsAdmin, job.id, { expectedAttempt: 1, reason: 'Tidak bisa cancel selesai' }),
      { statusCode: 409, code: 'INVALID_STATE_TRANSITION' }
    );
    await expectDomainError(
      service.retryJobRun(opsAdmin, job.id, { expectedAttempt: 1, reason: 'Tidak bisa retry sukses' }),
      { statusCode: 409, code: 'INVALID_STATE_TRANSITION' }
    );

    expect(repo.auditsList().map((a) => a.action)).toEqual([
      'OPS_JOB_RUN_CREATED',
      'OPS_JOB_RUN_CLAIMED',
      'OPS_JOB_RUN_SUCCEEDED',
    ]);
    expect(repo.outboxList().map((o) => o.topic)).toEqual([
      'ops.job_run.created',
      'ops.job_run.claimed',
      'ops.job_run.succeeded',
    ]);
    advanceMs(1);
    const overview = await service.getOverview(opsAdmin);
    expect(overview.jobRuns.total).toBe(1);
    expect(overview.jobRuns.byStatus.SUCCEEDED).toBe(1);
  });

  it('allows reclaiming a running job after lease expiry and records a new attempt', async () => {
    const { service, advanceMs } = setup();
    const job = await service.createJobRun(opsAdmin, { jobName: 'INTEREST_ACCRUAL', runKey: 'run-lease' });
    await service.claimJobRun(opsAdmin, job.id, { leaseOwner: 'worker-1', leaseSeconds: 10, expectedAttempt: 0 });

    advanceMs(9_000);
    await expectDomainError(
      service.claimJobRun(opsAdmin, job.id, { leaseOwner: 'worker-2', leaseSeconds: 10, expectedAttempt: 1 }),
      { statusCode: 409, code: 'INVALID_STATE_TRANSITION' }
    );

    advanceMs(2_000);
    const reclaimed = await service.claimJobRun(opsAdmin, job.id, {
      leaseOwner: 'worker-2',
      leaseSeconds: 10,
      expectedAttempt: 1,
    });
    expect(reclaimed.status).toBe('RUNNING');
    expect(reclaimed.attempt).toBe(2);
    expect(reclaimed.leaseOwner).toBe('worker-2');

    const completed = await service.completeJobRun(opsAdmin, job.id, {
      outcome: 'SUCCEEDED',
      expectedAttempt: 2,
      leaseOwner: 'worker-2',
    });
    expect(completed.status).toBe('SUCCEEDED');
  });

  it('handles failed completion, retry, and cancellation transitions with audit trail', async () => {
    const { service, repo } = setup();
    const job = await service.createJobRun(opsAdmin, { jobName: 'EOD_SIMULATION', runKey: 'run-fail' });
    await service.claimJobRun(opsAdmin, job.id, { leaseOwner: 'worker-1', leaseSeconds: 60, expectedAttempt: 0 });

    await expectDomainError(
      service.completeJobRun(opsAdmin, job.id, {
        outcome: 'FAILED',
        expectedAttempt: 1,
        leaseOwner: 'worker-1',
      }),
      { code: 'VALIDATION_ERROR' }
    );

    const failed = await service.completeJobRun(opsAdmin, job.id, {
      outcome: 'FAILED',
      expectedAttempt: 1,
      leaseOwner: 'worker-1',
      lastError: 'Ledger checkpoint mismatch',
    });
    expect(failed.status).toBe('FAILED');
    expect(failed.lastError).toBe('Ledger checkpoint mismatch');
    expect(failed.completedAt).not.toBeNull();

    const retried = await service.retryJobRun(opsAdmin, job.id, {
      expectedAttempt: 1,
      reason: 'Checkpoint repaired then retry',
    });
    expect(retried.status).toBe('QUEUED');
    expect(retried.lastError).toBeNull();
    expect(retried.completedAt).toBeNull();

    await service.claimJobRun(opsAdmin, job.id, { leaseOwner: 'worker-2', leaseSeconds: 60, expectedAttempt: 1 });
    const cancelled = await service.cancelJobRun(opsAdmin, job.id, {
      expectedAttempt: 2,
      reason: 'Operator membatalkan replays',
    });
    expect(cancelled.status).toBe('CANCELLED');
    const retriedAgain = await service.retryJobRun(opsAdmin, job.id, {
      expectedAttempt: 2,
      reason: 'Retry dari status CANCELLED',
    });
    expect(retriedAgain.status).toBe('QUEUED');
    expect(retriedAgain.attempt).toBe(2);

    expect(repo.auditsList().map((a) => a.action)).toEqual([
      'OPS_JOB_RUN_CREATED',
      'OPS_JOB_RUN_CLAIMED',
      'OPS_JOB_RUN_FAILED',
      'OPS_JOB_RUN_RETRY_REQUESTED',
      'OPS_JOB_RUN_CLAIMED',
      'OPS_JOB_RUN_CANCELLED',
      'OPS_JOB_RUN_RETRY_REQUESTED',
    ]);
  });

  it('enforces incident lifecycle, audit, outbox, and read-only auditor', async () => {
    const { service, repo, nowIso } = setup();
    const incident = await service.createIncident(opsAdmin, {
      severity: 'HIGH',
      category: 'BATCH',
      title: 'EOD checkpoint macet',
      summary: 'Job EOD terjebak di checkpoint 4.',
    });
    expect(incident.status).toBe('OPEN');
    expect(incident.openedBy).toBe(opsAdmin.userId);
    expect(incident.openedAt).toBe(nowIso());

    await expectDomainError(
      service.closeIncident(opsAdmin, incident.id, { reason: 'Belum solved' }),
      { statusCode: 409, code: 'INVALID_STATE_TRANSITION' }
    );
    await expectDomainError(
      service.acknowledgeIncident(auditor, incident.id, { reason: 'Auditor hanya read' }),
      { code: 'FORBIDDEN_ROLE' }
    );
    await expectDomainError(
      service.resolveIncident(auditor, incident.id, { resolution: 'Tidak boleh oleh auditor' }),
      { code: 'FORBIDDEN_ROLE' }
    );

    const acknowledged = await service.acknowledgeIncident(opsAdmin, incident.id, {
      reason: 'Operator shift pagi mengambil alih',
    });
    expect(acknowledged.status).toBe('ACKNOWLEDGED');
    expect(acknowledged.acknowledgedBy).toBe(opsAdmin.userId);
    expect(acknowledged.acknowledgedAt).toBe(nowIso());

    await expectDomainError(
      service.acknowledgeIncident(opsAdmin, incident.id, { reason: 'Double ack ditolak' }),
      { statusCode: 409, code: 'INVALID_STATE_TRANSITION' }
    );

    const resolved = await service.resolveIncident(opsAdmin, incident.id, {
      resolution: 'Checkpoint di-repair di database dan EOD berjalan ulang',
      containment: 'Batch dihentikan sementara dari console admin',
    });
    expect(resolved.status).toBe('RESOLVED');
    expect(resolved.resolvedBy).toBe(opsAdmin.userId);
    expect(resolved.resolution).toContain('Checkpoint di-repair');
    expect(resolved.containment).toContain('Batch dihentikan');

    const closed = await service.closeIncident(opsAdmin, incident.id, {
      reason: 'Verifikasi nightly selesai',
    });
    expect(closed.status).toBe('CLOSED');
    expect(closed.closedAt).not.toBeNull();

    expect(repo.auditsList().map((a) => a.action)).toEqual([
      'OPS_INCIDENT_OPENED',
      'OPS_INCIDENT_ACKNOWLEDGED',
      'OPS_INCIDENT_RESOLVED',
      'OPS_INCIDENT_CLOSED',
    ]);
    expect(repo.outboxList().map((o) => o.topic)).toEqual([
      'ops.incident.opened',
      'ops.incident.acknowledged',
      'ops.incident.resolved',
      'ops.incident.closed',
    ]);

    const listed = await service.listIncidents(auditor, { status: 'CLOSED', severity: 'HIGH' });
    expect(listed).toHaveLength(1);
    expect(listed[0]?.id).toBe(incident.id);
    const overview = await service.getOverview(auditor);
    expect(overview.incidents.total).toBe(1);
    expect(overview.incidents.byStatus.CLOSED).toBe(1);
    expect(overview.incidents.active).toHaveLength(0);
  });

  it('validates backup evidence, redacts metadata, and exposes last successful backup/restore timestamps', async () => {
    const { service } = setup();
    await expectDomainError(
      service.recordBackupEvidence(opsAdmin, {
        operation: 'RESTORE',
        status: 'SUCCEEDED',
        sourceReference: 's3://backup/full.dump',
        artifactSha256: SHA256_A,
        startedAt: START,
        completedAt: END,
      }),
      { code: 'VALIDATION_ERROR' }
    );
    await expectDomainError(
      service.recordBackupEvidence(opsAdmin, {
        operation: 'BACKUP',
        status: 'SUCCEEDED',
        sourceReference: 'db-fincore',
        startedAt: START,
        completedAt: END,
      }),
      { code: 'VALIDATION_ERROR' }
    );
    await expectDomainError(
      service.recordBackupEvidence(opsAdmin, {
        operation: 'BACKUP',
        status: 'SUCCEEDED',
        sourceReference: 'db-fincore',
        artifactSha256: 'not-a-sha',
        startedAt: START,
        completedAt: END,
      }),
      { code: 'VALIDATION_ERROR' }
    );
    await expectDomainError(
      service.recordBackupEvidence(opsAdmin, {
        operation: 'BACKUP',
        status: 'SUCCEEDED',
        sourceReference: 'db-fincore',
        artifactSha256: SHA256_A,
        startedAt: END,
        completedAt: START,
      }),
      { code: 'VALIDATION_ERROR' }
    );

    const backup = await service.recordBackupEvidence(opsAdmin, {
      operation: 'BACKUP',
      status: 'SUCCEEDED',
      sourceReference: 'postgres://fincore-dev/fincore',
      artifactSha256: SHA256_A.toUpperCase(),
      toolVersion: 'pg_dump 17',
      rowCount: 42,
      durationMs: 12000,
      metadata: { token: 'secret-value', note: 'synthetic', password: 'x' },
      startedAt: START,
      completedAt: END,
    });
    expect(backup.status).toBe('SUCCEEDED');
    expect(backup.artifactSha256).toBe(SHA256_A);
    expect(backup.metadata).toEqual({ token: '[REDACTED]', note: 'synthetic', password: '[REDACTED]' });
    expect(backup.executedBy).toBe(opsAdmin.userId);

    const failedBackup = await service.recordBackupEvidence(opsAdmin, {
      operation: 'BACKUP',
      status: 'FAILED',
      sourceReference: 'postgres://fincore-dev/fincore',
      toolVersion: 'pg_dump 17',
      durationMs: 2000,
      startedAt: START,
      completedAt: END,
    });
    expect(failedBackup.status).toBe('FAILED');

    const restore = await service.recordBackupEvidence(opsAdmin, {
      operation: 'RESTORE',
      status: 'SUCCEEDED',
      sourceReference: 's3://backup/full.dump',
      targetReference: 'postgres://restore-test/fincore_restore',
      artifactSha256: SHA256_B,
      toolVersion: 'pg_restore 17',
      rowCount: 42,
      durationMs: 15000,
      startedAt: START,
      completedAt: END,
    });
    expect(restore.operation).toBe('RESTORE');

    const overview = await service.getOverview(auditor);
    expect(overview.backupEvidence.total).toBe(3);
    expect(overview.backupEvidence.lastSuccessfulBackupAt).toBe(END);
    expect(overview.backupEvidence.lastSuccessfulRestoreAt).toBe(END);

    const listRestores = await service.listBackupEvidence(auditor, { operation: 'RESTORE', status: 'SUCCEEDED' });
    expect(listRestores).toHaveLength(1);
    expect(listRestores[0]?.id).toBe(restore.id);
  });

  it('isolates records by scopeKey when services share a repository', async () => {
    const repo = new InMemoryOperationsRepository();
    const serviceA = new OperationsService(repo, { scopeKey: 'scope-A' });
    const serviceB = new OperationsService(repo, { scopeKey: 'scope-B' });

    const job = await serviceA.createJobRun(opsAdmin, { jobName: 'EOD_SIMULATION', runKey: 'run-1' });
    const incident = await serviceA.createIncident(opsAdmin, {
      severity: 'LOW',
      category: 'OTHER',
      title: 'Scope isolation check',
    });

    const overviewB = await serviceB.getOverview(opsAdmin);
    expect(overviewB.jobRuns.total).toBe(0);
    expect(overviewB.incidents.total).toBe(0);
    expect(await serviceB.listJobRuns(opsAdmin)).toHaveLength(0);
    expect(await serviceB.listIncidents(opsAdmin)).toHaveLength(0);
    await expectDomainError(serviceB.getJobRun(opsAdmin, job.id), { code: 'FORBIDDEN_RECORD_SCOPE' });
    await expectDomainError(serviceB.getIncident(opsAdmin, incident.id), { code: 'FORBIDDEN_RECORD_SCOPE' });

    const sameRunKeyScopeB = await serviceB.createJobRun(opsAdmin, {
      jobName: 'EOD_SIMULATION',
      runKey: 'run-1',
    });
    expect(sameRunKeyScopeB.scopeKey).toBe('scope-B');

    await expectDomainError(serviceA.getJobRun(opsAdmin, 'not-a-uuid'), {
      statusCode: 403,
      code: 'FORBIDDEN_RECORD_SCOPE',
    });
  });

  it('validates list filters and limits with 422', async () => {
    const { service } = setup();
    await expectDomainError(service.listJobRuns(opsAdmin, { status: 'NOPE' as never }), {
      code: 'VALIDATION_ERROR',
    });
    await expectDomainError(service.listJobRuns(opsAdmin, { limit: 0 }), { code: 'VALIDATION_ERROR' });
    await expectDomainError(service.listJobRuns(opsAdmin, { limit: 500 }), { code: 'VALIDATION_ERROR' });
    await expectDomainError(service.listIncidents(opsAdmin, { severity: 'NOPE' as never }), {
      code: 'VALIDATION_ERROR',
    });
    await expectDomainError(service.listBackupEvidence(opsAdmin, { operation: 'NOPE' as never }), {
      code: 'VALIDATION_ERROR',
    });
  });
});
