// TESTING: Test cases loaded from an external JSON file (test-data/users.json).
//
// JSON keeps large datasets out of the code, and non-developers can edit them.
// `with { type: "json" }` tells the runtime that the import is data, not code.
import { test, expect } from '@playwright/test';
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
