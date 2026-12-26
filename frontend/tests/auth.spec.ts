import { expect, test } from '@playwright/test';
import { signInAs } from './helpers';

test('redirects unauthenticated users to sign in before opening protected routes', async ({ page }) => {
  await page.goto('/admin/users');

  await expect(page).toHaveURL(/\/login/);
  await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible();
  await expect(page.locator('.sidebar')).toHaveCount(0);
});

test('sends sign-in credentials to the backend and shows its error', async ({ page }) => {
  await page.route('**/api/v1/auth/login', route => route.fulfill({
    status: 401,
    contentType: 'application/json',
    body: JSON.stringify({
      success: false,
      message: 'Username or password is incorrect.',
      data: null
    })
  }));
  await page.goto('/login');
  await page.getByLabel('Email').fill('admin@prm.demo');
  await page.getByLabel('Password').fill('wrong-password');
  const loginRequest = page.waitForRequest('**/api/v1/auth/login');
  await page.getByRole('button', { name: /Sign in to PRM/ }).click();

  const request = await loginRequest;
  expect(request.method()).toBe('POST');
  expect(request.postDataJSON()).toEqual({
    username: 'admin@prm.demo',
    password: 'wrong-password'
  });
  await expect(page.locator('.demo-account')).toHaveCount(0);
  await expect(page.getByRole('alert')).toContainText('Username or password is incorrect');
});

test('admin can open administration and sign out', async ({ page }) => {
  await signInAs(page);

  const navigation = page.getByRole('navigation', { name: 'Main navigation' });
  await expect(navigation.getByRole('link', { name: /Admin console/ })).toBeVisible();
  await page.locator('button.top-user').click();
  await page.getByRole('button', { name: /Sign out/ }).click();

  await expect(page).toHaveURL(/\/login$/);
  await expect(page.locator('.sidebar')).toHaveCount(0);
  await expect.poll(() => page.evaluate(() => localStorage.getItem('prm-access-token'))).toBeNull();
});

test('supplier can use seller tools but cannot access admin routes', async ({ page }) => {
  await signInAs(page, 1);

  await expect(page.getByRole('heading', { level: 1 })).toContainText('Good morning, Alex');
  const navigation = page.getByRole('navigation', { name: 'Main navigation' });
  await expect(navigation.getByRole('link', { name: /Listings/ })).toBeVisible();
  await expect(navigation.getByRole('link', { name: /Admin console/ })).toHaveCount(0);

  await page.goto('/admin/disputes');
  await expect(page).toHaveURL(/\/not-found\?access=denied/);
});

test('buyer sees buyer navigation and is blocked from admin routes', async ({ page }) => {
  await signInAs(page, 2);

  await expect(page.getByRole('heading', { level: 1 })).toContainText('Good morning, Taylor');
  const navigation = page.getByRole('navigation', { name: 'Main navigation' });
  await expect(navigation.getByRole('link', { name: /Cart$/ })).toBeVisible();
  await expect(navigation.getByRole('link', { name: /Listings/ })).toHaveCount(0);
  await expect(navigation.getByRole('link', { name: /Admin console/ })).toHaveCount(0);
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('prm-user') ?? '{}').role))
    .toBe('ROLE_BUYER');

  await page.goto('/cart');
  await expect(page.getByRole('heading', { name: 'Your cart' })).toBeVisible();
});

test('engineer can access CRM and policies without seller listings', async ({ page }) => {
  await signInAs(page, 4);

  const navigation = page.getByRole('navigation', { name: 'Main navigation' });
  await expect(navigation.getByRole('link', { name: /Policies/ })).toBeVisible();
  await expect(navigation.getByRole('link', { name: /Relationships/ })).toBeVisible();
  await expect(navigation.getByRole('link', { name: /Listings/ })).toHaveCount(0);
});
