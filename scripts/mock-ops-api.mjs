import { createServer } from 'node:http';
import { randomUUID } from 'node:crypto';

const port = Number(process.env.MOCK_API_PORT ?? 3001);
const enabled = process.env.MOCK_API_ENABLED === 'true' && process.env.NODE_ENV === 'development';

if (!enabled) {
  console.error('Mock OPS API refused to start. Set NODE_ENV=development and MOCK_API_ENABLED=true.');
  process.exit(1);
}

const scopeKey = 'demo-client-a';
const now = () => new Date().toISOString();

const jobs = [
  {
    id: 'demo-job-eod',
    scopeKey,
    jobName: 'EOD_RECONCILIATION',
    runKey: '2026-12-28-eod',
    status: 'RUNNING',
    requestedBy: 'demo-ops-admin',
    correlationId: 'demo-corr-eod-1',
    checkpoint: { phase: 'reconciliation' },
    attempt: 2,
    leaseOwner: 'worker-demo-01',
    leaseExpiresAt: '2026-12-28T10:05:00+07:00',
    lastError: null,
    startedAt: '2026-12-28T09:40:00+07:00',
    completedAt: null,
    createdAt: '2026-12-28T09:39:00+07:00',
    updatedAt: '2026-12-28T09:50:00+07:00',
  },
  {
    id: 'demo-job-report',
    scopeKey,
    jobName: 'REPORT_EXPORT',
    runKey: 'report-2026-12-28',
    status: 'FAILED',
    requestedBy: 'demo-ops-admin',
    correlationId: 'demo-corr-report-1',
    checkpoint: { phase: 'export' },
    attempt: 1,
    leaseOwner: null,
    leaseExpiresAt: null,
    lastError: 'Provider timeout setelah retry',
    startedAt: '2026-12-28T07:00:00+07:00',
    completedAt: '2026-12-28T07:05:00+07:00',
    createdAt: '2026-12-28T06:59:00+07:00',
    updatedAt: '2026-12-28T07:05:00+07:00',
  },
];

const incidents = [
  {
    id: 'demo-incident-eod',
    scopeKey,
    severity: 'HIGH',
    category: 'BATCH',
    status: 'ACKNOWLEDGED',
    title: 'EOD reconciliation melewati threshold',
    summary: 'Checkpoint berjalan dan menunggu verifikasi operator.',
    correlationId: 'demo-corr-eod-1',
    openedBy: 'demo-ops-admin',
    ownerUserId: 'demo-ops-admin',
    acknowledgedBy: 'demo-ops-admin',
    resolvedBy: null,
    containment: null,
    resolution: null,
    openedAt: '2026-12-28T09:42:00+07:00',
    acknowledgedAt: '2026-12-28T09:45:00+07:00',
    resolvedAt: null,
    closedAt: null,
    createdAt: '2026-12-28T09:42:00+07:00',
    updatedAt: '2026-12-28T09:45:00+07:00',
  },
];

const backupEvidence = [
  {
    id: 'demo-backup-1',
    scopeKey,
    operation: 'BACKUP',
    status: 'SUCCEEDED',
    sourceReference: 'disposable-postgres-demo',
    targetReference: null,
    artifactSha256: 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
    toolVersion: 'pg_dump demo',
    rowCount: 12,
    durationMs: 820,
    metadata: { environment: 'DEMO ONLY', synthetic: true },
    executedBy: 'demo-ops-admin',
    correlationId: 'demo-corr-backup-1',
    startedAt: '2026-12-28T08:00:00+07:00',
    completedAt: '2026-12-28T08:00:01+07:00',
    createdAt: '2026-12-28T08:00:01+07:00',
  },
  {
    id: 'demo-restore-1',
    scopeKey,
    operation: 'RESTORE',
    status: 'SUCCEEDED',
    sourceReference: 'disposable-postgres-demo',
    targetReference: 'disposable-postgres-restore-demo',
    artifactSha256: 'bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb',
    toolVersion: 'pg_restore demo',
    rowCount: 12,
    durationMs: 1420,
    metadata: { environment: 'DEMO ONLY', synthetic: true, comparison: 'matched' },
    executedBy: 'demo-ops-admin',
    correlationId: 'demo-corr-restore-1',
    startedAt: '2026-12-20T14:30:00+07:00',
    completedAt: '2026-12-20T14:30:02+07:00',
    createdAt: '2026-12-20T14:30:02+07:00',
  },
];

function json(res, statusCode, body) {
  res.writeHead(statusCode, {
    'content-type': 'application/json; charset=utf-8',
    'access-control-allow-origin': 'http://localhost:3000',
    'access-control-allow-headers': 'Content-Type, Authorization',
    'access-control-allow-methods': 'GET, POST, OPTIONS',
    'cache-control': 'no-store',
  });
  res.end(JSON.stringify(body));
}

function error(res, statusCode, code, message) {
  json(res, statusCode, { code, message, correlationId: `mock-${randomUUID()}` });
}

function requireMockAuth(req, res) {
  const auth = req.headers.authorization ?? '';
  if (!auth.startsWith('Bearer ') || auth.length < 16) {
    error(res, 401, 'UNAUTHENTICATED', 'Mock bearer token required.');
    return false;
  }
  return true;
}

async function readJson(req) {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  if (chunks.length === 0) return {};
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    return null;
  }
}

function byStatus(values, statuses) {
  return Object.fromEntries(statuses.map((status) => [status, values.filter((value) => value.status === status).length]));
}

function overview() {
  return {
    scopeKey,
    generatedAt: now(),
    jobRuns: {
      total: 42,
      byStatus: { QUEUED: 3, RUNNING: 2, SUCCEEDED: 34, FAILED: 2, CANCELLED: 1 },
      recent: jobs.slice(0, 10),
    },
    incidents: {
      total: 4,
      byStatus: { OPEN: 1, ACKNOWLEDGED: 1, RESOLVED: 1, CLOSED: 1 },
      active: incidents.filter((incident) => incident.status === 'OPEN' || incident.status === 'ACKNOWLEDGED'),
    },
    backupEvidence: {
      total: backupEvidence.length,
      lastSuccessfulBackupAt: backupEvidence.find((item) => item.operation === 'BACKUP' && item.status === 'SUCCEEDED')?.completedAt ?? null,
      lastSuccessfulRestoreAt: backupEvidence.find((item) => item.operation === 'RESTORE' && item.status === 'SUCCEEDED')?.completedAt ?? null,
      recent: backupEvidence,
    },
  };
}

function findJob(id) {
  return jobs.find((job) => job.id === id);
}

function updateJob(job, patch) {
  Object.assign(job, patch, { updatedAt: now() });
  return job;
}

const server = createServer(async (req, res) => {
  if (req.method === 'OPTIONS') return json(res, 204, {});
  if (!requireMockAuth(req, res)) return;

  const url = new URL(req.url ?? '/', `http://localhost:${port}`);
  const path = url.pathname;

  if (req.method === 'GET' && path === '/api/v1/health') {
    return json(res, 200, { status: 'ok', service: 'fincore-api-mock', version: '0.1.0-demo', businessDate: '2026-12-28', timezone: 'Asia/Jakarta', correlationId: 'mock-health', database: 'connected' });
  }
  if (req.method === 'GET' && path === '/api/v1/operations/overview') return json(res, 200, overview());

  if (req.method === 'GET' && path === '/api/v1/operations/incidents') {
    const values = incidents.filter((item) => (!url.searchParams.get('status') || item.status === url.searchParams.get('status')) && (!url.searchParams.get('severity') || item.severity === url.searchParams.get('severity')) && (!url.searchParams.get('category') || item.category === url.searchParams.get('category')));
    return json(res, 200, { items: values.slice(0, Number(url.searchParams.get('limit') ?? 100)) });
  }

  if (req.method === 'GET' && path === '/api/v1/operations/jobs') {
    const values = jobs.filter((item) => (!url.searchParams.get('status') || item.status === url.searchParams.get('status')) && (!url.searchParams.get('jobName') || item.jobName === url.searchParams.get('jobName')));
    return json(res, 200, { items: values.slice(0, Number(url.searchParams.get('limit') ?? 100)) });
  }

  if (req.method === 'POST' && path === '/api/v1/operations/jobs') {
    const body = await readJson(req);
    if (!body || typeof body.jobName !== 'string' || typeof body.runKey !== 'string') return error(res, 422, 'VALIDATION_ERROR', 'jobName and runKey are required.');
    if (jobs.some((job) => job.scopeKey === scopeKey && job.jobName === body.jobName && job.runKey === body.runKey)) return error(res, 409, 'IDEMPOTENCY_CONFLICT', 'Duplicate job run key.');
    const job = { id: `demo-${randomUUID()}`, scopeKey, jobName: body.jobName, runKey: body.runKey, status: 'QUEUED', requestedBy: 'demo-ops-admin', correlationId: `demo-${randomUUID()}`, checkpoint: body.checkpoint ?? null, attempt: 0, leaseOwner: null, leaseExpiresAt: null, lastError: null, startedAt: null, completedAt: null, createdAt: now(), updatedAt: now() };
    jobs.unshift(job);
    return json(res, 201, job);
  }

  const jobMatch = path.match(/^\/api\/v1\/operations\/jobs\/([^/]+)\/(claims|retries|cancels)$/);
  if (req.method === 'POST' && jobMatch) {
    const job = findJob(jobMatch[1]);
    const body = await readJson(req);
    if (!job) return error(res, 404, 'NOT_FOUND', 'Job not found.');
    if (!body || body.expectedAttempt !== job.attempt) return error(res, 409, 'INVALID_STATE_TRANSITION', 'Expected attempt is stale. Refresh before retrying.');
    if (jobMatch[2] === 'claims') return json(res, 200, updateJob(job, { status: 'RUNNING', attempt: job.attempt + 1, leaseOwner: body.leaseOwner ?? 'worker-demo', leaseExpiresAt: new Date(Date.now() + Number(body.leaseSeconds ?? 60) * 1000).toISOString(), startedAt: job.startedAt ?? now() }));
    if (jobMatch[2] === 'retries') return json(res, 200, updateJob(job, { status: 'QUEUED', attempt: job.attempt + 1, leaseOwner: null, leaseExpiresAt: null, lastError: null, completedAt: null }));
    return json(res, 200, updateJob(job, { status: 'CANCELLED', leaseOwner: null, leaseExpiresAt: null, completedAt: now() }));
  }

  return error(res, 404, 'NOT_FOUND', 'Mock endpoint not found.');
});

server.listen(port, () => {
  console.log(`OPS mock API listening on http://localhost:${port} (DEMO ONLY, in-memory)`);
});

function shutdown(signal) {
  console.log(`${signal}: stopping OPS mock API`);
  server.close(() => process.exit(0));
}
process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
