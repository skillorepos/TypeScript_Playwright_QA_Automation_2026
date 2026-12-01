// TESTING: Data-driven login: one test body, generated once per row of typed data.
//
// Run from the repo root: npm run test:scaling:login-roles
// Setup: The Lecture 6 config starts or reuses the app on port 3002 by default.
//   This file matches Desktop Chrome, Desktop Firefox, Desktop Safari, Mobile Chrome and Mobile Safari.
//   Each test gets a fresh page in its own browser context. There are no setup hooks: the
//   accounts already exist in the app, and each test opens /login and submits the form itself.
// Runs: The loops register 3 valid and 3 invalid login cases from test-data/logins.ts.
//   Each project runs all 6 (30 runs total) and checks the expected role banner or error.
import { test, expect } from '@playwright/test';
import { invalidLogins, loginCases } from '../../test-data/logins';

// Run only this suite in Chrome and step through it in Playwright Inspector:
//   npm run test:scaling:login-roles -- --project="Desktop Chrome" --grep="Login per role" --debug
// `--project` selects the browser, `--grep` selects this describe title, and `--debug`
// opens the Inspector and runs one test at a time. Remove `--debug` to run normally.
test.describe('Login per role', () => {
	for (const tc of loginCases) {
		// The dynamic value in the title keeps every test name unique (Playwright requires it)
		// and tells you WHICH row failed in the report.
		test(`login succeeds for role: ${tc.role}`, async ({ page }, testInfo) => {
			console.log(`INTERNAL LOG => Running test: ${testInfo.title}`);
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
		test(`login fails: ${scenario}`, async ({ page }, testInfo) => {
			console.log(`Running test: ${testInfo.title}`);
			await page.goto('/login');
			await page.getByLabel('Username').fill(username);
			await page.getByLabel('Password').fill(password);
			await page.getByRole('button', { name: 'Sign in' }).click();

			await expect(page.getByRole('alert')).toHaveText('Invalid username or password');
		});
	}
});
