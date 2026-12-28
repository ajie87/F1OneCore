import { createHash, createHmac, randomUUID, timingSafeEqual } from 'node:crypto';
import { DomainError } from '@fincore/contracts';

export interface WebhookDeliveryRecord {
  provider: string;
  idempotencyKey: string;
  payloadHash: string;
  ackId: string;
  correlationId: string;
}

export interface WebhookDeliveryRepository {
  findByProviderAndKey(
    provider: string,
    idempotencyKey: string
  ): Promise<{ payloadHash: string; ackId: string } | null>;
  insert(record: WebhookDeliveryRecord): Promise<void>;
}

export interface WebhookCallbackResult {
  ackId: string;
  provider: string;
  idempotencyKey: string;
  replayed: boolean;
}

export class WebhookService {
  constructor(
    private readonly signingSecret: string,
    private readonly repo: WebhookDeliveryRepository
  ) {
    if (!signingSecret || signingSecret.length < 16) {
      throw new Error('WEBHOOK_SIGNING_SECRET must be at least 16 characters.');
    }
  }

  private signPayload(rawBody: string): string {
    return createHmac('sha256', this.signingSecret).update(rawBody).digest('hex');
  }

  signForTest(rawBody: string): string {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('signForTest is forbidden in production.');
    }
    return this.signPayload(rawBody);
  }

  async acceptCallback(args: {
    provider: string;
    idempotencyKey: string;
    rawBody: string;
    signatureHex: string;
    correlationId: string;
  }): Promise<WebhookCallbackResult> {
    if (!/^[A-Za-z0-9][A-Za-z0-9_.:-]{0,127}$/.test(args.idempotencyKey)) {
      throw new DomainError(
        422,
        'VALIDATION_ERROR',
        'Idempotency-Key must be 1-128 safe identifier characters.',
        args.correlationId
      );
    }
    const expected = this.signPayload(args.rawBody);
    const sigBuf = Buffer.from(args.signatureHex, 'utf8');
    const expBuf = Buffer.from(expected, 'utf8');

    if (sigBuf.length !== expBuf.length || !timingSafeEqual(sigBuf, expBuf)) {
      throw new DomainError(
        401,
        'INVALID_WEBHOOK_SIGNATURE',
        'Webhook signature verification failed.',
        args.correlationId
      );
    }

    const payloadHash = createHash('sha256').update(args.rawBody).digest('hex');
    const existing = await this.repo.findByProviderAndKey(args.provider, args.idempotencyKey);

    if (existing) {
      if (existing.payloadHash !== payloadHash) {
        throw new DomainError(
          409,
          'IDEMPOTENCY_CONFLICT',
          'Idempotency key reused with a different callback payload.',
          args.correlationId
        );
      }
      return {
        ackId: existing.ackId,
        provider: args.provider,
        idempotencyKey: args.idempotencyKey,
        replayed: true,
      };
    }

    const ackId = randomUUID();
    try {
      await this.repo.insert({
        provider: args.provider,
        idempotencyKey: args.idempotencyKey,
        payloadHash,
        ackId,
        correlationId: args.correlationId,
      });
    } catch (err) {
      const raced = await this.repo.findByProviderAndKey(args.provider, args.idempotencyKey);
      if (raced) {
        if (raced.payloadHash !== payloadHash) {
          throw new DomainError(
            409,
            'IDEMPOTENCY_CONFLICT',
            'Idempotency key reused with a different callback payload.',
            args.correlationId
          );
        }
        return {
          ackId: raced.ackId,
          provider: args.provider,
          idempotencyKey: args.idempotencyKey,
          replayed: true,
        };
      }
      throw err;
    }

    return {
      ackId,
      provider: args.provider,
      idempotencyKey: args.idempotencyKey,
      replayed: false,
    };
  }
}

export class InMemoryWebhookRepository implements WebhookDeliveryRepository {
  private readonly store = new Map<string, { payloadHash: string; ackId: string }>();

  constructor() {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('InMemoryWebhookRepository is FORBIDDEN in production.');
    }
  }

  async findByProviderAndKey(provider: string, idempotencyKey: string) {
    return this.store.get(`${provider}:${idempotencyKey}`) ?? null;
  }

  async insert(record: WebhookDeliveryRecord): Promise<void> {
    this.store.set(`${record.provider}:${record.idempotencyKey}`, {
      payloadHash: record.payloadHash,
      ackId: record.ackId,
    });
  }
}
