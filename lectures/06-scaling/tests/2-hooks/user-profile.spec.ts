// TESTING: Hooks in practice: beforeEach seeds a user through the API, afterEach deletes it.
//
// Run from the repo root: npm run test:scaling:user-profile
// Setup: Each of the five desktop/mobile browser projects supplies a fresh page and request
//   context per test. beforeEach creates a unique user through the API and opens their profile.
// Runs: The tests check the profile heading, the seeded email, and what happens after deletion.
//   afterEach deletes the seeded user (if still present), even if a test fails.
import { randomUUID } from 'node:crypto';
import { test, expect } from '@playwright/test';

test.describe('User Profile Management', () => {
	// Filled by beforeEach, read by the test and by afterEach.
	// Safe to share: tests in one worker run one after another, and every worker has its
	// own copy of these variables.
	let userId: number | undefined;
	let email: string;

	// SETUP: runs before EVERY test in this describe, so every test gets its own new user.
	test.beforeEach(async ({ request, page }) => {
		// randomUUID, not Date.now(): two parallel workers can get the same millisecond.
		email = `user-${randomUUID()}@test.com`;

		// Create the user through the API: fast, and not what these tests are about.
		const res = await request.post('/api/users', { data: { name: 'Temp User', email } });
		expect(res.status()).toBe(201);
		userId = (await res.json()).id;

		// Every test starts on the new user's profile page.
		await page.goto(`/users/${userId}`);
	});

	// CLEANUP: runs after EVERY test, even when the test failed.
	test.afterEach(async ({ request }) => {
		if (userId) {
			const res = await request.delete(`/api/users/${userId}`);
			// 404 is fine: a test may have deleted the user itself.
			expect([204, 404]).toContain(res.status());
			userId = undefined;
		}
	});

	test('displays user profile heading', async ({ page }) => {
		await expect(page.getByRole('heading', { name: 'Temp User' })).toBeVisible();
	});

	test('displays the email that was seeded', async ({ page }) => {
		await expect(page.getByText(email)).toBeVisible();
	});

	test('shows "User not found" after the user is deleted', async ({ page, request }) => {
		// This test deletes the user itself; afterEach then gets 404 and that is fine.
		expect((await request.delete(`/api/users/${userId}`)).status()).toBe(204);

		await page.reload();
		await expect(page.getByRole('heading', { name: 'User not found' })).toBeVisible();
	});
});
