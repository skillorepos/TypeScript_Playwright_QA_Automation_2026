// TESTING: The SAME email dataset as the UI spec, checked directly against the API.
//
// Run from the repo root: npm run test:scaling:registration-api
// Setup: The api project gives each test a fresh request context pointed at the app's baseURL.
//   No browser or setup hooks are needed; the input comes from test-data/emails.ts.
// Runs: Each test posts one email to /api/register and checks the status and JSON body:
//   400 with a validation message for invalid emails, or 201 with the accepted email.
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
