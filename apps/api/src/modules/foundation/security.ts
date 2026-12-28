import { DomainError, type ActorContext } from '@fincore/contracts';

const DEFAULT_REDACT_KEYS = new Set([
  'nik',
  'npwp',
  'password',
  'secret',
  'token',
  'authorization',
  'account_no',
  'accountno',
  'email',
  'phone',
]);

export function assertAuthenticated(actor: ActorContext | null | undefined, correlationId: string): ActorContext {
  if (!actor || actor.status !== 'ACTIVE') {
    throw new DomainError(401, 'UNAUTHENTICATED', 'Authentication required or user disabled.', correlationId);
  }
  return actor;
}

export function assertOfficeScope(actor: ActorContext, targetOfficeId: string): void {
  if (!actor.officeIds.includes(targetOfficeId)) {
    throw new DomainError(
      403,
      'FORBIDDEN_OFFICE_SCOPE',
      'Access denied outside assigned office scope.',
      actor.correlationId
    );
  }
}

export function assertRole(actor: ActorContext, requiredRole: string): void {
  if (!actor.roles.includes(requiredRole)) {
    throw new DomainError(403, 'FORBIDDEN_ROLE', `Missing required role: ${requiredRole}.`, actor.correlationId);
  }
}

export function assertMakerChecker(makerUserId: string, checkerUserId: string, correlationId: string): void {
  if (makerUserId === checkerUserId) {
    throw new DomainError(
      403,
      'FORBIDDEN_SELF_APPROVAL',
      'Maker cannot approve or reject their own request (Segregation of Duties).',
      correlationId
    );
  }
}

export function redactPii<T>(value: T): T {
  if (value === null || value === undefined || typeof value !== 'object') {
    return value;
  }
  if (Array.isArray(value)) {
    return value.map((item) => redactPii(item)) as unknown as T;
  }
  const out: Record<string, unknown> = {};
  for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
    if (DEFAULT_REDACT_KEYS.has(key.toLowerCase())) {
      out[key] = '[REDACTED]';
    } else {
      out[key] = redactPii(val);
    }
  }
  return out as T;
}
