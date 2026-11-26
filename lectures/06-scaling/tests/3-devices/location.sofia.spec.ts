// TESTING: Locale, time zone and geolocation set by the 'Sofia Mobile User' project.
//
// `.sofia.spec.ts` -> runs only in that project (see playwright.config.ts). Nothing about
// Sofia is written in this test: the project emulates it, the test only checks the result.
import { test, expect } from '@playwright/test';

test('a Sofia mobile user sees a Bulgarian locale, time zone and location', async ({ page }) => {
	await page.goto('/device');

	await expect(page.locator('#language')).toHaveText('bg-BG');
	await expect(page.locator('#timezone')).toHaveText('Europe/Sofia');

	// Works without a browser prompt because the project grants permissions: ['geolocation'].
	await page.getByRole('button', { name: 'Show my location' }).tap();
	await expect(page.locator('#location')).toHaveText('42.6977, 23.3219');
});
