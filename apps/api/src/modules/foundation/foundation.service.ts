import crypto from 'node:crypto';
import {
  CreateApprovalRequestSchema,
  DecideApprovalRequestSchema,
  DomainError,
  type ActorContext,
  type CreateApprovalRequestInput,
  type DecideApprovalRequestInput,
  type HealthResponse,
} from '@fincore/contracts';
import {
  assertAuthenticated,
  assertMakerChecker,
  assertOfficeScope,
  assertRole,
  redactPii,
} from './security.js';

export interface ApprovalRequestEntity {
  id: string;
  officeId: string;
  domainAction: string;
  makerUserId: string;
  checkerUserId: string | null;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  decisionReason: string | null;
  version: number;
  createdAt: string;
  decidedAt: string | null;
}

export interface AuditEventEntity {
  id: string;
  officeId: string;
  actorId: string;
  correlationId: string;
  action: string;
  resourceType: string;
  resourceId: string;
  reason: string | null;
  redactedDiff: Record<string, unknown> | null;
  createdAt: string;
}

export interface OutboxEventEntity {
  id: string;
  topic: string;
  idempotencyKey: string;
  payloadHash: string;
  payloadJson: Record<string, unknown>;
  status: 'PENDING';
  createdAt: string;
}

export class FoundationService {
  private readonly approvals = new Map<string, ApprovalRequestEntity>();
  private readonly audits: AuditEventEntity[] = [];
  private readonly outbox: OutboxEventEntity[] = [];

  getHealth(correlationId: string, dbConnected = false): HealthResponse {
    return {
      status: 'ok',
      service: 'fincore-api',
      version: '0.1.0-g1',
      businessDate: new Date().toISOString().slice(0, 10),
      timezone: 'Asia/Jakarta',
      correlationId,
      database: dbConnected ? 'connected' : 'not_configured',
    };
  }

  createApprovalRequest(rawActor: ActorContext | null, rawInput: CreateApprovalRequestInput): ApprovalRequestEntity {
    const corr = rawActor?.correlationId ?? crypto.randomUUID();
    const actor = assertAuthenticated(rawActor, corr);
    const parsed = CreateApprovalRequestSchema.safeParse(rawInput);
    if (!parsed.success) {
      throw new DomainError(422, 'VALIDATION_ERROR', parsed.error.message, actor.correlationId);
    }

    assertOfficeScope(actor, parsed.data.officeId);
    assertRole(actor, 'branch_maker');

    const now = new Date().toISOString();
    const entity: ApprovalRequestEntity = {
      id: crypto.randomUUID(),
      officeId: parsed.data.officeId,
      domainAction: parsed.data.domainAction,
      makerUserId: actor.userId,
      checkerUserId: null,
      status: 'PENDING',
      decisionReason: null,
      version: 1,
      createdAt: now,
      decidedAt: null,
    };

    this.approvals.set(entity.id, entity);
    this.appendAudit({
      officeId: entity.officeId,
      actorId: actor.userId,
      correlationId: actor.correlationId,
      action: 'APPROVAL_REQUEST_CREATED',
      resourceType: 'approval_request',
      resourceId: entity.id,
      reason: null,
      rawDiff: { domainAction: entity.domainAction, metadata: parsed.data.metadata ?? null },
    });
    this.appendOutbox('foundation.approval.requested', `req:${entity.id}`, {
      approvalRequestId: entity.id,
      officeId: entity.officeId,
      domainAction: entity.domainAction,
    });

    return entity;
  }

  getApprovalRequest(rawActor: ActorContext | null, id: string): ApprovalRequestEntity {
    const corr = rawActor?.correlationId ?? crypto.randomUUID();
    const actor = assertAuthenticated(rawActor, corr);
    const entity = this.approvals.get(id);
    if (!entity) {
      throw new DomainError(403, 'FORBIDDEN_OFFICE_SCOPE', 'Record not accessible.', actor.correlationId);
    }
    assertOfficeScope(actor, entity.officeId);
    return entity;
  }

  decideApprovalRequest(
    rawActor: ActorContext | null,
    id: string,
    rawInput: DecideApprovalRequestInput
  ): ApprovalRequestEntity {
    const corr = rawActor?.correlationId ?? crypto.randomUUID();
    const actor = assertAuthenticated(rawActor, corr);
    const parsed = DecideApprovalRequestSchema.safeParse(rawInput);
    if (!parsed.success) {
      throw new DomainError(422, 'VALIDATION_ERROR', parsed.error.message, actor.correlationId);
    }

    const existing = this.approvals.get(id);
    if (!existing) {
      throw new DomainError(403, 'FORBIDDEN_OFFICE_SCOPE', 'Record not accessible.', actor.correlationId);
    }
    assertOfficeScope(actor, existing.officeId);
    assertRole(actor, 'branch_checker');

    try {
      assertMakerChecker(existing.makerUserId, actor.userId, actor.correlationId);
    } catch (err) {
      this.appendAudit({
        officeId: existing.officeId,
        actorId: actor.userId,
        correlationId: actor.correlationId,
        action: 'SELF_APPROVAL_BLOCKED',
        resourceType: 'approval_request',
        resourceId: existing.id,
        reason: parsed.data.reason,
        rawDiff: { attemptedDecision: parsed.data.decision },
      });
      throw err;
    }

    if (existing.status !== 'PENDING' || existing.version !== parsed.data.expectedVersion) {
      throw new DomainError(
        409,
        'INVALID_STATE_TRANSITION',
        'Approval request is no longer pending or version conflicted.',
        actor.correlationId
      );
    }

    const updated: ApprovalRequestEntity = {
      ...existing,
      checkerUserId: actor.userId,
      status: parsed.data.decision,
      decisionReason: parsed.data.reason,
      version: existing.version + 1,
      decidedAt: new Date().toISOString(),
    };

    this.approvals.set(updated.id, updated);
    this.appendAudit({
      officeId: updated.officeId,
      actorId: actor.userId,
      correlationId: actor.correlationId,
      action: `APPROVAL_REQUEST_${updated.status}`,
      resourceType: 'approval_request',
      resourceId: updated.id,
      reason: updated.decisionReason,
      rawDiff: { from: 'PENDING', to: updated.status },
    });
    this.appendOutbox('foundation.approval.decided', `dec:${updated.id}:v${updated.version}`, {
      approvalRequestId: updated.id,
      officeId: updated.officeId,
      status: updated.status,
    });

    return updated;
  }

  listAuditEvents(): readonly AuditEventEntity[] {
    return Object.freeze([...this.audits]);
  }

  listOutboxEvents(): readonly OutboxEventEntity[] {
    return Object.freeze([...this.outbox]);
  }

  private appendAudit(args: {
    officeId: string;
    actorId: string;
    correlationId: string;
    action: string;
    resourceType: string;
    resourceId: string;
    reason: string | null;
    rawDiff: Record<string, unknown>;
  }): void {
    this.audits.push(
      Object.freeze({
        id: crypto.randomUUID(),
        officeId: args.officeId,
        actorId: args.actorId,
        correlationId: args.correlationId,
        action: args.action,
        resourceType: args.resourceType,
        resourceId: args.resourceId,
        reason: args.reason,
        redactedDiff: redactPii(args.rawDiff),
        createdAt: new Date().toISOString(),
      })
    );
  }

  private appendOutbox(topic: string, idempotencyKey: string, payloadJson: Record<string, unknown>): void {
    const payloadHash = crypto.createHash('sha256').update(JSON.stringify(payloadJson)).digest('hex');
    this.outbox.push(
      Object.freeze({
        id: crypto.randomUUID(),
        topic,
        idempotencyKey,
        payloadHash,
        payloadJson,
        status: 'PENDING',
        createdAt: new Date().toISOString(),
      })
    );
  }
}
