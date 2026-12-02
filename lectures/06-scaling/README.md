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
step-by-step walkthrough of five flows: data-driven tests, hooks (setup and cleanup), projects and devices,
workers (what they are and what they keep in memory), and describe modes, shards and the HTML report.
Every code panel shows the real lines from this folder. Press `I` for a short theory panel.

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
npm run test:scaling                                                     # everything (153 tests)
npx playwright test -c lectures/06-scaling --project=api                 # API specs only, no browser
npx playwright test -c lectures/06-scaling --project="Desktop Safari"    # one engine
npx playwright test -c lectures/06-scaling --project="Mobile Chrome" --project="Mobile Safari"
npx playwright test -c lectures/06-scaling tests/1-data-driven           # one folder
npx playwright test -c lectures/06-scaling --list                        # list tests without running them
```

Each spec also has a script, `npm run test:scaling:<name>`, either on its own or grouped with
related examples (see `package.json`). These scripts run headed by default, so UI tests open a
visible browser. API-only specs do not launch a browser, so `--headed` has no visible effect on
them. Extra Playwright options go after `--`:

```bash
npm run test:scaling:login-roles                                         # one UI spec, headed, five browser projects
npm run test:scaling:login-roles -- --project="Desktop Chrome"           # watch only one browser project
npm run test:scaling:benchmark -- --workers=1                            # one spec, 1 worker
npm run test:scaling:responsive-menu -- --project="Mobile Chrome"
```

The header of each spec explains its `Setup` (projects, fixtures and hooks) and what it `Runs`.
These scripts load the [Lecture 6 config](playwright.config.ts), so relative URLs use the local
app's base URL by default. Playwright starts or reuses the app on port 3002 and waits for
`/api/health` before running tests. With `BASE_URL` set, it uses that URL instead of starting
the local app.

> Lecture 6 has its own config because it needs its server. The root config skips this folder
> with `testIgnore`, the same way it skips Lecture 5.

## Folder structure

```text
06-scaling/
├── scaling-flow.html               animated walkthrough, 5 flows (open in a browser)
├── playwright.config.ts            timeouts, retries, baseURL, webServer, fullyParallel, 8 projects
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
    │   └── location.regional.spec.ts        locale, time zone, geolocation, permissions
    ├── 4-parallel/
    │   ├── show-worker.ts                   helper: tags a test with its worker in the HTML report
    │   ├── benchmark.api.spec.ts            8 slow tests: --workers=1 vs --workers=4
    │   ├── worker-memory.api.spec.ts        what a worker keeps: module variables, worker fixtures
    │   ├── describe-modes.api.spec.ts       'parallel' vs 'default' vs 'serial', side by side
    │   └── serial-mode.api.spec.ts          a real serial chain: create, read, delete one user
    └── 5-network/
        ├── network.spec.ts                 slow and interrupted browser requests
        ├── har-recording.spec.ts           capture a request in a HAR file
        └── modify-response.spec.ts         intercept a request and edit its JSON response
```

### Which project runs which spec?

The config uses the **file path** for test discovery (`testMatch` / `testIgnore`):

| Path or file name | Projects | Why |
| --------- | -------- | --- |
| `tests/5-network/**/*.spec.ts` | `Google Chrome` | Network examples run only in installed desktop Google Chrome. |
| `*.api.spec.ts` | `api` | `request` needs no browser. Running it 5 times would only waste time. |
| `*.regional.spec.ts` | `Mobile Regional Emulation` | It checks emulated settings that only that project has. |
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
| Mobile Regional Emulation | Chromium | Pixel 7 + `locale`, `timezoneId`, `geolocation`, `permissions` |
| Google Chrome | Installed Google Chrome (`channel: 'chrome'`) | desktop viewport, network examples only |

- [responsive-menu.spec.ts](tests/3-devices/responsive-menu.spec.ts) uses `test.skip(isMobile)`
  to check the desktop links on desktop and the **Menu** button (with `tap()`) on phones.
- [device-info.spec.ts](tests/3-devices/device-info.spec.ts) reads the expected values from the
  project (`page.viewportSize()`, `hasTouch`), so one test passes on every device.
- [location.regional.spec.ts](tests/3-devices/location.regional.spec.ts) checks that the page displays the
  configured locale, time zone and coordinates. Sofia provides sample values; the browser reports
  the coordinates set by Playwright no matter where you run the test.

> "Desktop Safari" and "Mobile Safari" run **WebKit**, the engine behind Safari, not the real
> Safari app. Device emulation is very close to a real phone, but it is not a real phone.

### Parallel workers

#### What is a worker?

When you run `npx playwright test`, one **runner** process collects the tests and starts a few
**worker** processes. A worker is a separate Node.js process (its own process id):

```
                        ┌── worker 0 ── test, test, test ...
runner (collects tests) ┼── worker 1 ── test, test, test ...
                        └── worker 2 ── test, test, test ...
```

- A worker runs **one test at a time**. When it finishes, the runner gives it the next one.
- N workers = at most N tests running at the same time.
- Workers share **nothing in memory**. They only share what is outside them, such as the server
  and its data. That is why every test creates its own unique data.

#### How many workers?

| Where | Example | Notes |
| ----- | ------- | ----- |
| Config | `workers: 4` or `workers: '50%'` | A number, or a share of the CPU cores |
| Config, not set | `workers: undefined` | Playwright uses half of the CPU cores |
| CLI (wins over the config) | `--workers=1` or `-j 1` | `--workers=1` = no parallelism, handy for debugging |
| One project | `{ name: 'api', workers: 1, ... }` | Limits that project only; the global limit still applies |

You never create workers yourself: Playwright starts them for every run. You only choose **how
many**, or let Playwright decide. This config uses `workers: process.env.CI ? 2 : undefined`:
exactly 2 on CI, half of the cores locally (12 cores → 6 workers). The first line of every run
shows the result, for example `Running 8 tests using 6 workers`. Playwright never starts more
workers than there are tests: `--workers=20` with 8 tests prints `using 8 workers`.

```bash
npx playwright test -c lectures/06-scaling benchmark --workers=1   # 8 passed (~8.5s)
npx playwright test -c lectures/06-scaling benchmark --workers=4   # 8 passed (~2.5s)
```

[benchmark.api.spec.ts](tests/4-parallel/benchmark.api.spec.ts) has 8 tests that each wait
1 second on the server. With 1 worker they run one after another; with 4 workers, four at a time.

#### How to read the benchmark output

A real run without `--workers` (so Playwright used half of the CPU cores, here 6):

```
Running 8 tests using 6 workers                                              ← (1)

slow report 5 of 8  -> workerIndex 4 · parallelIndex 4 · pid 59527 · started 00:47:38.916   ← (2) round 1:
slow report 3 of 8  -> workerIndex 2 · parallelIndex 2 · pid 59525 · started 00:47:38.916         6 tests start
slow report 1 of 8  -> workerIndex 0 · parallelIndex 0 · pid 59530 · started 00:47:38.920         within 5 ms
slow report 2 of 8  -> workerIndex 1 · parallelIndex 1 · pid 59529 · started 00:47:38.921
slow report 4 of 8  -> workerIndex 3 · parallelIndex 3 · pid 59528 · started 00:47:38.920
slow report 6 of 8  -> workerIndex 5 · parallelIndex 5 · pid 59526 · started 00:47:38.920
  ✓  2 [api] › ... › slow report 5 of 8 (1.1s)                              ← (3) finished
  ...
slow report 7 of 8  -> workerIndex 4 · parallelIndex 4 · pid 59527 · started 00:47:39.964   ← (4) round 2:
slow report 8 of 8  -> workerIndex 3 · parallelIndex 3 · pid 59528 · started 00:47:39.976         ~1 s later
  ✓  7 [api] › ... › slow report 7 of 8 (1.0s)
  ✓  8 [api] › ... › slow report 8 of 8 (1.0s)

  8 passed (2.8s)                                                            ← (5)
```

1. **6 workers = 6 separate processes.** You see 6 different `pid` values. Each one can run one
   test at a time, so at most 6 tests run together.
2. **Round 1.** The runner hands one test to each worker, and all 6 start in the same few
   milliseconds. Reports 7 and 8 have to **wait**: there is no free worker for them.
   The order (5, 3, 1, 2, …) is random: it only shows which process printed first.
3. **Two kinds of lines.** `slow report … ->` comes from `showWorker()` and is printed when a test
   **starts**. `✓ N [api] › …` comes from the `list` reporter and is printed when a test
   **finishes**. `N` is just the reporter's counter, not the report number. A test takes `1.1s`:
   the server waits 1 s, plus a little time for the HTTP call.
4. **Round 2.** About 1 s later, the first workers to finish take the remaining tests: worker 4
   (pid 59527) ran report 5 **and then** report 7. Same pid = same process, so it reuses its
   memory and worker fixtures. `workerIndex` equals `parallelIndex` because no test failed and
   no worker had to be replaced.
5. **Total time.** 8 tests on 6 workers = 2 rounds of ~1 s, plus ~0.8 s to start the workers.
   Without parallelism it would be ~8 s.

**Note:** in round 2 only 2 of the 6 workers have work; the other 4 are idle. So `--workers=4`
(8 ÷ 4 = 2 rounds) is just as fast here, and only `--workers=8` gets it down to one round.
More workers only help while there are tests waiting for a free worker.

#### What does a worker keep in memory?

| Lives for... | What | Example |
| ------------ | ---- | ------- |
| The whole worker (shared by its tests) | Module-level variables of the spec file | `let testsRunByThisWorker = 0` |
| | Worker-scoped fixtures, `beforeAll` / `afterAll` | the built-in `browser`, `{ scope: 'worker' }` |
| One test only (new every time) | Test-scoped fixtures | `page`, `context`, `request` |
| | `beforeEach` / `afterEach` | |

[worker-memory.api.spec.ts](tests/4-parallel/worker-memory.api.spec.ts) proves it. Every
worker counts its own tests and sets up its worker fixture **once**:

```bash
npx playwright test -c lectures/06-scaling worker-memory --workers=2
```

```
[worker 0] worker fixture: set up ONCE (pid 53447)
[worker 1] worker fixture: set up ONCE (pid 53448)
memory check 1  -> workerIndex 0 · parallelIndex 0 · pid 53447 · ... · test #1 in this worker
memory check 2  -> workerIndex 1 · parallelIndex 1 · pid 53448 · ... · test #1 in this worker
memory check 3  -> workerIndex 0 · parallelIndex 0 · pid 53447 · ... · test #2 in this worker
...
```

This is also why `beforeAll` runs once **per worker**, not once per run (see Part 2).

#### `workerIndex` vs `parallelIndex`, and what happens after a failure

- `testInfo.workerIndex`: a unique number for every worker **process** started in this run.
- `testInfo.parallelIndex`: the worker's **slot**, always `0` to `workers - 1`. Use it when each
  worker needs its own resource, such as `user-${parallelIndex}@example.com`.

When a test fails, Playwright **throws the worker away** and starts a fresh one in the same slot.
A failed test can leave a broken browser or half-done state behind, so the next test should not
inherit it. Real output with `--workers=1`, after `memory check 2` failed:

```
memory check 2  -> workerIndex 0 · parallelIndex 0 · pid 55001 · test #2 in this worker   ✘
[worker 0] worker fixture: torn down, the worker is stopping
[worker 1] worker fixture: set up ONCE (pid 55004)
memory check 3  -> workerIndex 1 · parallelIndex 0 · pid 55004 · test #1 in this worker
```

New `workerIndex`, same `parallelIndex`, new process, empty memory, and the worker fixture (and
`beforeAll`) runs again. The runner also starts a new worker when the next tests need different
worker fixtures, for example another project.

#### `fullyParallel` and the three `describe` modes

By default, Playwright runs **files** in parallel, but the tests **inside one file** run in
order, in one worker. `fullyParallel: true` (this config) lets every test go to any free worker.
`test.describe.configure({ mode })` changes it for one group:

| `mode` | Where the tests run | After a failed test | On retry |
| ------ | ------------------- | ------------------- | -------- |
| `'parallel'` | Any free worker, at the same time | The others still run | Only the failed test |
| `'default'` | One worker, in the order of the file | The others still run | Only the failed test |
| `'serial'` | One worker, in the order of the file | The rest of the group is **skipped** | The **whole** group again |

- With `fullyParallel: false`, use `'parallel'` to switch parallelism **on** for one group.
- With `fullyParallel: true`, use `'default'` or `'serial'` to switch it **off** for one group.

[describe-modes.api.spec.ts](tests/4-parallel/describe-modes.api.spec.ts) has the three modes
side by side. Compare the start times: the `parallel` tests start together, while `default` and
`serial` start ~500 ms apart in one worker.

```bash
npx playwright test -c lectures/06-scaling describe-modes --workers=3
```

Use `'serial'` only when tests really depend on each other, as in
[serial-mode.api.spec.ts](tests/4-parallel/serial-mode.api.spec.ts) (create, read, delete one
user). Prefer independent tests whenever you can.

#### See the workers in the HTML report

```bash
npx playwright test -c lectures/06-scaling tests/4-parallel --workers=4
npx playwright show-report
```

Open any test and check:

- **Annotations → `worker`**: added by [show-worker.ts](tests/4-parallel/show-worker.ts):
  `workerIndex · parallelIndex · pid · started HH:MM:SS.mmm`. Tests with the same start second
  ran at the same time.
- **Executed in Worker #N** (bottom of the page): built into Playwright. It lists every test that
  worker ran, in order. For `mode 'default' › default 2` you will see `default 1`, `default 2`
  and `default 3` together in one worker.
- **Attachments → stdout**: the same line from `console.log`.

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

## Additional examples: Browser network testing

These examples run only in installed desktop Google Chrome, not bundled Chromium or mobile
emulation. If Chrome is missing, install it with `npx playwright install chrome`.

```bash
npm run test:scaling:network
npm run test:scaling:network -- --project="Google Chrome" --grep "HAR recording" --debug
```

Each `describe` has a command in the source to open just that group in Playwright Inspector.

- **Slow network:** [network.spec.ts](tests/5-network/network.spec.ts) holds the profile API
  response until the test observes the loading state. It simulates latency without a fixed sleep.
- **HAR recording:** [har-recording.spec.ts](tests/5-network/har-recording.spec.ts) records only the
  demo health request. Open the `health.har` attachment in the HTML report (`npx playwright show-report`)
  or find the file under `test-results/`.
- **Intercept and modify traffic:** [modify-response.spec.ts](tests/5-network/modify-response.spec.ts)
  uses `page.route()` to intercept the health request, fetch the real response, and add a JSON field.
- **Network error:** [network.spec.ts](tests/5-network/network.spec.ts) aborts one profile request,
  observes `requestfailed`, and verifies that reloading the page can recover.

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
| How device emulation works | `device-info.spec.ts`, `location.regional.spec.ts` |
| Parallel execution and isolation | `fullyParallel` / `workers` in the config, `benchmark.api.spec.ts`, `worker-memory.api.spec.ts` |
| Serial mode | `describe-modes.api.spec.ts`, `serial-mode.api.spec.ts` |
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
   Finally, make `memory check 2` in `worker-memory.api.spec.ts` fail on purpose and run it
   with `--workers=1`. Which numbers change in the `worker` annotation, and which stay the same?
4. **Stretch.** Add a `Tablet` project with `devices['iPad (gen 7)']`. Which layout does the
   responsive menu show, and why? Run `--shard=1/2` and `--shard=2/2` with `--list` and compare.
