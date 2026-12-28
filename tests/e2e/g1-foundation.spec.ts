import { test, expect, type Page } from '@playwright/test';

const OFFICE_A = '11111111-1111-4111-8111-111111111111';
const OFFICE_B = '44444444-4444-4444-8444-444444444444';

async function loginAs(page: Page, label: 'Maker — Cabang A' | 'Checker — Cabang A' | 'Staf — Cabang B') {
  await page.goto('/');
  await page.getByRole('button', { name: new RegExp(label) }).click();
  await page.getByRole('button', { name: 'Masuk' }).click();
  await expect(page.getByRole('heading', { name: 'Backoffice — Gate G1 Foundation' })).toBeVisible();
}

async function logout(page: Page) {
  await page.getByRole('button', { name: 'Keluar' }).click();
  await expect(page.getByRole('heading', { name: /Backoffice — Gate G1/ })).toBeVisible();
}

test('maker creates approval request, checker approves, staff B cannot see it (G1 UI E2E)', async ({ page }) => {
  const action = `E2E_ACTION_${Date.now()}`;

  await loginAs(page, 'Maker — Cabang A');
  await page.getByLabel('officeId (UUID cabang)').fill(OFFICE_A);
  await page.getByLabel('domainAction').fill(action);
  await page.getByRole('button', { name: 'Buat request' }).click();
  await expect(page.getByText(/Request .* dibuat \(status PENDING\)/)).toBeVisible();

  const row = page.locator('tr', { hasText: action });
  await expect(row).toBeVisible();
  await expect(row.getByText('PENDING')).toBeVisible();
  await expect(row.getByText(/Menunggu checker/)).toBeVisible();

  await logout(page);
  await loginAs(page, 'Checker — Cabang A');
  const checkerRow = page.locator('tr', { hasText: action });
  await expect(checkerRow).toBeVisible();
  await checkerRow.getByPlaceholder('minimal 5 karakter').fill('Disetujui oleh checker E2E');
  await checkerRow.getByRole('button', { name: 'Approve' }).click();
  await expect(page.getByText(/sekarang APPROVED/)).toBeVisible();
  await expect(checkerRow.getByText('APPROVED')).toBeVisible();

  await logout(page);
  await loginAs(page, 'Staf — Cabang B');
  await expect(page.getByText('Belum ada approval request pada scope cabang ini.')).toBeVisible();
  await expect(page.locator('tr', { hasText: action })).toHaveCount(0);
});

test('dual-role staff cannot self-approve own request (SEC-02)', async ({ page }) => {
  const action = `E2E_SELF_${Date.now()}`;
  await loginAs(page, 'Staf — Cabang B');
  await page.getByLabel('officeId (UUID cabang)').fill(OFFICE_B);
  await page.getByLabel('domainAction').fill(action);
  await page.getByRole('button', { name: 'Buat request' }).click();
  await expect(page.getByText(/dibuat \(status PENDING\)/)).toBeVisible();

  const row = page.locator('tr', { hasText: action });
  await row.getByPlaceholder('minimal 5 karakter').fill('Mencoba self approval dari UI');
  await row.getByRole('button', { name: 'Approve' }).click();
  await expect(page.getByRole('alert').filter({ hasText: 'FORBIDDEN_SELF_APPROVAL' })).toBeVisible();
  await expect(row.getByText('PENDING')).toBeVisible();
});
