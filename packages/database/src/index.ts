import { PrismaClient } from '@prisma/client';

export { Prisma, PrismaClient } from '@prisma/client';
export type {
  ApprovalRequest,
  AuditEvent,
  BackupRestoreEvidence,
  Incident,
  JobRun,
  Office,
  OutboxEvent,
  User,
  UserOffice,
  WebhookDelivery,
} from '@prisma/client';

export function createPrismaClient(databaseUrl?: string): PrismaClient {
  const url = databaseUrl ?? process.env.DATABASE_URL;
  if (!url) {
    throw new Error('DATABASE_URL is required to create a Prisma client.');
  }
  return new PrismaClient({
    datasources: { db: { url } },
  });
}
