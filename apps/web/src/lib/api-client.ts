import type { ActorContext, HealthResponse } from '@fincore/contracts';

export interface ApprovalRequestDto {
  id: string;
  officeId: string;
  domainAction: string;
  amount: string | null;
  approvalTier: string | null;
  approvalPolicyVersion: string | null;
  approvalCheckerRole: string | null;
  makerUserId: string;
  checkerUserId: string | null;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  decisionReason: string | null;
  version: number;
  createdAt: string;
  decidedAt: string | null;
}

export interface JobRunDto {
  id: string;
  scopeKey: string;
  jobName: string;
  runKey: string;
  status: 'QUEUED' | 'RUNNING' | 'SUCCEEDED' | 'FAILED' | 'CANCELLED';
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

export interface IncidentDto {
  id: string;
  scopeKey: string;
  severity: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
  category: 'BATCH' | 'BACKUP' | 'SECURITY' | 'INTEGRATION' | 'OTHER';
  status: 'OPEN' | 'ACKNOWLEDGED' | 'RESOLVED' | 'CLOSED';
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

export interface BackupEvidenceDto {
  id: string;
  scopeKey: string;
  operation: 'BACKUP' | 'RESTORE' | 'VERIFY';
  status: 'SUCCEEDED' | 'FAILED';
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

export interface OperationsOverviewDto {
  scopeKey: string;
  generatedAt: string;
  jobRuns: {
    total: number;
    byStatus: Record<JobRunDto['status'], number>;
    recent: JobRunDto[];
  };
  incidents: {
    total: number;
    byStatus: Record<IncidentDto['status'], number>;
    active: IncidentDto[];
  };
  backupEvidence: {
    total: number;
    lastSuccessfulBackupAt: string | null;
    lastSuccessfulRestoreAt: string | null;
    recent: BackupEvidenceDto[];
  };
}

export class ApiClientError extends Error {
  constructor(
    public readonly statusCode: number,
    public readonly code: string,
    message: string,
    public readonly correlationId: string
  ) {
    super(message);
    this.name = 'ApiClientError';
  }
}

const TOKEN_STORAGE_KEY = 'fincore.g1.token';
const ACTOR_STORAGE_KEY = 'fincore.g1.actor';

export interface StoredSession {
  token: string;
  actor: ActorContext;
}

export function loadSession(): StoredSession | null {
  if (typeof window === 'undefined') return null;
  const token = window.sessionStorage.getItem(TOKEN_STORAGE_KEY);
  const actorRaw = window.sessionStorage.getItem(ACTOR_STORAGE_KEY);
  if (!token || !actorRaw) return null;
  try {
    return { token, actor: JSON.parse(actorRaw) as ActorContext };
  } catch {
    return null;
  }
}

export function saveSession(session: StoredSession): void {
  if (typeof window === 'undefined') return;
  window.sessionStorage.setItem(TOKEN_STORAGE_KEY, session.token);
  window.sessionStorage.setItem(ACTOR_STORAGE_KEY, JSON.stringify(session.actor));
}

export function clearSession(): void {
  if (typeof window === 'undefined') return;
  window.sessionStorage.removeItem(TOKEN_STORAGE_KEY);
  window.sessionStorage.removeItem(ACTOR_STORAGE_KEY);
}

export function apiBaseUrl(): string {
  return process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://localhost:3001';
}

async function parseError(res: Response): Promise<ApiClientError> {
  try {
    const body = (await res.json()) as { code?: string; message?: string; correlationId?: string };
    return new ApiClientError(
      res.status,
      body.code ?? 'UNKNOWN_ERROR',
      body.message ?? `Request failed with status ${res.status}`,
      body.correlationId ?? ''
    );
  } catch {
    return new ApiClientError(res.status, 'UNKNOWN_ERROR', `Request failed with status ${res.status}`, '');
  }
}

async function request<T>(token: string, path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${apiBaseUrl()}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      ...(init?.headers ?? {}),
    },
  });
  if (!res.ok) {
    throw await parseError(res);
  }
  return (await res.json()) as T;
}

export function getHealth(token: string): Promise<HealthResponse> {
  return request<HealthResponse>(token, '/api/v1/health');
}

export async function listApprovalRequests(
  token: string,
  status?: ApprovalRequestDto['status']
): Promise<ApprovalRequestDto[]> {
  const query = status ? `?status=${status}` : '';
  const body = await request<{ items: ApprovalRequestDto[] }>(token, `/api/v1/approval-requests${query}`);
  return body.items;
}

export function createApprovalRequest(
  token: string,
  input: { officeId: string; domainAction: string; amount?: string; metadata?: Record<string, unknown> }
): Promise<ApprovalRequestDto> {
  return request<ApprovalRequestDto>(token, '/api/v1/approval-requests', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function decideApprovalRequest(
  token: string,
  id: string,
  input: { decision: 'APPROVED' | 'REJECTED'; reason: string; expectedVersion: number }
): Promise<ApprovalRequestDto> {
  return request<ApprovalRequestDto>(token, `/api/v1/approval-requests/${id}/decisions`, {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function getOperationsOverview(token: string): Promise<OperationsOverviewDto> {
  return request<OperationsOverviewDto>(token, '/api/v1/operations/overview');
}

export async function listJobRuns(
  token: string,
  filter?: { status?: string; jobName?: string; limit?: number }
): Promise<JobRunDto[]> {
  const params = new URLSearchParams();
  if (filter?.status) params.set('status', filter.status);
  if (filter?.jobName) params.set('jobName', filter.jobName);
  if (filter?.limit) params.set('limit', String(filter.limit));
  const query = params.toString() ? `?${params.toString()}` : '';
  const body = await request<{ items: JobRunDto[] }>(token, `/api/v1/operations/jobs${query}`);
  return body.items;
}

export function createJobRun(
  token: string,
  input: { jobName: string; runKey: string; checkpoint?: Record<string, unknown>; reason?: string }
): Promise<JobRunDto> {
  return request<JobRunDto>(token, '/api/v1/operations/jobs', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function claimJobRun(
  token: string,
  id: string,
  input: { leaseOwner: string; leaseSeconds: number; expectedAttempt: number }
): Promise<JobRunDto> {
  return request<JobRunDto>(token, `/api/v1/operations/jobs/${id}/claims`, {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function completeJobRun(
  token: string,
  id: string,
  input: {
    outcome: 'SUCCEEDED' | 'FAILED';
    expectedAttempt: number;
    leaseOwner: string;
    checkpoint?: Record<string, unknown>;
    lastError?: string;
  }
): Promise<JobRunDto> {
  return request<JobRunDto>(token, `/api/v1/operations/jobs/${id}/completions`, {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function cancelJobRun(
  token: string,
  id: string,
  input: { expectedAttempt: number; reason: string }
): Promise<JobRunDto> {
  return request<JobRunDto>(token, `/api/v1/operations/jobs/${id}/cancels`, {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function retryJobRun(
  token: string,
  id: string,
  input: { expectedAttempt: number; reason: string }
): Promise<JobRunDto> {
  return request<JobRunDto>(token, `/api/v1/operations/jobs/${id}/retries`, {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function listIncidents(
  token: string,
  filter?: { status?: string; severity?: string; category?: string; limit?: number }
): Promise<IncidentDto[]> {
  const params = new URLSearchParams();
  if (filter?.status) params.set('status', filter.status);
  if (filter?.severity) params.set('severity', filter.severity);
  if (filter?.category) params.set('category', filter.category);
  if (filter?.limit) params.set('limit', String(filter.limit));
  const query = params.toString() ? `?${params.toString()}` : '';
  const body = await request<{ items: IncidentDto[] }>(token, `/api/v1/operations/incidents${query}`);
  return body.items;
}

export function createIncident(
  token: string,
  input: {
    severity: IncidentDto['severity'];
    category: IncidentDto['category'];
    title: string;
    summary?: string;
  }
): Promise<IncidentDto> {
  return request<IncidentDto>(token, '/api/v1/operations/incidents', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function acknowledgeIncident(token: string, id: string, input: { reason: string }): Promise<IncidentDto> {
  return request<IncidentDto>(token, `/api/v1/operations/incidents/${id}/acknowledgements`, {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function resolveIncident(
  token: string,
  id: string,
  input: { resolution: string; containment?: string }
): Promise<IncidentDto> {
  return request<IncidentDto>(token, `/api/v1/operations/incidents/${id}/resolutions`, {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function closeIncident(token: string, id: string, input: { reason: string }): Promise<IncidentDto> {
  return request<IncidentDto>(token, `/api/v1/operations/incidents/${id}/closures`, {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function listBackupEvidence(
  token: string,
  filter?: { operation?: string; status?: string; limit?: number }
): Promise<BackupEvidenceDto[]> {
  const params = new URLSearchParams();
  if (filter?.operation) params.set('operation', filter.operation);
  if (filter?.status) params.set('status', filter.status);
  if (filter?.limit) params.set('limit', String(filter.limit));
  const query = params.toString() ? `?${params.toString()}` : '';
  const body = await request<{ items: BackupEvidenceDto[] }>(token, `/api/v1/operations/backup-evidence${query}`);
  return body.items;
}

export function recordBackupEvidence(
  token: string,
  input: {
    operation: BackupEvidenceDto['operation'];
    status: BackupEvidenceDto['status'];
    sourceReference?: string;
    targetReference?: string;
    artifactSha256?: string;
    toolVersion?: string;
    rowCount?: number;
    durationMs?: number;
    metadata?: Record<string, unknown>;
    startedAt: string;
    completedAt: string;
  }
): Promise<BackupEvidenceDto> {
  return request<BackupEvidenceDto>(token, '/api/v1/operations/backup-evidence', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}
