// TESTING: One responsive navigation, checked on desktop AND mobile projects.
//
// The same file runs in every browser project. `isMobile` comes from the project's device
// (devices['Pixel 7'] sets isMobile: true), so each test skips where it does not apply.
import { test, expect } from '@playwright/test';

test.describe('Responsive navigation', () => {
	test.beforeEach(async ({ page }) => {
		await page.goto('/');
	});

	test('desktop shows the navigation links', async ({ page, isMobile }) => {
		// isMobile is true in the Pixel 7 / iPhone 14 projects. skip(true) stops this test there.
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

		// tap() needs hasTouch: true, which every mobile device descriptor sets.
		await menu.tap();
		await expect(menu).toHaveAttribute('aria-expanded', 'true');
		await expect(register).toBeVisible();
	});
});
