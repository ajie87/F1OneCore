import type { PrismaClient } from '@fincore/database';
import type { ActorContext } from '@fincore/contracts';
import { DomainError } from '@fincore/contracts';

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/**
 * Resolves authorization data from the local IAM database.
 * Token claims identify the subject only; office, role and lifecycle data are
 * never trusted from claims. This service is used for both OIDC and synthetic
 * development tokens.
 */
export class IdentityResolver {
  constructor(private readonly db: PrismaClient) {}

  async resolve(tokenActor: ActorContext): Promise<ActorContext> {
    const identity = await this.db.user.findFirst({
      where: {
        OR: [
          { oidcSubject: tokenActor.oidcSubject },
          ...(UUID_PATTERN.test(tokenActor.userId) ? [{ id: tokenActor.userId }] : []),
        ],
      },
      include: {
        userOffices: {
          where: {
            OR: [{ validTo: null }, { validTo: { gt: new Date() } }],
          },
          include: { office: true },
        },
      },
    });

    if (!identity || identity.status !== 'ACTIVE') {
      throw new DomainError(401, 'UNAUTHENTICATED', 'Authentication required or user disabled.', tokenActor.correlationId);
    }

    const activeAssignments = identity.userOffices.filter((assignment) => assignment.office.isActive);
    const officeIds = [...new Set(activeAssignments.map((assignment) => assignment.officeId))];
    const roles = [...new Set(activeAssignments.map((assignment) => assignment.roleCode))];

    return {
      userId: identity.id,
      oidcSubject: identity.oidcSubject,
      status: 'ACTIVE',
      officeIds,
      roles,
      correlationId: tokenActor.correlationId,
    };
  }
}
