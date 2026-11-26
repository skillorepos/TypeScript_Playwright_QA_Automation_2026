// TESTING: A parallel benchmark: 8 independent tests that each wait ~1 s on the server.
//
// Compare the total time of the same 8 tests:
//   npx playwright test -c lectures/06-scaling benchmark --workers=1   ~8 s (one after another)
//   npx playwright test -c lectures/06-scaling benchmark --workers=4   ~2 s (four at a time)
//
// This works inside ONE file only because the config sets `fullyParallel: true`.
// Without it, every test in a file runs in the same worker, in order.
import { test, expect } from '@playwright/test';

const REPORTS = 8;
const SERVER_DELAY_MS = 1_000;

for (let report = 1; report <= REPORTS; report++) {
	test(`slow report ${report} of ${REPORTS}`, async ({ request }, testInfo) => {
		const response = await request.get('/api/slow', { params: { ms: SERVER_DELAY_MS } });
		expect(response.status()).toBe(200);
		expect(await response.json()).toEqual({ waitedMs: SERVER_DELAY_MS });

		// Shows which worker process ran the test.
		console.log(`report ${report} ran in worker ${testInfo.workerIndex}`);
	});
}
