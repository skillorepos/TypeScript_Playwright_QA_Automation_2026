// TESTING: One responsive navigation, checked on desktop AND mobile projects.
//
// Run from the repo root: npm run test:scaling:responsive-menu
// Setup: Each of the five desktop/mobile browser projects supplies a fresh page and its isMobile
//   setting. beforeEach opens the home page, even for the case that skips inside the test body.
// Runs: On desktop the spec checks that links are already visible. On mobile it taps Menu to
//   reveal the links. Each project reports the other layout's test as skipped.
import { test, expect } from '@playwright/test';

test.describe('Responsive navigation', () => {
	test.beforeEach(async ({ page }) => {
		await page.goto('/');
	});

	test('desktop shows the navigation links', async ({ page, isMobile }) => {
		// isMobile comes from the project (true for Pixel 7 / iPhone 14). The test has already
		// started here: the page exists and beforeEach has run. When the condition is true,
		// test.skip throws a special "skip" signal that stops the body at this line, and
		// Playwright reports the test as SKIPPED (not failed) with the reason as an annotation.
		// When the condition is false, the call does nothing and the test continues.
		test.skip(isMobile, 'Desktop layout only');

		const nav = page.getByRole('navigation', { name: 'Main' });
		await expect(nav.getByRole('link', { name: 'Register' })).toBeVisible();
		await expect(page.getByRole('button', { name: 'Menu' })).toBeHidden();
	});

	test('mobile hides the links behind a Menu button', async ({ page, isMobile }) => {
		test.skip(!isMobile, 'Mobile layout only');

		const menu = page.getByRole('button', { name: 'Menu' });
		const register = page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Register' });
		await expect(register).toBeHidden();

		// tap() simulates a touchscreen tap (rather than a mouse click). It needs hasTouch: true,
		// which the mobile device projects set, so this also exercises the touch interaction.
		await menu.tap();
		await expect(menu).toHaveAttribute('aria-expanded', 'true');
		await expect(register).toBeVisible();
	});
});
