// PURPOSE: Show how workers reduce the total time for 8 independent, slow API tests.
//
// Run from the repo root and compare the total times:
//   npm run test:scaling:benchmark -- --workers=1   ~8 s (one at a time, plus startup)
//   npm run test:scaling:benchmark -- --workers=4   ~2 s (up to four at a time, plus startup)
// Setup: The api project gives each test a fresh request context, with no browser.
//   fullyParallel: true allows tests in this file to overlap; --workers limits how many can run at once.
// Checks: Each test calls /api/slow?ms=1000 and expects HTTP 200 and exactly { waitedMs: 1000 }.
//   "Report" is just a test label: the endpoint waits on the server; it does not generate a report.
// Observe: Compare total run times and the worker/start-time logs. Speed is NOT asserted:
//   waitedMs reports the requested delay, not a measured response time.
//
// showWorker adds diagnostics to the console and HTML report; it does not create workers.
import { test, expect } from '@playwright/test';
import { showWorker } from './show-worker';

const REPORTS = 8;
const SERVER_DELAY_MS = 1_000;

for (let report = 1; report <= REPORTS; report++) {
	test(`slow report ${report} of ${REPORTS}`, async ({ request }, testInfo) => {
		showWorker(testInfo);

		const response = await request.get('/api/slow', { params: { ms: SERVER_DELAY_MS } });
		expect(response.status()).toBe(200);
		expect(await response.json()).toEqual({ waitedMs: SERVER_DELAY_MS });
	});
}
