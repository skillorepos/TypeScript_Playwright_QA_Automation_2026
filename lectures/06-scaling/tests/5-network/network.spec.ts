// TESTING: How the profile page behaves when one browser request is slow or interrupted.
//
// Run from the repo root: npm run test:scaling:network
// Setup: Use the real profile page but supply a sample user through Playwright routing,
//   so the tests do not need to create a user on the server.
import { test, expect } from '@playwright/test';

const PROFILE_PAGE = '/users/1';
const PROFILE_API = `/api${PROFILE_PAGE}`;
const PROFILE = { id: 1, name: 'Example User', email: 'example@test.com' };

// Debug this group from the repo root:
// npm run test:scaling:network -- --project="Google Chrome" --grep "Slow network" --debug
test.describe('Slow network', () => {
	test('shows loading while the profile request is slow', async ({ page }) => {
		const { promise: canRespond, resolve: releaseResponse } = Promise.withResolvers<void>();

		// Hold only the profile API response. The page itself still loads normally.
		await page.route(PROFILE_API, async (route) => {
			await canRespond;
			await route.fulfill({ json: PROFILE });
		});

		const heading = page.getByRole('heading', { level: 1 });
		try {
			// Start listening before opening the page so we know the request is in flight.
			await Promise.all([page.waitForRequest(PROFILE_API), page.goto(PROFILE_PAGE)]);
			await expect(heading).toHaveText(/^Loading/);
		} finally {
			// Release the response even if the loading check fails. No fixed sleep needed.
			releaseResponse();
		}

		await expect(heading).toHaveText(PROFILE.name);
	});
});

// Debug this group from the repo root:
// npm run test:scaling:network -- --project="Google Chrome" --grep "Network error" --debug
test.describe('Network error', () => {
	test('loads the profile on retry after an interrupted request', async ({ page }) => {
		let interruptNextRequest = true;
		await page.route(PROFILE_API, async (route) => {
			if (interruptNextRequest) {
				// Abort the first request. This is a network failure, not an HTTP error.
				interruptNextRequest = false;
				await route.abort();
				return;
			}
			await route.fulfill({ json: PROFILE });
		});

		await Promise.all([
			page.waitForEvent('requestfailed', (request) => new URL(request.url()).pathname === PROFILE_API),
			page.goto(PROFILE_PAGE),
		]);

		// This page does not retry automatically. Reload it and let the next request succeed.
		await page.reload();
		await expect(page.getByRole('heading', { name: PROFILE.name })).toBeVisible();
	});
});
