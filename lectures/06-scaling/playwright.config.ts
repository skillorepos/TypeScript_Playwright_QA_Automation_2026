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

// The file name decides which projects run a spec (test discovery: testMatch / testIgnore).
//   *.api.spec.ts     -> 'api' project only. No browser is launched for them.
//   *.sofia.spec.ts   -> 'Sofia Mobile User' project only.
//   any other spec    -> every desktop and mobile browser project.
const API_SPECS = /\.api\.spec\.ts$/;
const SOFIA_SPECS = /\.sofia\.spec\.ts$/;
// Shared by the 5 browser projects below: "run every spec EXCEPT the api and sofia ones".
// `...browserSpecs` copies this setting into each project, so it is written only once.
const browserSpecs = { testIgnore: [API_SPECS, SOFIA_SPECS] };

export default defineConfig({
	testDir: './tests',

	// Timeouts & retries
	timeout: 30_000, // one test, including its hooks and fixtures
	expect: { timeout: 5_000 }, // one web-first assertion (toBeVisible, toHaveText, ...)
	retries: process.env.CI ? 2 : 0,
	forbidOnly: !!process.env.CI,

	// Parallelism: run the tests INSIDE each file in parallel too, not only the files.
	fullyParallel: true,
	// Fixed on CI for stable timings. Locally `undefined` means half of the CPU cores.
	workers: process.env.CI ? 2 : undefined,

	reporter: [['html', { outputFolder: '../../playwright-report', open: 'never' }], ['list']],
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
		{ name: 'api', testMatch: API_SPECS },

		// Desktop browser engines
		{ name: 'Desktop Chrome', use: { ...devices['Desktop Chrome'] }, ...browserSpecs },
		{ name: 'Desktop Firefox', use: { ...devices['Desktop Firefox'] }, ...browserSpecs },
		{ name: 'Desktop Safari', use: { ...devices['Desktop Safari'] }, ...browserSpecs },

		// Mobile emulation: viewport, deviceScaleFactor, isMobile, hasTouch and userAgent
		{ name: 'Mobile Chrome', use: { ...devices['Pixel 7'] }, ...browserSpecs },
		{ name: 'Mobile Safari', use: { ...devices['iPhone 14'] }, ...browserSpecs },

		// A device plus a custom locale, time zone, location and permission.
		{
			name: 'Sofia Mobile User',
			testMatch: SOFIA_SPECS,
			use: {
				...devices['Pixel 7'],
				locale: 'bg-BG',
				timezoneId: 'Europe/Sofia',
				geolocation: { latitude: 42.6977, longitude: 23.3219 },
				permissions: ['geolocation'],
			},
		},
	],
});
