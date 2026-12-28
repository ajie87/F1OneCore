import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import type { INestApplication } from '@nestjs/common';
import { ApiModule, type ApiModuleOptions } from './app.module.js';
import { DomainErrorFilter } from './http/domain-error.filter.js';

export async function createApp(options: ApiModuleOptions): Promise<INestApplication> {
  const app = await NestFactory.create(ApiModule.forRoot(options), {
    logger: ['error', 'warn'],
    abortOnError: false,
    rawBody: true,
  });
  app.useGlobalFilters(new DomainErrorFilter());
  app.enableShutdownHooks();
  return app;
}

export async function bootstrapFromEnv(): Promise<void> {
  const port = Number(process.env.APP_PORT ?? 3001);
  const options: ApiModuleOptions = {
    databaseUrl: requireEnv('DATABASE_URL'),
    webhookSigningSecret: process.env.WEBHOOK_SIGNING_SECRET ?? '',
    opsScopeKey: process.env.OPS_SCOPE_KEY ?? 'dev-local-client',
    oidc: {
      mockMode: process.env.OIDC_MOCK_MODE === 'true',
      issuerUrl: process.env.OIDC_ISSUER_URL,
      audience: process.env.OIDC_AUDIENCE,
      jwksUri: process.env.OIDC_JWKS_URI,
    },
  };
  if (process.env.NODE_ENV === 'production' && !process.env.OPS_SCOPE_KEY) {
    throw new Error('OPS_SCOPE_KEY is required in production (fail-closed).');
  }
  if (options.oidc.mockMode && process.env.NODE_ENV === 'production') {
    throw new Error('OIDC_MOCK_MODE is forbidden in production (fail-closed).');
  }
  const app = await createApp(options);
  app.enableCors({
    origin: allowlistFromEnv(),
    credentials: false,
    allowedHeaders: ['Authorization', 'Content-Type', 'X-Correlation-Id', 'Idempotency-Key', 'X-Signature'],
    methods: ['GET', 'POST', 'OPTIONS'],
  });
  await app.listen(port);
}

function allowlistFromEnv(): string[] {
  const raw = process.env.CORS_ALLOWED_ORIGINS ?? 'http://localhost:3000';
  return raw
    .split(',')
    .map((value) => value.trim())
    .filter(Boolean);
}

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`${name} is required.`);
  }
  return value;
}

if (process.argv[1] && (process.argv[1].endsWith('main.js') || process.argv[1].endsWith('main.ts'))) {
  bootstrapFromEnv().catch((err) => {
    console.error(err);
    process.exitCode = 1;
  });
}