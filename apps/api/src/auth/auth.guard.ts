import { Inject, Injectable, type CanActivate, type ExecutionContext } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import type { Request } from 'express';
import type { ActorContext } from '@fincore/contracts';
import { DomainError } from '@fincore/contracts';
import { TOKEN_VERIFIER, type TokenVerifier } from './token-verifier.js';
import { IDENTITY_RESOLVER, type IdentityResolver } from './identity-resolver-token.js';

export interface AuthenticatedRequest extends Request {
  actor?: ActorContext;
}

export function resolveCorrelationId(req: Request): string {
  const raw = req.header('x-correlation-id');
  if (raw && /^[A-Za-z0-9._:-]{1,64}$/.test(raw)) {
    return raw;
  }
  return randomUUID();
}

/**
 * Gate G1 auth guard: deny-by-default. Server-side bearer verification only.
 */
@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    @Inject(TOKEN_VERIFIER) private readonly verifier: TokenVerifier,
    @Inject(IDENTITY_RESOLVER) private readonly identityResolver: IdentityResolver
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const correlationId = resolveCorrelationId(req);
    const header = req.header('authorization') ?? '';
    const match = /^Bearer\s+(.+)$/i.exec(header);
    if (!match || !match[1]) {
      throw new DomainError(401, 'UNAUTHENTICATED', 'Bearer token required.', correlationId);
    }
    try {
      const tokenActor = await this.verifier.verify(match[1].trim(), correlationId);
      req.actor = await this.identityResolver.resolve(tokenActor);
    } catch (err) {
      if (err instanceof DomainError) throw err;
      throw new DomainError(401, 'UNAUTHENTICATED', 'Invalid or expired token.', correlationId);
    }
    return true;
  }
}
