// TESTING: How the device page displays settings emulated by Playwright.
//
// Run from the repo root: npm run test:scaling:location-sofia
// Setup: The 'Mobile Regional Emulation' project selects *.sofia.spec.ts by filename, not by
//   your location. Its Pixel 7 browser context uses bg-BG, Europe/Sofia and fixed sample coordinates.
// Runs: The test opens /device and checks the locale and time zone. "Show my location" should
//   display the coordinates supplied by Playwright, not your actual location.
import { test, expect } from '@playwright/test';

test('the device page displays the emulated locale, time zone and coordinates', async ({ page }) => {
	await page.goto('/device');

	await expect(page.locator('#language')).toHaveText('bg-BG');
	await expect(page.locator('#timezone')).toHaveText('Europe/Sofia');

	// Works without a browser prompt because the project grants permissions: ['geolocation'].
	await page.getByRole('button', { name: 'Show my location' }).tap();
	await expect(page.locator('#location')).toHaveText('42.6977, 23.3219');
});
