import type { ApprovalRequestEntity, AuditEventEntity, FoundationRepository, OutboxEventEntity } from './foundation.service.js';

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

  async insertApprovalRequest(entity: ApprovalRequestEntity): Promise<void> {
    this.approvals.set(entity.id, entity);
  }

  async findApprovalRequest(id: string): Promise<ApprovalRequestEntity | null> {
    return this.approvals.get(id) ?? null;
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

  async listAuditEvents(officeId?: string): Promise<AuditEventEntity[]> {
    return officeId ? this.audits.filter((a) => a.officeId === officeId) : [...this.audits];
  }

  async insertOutboxEvent(entity: OutboxEventEntity): Promise<void> {
    this.outbox.push(entity);
  }

  async listOutboxEvents(): Promise<OutboxEventEntity[]> {
    return [...this.outbox];
  }
}
