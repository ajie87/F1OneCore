import type { PrismaClient } from '@fincore/database';
import type { WebhookDeliveryRecord, WebhookDeliveryRepository } from './webhook.service.js';

export class PrismaWebhookRepository implements WebhookDeliveryRepository {
  constructor(private readonly db: PrismaClient) {}

  async findByProviderAndKey(provider: string, idempotencyKey: string) {
    const row = await this.db.webhookDelivery.findUnique({
      where: { provider_idempotencyKey: { provider, idempotencyKey } },
    });
    if (!row) return null;
    return { payloadHash: row.payloadHash, ackId: row.ackId };
  }

  async insert(record: WebhookDeliveryRecord): Promise<void> {
    await this.db.webhookDelivery.create({
      data: {
        provider: record.provider,
        idempotencyKey: record.idempotencyKey,
        payloadHash: record.payloadHash,
        ackId: record.ackId,
        correlationId: record.correlationId,
      },
    });
  }
}
