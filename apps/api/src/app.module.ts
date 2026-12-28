import { Module, type DynamicModule, type Provider } from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';
import { createPrismaClient, type PrismaClient } from '@fincore/database';
import type { ActorContext, HealthResponse, CreateApprovalRequestInput, DecideApprovalRequestInput } from '@fincore/contracts';
import { FoundationService, type FoundationRepository, type ApprovalRequestEntity, type AuditEventEntity, type OutboxEventEntity } from './modules/foundation/foundation.service.js';
import { PrismaFoundationRepository } from './modules/foundation/prisma-foundation.repository.js';
import { OperationsService } from './modules/operations/operations.service.js';
import { PrismaOperationsRepository } from './modules/operations/prisma-operations.repository.js';
import { WebhookService, type WebhookCallbackResult } from './modules/integration/webhook.service.js';
import { PrismaWebhookRepository } from './modules/integration/prisma-webhook.repository.js';
import { TOKEN_VERIFIER, type TokenVerifier } from './auth/token-verifier.js';
import { MockOidcVerifier } from './auth/mock-oidc.verifier.js';
import { OidcTokenVerifier } from './auth/oidc.verifier.js';
import { AuthGuard } from './auth/auth.guard.js';
import { IdentityResolver } from './auth/identity-resolver.js';
import { IDENTITY_RESOLVER } from './auth/identity-resolver-token.js';
import {
  ApprovalRequestsController,
  AuditEventsController,
  HealthController,
  IntegrationsController,
} from './http/controllers.js';
import { DomainErrorFilter } from './http/domain-error.filter.js';
import { OperationsController } from './http/operations.controller.js';
import {
  DATABASE_HEALTH,
  FOUNDATION_SERVICE,
  OPERATIONS_SERVICE,
  WEBHOOK_SERVICE,
  type DatabaseHealthProbe,
  type FoundationApi,
  type OperationsApi,
  type WebhookApi,
} from './http/tokens.js';

export interface ApiModuleOptions {
  databaseUrl: string;
  webhookSigningSecret: string;
  opsScopeKey?: string;
  oidc: {
    mockMode: boolean;
    issuerUrl?: string;
    audience?: string;
    jwksUri?: string;
  };
}

export function createTokenVerifier(options: ApiModuleOptions): TokenVerifier {
  if (options.oidc.mockMode) {
    return new MockOidcVerifier();
  }
  return new OidcTokenVerifier({
    issuerUrl: options.oidc.issuerUrl ?? '',
    audience: options.oidc.audience ?? '',
    jwksUri: options.oidc.jwksUri ?? '',
  });
}

@Module({})
export class ApiModule {
  static forRoot(options: ApiModuleOptions): DynamicModule {
    const prisma = createPrismaClient(options.databaseUrl);

    const foundationService = new FoundationService(new PrismaFoundationRepository(prisma));
    const webhookService = new WebhookService(
      options.webhookSigningSecret,
      new PrismaWebhookRepository(prisma)
    );
    const operationsService = new OperationsService(new PrismaOperationsRepository(prisma), {
      scopeKey: options.opsScopeKey ?? 'dev-local-client',
    });
    const tokenVerifier = createTokenVerifier(options);

    const foundationProvider: Provider = {
      provide: FOUNDATION_SERVICE,
      useValue: foundationService as unknown as FoundationApi,
    };
    const webhookProvider: Provider = {
      provide: WEBHOOK_SERVICE,
      useValue: webhookService as unknown as WebhookApi,
    };
    const operationsProvider: Provider = {
      provide: OPERATIONS_SERVICE,
      useValue: operationsService as unknown as OperationsApi,
    };
    const dbHealthProvider: Provider = {
      provide: DATABASE_HEALTH,
      useValue: {
        getStatus: async (): Promise<'connected' | 'unavailable' | 'not_configured'> => {
          if (!options.databaseUrl) return 'not_configured';
          try {
            await prisma.$queryRaw`SELECT 1`;
            return 'connected';
          } catch {
            return 'unavailable';
          }
        },
      } satisfies DatabaseHealthProbe,
    };
    const verifierProvider: Provider = {
      provide: TOKEN_VERIFIER,
      useValue: tokenVerifier,
    };
    const identityResolverProvider: Provider = {
      provide: IDENTITY_RESOLVER,
      useValue: new IdentityResolver(prisma),
    };

    return {
      module: ApiModule,
      global: true,
      providers: [
        foundationProvider,
        webhookProvider,
        operationsProvider,
        dbHealthProvider,
        verifierProvider,
        identityResolverProvider,
        AuthGuard,
        { provide: APP_FILTER, useClass: DomainErrorFilter },
      ],
      controllers: [
        HealthController,
        ApprovalRequestsController,
        AuditEventsController,
        IntegrationsController,
        OperationsController,
      ],
      exports: [FOUNDATION_SERVICE, WEBHOOK_SERVICE, OPERATIONS_SERVICE, DATABASE_HEALTH, TOKEN_VERIFIER],
    };
  }
}

export type { ApprovalRequestEntity, AuditEventEntity, OutboxEventEntity, HealthResponse, WebhookCallbackResult };
export type { ActorContext, CreateApprovalRequestInput, DecideApprovalRequestInput };
export type { FoundationRepository };
