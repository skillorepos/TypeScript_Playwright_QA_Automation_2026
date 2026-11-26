// TESTING: Parameterized negative and positive cases for the registration form.
//
// Data-driven tests shine for validation rules: every boundary gets its own test and its own
// line in the report, but the steps are written only once.
import { test, expect } from '@playwright/test';
import { invalidEmails, validEmails } from '../../test-data/emails';

test.describe('Registration Email Validation', () => {
	// Hooks and data-driven tests work together: every generated test starts on the form.
	test.beforeEach(async ({ page }) => {
		await page.goto('/register');
	});

	for (const { input, error } of invalidEmails) {
		// `input || "(empty)"` keeps the title readable (and unique) for the empty string.
		test(`rejects "${input || '(empty)'}" -> ${error}`, async ({ page }) => {
			await page.getByLabel('Email').fill(input);
			await page.getByRole('button', { name: 'Create Account' }).click();

			await expect(page.getByRole('alert')).toContainText(error);
			await expect(page.getByRole('status')).toBeEmpty();
		});
	}

	for (const email of validEmails) {
		test(`accepts "${email}"`, async ({ page }) => {
			await page.getByLabel('Email').fill(email);
			await page.getByRole('button', { name: 'Create Account' }).click();

			await expect(page.getByRole('status')).toHaveText(`Account created for ${email}`);
			await expect(page.getByRole('alert')).toBeEmpty();
		});
	}
});
