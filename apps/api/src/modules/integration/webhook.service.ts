import crypto from 'node:crypto';
import { DomainError } from '@fincore/contracts';

export interface WebhookCallbackResult {
  ackId: string;
  provider: string;
  idempotencyKey: string;
  replayed: boolean;
}

/**
 * Gate G1 integration skeleton (INT-01 / SEC-04):
 * Validates HMAC-SHA256 signature and enforces idempotency + payload hash conflict check.
 */
export class WebhookService {
  private readonly seen = new Map<string, { payloadHash: string; ackId: string }>();

  constructor(private readonly signingSecret: string) {
    if (!signingSecret || signingSecret.length < 16) {
      throw new Error('WEBHOOK_SIGNING_SECRET must be at least 16 characters.');
    }
  }

  signPayload(rawBody: string): string {
    return crypto.createHmac('sha256', this.signingSecret).update(rawBody).digest('hex');
  }

  acceptCallback(args: {
    provider: string;
    idempotencyKey: string;
    rawBody: string;
    signatureHex: string;
    correlationId: string;
  }): WebhookCallbackResult {
    const expected = this.signPayload(args.rawBody);
    const sigBuf = Buffer.from(args.signatureHex, 'utf8');
    const expBuf = Buffer.from(expected, 'utf8');

    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      throw new DomainError(
        401,
        'INVALID_WEBHOOK_SIGNATURE',
        'Webhook signature verification failed.',
        args.correlationId
      );
    }

    const scopeKey = `${args.provider}:${args.idempotencyKey}`;
    const payloadHash = crypto.createHash('sha256').update(args.rawBody).digest('hex');
    const existing = this.seen.get(scopeKey);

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

    const ackId = crypto.randomUUID();
    this.seen.set(scopeKey, { payloadHash, ackId });
    return {
      ackId,
      provider: args.provider,
      idempotencyKey: args.idempotencyKey,
      replayed: false,
    };
  }
}
