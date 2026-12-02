// TESTING: Lecture 6 Playwright config: data-driven tests, hooks, devices and parallel runs.
//
// Run from the repository root (see README.md for more):
//   npm run test:scaling                                                   everything
//   npx playwright test -c lectures/06-scaling --project=api               API specs only
//   npx playwright test -c lectures/06-scaling --project="Mobile Safari"   one device
import { defineConfig, devices } from '@playwright/test';

const PORT = 3002;
// Run the same suite against another environment without touching a test:
//   BASE_URL=https://staging.example.com npx playwright test -c lectures/06-scaling
const BASE_URL = process.env.BASE_URL ?? `http://localhost:${PORT}`;

// The file path decides which projects run a spec (test discovery: testMatch / testIgnore).
//   tests/5-network/**  -> 'Google Chrome' project only.
//   *.api.spec.ts       -> 'api' only; *.regional.spec.ts -> 'Mobile Regional Emulation' only.
//   any other spec      -> all five cross-browser projects.
const API_SPECS = /\.api\.spec\.ts$/;
const REGIONAL_SPECS = /\.regional\.spec\.ts$/;
const NETWORK_SPECS = /[\\/]5-network[\\/].*\.spec\.ts$/;
// The five cross-browser projects share these exclusions.
const browserSpecs = { testIgnore: [API_SPECS, REGIONAL_SPECS, NETWORK_SPECS] };

export default defineConfig({
	testDir: './tests',

	// Timeouts & retries
	timeout: 30_000, // one test, including its hooks and fixtures
	expect: { timeout: 5_000 }, // one web-first assertion (toBeVisible, toHaveText, ...)
	retries: process.env.CI ? 2 : 0,
	forbidOnly: !!process.env.CI,

	// Parallelism: run the tests INSIDE each file in parallel too, not only the files.
	// A single group can opt out with test.describe.configure({ mode: 'default' | 'serial' }).
	fullyParallel: true,
	// How many worker processes run tests at the same time. Accepts a number (4) or a share of
	// the CPU cores ('50%'). `undefined` = half of the cores. The CLI wins: --workers=1.
	// Fixed on CI for stable timings.
	workers: process.env.CI ? 2 : undefined,

	// html: the report to open with `npx playwright show-report`; list: one line per test in the terminal.
	reporter: [['html', { outputFolder: '../../playwright-report', open: 'never', title: 'Lecture 6: Scaling Lab' }], ['list']],
	outputDir: '../../test-results',

	// Shared options for every project. A project can override any of them.
	use: {
		baseURL: BASE_URL, // page.goto('/login') -> http://localhost:3002/login
		screenshot: 'only-on-failure',
		trace: 'on-first-retry',
	},

	// Start the local app before the tests. Skipped when BASE_URL points to a real environment.
	webServer: process.env.BASE_URL
		? undefined
		: {
				command: 'node server/server.mjs',
				url: `${BASE_URL}/api/health`,
				reuseExistingServer: !process.env.CI,
				env: { PORT: String(PORT) },
			},

	// One project = one full run of the matching specs with these settings.
	// `devices['Pixel 7']` is a ready-made set of options (viewport, userAgent, isMobile,
	// hasTouch, browser engine); the `...` spread copies them into `use`.
	projects: [
		// API-only specs: `request` needs no browser, so they run once, not once per device.
		{ name: 'api', testMatch: API_SPECS, testIgnore: NETWORK_SPECS },

		// Desktop browser engines
		{ name: 'Desktop Chrome', use: { ...devices['Desktop Chrome'] }, ...browserSpecs },
		{ name: 'Desktop Firefox', use: { ...devices['Desktop Firefox'] }, ...browserSpecs },
		{ name: 'Desktop Safari', use: { ...devices['Desktop Safari'] }, ...browserSpecs },

		// Mobile emulation: viewport, deviceScaleFactor, isMobile, hasTouch and userAgent
		{ name: 'Mobile Chrome', use: { ...devices['Pixel 7'] }, ...browserSpecs },
		{ name: 'Mobile Safari', use: { ...devices['iPhone 14'] }, ...browserSpecs },

		// A Pixel 7 with sample regional settings (Bulgarian locale, Sofia time zone and
		// coordinates). Playwright gives the browser context these values instead of the
		// machine's real settings or location, so the tests pass wherever they run.
		{
			name: 'Mobile Regional Emulation',
			testMatch: REGIONAL_SPECS,
			testIgnore: NETWORK_SPECS,
			use: {
				...devices['Pixel 7'],
				locale: 'bg-BG',
				timezoneId: 'Europe/Sofia',
				geolocation: { latitude: 42.6977, longitude: 23.3219 },
				permissions: ['geolocation'],
			},
		},

		// Network examples use installed Google Chrome, not Playwright's bundled Chromium.
		{
			name: 'Google Chrome',
			testMatch: NETWORK_SPECS,
			use: { ...devices['Desktop Chrome'], channel: 'chrome' },
		},
	],
});
