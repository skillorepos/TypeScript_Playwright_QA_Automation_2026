// PURPOSE: Demonstrate a dependent create -> read -> delete flow using serial mode.
//
// Run from the repo root: npm run test:scaling:serial-mode
// Setup: The api project gives each test a fresh request context, with no browser.
//   The first test creates the user; the group shares only its userId in worker memory.
// Checks: Create returns 201; reading that ID returns 200 with the expected ID/name;
//   deletion returns 204, then reading the deleted user returns 404.
// Observe: The tests must run in order in ONE worker, even with multiple workers available.
//
// If a test fails, the rest of the group skips. If retries are enabled, the whole group reruns.
//
// Prefer independent tests with setup/cleanup hooks (see 2-hooks/user-profile.spec.ts).
import { randomUUID } from 'node:crypto';
import { test, expect } from '@playwright/test';

test.describe('User lifecycle (serial)', () => {
	test.describe.configure({ mode: 'serial' });

	// Shared between the tests below. This only works because they run in order, in one worker.
	let userId: number;

	test('1. create a user', async ({ request }) => {
		const res = await request.post('/api/users', {
			data: { name: 'Serial User', email: `serial-${randomUUID()}@test.com` },
		});
		expect(res.status()).toBe(201);
		userId = (await res.json()).id;
	});

	test('2. read the same user', async ({ request }) => {
		const res = await request.get(`/api/users/${userId}`);
		expect(res.status()).toBe(200);
		expect(await res.json()).toMatchObject({ id: userId, name: 'Serial User' });
	});

	test('3. delete the user', async ({ request }) => {
		expect((await request.delete(`/api/users/${userId}`)).status()).toBe(204);
		expect((await request.get(`/api/users/${userId}`)).status()).toBe(404);
	});
});
