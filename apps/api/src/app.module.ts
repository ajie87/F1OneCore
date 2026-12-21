import { Module, type DynamicModule, type Provider } from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';
import { createPrismaClient, type PrismaClient } from '@fincore/database';
import type { ActorContext, HealthResponse, CreateApprovalRequestInput, DecideApprovalRequestInput } from '@fincore/contracts';
import { FoundationService, type FoundationRepository, type ApprovalRequestEntity, type AuditEventEntity, type OutboxEventEntity } from './modules/foundation/foundation.service.js';
import { PrismaFoundationRepository } from './modules/foundation/prisma-foundation.repository.js';
import { WebhookService, type WebhookCallbackResult } from './modules/integration/webhook.service.js';
import { PrismaWebhookRepository } from './modules/integration/prisma-webhook.repository.js';
import { TOKEN_VERIFIER, type TokenVerifier } from './auth/token-verifier.js';
import { MockOidcVerifier } from './auth/mock-oidc.verifier.js';
import { OidcTokenVerifier } from './auth/oidc.verifier.js';
import { AuthGuard } from './auth/auth.guard.js';
import {
  ApprovalRequestsController,
  HealthController,
  IntegrationsController,
} from './http/controllers.js';
import { DomainErrorFilter } from './http/domain-error.filter.js';
import {
  DATABASE_HEALTH,
  FOUNDATION_SERVICE,
  WEBHOOK_SERVICE,
  type DatabaseHealthProbe,
  type FoundationApi,
  type WebhookApi,
} from './http/tokens.js';

export interface ApiModuleOptions {
  databaseUrl: string;
  webhookSigningSecret: string;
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
    const tokenVerifier = createTokenVerifier(options);

    const foundationProvider: Provider = {
      provide: FOUNDATION_SERVICE,
      useValue: foundationService as unknown as FoundationApi,
    };
    const webhookProvider: Provider = {
      provide: WEBHOOK_SERVICE,
      useValue: webhookService as unknown as WebhookApi,
    };
    const dbHealthProvider: Provider = {
      provide: DATABASE_HEALTH,
      useValue: {
        isConnected: async (): Promise<boolean> => {
          try {
            await prisma.$queryRaw`SELECT 1`;
            return true;
          } catch {
            return false;
          }
        },
      } satisfies DatabaseHealthProbe,
    };
    const verifierProvider: Provider = {
      provide: TOKEN_VERIFIER,
      useValue: tokenVerifier,
    };

    return {
      module: ApiModule,
      global: true,
      providers: [
        foundationProvider,
        webhookProvider,
        dbHealthProvider,
        verifierProvider,
        AuthGuard,
        { provide: APP_FILTER, useClass: DomainErrorFilter },
      ],
      controllers: [HealthController, ApprovalRequestsController, IntegrationsController],
      exports: [FOUNDATION_SERVICE, WEBHOOK_SERVICE, DATABASE_HEALTH, TOKEN_VERIFIER],
    };
  }
}

export type { ApprovalRequestEntity, AuditEventEntity, OutboxEventEntity, HealthResponse, WebhookCallbackResult };
export type { ActorContext, CreateApprovalRequestInput, DecideApprovalRequestInput };
export type { FoundationRepository };
