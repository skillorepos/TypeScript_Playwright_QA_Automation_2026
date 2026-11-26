// TESTING: Data-driven login: one test body, generated once per row of typed data.
//
// Without data-driven testing this file would contain 6 copy-pasted tests. Here the logic is
// written once and the loops generate the tests. Add a row to test-data/logins.ts to add a test.
import { test, expect } from '@playwright/test';
import { invalidLogins, loginCases } from '../../test-data/logins';

test.describe('Login per role', () => {
	for (const tc of loginCases) {
		// The dynamic value in the title keeps every test name unique (Playwright requires it)
		// and tells you WHICH row failed in the report.
		test(`login succeeds for role: ${tc.role}`, async ({ page }) => {
			await page.goto('/login');
			await page.getByLabel('Username').fill(tc.username);
			await page.getByLabel('Password').fill(tc.password);
			await page.getByRole('button', { name: 'Sign in' }).click();

			await expect(page.getByRole('heading', { name: tc.expectedBanner })).toBeVisible();
		});
	}
});

test.describe('Login is rejected', () => {
	for (const { scenario, username, password } of invalidLogins) {
		test(`login fails: ${scenario}`, async ({ page }) => {
			await page.goto('/login');
			await page.getByLabel('Username').fill(username);
			await page.getByLabel('Password').fill(password);
			await page.getByRole('button', { name: 'Sign in' }).click();

			await expect(page.getByRole('alert')).toHaveText('Invalid username or password');
		});
	}
});
