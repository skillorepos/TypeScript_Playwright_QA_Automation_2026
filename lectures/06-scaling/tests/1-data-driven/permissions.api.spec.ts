// TESTING: Test cases loaded from an external JSON file (test-data/users.json).
//
// Run from the repo root: npm run test:scaling:permissions
// Setup: The api project supplies a fresh request context per test, with no browser.
//   The accounts already exist in the app. users.json provides the expected roles and permissions.
// Runs: One GET per JSON row checks the role and permissions. A separate GET for an unknown
//   username checks for a 404.
import { test, expect } from '@playwright/test';
// The import attribute tells Node to load the file as JSON.
import usersData from '../../test-data/users.json' with { type: 'json' };

// JSON has no types. Describing the expected shape here makes the compiler check the file
// and gives autocomplete inside the loop.
interface PermissionCase {
	username: string;
	role: string;
	permissions: string[];
}

const users: PermissionCase[] = usersData;

test.describe('GET /api/permissions/:username', () => {
	// One test per JSON entry: add an entry to users.json to add a test.
	for (const user of users) {
		test(`verify permissions for ${user.username} (${user.role})`, async ({ request }) => {
			const res = await request.get(`/api/permissions/${user.username}`);
			expect(res.status()).toBe(200);

			const body = await res.json();
			expect(body.role).toBe(user.role);
			expect(body.permissions).toEqual(user.permissions);
		});
	}

	test('unknown user returns 404', async ({ request }) => {
		const res = await request.get('/api/permissions/nobody');
		expect(res.status()).toBe(404);
	});
});
