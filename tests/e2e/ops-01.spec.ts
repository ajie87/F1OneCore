import { test, expect, type Page } from '@playwright/test';

async function loginAsOpsAdmin(page: Page) {
  await page.goto('/');
  await page.getByRole('button', { name: /Ops Admin/ }).click();
  await page.getByRole('button', { name: 'Masuk' }).click();
  await expect(page.getByRole('heading', { name: /Backoffice — Gate G1 Foundation/ })).toBeVisible();
}

async function loginAsAuditor(page: Page) {
  await page.goto('/');
  await page.getByRole('button', { name: /Auditor/ }).click();
  await page.getByRole('button', { name: 'Masuk' }).click();
  await expect(page.getByRole('heading', { name: /Backoffice — Gate G1 Foundation/ })).toBeVisible();
}

test('OPS-01 dashboard and batch control: create, claim, cancel, retry (DEMO mock API)', async ({ page }) => {
  const stamp = Date.now();
  const jobName = `E2E_OPS_${stamp}`;
  const runKey = `e2e-run-${stamp}`;

  await loginAsOpsAdmin(page);

  await page.getByRole('link', { name: 'Operations Dashboard' }).click();
  await expect(page.getByRole('heading', { name: 'Operations Dashboard' })).toBeVisible();
  await expect(page.getByText('System health')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Active incidents' })).toBeVisible();
  await expect(page.getByText(/Scope:/)).toBeVisible();
  await page.screenshot({ path: 'reports/ops-01-dashboard.png', fullPage: true });

  await page.getByRole('navigation').getByRole('link', { name: 'Batch Control', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Batch Control' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Buat job run' })).toBeVisible();

  // Create
  await page.getByLabel('Job name').fill(jobName);
  await page.getByLabel('Run key').fill(runKey);
  await page.getByRole('button', { name: 'Buat job run' }).click();
  await expect(page.getByRole('status')).toContainText(`dibuat dengan status QUEUED`);

  const row = page.locator('tr', { hasText: jobName });
  await expect(row).toBeVisible();
  await expect(row.getByText('Queued', { exact: true })).toBeVisible();

  // Claim
  await row.getByRole('button', { name: 'Claim', exact: true }).click();
  await expect(page.getByRole('status')).toContainText('berhasil diklaim');
  await expect(row.getByText('Running', { exact: true })).toBeVisible();

  await page.screenshot({ path: 'reports/ops-01-batch-control.png', fullPage: true });
});

test('OPS-01 batch control: cancel and retry with reason (DEMO mock API)', async ({ page }) => {
  const stamp = Date.now();
  const jobName = `E2E_CANCEL_${stamp}`;
  const runKey = `e2e-cancel-${stamp}`;

  await loginAsOpsAdmin(page);
  await page.getByRole('navigation').getByRole('link', { name: 'Batch Control', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Batch Control' })).toBeVisible();

  await page.getByLabel('Job name').fill(jobName);
  await page.getByLabel('Run key').fill(runKey);
  await page.getByRole('button', { name: 'Buat job run' }).click();
  await expect(page.getByRole('status')).toContainText('dibuat dengan status QUEUED');

  const row = page.locator('tr', { hasText: jobName });
  await expect(row).toBeVisible();

  // Cancel with reason
  await row.getByRole('button', { name: 'Cancel', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Konfirmasi cancel' })).toBeVisible();
  await page.getByLabel('Reason wajib').fill('E2E membatalkan job demo');
  await page.getByRole('button', { name: 'Konfirmasi command' }).click();
  await expect(page.getByRole('status')).toContainText('sekarang CANCELLED');
  await expect(row.getByText('Cancelled', { exact: true })).toBeVisible();

  // Retry with reason
  await row.getByRole('button', { name: 'Retry', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Konfirmasi retry' })).toBeVisible();
  await page.getByLabel('Reason wajib').fill('E2E menjadwalkan ulang job demo');
  await page.getByRole('button', { name: 'Konfirmasi command' }).click();
  await expect(page.getByRole('status')).toContainText('sekarang QUEUED');
  await expect(row.getByText('Queued', { exact: true })).toBeVisible();

  await page.screenshot({ path: 'reports/ops-01-batch-control.png', fullPage: true });
});

test('OPS-01 auditor is read-only on dashboard and batch control', async ({ page }) => {
  await loginAsAuditor(page);

  await page.getByRole('link', { name: 'Operations Dashboard' }).click();
  await expect(page.getByRole('heading', { name: 'Operations Dashboard' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Incident register' })).toBeVisible();

  await page.getByRole('navigation').getByRole('link', { name: 'Batch Control', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Batch Control' })).toBeVisible();
  await expect(page.getByText(/Mode baca-saja/)).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Buat job run' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Claim', exact: true })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Retry', exact: true })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Cancel', exact: true })).toHaveCount(0);
});
