import { z } from 'zod';

export const ErrorCodeSchema = z.enum([
  'UNAUTHENTICATED',
  'FORBIDDEN_OFFICE_SCOPE',
  'FORBIDDEN_ROLE',
  'FORBIDDEN_SELF_APPROVAL',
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
  database: 'connected' | 'not_configured';
}
