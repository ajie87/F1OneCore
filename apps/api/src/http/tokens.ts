import type { ActorContext, CreateApprovalRequestInput, DecideApprovalRequestInput } from '@fincore/contracts';
import type {
  ApprovalRequestEntity,
  AuditEventEntity,
  OutboxEventEntity,
} from '../modules/foundation/foundation.service.js';

export const FOUNDATION_SERVICE = Symbol.for('FINCORE_FOUNDATION_SERVICE');
export const OPERATIONS_SERVICE = Symbol.for('FINCORE_OPERATIONS_SERVICE');
export const DATABASE_HEALTH = Symbol.for('FINCORE_DATABASE_HEALTH');
export const WEBHOOK_SERVICE = Symbol.for('FINCORE_WEBHOOK_SERVICE');

export interface FoundationApi {
  getHealth(
    correlationId: string,
    databaseStatus: 'connected' | 'unavailable' | 'not_configured'
  ): import('@fincore/contracts').HealthResponse;
  createApprovalRequest(actor: ActorContext, input: CreateApprovalRequestInput): Promise<ApprovalRequestEntity>;
  listApprovalRequests(
    actor: ActorContext,
    filter?: { status?: ApprovalRequestEntity['status'] }
  ): Promise<readonly ApprovalRequestEntity[]>;
  getApprovalRequest(actor: ActorContext, id: string): Promise<ApprovalRequestEntity>;
  decideApprovalRequest(actor: ActorContext, id: string, input: DecideApprovalRequestInput): Promise<ApprovalRequestEntity>;
  listAuditEvents(
    actor: ActorContext,
    filter?: { officeId?: string; action?: string; resourceType?: string }
  ): Promise<readonly AuditEventEntity[]>;
  listOutboxEvents(): Promise<readonly OutboxEventEntity[]>;
}

export interface DatabaseHealthProbe {
  getStatus(): Promise<'connected' | 'unavailable' | 'not_configured'>;
}

export interface OperationsApi {
  getOverview(actor: ActorContext | null): Promise<import('../modules/operations/operations.service.js').OperationsOverview>;
  listJobRuns(
    actor: ActorContext | null,
    filter?: {
      status?: string;
      jobName?: string;
      limit?: number;
    }
  ): Promise<readonly import('../modules/operations/operations.service.js').JobRunEntity[]>;
  getJobRun(
    actor: ActorContext | null,
    id: string
  ): Promise<import('../modules/operations/operations.service.js').JobRunEntity>;
  createJobRun(
    actor: ActorContext | null,
    input: import('@fincore/contracts').CreateJobRunInput
  ): Promise<import('../modules/operations/operations.service.js').JobRunEntity>;
  claimJobRun(
    actor: ActorContext | null,
    id: string,
    input: import('@fincore/contracts').ClaimJobRunInput
  ): Promise<import('../modules/operations/operations.service.js').JobRunEntity>;
  completeJobRun(
    actor: ActorContext | null,
    id: string,
    input: import('@fincore/contracts').CompleteJobRunInput
  ): Promise<import('../modules/operations/operations.service.js').JobRunEntity>;
  cancelJobRun(
    actor: ActorContext | null,
    id: string,
    input: import('@fincore/contracts').CancelJobRunInput
  ): Promise<import('../modules/operations/operations.service.js').JobRunEntity>;
  retryJobRun(
    actor: ActorContext | null,
    id: string,
    input: import('@fincore/contracts').RetryJobRunInput
  ): Promise<import('../modules/operations/operations.service.js').JobRunEntity>;
  listIncidents(
    actor: ActorContext | null,
    filter?: {
      status?: string;
      severity?: string;
      category?: string;
      limit?: number;
    }
  ): Promise<readonly import('../modules/operations/operations.service.js').IncidentEntity[]>;
  getIncident(
    actor: ActorContext | null,
    id: string
  ): Promise<import('../modules/operations/operations.service.js').IncidentEntity>;
  createIncident(
    actor: ActorContext | null,
    input: import('@fincore/contracts').CreateIncidentInput
  ): Promise<import('../modules/operations/operations.service.js').IncidentEntity>;
  acknowledgeIncident(
    actor: ActorContext | null,
    id: string,
    input: import('@fincore/contracts').AcknowledgeIncidentInput
  ): Promise<import('../modules/operations/operations.service.js').IncidentEntity>;
  resolveIncident(
    actor: ActorContext | null,
    id: string,
    input: import('@fincore/contracts').ResolveIncidentInput
  ): Promise<import('../modules/operations/operations.service.js').IncidentEntity>;
  closeIncident(
    actor: ActorContext | null,
    id: string,
    input: import('@fincore/contracts').CloseIncidentInput
  ): Promise<import('../modules/operations/operations.service.js').IncidentEntity>;
  listBackupEvidence(
    actor: ActorContext | null,
    filter?: {
      operation?: string;
      status?: string;
      limit?: number;
    }
  ): Promise<readonly import('../modules/operations/operations.service.js').BackupEvidenceEntity[]>;
  recordBackupEvidence(
    actor: ActorContext | null,
    input: import('@fincore/contracts').RecordBackupEvidenceInput
  ): Promise<import('../modules/operations/operations.service.js').BackupEvidenceEntity>;
}

export interface WebhookApi {
  signForTest(rawBody: string): string;
  acceptCallback(args: {
    provider: string;
    idempotencyKey: string;
    rawBody: string;
    signatureHex: string;
    correlationId: string;
  }): Promise<import('../modules/integration/webhook.service.js').WebhookCallbackResult>;
}
