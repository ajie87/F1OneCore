import type { ActorContext } from '@fincore/contracts';

export const TOKEN_VERIFIER = Symbol.for('FINCORE_TOKEN_VERIFIER');

export interface TokenVerifier {
  verify(token: string, correlationId: string): Promise<ActorContext>;
}
