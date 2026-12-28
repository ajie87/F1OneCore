import 'reflect-metadata';
import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import type { INestApplication } from '@nestjs/common';
import { createPrismaClient, type PrismaClient } from '@fincore/database';
import { OperationsService } from '../../apps/api/src/modules/operations/operations.service.js';
import { PrismaOperationsRepository } from '../../apps/api/src/modules/operations/prisma-operations.repository.js';
import {
  TEST_DB_URL,
  TEST_OPS_SCOPE,
  createHttpApp,
  createIntegrationHarness,
  mockBearerToken,
  request,
  type IntegrationHarness,
} from './foundation.harness.js';

const SHA_BACKUP = '1'.repeat(64);
const SHA_RESTORE = '2'.repeat(64);
const START = '2026-12-22T01:00:00.000Z';
const END = '2026-12-22T01:10:00.000Z';

let h: IntegrationHarness;
let app: INestApplication;
let prisma: PrismaClient;
let ops: OperationsService;

async function truncateOps(): Promise<void> {
  await prisma.$executeRawUnsafe(
    'TRUNCATE TABLE "backup_restore_evidence", "incident", "job_run" CASCADE'
  );
}

beforeAll(async () => {
  h = await createIntegrationHarness();
  prisma = createPrismaClient(TEST_DB_URL);
  ops = new OperationsService(new PrismaOperationsRepository(prisma), { scopeKey: TEST_OPS_SCOPE });
  app = await createHttpApp(h);
  await app.init();
}, 30000);

afterAll(async () => {
  await app.close();
  await prisma.$disconnect();
  await h.close();
});

beforeEach(async () => {
  await h.reset();
  await truncateOps();
});

describe('OPS-01 integration against real PostgreSQL', () => {
  it('persists job run lifecycle atomically with audit and outbox, enforcing attempt/lease guards', async () => {
    const created = await ops.createJobRun(h.opsAdminA, {
      jobName: 'EOD_SIMULATION',
      runKey: 'run-1',
      checkpoint: { nik: '3174010101900001', stage: 1 },
    });
    expect(created.status).toBe('QUEUED');

    const row = await prisma.jobRun.findUniqueOrThrow({ where: { id: created.id } });
    expect(row.scopeKey).toBe(TEST_OPS_SCOPE);
    expect(JSON.stringify(row.checkpoint)).not.toContain('3174010101900001');
    expect(row.attempt).toBe(0);

    const claimed = await ops.claimJobRun(h.opsAdminA, created.id, {
      leaseOwner: 'worker-int-1',
      leaseSeconds: 120,
      expectedAttempt: 0,
    });
    expect(claimed.status).toBe('RUNNING');
    expect(claimed.attempt).toBe(1);

    await expect(
      ops.claimJobRun(h.opsAdminA, created.id, {
        leaseOwner: 'worker-int-2',
        leaseSeconds: 120,
        expectedAttempt: 1,
      })
    ).rejects.toMatchObject({ code: 'INVALID_STATE_TRANSITION' });

    const done = await ops.completeJobRun(h.opsAdminA, created.id, {
      outcome: 'SUCCEEDED',
      expectedAttempt: 1,
      leaseOwner: 'worker-int-1',
      checkpoint: { stage: 2 },
    });
    expect(done.status).toBe('SUCCEEDED');

    const audits = await prisma.auditEvent.findMany({
      where: { resourceId: created.id },
      orderBy: { createdAt: 'asc' },
    });
    expect(audits.map((a) => a.action)).toEqual([
      'OPS_JOB_RUN_CREATED',
      'OPS_JOB_RUN_CLAIMED',
      'OPS_JOB_RUN_SUCCEEDED',
    ]);
    expect(JSON.stringify(audits)).not.toContain('3174010101900001');
    expect(audits[0]?.officeId).toBe(h.officeAId);

    const outbox = await prisma.outboxEvent.findMany({
      where: { topic: { startsWith: 'ops.job_run.' } },
    });
    expect(outbox).toHaveLength(3);
  });

  it('enforces unique (scopeKey, jobName, runKey) and scope isolation', async () => {
    await ops.createJobRun(h.opsAdminA, { jobName: 'EOD_SIMULATION', runKey: 'run-dup' });
    await expect(
      ops.createJobRun(h.opsAdminA, { jobName: 'EOD_SIMULATION', runKey: 'run-dup' })
    ).rejects.toMatchObject({ statusCode: 409, code: 'IDEMPOTENCY_CONFLICT' });

    const otherScope = new OperationsService(new PrismaOperationsRepository(prisma), {
      scopeKey: 'scope-other-client',
    });
    const other = await otherScope.createJobRun(h.opsAdminA, {
      jobName: 'EOD_SIMULATION',
      runKey: 'run-dup',
    });
    expect(other.scopeKey).toBe('scope-other-client');

    const jobsInScope = await ops.listJobRuns(h.auditorA);
    expect(jobsInScope).toHaveLength(1);
    await expect(ops.getJobRun(h.auditorA, other.id)).rejects.toMatchObject({
      code: 'FORBIDDEN_RECORD_SCOPE',
    });
  });

  it('persists incident lifecycle with optimistic state guard', async () => {
    const incident = await ops.createIncident(h.opsAdminA, {
      severity: 'CRITICAL',
      category: 'BACKUP',
      title: 'Backup nightly gagal total',
      summary: 'Artefak backup tidak dihasilkan',
    });
    await ops.acknowledgeIncident(h.opsAdminA, incident.id, { reason: 'Operator on-call mengambil alih' });
    await expect(
      ops.resolveIncident(h.opsAdminA, incident.id, { resolution: 'Sudah di-resolve juga' })
    ).resolves.toMatchObject({ status: 'RESOLVED' });

    await expect(
      ops.closeIncident(h.opsAdminA, incident.id, { reason: 'Close setelah verifikasi' })
    ).resolves.toMatchObject({ status: 'CLOSED' });

    await expect(
      ops.closeIncident(h.opsAdminA, incident.id, { reason: 'Close kedua harus ditolak' })
    ).rejects.toMatchObject({ code: 'INVALID_STATE_TRANSITION' });

    const row = await prisma.incident.findUniqueOrThrow({ where: { id: incident.id } });
    expect(row.status).toBe('CLOSED');
    expect(row.openedBy).toBe(h.opsAdminA.userId);
    expect(row.resolvedBy).toBe(h.opsAdminA.userId);

    const audits = await prisma.auditEvent.findMany({ where: { resourceId: incident.id } });
    expect(audits).toHaveLength(4);
    const outbox = await prisma.outboxEvent.findMany({ where: { topic: { startsWith: 'ops.incident.' } } });
    expect(outbox).toHaveLength(4);
  });

  it('records backup/restore evidence scoped and redacts metadata', async () => {
    await ops.recordBackupEvidence(h.opsAdminA, {
      operation: 'BACKUP',
      status: 'SUCCEEDED',
      sourceReference: 'postgres://fincore/primary',
      artifactSha256: SHA_BACKUP,
      toolVersion: 'pg_dump 17',
      rowCount: 12,
      durationMs: 5000,
      metadata: { password: 'secret', note: 'synthetic-journal' },
      startedAt: START,
      completedAt: END,
    });
    await ops.recordBackupEvidence(h.opsAdminA, {
      operation: 'RESTORE',
      status: 'SUCCEEDED',
      sourceReference: 's3://backup/full-1.dump',
      targetReference: 'postgres://fincore/restore-test',
      artifactSha256: SHA_RESTORE,
      toolVersion: 'pg_restore 17',
      rowCount: 12,
      durationMs: 6000,
      startedAt: START,
      completedAt: '2026-12-22T01:12:00.000Z',
    });

    const rows = await prisma.backupRestoreEvidence.findMany({ orderBy: { createdAt: 'asc' } });
    expect(rows).toHaveLength(2);
    expect(rows[0]?.artifactSha256).toBe(SHA_BACKUP);
    expect(JSON.stringify(rows[0]?.metadata)).not.toContain('"secret"');
    expect(JSON.stringify(rows[0]?.metadata)).toContain('[REDACTED]');
    expect(rows[1]?.targetReference).toBe('postgres://fincore/restore-test');

    const overview = await ops.getOverview(h.auditorA);
    expect(overview.backupEvidence.total).toBe(2);
    expect(overview.backupEvidence.lastSuccessfulBackupAt).toBe(END);
    expect(overview.backupEvidence.lastSuccessfulRestoreAt).toBe('2026-12-22T01:12:00.000Z');
    expect(overview.jobRuns.total).toBe(0);
  });

  it('exposes HTTP endpoints with server-side authorization (admin write, auditor read-only, others denied)', async () => {
    const denied = await request(app.getHttpServer())
      .get('/api/v1/operations/overview')
      .set('Authorization', mockBearerToken(h.makerA))
      .expect(403);
    expect(denied.body.code).toBe('FORBIDDEN_ROLE');

    await request(app.getHttpServer()).get('/api/v1/operations/overview').expect(401);

    const asAuditor = await request(app.getHttpServer())
      .get('/api/v1/operations/overview')
      .set('Authorization', mockBearerToken(h.auditorA))
      .expect(200);
    expect(asAuditor.body.scopeKey).toBe(TEST_OPS_SCOPE);

    await request(app.getHttpServer())
      .post('/api/v1/operations/jobs')
      .set('Authorization', mockBearerToken(h.auditorA))
      .send({ jobName: 'EOD_SIMULATION', runKey: 'aud-denied' })
      .expect(403)
      .expect((res) => expect(res.body.code).toBe('FORBIDDEN_ROLE'));

    const createdJob = await request(app.getHttpServer())
      .post('/api/v1/operations/jobs')
      .set('Authorization', mockBearerToken(h.opsAdminA))
      .send({ jobName: 'EOD_SIMULATION', runKey: 'http-run-1', reason: 'Operator memulai batch EOD' })
      .expect(201);
    expect(createdJob.body.status).toBe('QUEUED');

    await request(app.getHttpServer())
      .post('/api/v1/operations/jobs')
      .set('Authorization', mockBearerToken(h.opsAdminA))
      .send({ jobName: 'EOD_SIMULATION', runKey: 'http-run-1' })
      .expect(409)
      .expect((res) => expect(res.body.code).toBe('IDEMPOTENCY_CONFLICT'));

    const claimed = await request(app.getHttpServer())
      .post(`/api/v1/operations/jobs/${createdJob.body.id}/claims`)
      .set('Authorization', mockBearerToken(h.opsAdminA))
      .send({ leaseOwner: 'worker-http', leaseSeconds: 60, expectedAttempt: 0 })
      .expect(200);
    expect(claimed.body.status).toBe('RUNNING');
    expect(claimed.body.attempt).toBe(1);

    const completed = await request(app.getHttpServer())
      .post(`/api/v1/operations/jobs/${createdJob.body.id}/completions`)
      .set('Authorization', mockBearerToken(h.opsAdminA))
      .send({ outcome: 'SUCCEEDED', expectedAttempt: 1, leaseOwner: 'worker-http' })
      .expect(200);
    expect(completed.body.status).toBe('SUCCEEDED');

    const auditorJobs = await request(app.getHttpServer())
      .get('/api/v1/operations/jobs')
      .query({ status: 'SUCCEEDED' })
      .set('Authorization', mockBearerToken(h.auditorA))
      .expect(200);
    expect(auditorJobs.body.items).toHaveLength(1);
    expect(auditorJobs.body.items[0].id).toBe(createdJob.body.id);

    await request(app.getHttpServer())
      .get('/api/v1/operations/jobs')
      .query({ status: 'BOGUS' })
      .set('Authorization', mockBearerToken(h.auditorA))
      .expect(422)
      .expect((res) => expect(res.body.code).toBe('VALIDATION_ERROR'));

    await request(app.getHttpServer())
      .get(`/api/v1/operations/jobs/${createdJob.body.id}`)
      .set('Authorization', mockBearerToken(h.makerA))
      .expect(403);

    await request(app.getHttpServer())
      .get('/api/v1/operations/incidents/not-a-uuid')
      .set('Authorization', mockBearerToken(h.auditorA))
      .expect(403)
      .expect((res) => expect(res.body.code).toBe('FORBIDDEN_RECORD_SCOPE'));

    const incidentRes = await request(app.getHttpServer())
      .post('/api/v1/operations/incidents')
      .set('Authorization', mockBearerToken(h.opsAdminA))
      .send({ severity: 'MEDIUM', category: 'INTEGRATION', title: 'Callback tertunda' })
      .expect(201);
    await request(app.getHttpServer())
      .post(`/api/v1/operations/incidents/${incidentRes.body.id}/acknowledgements`)
      .set('Authorization', mockBearerToken(h.opsAdminA))
      .send({ reason: 'Operator ack insiden' })
      .expect(200);
    await request(app.getHttpServer())
      .post(`/api/v1/operations/incidents/${incidentRes.body.id}/resolutions`)
      .set('Authorization', mockBearerToken(h.opsAdminA))
      .send({ resolution: 'Callback diproses ulang dan cocok', containment: 'Adapter dinonaktifkan sementara' })
      .expect(200);
    await request(app.getHttpServer())
      .post(`/api/v1/operations/incidents/${incidentRes.body.id}/closures`)
      .set('Authorization', mockBearerToken(h.opsAdminA))
      .send({ reason: 'Verifikasi pasca perbaikan selesai' })
      .expect(200);

    await request(app.getHttpServer())
      .post('/api/v1/operations/backup-evidence')
      .set('Authorization', mockBearerToken(h.opsAdminA))
      .send({
        operation: 'BACKUP',
        status: 'SUCCEEDED',
        sourceReference: 'postgres://fincore/primary',
        artifactSha256: SHA_BACKUP,
        startedAt: START,
        completedAt: END,
      })
      .expect(201);

    const evidence = await request(app.getHttpServer())
      .get('/api/v1/operations/backup-evidence')
      .query({ operation: 'BACKUP' })
      .set('Authorization', mockBearerToken(h.auditorA))
      .expect(200);
    expect(evidence.body.items).toHaveLength(1);

    await request(app.getHttpServer())
      .post('/api/v1/operations/backup-evidence')
      .set('Authorization', mockBearerToken(h.opsAdminA))
      .send({
        operation: 'RESTORE',
        status: 'SUCCEEDED',
        sourceReference: 's3://backup/full.dump',
        startedAt: START,
        completedAt: END,
      })
      .expect(422)
      .expect((res) => expect(res.body.code).toBe('VALIDATION_ERROR'));

    const overview = await request(app.getHttpServer())
      .get('/api/v1/operations/overview')
      .set('Authorization', mockBearerToken(h.opsAdminA))
      .expect(200);
    expect(overview.body.jobRuns.total).toBe(1);
    expect(overview.body.incidents.total).toBe(1);
    expect(overview.body.backupEvidence.total).toBe(1);
    expect(overview.body.backupEvidence.lastSuccessfulBackupAt).toBe(END);
    expect(overview.body.backupEvidence.lastSuccessfulRestoreAt).toBeNull();
  });
});
