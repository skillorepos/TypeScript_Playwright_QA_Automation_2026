// TESTING: Helper that makes parallel runs visible, in the terminal AND in the HTML report.
//
// Call it at the start of a test: showWorker(testInfo).
// The HTML report then shows a "worker" annotation under the test title, for example:
//   worker: workerIndex 2 · parallelIndex 2 · pid 48213 · started 14:05:31.208
// Tests with the same pid ran in the same worker process. Tests whose start times are
// (almost) equal ran at the same time.
import type { TestInfo } from '@playwright/test';

export function showWorker(testInfo: TestInfo, note?: string) {
	const now = new Date();
	const startedAt = `${now.toTimeString().slice(0, 8)}.${String(now.getMilliseconds()).padStart(3, '0')}`;
	const parts = [
		// Unique per worker PROCESS. A worker that replaces a crashed/failed one gets a NEW number.
		`workerIndex ${testInfo.workerIndex}`,
		// The worker's "slot": 0 to workers-1. A replacement worker keeps the same slot.
		`parallelIndex ${testInfo.parallelIndex}`,
		// The operating-system process id: proof that every worker is a separate process.
		`pid ${process.pid}`,
		`started ${startedAt}`,
	];
	if (note) parts.push(note);
	const text = parts.join(' · ');

	testInfo.annotations.push({ type: 'worker', description: text });
	console.log(`${testInfo.title.padEnd(26)} -> ${text}`);
}
