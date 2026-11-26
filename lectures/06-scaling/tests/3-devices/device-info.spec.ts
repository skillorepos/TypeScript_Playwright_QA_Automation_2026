// TESTING: Proves what device emulation changes: the viewport and touch support.
//
// The expected values are not hardcoded. They come from the current project's settings,
// so the same test passes on a desktop browser, a Pixel 7 and an iPhone 14.
import { test, expect } from '@playwright/test';

test('the page sees the emulated viewport and touch support', async ({ page, hasTouch }, testInfo) => {
	await page.goto('/device');

	// The size the project gave the browser, e.g. { width: 1280, height: 720 } on desktop.
	const viewport = page.viewportSize();
	expect(viewport, `viewport of ${testInfo.project.name}`).not.toBeNull();
	await expect(page.locator('#viewport')).toHaveText(`${viewport?.width} x ${viewport?.height}`);
	await expect(page.locator('#touch')).toHaveText(hasTouch ? 'yes' : 'no');
});
