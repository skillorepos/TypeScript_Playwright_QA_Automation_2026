// TESTING: The SAME email dataset as the UI spec, checked directly against the API.
//
// `.api.spec.ts` -> runs only in the 'api' project (see playwright.config.ts), so these
// tests run once instead of once per browser and device.
import { test, expect } from '@playwright/test';
import { invalidEmails, validEmails } from '../../test-data/emails';

test.describe('POST /api/register', () => {
	for (const { input, error } of invalidEmails) {
		test(`400 for "${input || '(empty)'}" -> ${error}`, async ({ request }) => {
			const response = await request.post('/api/register', { data: { email: input } });

			expect(response.status()).toBe(400);
			expect(await response.json()).toEqual({ error });
		});
	}

	for (const email of validEmails) {
		test(`201 for "${email}"`, async ({ request }) => {
			const response = await request.post('/api/register', { data: { email } });

			expect(response.status()).toBe(201);
			expect(await response.json()).toEqual({ email });
		});
	}
});
