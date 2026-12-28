import { randomUUID } from 'node:crypto';
import { PrismaClient } from '@prisma/client';

const DATABASE_URL = process.env.DATABASE_URL;
if (!DATABASE_URL) {
  console.error('DATABASE_URL is required. Refusing to seed without explicit disposable database URL.');
  process.exit(1);
}
const prisma = new PrismaClient({ datasources: { db: { url: DATABASE_URL } } });

const OFFICE_A = '11111111-1111-4111-8111-111111111111';
const OFFICE_B = '44444444-4444-4444-8444-444444444444';
const USER_MAKER = '22222222-2222-4222-8222-222222222222';
const USER_CHECKER = '33333333-3333-4333-8333-333333333333';
const USER_STAFF_B = '55555555-5555-4555-8555-555555555555';
const USER_OPS_ADMIN = '66666666-6666-4666-8666-666666666666';
const USER_AUDITOR = '77777777-7777-4777-8777-777777777777';

async function main() {
  await prisma.$transaction(async (tx) => {
    await tx.office.upsert({
      where: { id: OFFICE_A },
      update: { code: 'CABANG-A', name: 'Cabang A Synthetic (Demo)' },
      create: { id: OFFICE_A, code: 'CABANG-A', name: 'Cabang A Synthetic (Demo)', timezone: 'Asia/Jakarta' },
    });
    await tx.office.upsert({
      where: { id: OFFICE_B },
      update: { code: 'CABANG-B', name: 'Cabang B Synthetic (Demo)' },
      create: { id: OFFICE_B, code: 'CABANG-B', name: 'Cabang B Synthetic (Demo)', timezone: 'Asia/Jakarta' },
    });

    const users = [
      [USER_MAKER, 'oidc-demo-maker-a'],
      [USER_CHECKER, 'oidc-demo-checker-a'],
      [USER_STAFF_B, 'oidc-demo-staff-b'],
      [USER_OPS_ADMIN, 'oidc-demo-ops-admin-a'],
      [USER_AUDITOR, 'oidc-demo-auditor-a'],
    ];
    for (const [id, subject] of users) {
      await tx.user.upsert({
        where: { id },
        update: { status: 'ACTIVE', mfaEnforced: true },
        create: { id, oidcSubject: subject, status: 'ACTIVE', mfaEnforced: true },
      });
    }

    const assignments = [
      { userId: USER_MAKER, officeId: OFFICE_A, roleCode: 'branch_maker' },
      { userId: USER_CHECKER, officeId: OFFICE_A, roleCode: 'branch_checker' },
      { userId: USER_STAFF_B, officeId: OFFICE_B, roleCode: 'branch_maker' },
      { userId: USER_STAFF_B, officeId: OFFICE_B, roleCode: 'branch_checker' },
      { userId: USER_OPS_ADMIN, officeId: OFFICE_A, roleCode: 'system_admin' },
      { userId: USER_AUDITOR, officeId: OFFICE_A, roleCode: 'auditor' },
    ];
    for (const item of assignments) {
      await tx.userOffice.upsert({
        where: {
          userId_officeId_roleCode: {
            userId: item.userId,
            officeId: item.officeId,
            roleCode: item.roleCode,
          },
        },
        update: {},
        create: { id: randomUUID(), ...item },
      });
    }

    const pendingCount = await tx.approvalRequest.count({ where: { status: 'PENDING' } });
    if (pendingCount === 0) {
      await tx.approvalRequest.create({
        data: {
          id: randomUUID(),
          officeId: OFFICE_A,
          domainAction: 'CFG_PUBLISH_OFFERING',
          makerUserId: USER_MAKER,
          status: 'PENDING',
          version: 1,
        },
      });
    }
  });
  console.log('Demo seed complete (synthetic, DEMO ONLY): 2 offices, 5 users, 6 assignments.');
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
