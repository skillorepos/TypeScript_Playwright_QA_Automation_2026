<!-- TESTING: Lecture overview, setup instructions, and slide-to-code map for scaling a Playwright suite. -->

# Lecture 6: Data-Driven Testing, Configuration & Parallel Execution

**Scaling, configuring and accelerating your Playwright test suite.** This lecture fixes three
problems that appear when a suite grows:

| Problem | Fix in this lecture | Where to look |
| ------- | ------------------- | ------------- |
| 1. Duplicated test logic | Data-driven (parameterized) tests | `tests/1-data-driven/` |
| 2. Scattered settings and manual setup | `playwright.config.ts` + hooks | `playwright.config.ts`, `tests/2-hooks/` |
| 3. Slow sequential runs and blind spots | Browser/device projects, workers, sharding | `tests/3-devices/`, `tests/4-parallel/` |

**See it run:** open [scaling-flow.html](scaling-flow.html) in a browser (no server needed). It is an animated,
step-by-step walkthrough of four flows: data-driven tests, hooks (setup and cleanup), projects and devices,
and workers and shards. Every code panel shows the real lines from this folder. Press `I` for a short theory panel.

## The app: Scaling Lab

A tiny local app with no dependencies (Node's built-in `http` module). Playwright starts it
automatically, but you can also start it by hand from the repository root:

```bash
npm run start:scaling     # same as: node lectures/06-scaling/server/server.mjs
```

Open <http://localhost:3002>. Pages: `/login`, `/register`, `/device` and `/users/:id`.

| Account | Password | Role | Banner after sign-in |
| ------- | -------- | ---- | -------------------- |
| `admin` | `admin123` | admin | Admin Dashboard |
| `editor` | `editor123` | editor | Content Studio |
| `viewer` | `viewer123` | viewer | Welcome, Viewer |
| `alice` | `alice123` | admin | Admin Dashboard |
| `bob` | `bob123` | member | Welcome, Member |

API:

| Method & path | Success | Errors |
| ------------- | ------- | ------ |
| `GET /api/health` | `200 { status }` | |
| `POST /api/login` | `200 { username, role }` | `400`, `401` |
| `POST /api/register` | `201 { email }` | `400 { error }` (the same messages the page shows) |
| `GET /api/permissions/:username` | `200 { username, role, permissions }` | `404` |
| `POST /api/users` | `201 User` + `Location` | `400` |
| `GET /api/users/:id` | `200 User` | `404` |
| `DELETE /api/users/:id` | `204` | `404` |
| `GET /api/slow?ms=1000` | `200 { waitedMs }` after the delay | |

Data lives in memory, so restarting the server resets it.

## Run the tests

From the repository root:

```bash
npm run test:scaling                                                     # everything (~130 tests)
npx playwright test -c lectures/06-scaling --project=api                 # API specs only, no browser
npx playwright test -c lectures/06-scaling --project="Desktop Safari"    # one engine
npx playwright test -c lectures/06-scaling --project="Mobile Chrome" --project="Mobile Safari"
npx playwright test -c lectures/06-scaling tests/1-data-driven           # one folder
npx playwright test -c lectures/06-scaling --list                        # list tests without running them
```

> Lecture 6 has its own config because it needs its server. The root config skips this folder
> with `testIgnore`, the same way it skips Lecture 5.

## Folder structure

```text
06-scaling/
├── scaling-flow.html               animated walkthrough of the four topics (open in a browser)
├── playwright.config.ts            timeouts, retries, baseURL, webServer, fullyParallel, 7 projects
├── server/
│   ├── server.mjs                  the local app + API (~200 lines, no dependencies)
│   └── public/                     index, login, register, profile, device pages + header.js
├── test-data/
│   ├── logins.ts                   typed login cases (valid + invalid)
│   ├── emails.ts                   invalid/valid emails, shared by the UI and API specs
│   └── users.json                  external JSON dataset for the permissions API
└── tests/
    ├── 1-data-driven/
    │   ├── login-roles.spec.ts              for...of over typed arrays
    │   ├── registration-validation.spec.ts  negative + edge cases in a describe
    │   ├── registration.api.spec.ts         the same dataset against the API
    │   └── permissions.api.spec.ts          tests generated from users.json
    ├── 2-hooks/
    │   ├── hook-order.api.spec.ts           prints the hook order, per worker
    │   └── user-profile.spec.ts             beforeEach seeds via API, afterEach deletes
    ├── 3-devices/
    │   ├── responsive-menu.spec.ts          desktop vs mobile layout, isMobile + tap()
    │   ├── device-info.spec.ts              viewport + touch come from the project
    │   └── location.sofia.spec.ts           locale, time zone, geolocation, permissions
    └── 4-parallel/
        ├── benchmark.api.spec.ts            8 slow tests: --workers=1 vs --workers=4
        └── serial-mode.api.spec.ts          describe.configure({ mode: 'serial' })
```

### Which project runs which spec?

The config uses the **file name** for test discovery (`testMatch` / `testIgnore`):

| File name | Projects | Why |
| --------- | -------- | --- |
| `*.api.spec.ts` | `api` | `request` needs no browser. Running it 5 times would only waste time. |
| `*.sofia.spec.ts` | `Sofia Mobile User` | It checks settings only that project has. |
| any other `*.spec.ts` | Desktop Chrome, Firefox, Safari, Mobile Chrome, Mobile Safari | UI must work everywhere. |

## Part 1: Data-driven testing

Write the test logic once and generate one test per data row:

```ts
for (const tc of loginCases) {
	test(`login succeeds for role: ${tc.role}`, async ({ page }) => {
		// same steps, different data
	});
}
```

- **Typed arrays** ([login-roles.spec.ts](tests/1-data-driven/login-roles.spec.ts)): an
  `interface` describes a row, so a typo in the data is a compile error.
- **Negative and edge cases**
  ([registration-validation.spec.ts](tests/1-data-driven/registration-validation.spec.ts)): every
  validation rule gets its own line in the report.
- **One dataset, two layers**: [emails.ts](test-data/emails.ts) feeds both the UI spec and
  [registration.api.spec.ts](tests/1-data-driven/registration.api.spec.ts).
- **External JSON** ([permissions.api.spec.ts](tests/1-data-driven/permissions.api.spec.ts)):
  `import users from '../../test-data/users.json' with { type: 'json' }`.

> **Put the dynamic value in the title.** Test names must be unique within a `describe`, and the
> title tells you *which row* failed. Use `input || '(empty)'` for empty strings.

## Part 2: Hooks

| Hook | When it runs | Example in this lecture |
| ---- | ------------ | ----------------------- |
| `test.beforeAll` | once per **worker**, before the tests | log line in `hook-order.api.spec.ts` |
| `test.beforeEach` | before every test | open `/register`, seed a user through the API |
| `test.afterEach` | after every test, **even if it failed** | delete the seeded user |
| `test.afterAll` | once per **worker**, after the tests | log line in `hook-order.api.spec.ts` |

See it for yourself:

```bash
npx playwright test -c lectures/06-scaling hook-order --workers=1   # 1 x beforeAll, 1 x afterAll
npx playwright test -c lectures/06-scaling hook-order --workers=3   # 3 x beforeAll, one per worker
```

```text
[worker 0] beforeAll                      [worker 2] beforeAll
[worker 0]   beforeEach -> test 1         [worker 1] beforeAll
[worker 0]     test 1                     [worker 0] beforeAll
[worker 0]   afterEach  -> test 1         [worker 2]   beforeEach -> test 3
[worker 0]   beforeEach -> test 2         ...
...                                       [worker 0] afterAll
[worker 0] afterAll                       [worker 2] afterAll
```

**`beforeAll` cannot use `page` or `request`.** They are created fresh for every test, while
`beforeAll` runs once per worker. Do per-test setup (open a page, create data through the API)
in `beforeEach`, as `user-profile.spec.ts` does.

## Part 3: Configuration, devices and parallel execution

### `playwright.config.ts`

[playwright.config.ts](playwright.config.ts) has every setting from the slides, with comments:
`testDir`, `timeout`, `expect.timeout`, `retries`, `fullyParallel`, `workers`, `reporter`,
`use.baseURL`, `screenshot`, `trace`, `webServer` and `projects`.

`baseURL` reads `process.env.BASE_URL`, so the same tests can run against another environment.
When `BASE_URL` is set, `webServer` is skipped because the app is already running somewhere else:

```bash
npm run start:scaling                                                              # terminal 1
BASE_URL=http://localhost:3002 npx playwright test -c lectures/06-scaling --project=api   # terminal 2
```

### Cross-browser and device projects

| Project | Engine | What the device adds |
| ------- | ------ | -------------------- |
| Desktop Chrome / Firefox / Safari | Chromium / Firefox / WebKit | desktop viewport |
| Mobile Chrome (`Pixel 7`) | Chromium | phone viewport, `isMobile`, `hasTouch`, mobile user agent |
| Mobile Safari (`iPhone 14`) | WebKit | the same, for iOS |
| Sofia Mobile User | Chromium | Pixel 7 + `locale`, `timezoneId`, `geolocation`, `permissions` |

- [responsive-menu.spec.ts](tests/3-devices/responsive-menu.spec.ts) uses `test.skip(isMobile)`
  to check the desktop links on desktop and the **Menu** button (with `tap()`) on phones.
- [device-info.spec.ts](tests/3-devices/device-info.spec.ts) reads the expected values from the
  project (`page.viewportSize()`, `hasTouch`), so one test passes on every device.
- [location.sofia.spec.ts](tests/3-devices/location.sofia.spec.ts) contains nothing about
  Sofia: the project emulates it and the test only checks the result.

> "Desktop Safari" and "Mobile Safari" run **WebKit**, the engine behind Safari, not the real
> Safari app. Device emulation is very close to a real phone, but it is not a real phone.

### Parallel workers

`fullyParallel: true` lets tests **inside one file** run at the same time, not only different
files. Each test still gets a fresh `BrowserContext` (its own cookies and storage), so tests
cannot see each other's state.

```bash
npx playwright test -c lectures/06-scaling benchmark --workers=1   # 8 passed (~8.5s)
npx playwright test -c lectures/06-scaling benchmark --workers=4   # 8 passed (~2.5s)
```

[benchmark.api.spec.ts](tests/4-parallel/benchmark.api.spec.ts) has 8 tests that each wait
1 second on the server.

When tests really depend on each other, use
[serial mode](tests/4-parallel/serial-mode.api.spec.ts):
`test.describe.configure({ mode: 'serial' })`. The group then runs in order in one worker, and
after a failure the remaining tests are skipped. Prefer independent tests whenever you can.

### Sharding

Sharding splits the suite between machines. Every shard runs a different part of the tests:

```bash
npx playwright test -c lectures/06-scaling --shard=1/4
npx playwright test -c lectures/06-scaling --shard=2/4
npx playwright test -c lectures/06-scaling --shard=3/4
npx playwright test -c lectures/06-scaling --shard=4/4
```

On CI each command runs in its own job. To get **one** HTML report, every shard uses the `blob`
reporter and a final job merges them:

```yaml
# .github/workflows/playwright.yml (example only, not enabled in this repository)
jobs:
  test:
    strategy:
      fail-fast: false
      matrix:
        shard: [1/4, 2/4, 3/4, 4/4]
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: 22 }
      - run: npm ci
      - run: npx playwright install --with-deps
      - run: npx playwright test -c lectures/06-scaling --shard=${{ matrix.shard }} --reporter=blob
      - uses: actions/upload-artifact@v4
        with:
          name: blob-report-${{ strategy.job-index }}
          path: blob-report
  # A "merge" job downloads every blob-report-* artifact, then runs:
  #   npx playwright merge-reports --reporter=html ./all-blob-reports
```

## Slides to code

| Slide | Where to look |
| ----- | ------------- |
| Write the test logic once, run it across many datasets | `login-roles.spec.ts`, `test-data/logins.ts` |
| Parameterizing negative and edge cases | `registration-validation.spec.ts`, `test-data/emails.ts` |
| Loading external test data (JSON) | `permissions.api.spec.ts`, `test-data/users.json` |
| Test lifecycle hooks and execution flow | `hook-order.api.spec.ts` |
| Hooks in practice: API setup and teardown | `user-profile.spec.ts` |
| `playwright.config.ts` blueprint | `playwright.config.ts` |
| Cross-browser and device testing | `projects` in the config, `responsive-menu.spec.ts` |
| How device emulation works | `device-info.spec.ts`, `location.sofia.spec.ts` |
| Parallel execution and isolation | `fullyParallel` / `workers` in the config, `benchmark.api.spec.ts` |
| Serial mode | `serial-mode.api.spec.ts` |
| Sharding | the "Sharding" section above |

Differences from the slides, on purpose:

- **API-only specs run in one `api` project**, not in every browser. A `request` test gives the
  same result in Chrome and Safari, so running it 5 times only costs time.
- **Unique data uses `randomUUID()`, not `Date.now()`.** Two parallel workers can start in the
  same millisecond.
- **`afterEach` also accepts `404`**, so a test may delete its own user without breaking cleanup.

## Hands-on exercise

1. **Parameterized validation (10 min).** Add two invalid emails to
   [test-data/emails.ts](test-data/emails.ts), for example `user@@example.com` and
   `user@example`. Run `registration-validation.spec.ts` and `registration.api.spec.ts`: both
   specs get the new tests without any change. Then add a JSON row for `admin` to
   [users.json](test-data/users.json).
2. **Hooks for API setup and cleanup (10 min).** Add a test to `user-profile.spec.ts` that
   checks the **User ID** on the page matches the seeded `userId`. Make the test fail on
   purpose and check that `afterEach` still deletes the user (add a `console.log`).
3. **Multi-browser config and parallel benchmark (10 min).** Run the benchmark with
   `--workers=1`, `--workers=2` and `--workers=4`, and write down the times. Then set
   `fullyParallel: false` in the config and run `--workers=4` again. Why is it slow again?
4. **Stretch.** Add a `Tablet` project with `devices['iPad (gen 7)']`. Which layout does the
   responsive menu show, and why? Run `--shard=1/2` and `--shard=2/2` with `--list` and compare.
