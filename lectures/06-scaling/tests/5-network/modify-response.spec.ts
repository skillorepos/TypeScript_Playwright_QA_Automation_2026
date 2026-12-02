// TESTING: Intercept a request and change its response before the browser sees it.
import { test, expect } from '@playwright/test';

// Debug this group from the repo root:
// npm run test:scaling:network -- --project="Google Chrome" --grep "Modify network response" --debug
test.describe('Modify network response', () => {
	test('modifies the health response with page.route()', async ({ page }) => {
		// Register the route before making the request. Only this endpoint is intercepted.
		await page.route('/api/health', async (route) => {
			const response = await route.fetch(); // Get the real response from the server.
			const body = await response.json();

			// Keep the status, but let Playwright set the headers for the updated JSON.
			await route.fulfill({ status: response.status(), json: { ...body, intercepted: true } });
		});

		const response = await page.goto('/api/health');
		expect(response?.status()).toBe(200);
		expect(await response?.json()).toEqual({ status: 'ok', intercepted: true });
	});
});
