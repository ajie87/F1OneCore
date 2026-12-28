import type { ApprovalRequestEntity, AuditEventEntity, FoundationRepository, OutboxEventEntity } from './foundation.service.js';
import type { ApprovalDelegation, ApprovalRule } from './approval-policy.js';

type StoredApproval = ApprovalRequestEntity;
type StoredAudit = AuditEventEntity;
type StoredOutbox = OutboxEventEntity;

/**
 * Test-only in-memory repository. Refuses NODE_ENV=production (fail-closed).
 * Unit tests use this; integration tests use PrismaFoundationRepository.
 */
export class InMemoryFoundationRepository implements FoundationRepository {
  private readonly approvals = new Map<string, StoredApproval>();
  private readonly audits: StoredAudit[] = [];
  private readonly outbox: StoredOutbox[] = [];
  private readonly rules: ApprovalRule[] = [];
  private readonly delegations: ApprovalDelegation[] = [];

  constructor() {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('InMemoryFoundationRepository is FORBIDDEN in production.');
    }
  }

  async withTransaction<T>(fn: (tx: FoundationRepository) => Promise<T>): Promise<T> {
    const snapshot = {
      approvals: new Map(this.approvals),
      audits: [...this.audits],
      outbox: [...this.outbox],
    };
    try {
      return await fn(this);
    } catch (err) {
      this.approvals.clear();
      snapshot.approvals.forEach((v, k) => this.approvals.set(k, v));
      this.audits.length = 0;
      this.audits.push(...snapshot.audits);
      this.outbox.length = 0;
      this.outbox.push(...snapshot.outbox);
      throw err;
    }
  }

  async insertOffice(): Promise<void> {
    return;
  }

  async insertUser(): Promise<void> {
    return;
  }

  async insertUserOffice(): Promise<void> {
    return;
  }

  async insertApprovalRule(rule: ApprovalRule): Promise<void> {
    this.rules.push(rule);
  }

  async insertApprovalDelegation(delegation: ApprovalDelegation): Promise<void> {
    this.delegations.push(delegation);
  }

  async listApprovalRules(args: { officeId: string; domainAction: string }): Promise<ApprovalRule[]> {
    return this.rules.filter((rule) => rule.officeId === args.officeId && rule.domainAction === args.domainAction);
  }

  async listApprovalDelegations(args: { officeId: string; delegateUserId: string }): Promise<ApprovalDelegation[]> {
    return this.delegations.filter((item) => item.officeId === args.officeId && item.delegateUserId === args.delegateUserId);
  }

  async insertApprovalRequest(entity: ApprovalRequestEntity): Promise<void> {
    this.approvals.set(entity.id, entity);
  }

  async findApprovalRequest(id: string): Promise<ApprovalRequestEntity | null> {
    return this.approvals.get(id) ?? null;
  }

  async listApprovalRequests(args: {
    officeIds: readonly string[];
    status?: ApprovalRequestEntity['status'];
  }): Promise<ApprovalRequestEntity[]> {
    return [...this.approvals.values()]
      .filter((item) => args.officeIds.includes(item.officeId))
      .filter((item) => (args.status ? item.status === args.status : true))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  async updateApprovalRequest(entity: ApprovalRequestEntity): Promise<boolean> {
    const current = this.approvals.get(entity.id);
    if (!current || current.version !== entity.version - 1 || current.status !== 'PENDING') {
      return false;
    }
    this.approvals.set(entity.id, entity);
    return true;
  }

  async insertAuditEvent(entity: AuditEventEntity): Promise<void> {
    this.audits.push(entity);
  }

  async listAuditEvents(args: {
    officeIds: readonly string[];
    officeId?: string;
    action?: string;
    resourceType?: string;
  }): Promise<AuditEventEntity[]> {
    const officeIds = args.officeId ? [args.officeId] : args.officeIds;
    return this.audits
      .filter((audit) => officeIds.includes(audit.officeId))
      .filter((audit) => (args.action ? audit.action === args.action : true))
      .filter((audit) => (args.resourceType ? audit.resourceType === args.resourceType : true));
  }

  async insertOutboxEvent(entity: OutboxEventEntity): Promise<void> {
    this.outbox.push(entity);
  }

  async listOutboxEvents(): Promise<OutboxEventEntity[]> {
    return [...this.outbox];
  }
}
