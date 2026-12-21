import { Injectable } from '@nestjs/common';
import type { ActorContext } from '@fincore/contracts';
import { DomainError } from '@fincore/contracts';
import type { TokenVerifier } from './token-verifier.js';

/**
 * Development/test-only OIDC mock adapter. Fail-closed in production.
 * Token format: "<userId>|<officeIds csv>|<roles csv>|<status>" (synthetic only).
 */
@Injectable()
export class MockOidcVerifier implements TokenVerifier {
  constructor() {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('MockOidcVerifier is FORBIDDEN in production (fail-closed).');
    }
  }

  async verify(token: string, correlationId: string): Promise<ActorContext> {
    const parts = token.split('|');
    if (parts.length !== 4) {
      throw new DomainError(401, 'UNAUTHENTICATED', 'Malformed mock token.', correlationId);
    }
    const [userId, officesRaw, rolesRaw, statusRaw] = parts as [string, string, string, string];
    if (!userId || !officesRaw || !rolesRaw) {
      throw new DomainError(401, 'UNAUTHENTICATED', 'Malformed mock token.', correlationId);
    }
    if (statusRaw !== 'ACTIVE' && statusRaw !== 'DISABLED') {
      throw new DomainError(401, 'UNAUTHENTICATED', 'Malformed mock token status.', correlationId);
    }
    return {
      userId,
      oidcSubject: `mock:${userId}`,
      status: statusRaw,
      officeIds: officesRaw.split(',').filter(Boolean),
      roles: rolesRaw.split(',').filter(Boolean),
      correlationId,
    };
  }
}
