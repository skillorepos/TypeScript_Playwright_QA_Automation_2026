// TESTING: Makes the hook execution order visible, including "beforeAll runs once PER WORKER".
//
// Run it and read the console output:
//   npx playwright test -c lectures/06-scaling hook-order --workers=1   one beforeAll, one afterAll
//   npx playwright test -c lectures/06-scaling hook-order --workers=3   one pair PER worker
import { test, expect } from '@playwright/test';

// Every worker process loads this file on its own, so each worker has its own `events` array.
// That is also why module-level variables can't be used to share state between workers.
const events: string[] = [];

function log(workerIndex: number, event: string): void {
	events.push(event);
	console.log(`[worker ${workerIndex}] ${event}`);
}

test.describe('Hook execution order', () => {
	// Only worker-scoped fixtures (browser, playwright) are allowed in beforeAll/afterAll.
	// Test-scoped ones like `page` or `request` are not, so this hook uses only `testInfo`.
	test.beforeAll(async ({}, testInfo) => {
		log(testInfo.workerIndex, 'beforeAll');
	});

	test.beforeEach(async ({}, testInfo) => {
		log(testInfo.workerIndex, `  beforeEach -> ${testInfo.title}`);
	});

	test.afterEach(async ({}, testInfo) => {
		// afterEach runs even when the test failed; testInfo.status tells you how it ended.
		log(testInfo.workerIndex, `  afterEach  -> ${testInfo.title} (${testInfo.status})`);
	});

	test.afterAll(async ({}, testInfo) => {
		log(testInfo.workerIndex, 'afterAll');
	});

	for (const name of ['test 1', 'test 2', 'test 3']) {
		test(name, async ({}, testInfo) => {
			log(testInfo.workerIndex, `    ${name}`);

			// In THIS worker, beforeAll ran first and beforeEach ran right before this test.
			// events.at(-1) is the line logged just above, so at(-2) is the one before it.
			expect(events[0]).toBe('beforeAll');
			expect(events.at(-2)).toBe(`  beforeEach -> ${name}`);
		});
	}
});
