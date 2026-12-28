import { z } from 'zod';

export const ErrorCodeSchema = z.enum([
  'UNAUTHENTICATED',
  'FORBIDDEN_OFFICE_SCOPE',
  'FORBIDDEN_RECORD_SCOPE',
  'FORBIDDEN_ROLE',
  'FORBIDDEN_SELF_APPROVAL',
  'FORBIDDEN_APPROVAL_LIMIT',
  'FORBIDDEN_APPROVAL_TIER',
  'INVALID_STATE_TRANSITION',
  'IDEMPOTENCY_CONFLICT',
  'INVALID_WEBHOOK_SIGNATURE',
  'VALIDATION_ERROR',
]);

export type ErrorCode = z.infer<typeof ErrorCodeSchema>;

export interface ApiErrorBody {
  code: ErrorCode;
  message: string;
  correlationId: string;
}

export class DomainError extends Error {
  constructor(
    public readonly statusCode: 401 | 403 | 409 | 422,
    public readonly code: ErrorCode,
    message: string,
    public readonly correlationId: string
  ) {
    super(message);
    this.name = 'DomainError';
  }

  toBody(): ApiErrorBody {
    return {
      code: this.code,
      message: this.message,
      correlationId: this.correlationId,
    };
  }
}

export interface ActorContext {
  userId: string;
  oidcSubject: string;
  status: 'ACTIVE' | 'DISABLED';
  officeIds: readonly string[];
  roles: readonly string[];
  correlationId: string;
}

export const CreateApprovalRequestSchema = z.object({
  officeId: z.string().min(1),
  domainAction: z.string().min(3).max(64),
  amount: z.string().regex(/^\d+(\.\d+)?$/, 'amount must be a decimal string').optional(),
  metadata: z.record(z.string(), z.unknown()).optional(),
});

export type CreateApprovalRequestInput = z.infer<typeof CreateApprovalRequestSchema>;

export const DecideApprovalRequestSchema = z.object({
  decision: z.enum(['APPROVED', 'REJECTED']),
  reason: z.string().min(5).max(500),
  expectedVersion: z.number().int().positive(),
});

export type DecideApprovalRequestInput = z.infer<typeof DecideApprovalRequestSchema>;

export interface HealthResponse {
  status: 'ok' | 'degraded';
  service: string;
  version: string;
  businessDate: string;
  timezone: string;
  correlationId: string;
  database: 'connected' | 'unavailable' | 'not_configured';
}

const IsoDateTimeSchema = z.string().refine((value) => Number.isFinite(Date.parse(value)), {
  message: 'Must be an ISO-8601 date-time',
});

const RunKeyField = z
  .string()
  .min(1)
  .max(128)
  .regex(/^[A-Za-z0-9][A-Za-z0-9_.:-]*$/, 'runKey contains unsupported characters');

export const JobRunStatusSchema = z.enum(['QUEUED', 'RUNNING', 'SUCCEEDED', 'FAILED', 'CANCELLED']);
export type JobRunStatus = z.infer<typeof JobRunStatusSchema>;

export const CreateJobRunSchema = z.object({
  jobName: z
    .string()
    .min(3)
    .max(96)
    .regex(/^[A-Za-z0-9][A-Za-z0-9_.-]*$/, 'jobName contains unsupported characters'),
  runKey: RunKeyField,
  checkpoint: z.record(z.string(), z.unknown()).optional(),
  reason: z.string().min(5).max(500).optional(),
});
export type CreateJobRunInput = z.infer<typeof CreateJobRunSchema>;

export const ClaimJobRunSchema = z.object({
  leaseOwner: z
    .string()
    .min(3)
    .max(128)
    .regex(/^[A-Za-z0-9][A-Za-z0-9_.:-]*$/, 'leaseOwner contains unsupported characters'),
  leaseSeconds: z.number().int().min(5).max(3600),
  expectedAttempt: z.number().int().min(0),
});
export type ClaimJobRunInput = z.infer<typeof ClaimJobRunSchema>;

export const CompleteJobRunSchema = z
  .object({
    outcome: z.enum(['SUCCEEDED', 'FAILED']),
    expectedAttempt: z.number().int().min(1),
    leaseOwner: z
      .string()
      .min(3)
      .max(128)
      .regex(/^[A-Za-z0-9][A-Za-z0-9_.:-]*$/, 'leaseOwner contains unsupported characters'),
    checkpoint: z.record(z.string(), z.unknown()).optional(),
    lastError: z.string().min(1).max(500).optional(),
  })
  .superRefine((value, ctx) => {
    if (value.outcome === 'FAILED' && !value.lastError) {
      ctx.addIssue({
        code: 'custom',
        path: ['lastError'],
        message: 'lastError is required when outcome is FAILED',
      });
    }
  });
export type CompleteJobRunInput = z.infer<typeof CompleteJobRunSchema>;

export const CancelJobRunSchema = z.object({
  expectedAttempt: z.number().int().min(0),
  reason: z.string().min(5).max(500),
});
export type CancelJobRunInput = z.infer<typeof CancelJobRunSchema>;

export const RetryJobRunSchema = z.object({
  expectedAttempt: z.number().int().min(1),
  reason: z.string().min(5).max(500),
});
export type RetryJobRunInput = z.infer<typeof RetryJobRunSchema>;

export const IncidentSeveritySchema = z.enum(['CRITICAL', 'HIGH', 'MEDIUM', 'LOW']);
export type IncidentSeverity = z.infer<typeof IncidentSeveritySchema>;

export const IncidentCategorySchema = z.enum(['BATCH', 'BACKUP', 'SECURITY', 'INTEGRATION', 'OTHER']);
export type IncidentCategory = z.infer<typeof IncidentCategorySchema>;

export const IncidentStatusSchema = z.enum(['OPEN', 'ACKNOWLEDGED', 'RESOLVED', 'CLOSED']);
export type IncidentStatus = z.infer<typeof IncidentStatusSchema>;

export const CreateIncidentSchema = z.object({
  severity: IncidentSeveritySchema,
  category: IncidentCategorySchema,
  title: z.string().min(5).max(200),
  summary: z.string().max(2000).optional(),
});
export type CreateIncidentInput = z.infer<typeof CreateIncidentSchema>;

export const AcknowledgeIncidentSchema = z.object({
  reason: z.string().min(5).max(1000),
});
export type AcknowledgeIncidentInput = z.infer<typeof AcknowledgeIncidentSchema>;

export const ResolveIncidentSchema = z.object({
  resolution: z.string().min(10).max(4000),
  containment: z.string().max(4000).optional(),
});
export type ResolveIncidentInput = z.infer<typeof ResolveIncidentSchema>;

export const CloseIncidentSchema = z.object({
  reason: z.string().min(5).max(1000),
});
export type CloseIncidentInput = z.infer<typeof CloseIncidentSchema>;

export const BackupEvidenceOperationSchema = z.enum(['BACKUP', 'RESTORE', 'VERIFY']);
export type BackupEvidenceOperation = z.infer<typeof BackupEvidenceOperationSchema>;

export const BackupEvidenceStatusSchema = z.enum(['SUCCEEDED', 'FAILED']);
export type BackupEvidenceStatus = z.infer<typeof BackupEvidenceStatusSchema>;

export const RecordBackupEvidenceSchema = z
  .object({
    operation: BackupEvidenceOperationSchema,
    status: BackupEvidenceStatusSchema,
    sourceReference: z.string().min(1).max(200).optional(),
    targetReference: z.string().min(1).max(200).optional(),
    artifactSha256: z
      .string()
      .regex(/^[a-fA-F0-9]{64}$/, 'artifactSha256 must be a 64-character hex digest')
      .optional(),
    toolVersion: z.string().max(128).optional(),
    rowCount: z.number().int().min(0).optional(),
    durationMs: z.number().int().min(0).optional(),
    metadata: z.record(z.string(), z.unknown()).optional(),
    startedAt: IsoDateTimeSchema,
    completedAt: IsoDateTimeSchema,
  })
  .superRefine((value, ctx) => {
    if (Date.parse(value.completedAt) < Date.parse(value.startedAt)) {
      ctx.addIssue({
        code: 'custom',
        path: ['completedAt'],
        message: 'completedAt must not be earlier than startedAt',
      });
    }
    if ((value.operation === 'BACKUP' || value.operation === 'RESTORE') && !value.sourceReference) {
      ctx.addIssue({
        code: 'custom',
        path: ['sourceReference'],
        message: 'sourceReference is required for backup and restore evidence',
      });
    }
    if (value.operation === 'RESTORE' && !value.targetReference) {
      ctx.addIssue({
        code: 'custom',
        path: ['targetReference'],
        message: 'targetReference is required for restore evidence',
      });
    }
    if (value.status === 'SUCCEEDED' && !value.artifactSha256) {
      ctx.addIssue({
        code: 'custom',
        path: ['artifactSha256'],
        message: 'artifactSha256 is required for SUCCEEDED evidence',
      });
    }
  });
export type RecordBackupEvidenceInput = z.infer<typeof RecordBackupEvidenceSchema>;
