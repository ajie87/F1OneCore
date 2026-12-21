import type { ActorContext, CreateApprovalRequestInput, DecideApprovalRequestInput } from '@fincore/contracts';
import type {
  ApprovalRequestEntity,
  AuditEventEntity,
  OutboxEventEntity,
} from '../modules/foundation/foundation.service.js';

export const FOUNDATION_SERVICE = Symbol.for('FINCORE_FOUNDATION_SERVICE');
export const DATABASE_HEALTH = Symbol.for('FINCORE_DATABASE_HEALTH');
export const WEBHOOK_SERVICE = Symbol.for('FINCORE_WEBHOOK_SERVICE');

export interface FoundationApi {
  getHealth(correlationId: string, dbConnected: boolean): import('@fincore/contracts').HealthResponse;
  createApprovalRequest(actor: ActorContext, input: CreateApprovalRequestInput): Promise<ApprovalRequestEntity>;
  getApprovalRequest(actor: ActorContext, id: string): Promise<ApprovalRequestEntity>;
  decideApprovalRequest(actor: ActorContext, id: string, input: DecideApprovalRequestInput): Promise<ApprovalRequestEntity>;
  listAuditEvents(officeId?: string): Promise<readonly AuditEventEntity[]>;
  listOutboxEvents(): Promise<readonly OutboxEventEntity[]>;
}

export interface DatabaseHealthProbe {
  isConnected(): Promise<boolean>;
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
