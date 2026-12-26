import { expect, Page } from '@playwright/test';
import { DEMO_ACCOUNTS } from '../src/app/core/auth/demo-accounts';

export async function signInAs(page: Page, accountIndex = 0): Promise<void> {
  const account = DEMO_ACCOUNTS[accountIndex];
  if (!account) throw new Error(`No demo account exists at index ${accountIndex}.`);

  await page.goto('/login');
  await page.getByLabel('Email').fill(account.username);
  await page.getByLabel('Password').fill(account.password);
  await page.getByRole('button', { name: /Sign in to PRM/ }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page.locator('h1')).toContainText('Good morning');
}
