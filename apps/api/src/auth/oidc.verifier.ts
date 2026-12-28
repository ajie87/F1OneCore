import { Injectable } from '@nestjs/common';
import { createRemoteJWKSet, jwtVerify, type JWTPayload } from 'jose';
import type { ActorContext } from '@fincore/contracts';
import { DomainError } from '@fincore/contracts';
import type { TokenVerifier } from './token-verifier.js';

export interface OidcConfig {
  issuerUrl: string;
  audience: string;
  jwksUri: string;
}

@Injectable()
export class OidcTokenVerifier implements TokenVerifier {
  private readonly jwks;

  constructor(private readonly config: OidcConfig) {
    if (!config.issuerUrl || !config.audience || !config.jwksUri) {
      throw new Error('OIDC_ISSUER_URL, OIDC_AUDIENCE and OIDC_JWKS_URI are required.');
    }
    this.jwks = createRemoteJWKSet(new URL(config.jwksUri));
  }

  async verify(token: string, correlationId: string): Promise<ActorContext> {
    let payload: JWTPayload;
    try {
      const verified = await jwtVerify(token, this.jwks, {
        issuer: this.config.issuerUrl,
        audience: this.config.audience,
      });
      payload = verified.payload;
    } catch {
      throw new DomainError(401, 'UNAUTHENTICATED', 'Invalid or expired token.', correlationId);
    }
    const userId = typeof payload.sub === 'string' ? payload.sub : '';
    if (!userId) {
      throw new DomainError(401, 'UNAUTHENTICATED', 'Token subject missing.', correlationId);
    }
    const offices = extractStringList(payload.officeIds ?? payload.office_id);
    const roles = extractStringList(payload.roles ?? payload.realm_access);
    const status = payload.status === 'DISABLED' ? 'DISABLED' : 'ACTIVE';
    const mfa = payload.amr;
    const mfaOk = Array.isArray(mfa) && mfa.some((method) => method === 'otp' || method === 'mfa' || method === 'hwk');
    if (!mfaOk) {
      throw new DomainError(401, 'UNAUTHENTICATED', 'MFA assertion required.', correlationId);
    }
    return {
      userId,
      oidcSubject: userId,
      status,
      officeIds: offices,
      roles,
      correlationId,
    };
  }
}

function extractStringList(raw: unknown): string[] {
  if (Array.isArray(raw)) {
    return raw.filter((v): v is string => typeof v === 'string');
  }
  if (raw && typeof raw === 'object' && 'roles' in raw) {
    return extractStringList((raw as { roles?: unknown }).roles);
  }
  if (typeof raw === 'string') {
    return raw.split(',').map((s) => s.trim()).filter(Boolean);
  }
  return [];
}
