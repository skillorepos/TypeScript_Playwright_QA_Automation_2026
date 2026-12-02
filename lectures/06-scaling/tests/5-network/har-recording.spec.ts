// TESTING: Record a real browser request as a HAR (HTTP Archive).
import { readFile } from 'node:fs/promises';
import { test, expect } from '@playwright/test';

// Debug this group from the repo root:
// npm run test:scaling:network -- --project="Google Chrome" --grep "HAR recording" --debug
test.describe('HAR recording', () => {
	test('records the health request in a HAR file', async ({ browser, baseURL }, testInfo) => {
		const harPath = testInfo.outputPath('health.har');
		const context = await browser.newContext({
			baseURL,
			// Record only the public demo endpoint, not all browser traffic.
			recordHar: { path: harPath, urlFilter: '/api/health' },
		});

		try {
			const page = await context.newPage();
			await page.goto('/api/health');
		} finally {
			// Closing the context writes the HAR to disk.
			await context.close();
		}

		const har = JSON.parse(await readFile(harPath, 'utf8'));
		expect(har.log.entries).toMatchObject([
			{
				request: { method: 'GET', url: new URL('/api/health', baseURL).href },
				response: { status: 200 },
			},
		]);
		await testInfo.attach('health.har', { path: harPath, contentType: 'application/json' });
	});
});
