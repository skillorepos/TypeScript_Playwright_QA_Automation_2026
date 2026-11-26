// TESTING: Serial mode, for the rare case where tests in a group depend on each other.
//
// `mode: 'serial'` runs the group in ONE worker, in order. If a test fails, the remaining
// tests in the group are skipped, and on retry the whole group starts again from the top.
//
// Prefer independent tests (see 2-hooks/user-profile.spec.ts): they can run in parallel and
// fail one at a time. Use serial mode only when one long flow really must be split into steps.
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
