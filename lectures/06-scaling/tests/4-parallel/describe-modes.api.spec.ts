// PURPOSE: Compare scheduling for the three test.describe.configure() modes.
//
// Run from the repo root: npm run test:scaling:describe-modes -- --workers=3
// Setup: The api project gives each test a fresh request context, with no browser; fullyParallel is true.
// Checks: All 9 tests call /api/slow?ms=500 and assert HTTP 200 only.
// Observe: Within each group, compare worker IDs and start times: parallel can overlap;
//   default and serial run in declaration order. The three groups need not run in that order.
//   No test intentionally fails, so failure/retry behavior below is explained, not demonstrated.
//
//   mode        where the tests run                   after a failed test            on retry
//   'parallel'  free workers, up to the worker limit the others still run           only the failed test
//   'default'   one worker, in the order of the file  the others still run (*)       only the failed test
//   'serial'    one worker, in the order of the file  the rest of the group SKIPS    the whole group again
//
// (*) The failed worker is replaced; the next test continues in the new worker.
//
// 'default' restores sequential execution within its group despite fullyParallel: true.
// 'parallel' explicitly enables overlap, including when fullyParallel is false.
import { test, expect, type APIRequestContext } from '@playwright/test';
import { showWorker } from './show-worker';

// Every test waits 500 ms on the server, so parallel tests visibly overlap.
async function slowCall(request: APIRequestContext) {
	const res = await request.get('/api/slow', { params: { ms: 500 } });
	expect(res.status()).toBe(200);
}

test.describe("mode 'parallel'", () => {
	// Tests can overlap if enough workers are free; simultaneous starts are not guaranteed.
	test.describe.configure({ mode: 'parallel' });

	for (const n of [1, 2, 3]) {
		test(`parallel ${n}`, async ({ request }, testInfo) => {
			showWorker(testInfo);
			await slowCall(request);
		});
	}
});

test.describe("mode 'default'", () => {
	// One worker, one after another (start times ~500 ms apart), each test independent.
	test.describe.configure({ mode: 'default' });

	for (const n of [1, 2, 3]) {
		test(`default ${n}`, async ({ request }, testInfo) => {
			showWorker(testInfo);
			await slowCall(request);
		});
	}
});

test.describe("mode 'serial'", () => {
	// Same worker and order as 'default', but the tests are treated as ONE chain:
	// a failure skips the rest, and a retry starts again from 'serial 1'.
	// A full example with shared state is in serial-mode.api.spec.ts.
	test.describe.configure({ mode: 'serial' });

	for (const n of [1, 2, 3]) {
		test(`serial ${n}`, async ({ request }, testInfo) => {
			showWorker(testInfo);
			await slowCall(request);
		});
	}
});
