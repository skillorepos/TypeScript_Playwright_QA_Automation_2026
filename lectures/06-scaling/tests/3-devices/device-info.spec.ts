// TESTING: Proves what device emulation changes: the viewport and touch support.
//
// Run from the repo root: npm run test:scaling:device-info
// Setup: Each of the five desktop/mobile browser projects sets up a fresh page with its own
//   viewport and touch settings. The test receives the project's hasTouch option as a fixture.
// Runs: The test opens /device and checks that the displayed values match the configured
//   viewport and touch support, without hardcoding separate expectations for each device.
//   There is ONE test in this file, but it is reported 5 times: once per browser project
//   (Desktop Chrome/Firefox/Safari, Mobile Chrome, Mobile Safari). Same code, different device.
import { test, expect } from '@playwright/test';

test('the page sees the emulated viewport and touch support', async ({ page, hasTouch }, testInfo) => {
	await page.goto('/device');

	// The size the project gave the browser, e.g. { width: 1280, height: 720 } on desktop.
	const viewport = page.viewportSize();
	expect(viewport, `viewport of ${testInfo.project.name}`).not.toBeNull();
	console.log(
		`[${testInfo.project.name}] expecting viewport "${viewport?.width} x ${viewport?.height}", touch "${hasTouch ? 'yes' : 'no'}"`,
	);
	await expect(page.locator('#viewport')).toHaveText(`${viewport?.width} x ${viewport?.height}`);
	await expect(page.locator('#touch')).toHaveText(hasTouch ? 'yes' : 'no');
});
