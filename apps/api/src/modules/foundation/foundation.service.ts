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
import {
  resolveApprovalPolicy,
  selectApprovalRule,
  type ApprovalDelegation,
  type ApprovalRule,
} from './approval-policy.js';

export interface ApprovalRequestEntity {
  id: string;
  officeId: string;
  domainAction: string;
  amount: string | null;
  approvalRuleId: string | null;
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
  status: 'PENDING' | 'DISPATCHED' | 'DEAD_LETTER';
  createdAt: string;
}

export interface FoundationRepository {
  withTransaction<T>(fn: (tx: FoundationRepository) => Promise<T>): Promise<T>;
  insertApprovalRequest(entity: ApprovalRequestEntity): Promise<void>;
  findApprovalRequest(id: string): Promise<ApprovalRequestEntity | null>;
  listApprovalRequests(args: {
    officeIds: readonly string[];
    status?: ApprovalRequestEntity['status'];
  }): Promise<ApprovalRequestEntity[]>;
  updateApprovalRequest(entity: ApprovalRequestEntity): Promise<boolean>;
  insertAuditEvent(entity: AuditEventEntity): Promise<void>;
  listAuditEvents(args: {
    officeIds: readonly string[];
    officeId?: string;
    action?: string;
    resourceType?: string;
  }): Promise<AuditEventEntity[]>;
  insertOutboxEvent(entity: OutboxEventEntity): Promise<void>;
  listOutboxEvents(): Promise<OutboxEventEntity[]>;
  listApprovalRules(args: { officeId: string; domainAction: string }): Promise<ApprovalRule[]>;
  listApprovalDelegations(args: { officeId: string; delegateUserId: string }): Promise<ApprovalDelegation[]>;
}

export class FoundationService {
  constructor(private readonly repo: FoundationRepository) {}

  getHealth(
    correlationId: string,
    databaseStatus: 'connected' | 'unavailable' | 'not_configured' = 'not_configured'
  ): HealthResponse {
    return {
      status: databaseStatus === 'connected' ? 'ok' : 'degraded',
      service: 'fincore-api',
      version: '0.1.0-g1',
      businessDate: new Date().toISOString().slice(0, 10),
      timezone: 'Asia/Jakarta',
      correlationId,
      database: databaseStatus,
    };
  }

  async createApprovalRequest(
    rawActor: ActorContext | null,
    rawInput: CreateApprovalRequestInput
  ): Promise<ApprovalRequestEntity> {
    const corr = rawActor?.correlationId ?? crypto.randomUUID();
    const actor = assertAuthenticated(rawActor, corr);
    const parsed = CreateApprovalRequestSchema.safeParse(rawInput);
    if (!parsed.success) {
      throw new DomainError(422, 'VALIDATION_ERROR', parsed.error.message, actor.correlationId);
    }

    assertOfficeScope(actor, parsed.data.officeId);
    assertRole(actor, 'branch_maker');

    const now = new Date().toISOString();
    const selectedRule = parsed.data.amount
      ? selectApprovalRule({
          officeId: parsed.data.officeId,
          domainAction: parsed.data.domainAction,
          amount: parsed.data.amount,
          rules: await this.repo.listApprovalRules({
            officeId: parsed.data.officeId,
            domainAction: parsed.data.domainAction,
          }),
          correlationId: actor.correlationId,
        })
      : null;
    const entity: ApprovalRequestEntity = {
      id: crypto.randomUUID(),
      officeId: parsed.data.officeId,
      domainAction: parsed.data.domainAction,
      amount: parsed.data.amount ?? null,
      approvalRuleId: selectedRule?.id ?? null,
      approvalTier: selectedRule?.tier ?? null,
      approvalPolicyVersion: selectedRule?.version ?? null,
      approvalCheckerRole: selectedRule?.checkerRole ?? null,
      makerUserId: actor.userId,
      checkerUserId: null,
      status: 'PENDING',
      decisionReason: null,
      version: 1,
      createdAt: now,
      decidedAt: null,
    };

    await this.repo.withTransaction(async (tx) => {
      await tx.insertApprovalRequest(entity);
      await tx.insertAuditEvent(
        this.buildAuditEvent({
          officeId: entity.officeId,
          actorId: actor.userId,
          correlationId: actor.correlationId,
          action: 'APPROVAL_REQUEST_CREATED',
          resourceType: 'approval_request',
          resourceId: entity.id,
          reason: null,
          rawDiff: { domainAction: entity.domainAction, amount: entity.amount, metadata: parsed.data.metadata ?? null },
        })
      );
      await tx.insertOutboxEvent(
        this.buildOutboxEvent('foundation.approval.requested', `req:${entity.id}`, {
          approvalRequestId: entity.id,
          officeId: entity.officeId,
          domainAction: entity.domainAction,
          amount: entity.amount,
          approvalRuleId: entity.approvalRuleId,
          approvalPolicyVersion: entity.approvalPolicyVersion,
        })
      );
    });

    return entity;
  }

  async listApprovalRequests(
    rawActor: ActorContext | null,
    filter?: { status?: ApprovalRequestEntity['status'] }
  ): Promise<readonly ApprovalRequestEntity[]> {
    const corr = rawActor?.correlationId ?? crypto.randomUUID();
    const actor = assertAuthenticated(rawActor, corr);
    const items = await this.repo.listApprovalRequests({
      officeIds: actor.officeIds,
      ...(filter?.status ? { status: filter.status } : {}),
    });
    return Object.freeze(items);
  }

  async getApprovalRequest(rawActor: ActorContext | null, id: string): Promise<ApprovalRequestEntity> {
    const corr = rawActor?.correlationId ?? crypto.randomUUID();
    const actor = assertAuthenticated(rawActor, corr);
    const entity = await this.repo.findApprovalRequest(id);
    if (!entity) {
      throw new DomainError(403, 'FORBIDDEN_OFFICE_SCOPE', 'Record not accessible.', actor.correlationId);
    }
    try {
      assertOfficeScope(actor, entity.officeId);
    } catch (err) {
      await this.repo.insertAuditEvent(
        this.buildAuditEvent({
          officeId: entity.officeId,
          actorId: actor.userId,
          correlationId: actor.correlationId,
          action: 'APPROVAL_REQUEST_READ_DENIED',
          resourceType: 'approval_request',
          resourceId: entity.id,
          reason: 'office_scope',
          rawDiff: {},
        })
      );
      throw err;
    }
    await this.repo.insertAuditEvent(
      this.buildAuditEvent({
        officeId: entity.officeId,
        actorId: actor.userId,
        correlationId: actor.correlationId,
        action: 'APPROVAL_REQUEST_READ',
        resourceType: 'approval_request',
        resourceId: entity.id,
        reason: null,
        rawDiff: {},
      })
    );
    return entity;
  }

  async decideApprovalRequest(
    rawActor: ActorContext | null,
    id: string,
    rawInput: DecideApprovalRequestInput
  ): Promise<ApprovalRequestEntity> {
    const corr = rawActor?.correlationId ?? crypto.randomUUID();
    const actor = assertAuthenticated(rawActor, corr);
    const parsed = DecideApprovalRequestSchema.safeParse(rawInput);
    if (!parsed.success) {
      throw new DomainError(422, 'VALIDATION_ERROR', parsed.error.message, actor.correlationId);
    }

    const existing = await this.repo.findApprovalRequest(id);
    if (!existing) {
      throw new DomainError(403, 'FORBIDDEN_OFFICE_SCOPE', 'Record not accessible.', actor.correlationId);
    }
    assertOfficeScope(actor, existing.officeId);

    if (existing.amount !== null) {
      if (!existing.approvalRuleId || !existing.approvalTier || !existing.approvalPolicyVersion || !existing.approvalCheckerRole) {
        throw new DomainError(403, 'FORBIDDEN_APPROVAL_LIMIT', 'Approval policy snapshot is incomplete.', actor.correlationId);
      }
      resolveApprovalPolicy({
        actor,
        officeId: existing.officeId,
        domainAction: existing.domainAction,
        amount: existing.amount,
        rules: [{
          id: existing.approvalRuleId,
          officeId: existing.officeId,
          domainAction: existing.domainAction,
          tier: existing.approvalTier,
          checkerRole: existing.approvalCheckerRole,
          minAmount: existing.amount,
          maxAmount: existing.amount,
          version: existing.approvalPolicyVersion,
          active: true,
        }],
        delegations: await this.repo.listApprovalDelegations({
          officeId: existing.officeId,
          delegateUserId: actor.userId,
        }),
      });
    } else {
      assertRole(actor, 'branch_checker');
    }

    try {
      assertMakerChecker(existing.makerUserId, actor.userId, actor.correlationId);
    } catch (err) {
      await this.repo.insertAuditEvent(
        this.buildAuditEvent({
          officeId: existing.officeId,
          actorId: actor.userId,
          correlationId: actor.correlationId,
          action: 'SELF_APPROVAL_BLOCKED',
          resourceType: 'approval_request',
          resourceId: existing.id,
          reason: parsed.data.reason,
          rawDiff: { attemptedDecision: parsed.data.decision },
        })
      );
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

    return this.repo.withTransaction(async (tx) => {
      const changed = await tx.updateApprovalRequest(updated);
      if (!changed) {
        throw new DomainError(
          409,
          'INVALID_STATE_TRANSITION',
          'Approval request version conflicted (optimistic lock).',
          actor.correlationId
        );
      }
      await tx.insertAuditEvent(
        this.buildAuditEvent({
          officeId: updated.officeId,
          actorId: actor.userId,
          correlationId: actor.correlationId,
          action: `APPROVAL_REQUEST_${updated.status}`,
          resourceType: 'approval_request',
          resourceId: updated.id,
          reason: updated.decisionReason,
          rawDiff: { from: 'PENDING', to: updated.status },
        })
      );
      await tx.insertOutboxEvent(
        this.buildOutboxEvent('foundation.approval.decided', `dec:${updated.id}:v${updated.version}`, {
          approvalRequestId: updated.id,
          officeId: updated.officeId,
          status: updated.status,
        })
      );
      return updated;
    });
  }

  async listAuditEvents(
    rawActor: ActorContext | null,
    filter?: { officeId?: string; action?: string; resourceType?: string }
  ): Promise<readonly AuditEventEntity[]> {
    const corr = rawActor?.correlationId ?? crypto.randomUUID();
    const actor = assertAuthenticated(rawActor, corr);
    if (filter?.officeId) {
      assertOfficeScope(actor, filter.officeId);
    }
    const events = await this.repo.listAuditEvents({
      officeIds: actor.officeIds,
      ...(filter?.officeId ? { officeId: filter.officeId } : {}),
      ...(filter?.action ? { action: filter.action } : {}),
      ...(filter?.resourceType ? { resourceType: filter.resourceType } : {}),
    });
    const auditOffices = filter?.officeId ? [filter.officeId] : [...actor.officeIds];
    for (const officeId of auditOffices) {
      await this.repo.insertAuditEvent(
        this.buildAuditEvent({
          officeId,
          actorId: actor.userId,
          correlationId: actor.correlationId,
          action: 'AUDIT_EVENTS_READ',
          resourceType: 'audit_event',
          resourceId: 'audit-scope',
          reason: null,
          rawDiff: {
            officeId: filter?.officeId ?? null,
            action: filter?.action ?? null,
            resourceType: filter?.resourceType ?? null,
          },
        })
      );
    }
    return Object.freeze(events);
  }

  async listOutboxEvents(): Promise<readonly OutboxEventEntity[]> {
    const events = await this.repo.listOutboxEvents();
    return Object.freeze(events);
  }

  private buildAuditEvent(args: {
    officeId: string;
    actorId: string;
    correlationId: string;
    action: string;
    resourceType: string;
    resourceId: string;
    reason: string | null;
    rawDiff: Record<string, unknown>;
  }): AuditEventEntity {
    return {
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
      createdAt: new Date().toISOString(),
    };
  }
}
