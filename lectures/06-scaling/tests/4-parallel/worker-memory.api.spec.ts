// PURPOSE: Show which values persist between tests in the same worker process.
//
// Run from the repo root: npm run test:scaling:worker-memory -- --workers=2
// Setup: Six independent API tests, no browser; fullyParallel lets them use both workers.
// Checks: Each test calls /api/slow?ms=300 and asserts HTTP 200 only.
// Observe: Group console/report entries by PID: each process has its own increasing counter
//   and reuses workerStartedAt. Fixture logs show setup once and teardown when that worker stops.
//   Memory reuse is demonstrated by logs, not assertions; the split need not be exactly 3 + 3.
//
// A worker is a separate Node.js PROCESS started by the Playwright runner. Each worker:
//   - loads this file itself, so it has its OWN copy of every module-level variable,
//   - runs ONE test at a time, then asks the runner for the next one,
//   - reuses worker-scoped fixtures, but creates requested test-scoped fixtures afresh,
//   - is thrown away after a failed test; its replacement starts with empty memory.
// The runner also replaces a worker when the next tests need DIFFERENT worker fixtures
// (another project, or a file like this one that defines its own). Run this file alone to
// see the cleanest picture.
import { test as base, expect } from '@playwright/test';
import { showWorker } from './show-worker';

// MODULE MEMORY: one copy PER WORKER. Worker 0 and worker 1 each count their own tests.
let testsRunByThisWorker = 0;

// WORKER FIXTURE: set up on first use in a worker; reused until that worker stops.
const test = base.extend<{}, { workerStartedAt: string }>({
	workerStartedAt: [
		async ({}, use, workerInfo) => {
			const startedAt = new Date().toTimeString().slice(0, 8);
			console.log(`[worker ${workerInfo.workerIndex}] worker fixture: set up ONCE (pid ${process.pid})`);
			await use(startedAt);
			console.log(`[worker ${workerInfo.workerIndex}] worker fixture: torn down, the worker is stopping`);
		},
		{ scope: 'worker' },
	],
});

for (let n = 1; n <= 6; n++) {
	test(`memory check ${n}`, async ({ workerStartedAt, request }, testInfo) => {
		testsRunByThisWorker++;
		showWorker(testInfo, `test #${testsRunByThisWorker} in this worker · worker fixture from ${workerStartedAt}`);

		// `request` is test-scoped: a brand-new API context for this test only.
		const res = await request.get('/api/slow', { params: { ms: 300 } });
		expect(res.status()).toBe(200);
	});
}
