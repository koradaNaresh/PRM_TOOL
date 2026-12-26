import { expect, test } from '@playwright/test';
import { signInAs } from './helpers';

test('keeps the workspace usable in a mobile viewport', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await signInAs(page);

  const menuButton = page.getByRole('button', { name: 'Open navigation' });
  await expect(menuButton).toBeVisible();
  await menuButton.click();
  await expect(page.locator('.sidebar.sidebar-open')).toBeVisible();
});

test('supports mock record creation and removal, search, details, and community-safe grid tools', async ({ page }) => {
  await signInAs(page);
  await page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: /Parts$/ }).click();

  const gridRows = page.locator('.prm-data-grid .ag-row');
  await expect(gridRows.filter({ hasText: 'Industrial pressure sensor' })).toBeVisible();
  await page.getByRole('button', { name: /Add part/ }).click();

  const newPartRow = gridRows.filter({ hasText: 'New part' });
  await expect(newPartRow).toBeVisible();
  await newPartRow.locator('.ag-selection-checkbox').click();
  await page.getByRole('button', { name: 'Delete 1 selected' }).click();
  await expect(newPartRow).toHaveCount(0);

  const search = page.getByRole('searchbox', { name: 'Search Managed parts' });
  await search.fill('pressure sensor');
  const sensorRow = gridRows.filter({ hasText: 'Industrial pressure sensor' });
  await expect(sensorRow).toBeVisible();
  await sensorRow.click();
  await expect(page.locator('.master-detail-panel')).toContainText('Bosch Rexroth');

  await page.getByRole('button', { name: /Columns/ }).click();
  await expect(page.getByRole('group', { name: 'Show, hide, or freeze columns' })).toBeVisible();
  await page.getByRole('button', { name: 'Freeze Managed part' }).click();
  await page.getByRole('button', { name: 'Row grouping requires AG Grid Enterprise' }).click();
  await expect(page.locator('.grid-notice')).toContainText('requires an AG Grid Enterprise license');
});

test('opens workspace and commerce routes', async ({ page }) => {
  test.setTimeout(90_000);
  await signInAs(page);
  const routes = [
    '/onboarding',
    '/storefront',
    '/storefront/search',
    '/storefront/bom',
    '/storefront/compare',
    '/rfq/create',
    '/rfq/quotes',
    '/cart',
    '/checkout',
    '/orders/PRM-1042',
    '/orders/disputes',
    '/invoices/INV-2208',
    '/subscriptions',
    '/usage-billing',
    '/marketplace/split-payout'
  ];

  for (const route of routes) {
    await page.goto(route);
    await expect(page.locator('main.page-host')).toBeVisible();
  }
});

test('creates an RFQ and shows it in the request list', async ({ page }) => {
  await signInAs(page);
  await page.goto('/rfq/create');
  await page.getByLabel('Request title').fill('RFQ persistence test');
  await page.getByLabel('Part number or description').fill('PART-TEST-1');
  await page.getByLabel('Quantity').fill('25');
  await page.getByRole('button', { name: /Send RFQ/ }).click();

  await expect(page).toHaveURL(/\/rfq$/);
  await expect(page.locator('.rfq-list')).toContainText('RFQ persistence test');
  await expect(page.locator('.rfq-list')).toContainText('25 units');
});

test('persists appearance preferences across reloads', async ({ page }) => {
  await signInAs(page);
  await page.locator('button.top-user').click();
  await page.getByRole('link', { name: /Profile & appearance/ }).click();
  await expect(page.getByRole('heading', { name: 'Personalize your workspace' })).toBeVisible();

  await page.getByRole('button', { name: /Midnight/ }).click();
  await page.getByRole('button', { name: /Enterprise blue/ }).click();
  await page.getByRole('button', { name: /Tahoma/ }).click();
  await page.getByRole('button', { name: /Compact/ }).click();
  await page.getByRole('button', { name: /Minimal/ }).click();
  await page.getByRole('button', { name: /RTL/ }).click();

  const document = page.locator('html');
  await expect(document).toHaveAttribute('data-theme', 'midnight');
  await expect(document).toHaveAttribute('data-accent', 'enterprise-blue');
  await expect(document).toHaveAttribute('data-font', 'tahoma');
  await expect(document).toHaveAttribute('data-density', 'compact');
  await expect(document).toHaveAttribute('data-template', 'minimal');
  await expect(document).toHaveAttribute('dir', 'rtl');

  await page.reload();
  await expect(page.getByRole('heading', { name: 'Personalize your workspace' })).toBeVisible();
  await expect(document).toHaveAttribute('data-theme', 'midnight');
  await expect(document).toHaveAttribute('dir', 'rtl');
});
