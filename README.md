# TypeScript_Playwright_QA_Automation_2026

## Install

Install Node.js with npm, then run these commands from the repository root:

```bash
npm install
npx playwright install
```

Tests run in Google Chrome and Firefox. Playwright uses the Chrome already installed on
your computer; if it is missing, install it with `npx playwright install chrome`.

## Run tests

```bash
npx playwright test
```

Tests run headlessly by default. To see the browser, run:

```bash
npx playwright test --headed
```

Every test runs in two browsers, Google Chrome and Firefox, configured as projects in
[playwright.config.ts](playwright.config.ts). To run only one browser:

```bash
npx playwright test --project=chrome
npx playwright test --project=firefox
```

The same commands are available as `npm run test:chrome` and `npm run test:firefox`.

## Lecture 2: Advanced interactions

Open [the examples index](lectures/02-playwright/pages/index.html) directly in a
browser. Each topic has a separate HTML page:

- Native single and multiple dropdowns
- Checkboxes, radio groups, and registration validation
- Tables, row editing, and advanced selectors
- Single and multiple file selection, replacement, and clearing
- Dynamic loading and delayed enabled controls
- A local iframe with an interactive form
- Native alerts, confirmations, and prompts
- Choosing role, CSS, and XPath locators for different situations

The [locator demo](lectures/02-playwright/pages/locators.html) is a small bilingual
shop. Its [commented tests](lectures/02-playwright/tests/locators.spec.ts) show
that no single strategy wins everywhere; each fits a particular situation:

| Situation | Good fit |
|---|---|
| Meaningful, hand-written ID | CSS (`#offers`) |
| Translated UI, where every text changes | CSS on `data-*` attributes or `data-testid` |
| Generated class names (CSS-in-JS) and no ID | `getByRole` with the visible text |
| Data or structural query without a role | CSS combinators and attributes |
| Only the text identifies an element and you need its relatives | XPath `ancestor::`, or Playwright `filter()` |
| Element is in the DOM but hidden until needed | Any strategy, plus an explicit visibility assertion |

CSS and XPath selectors also work outside Playwright (DevTools, Selenium, other
tools), while `getByRole` and `getByLabel` are Playwright-specific. The other
Lecture 2 specs list CSS and XPath alternatives next to their role and label locators.

The examples work offline without a server or sign-in. State resets on reload;
selected files are not uploaded. Use demo data only.

Run only the lecture 2 tests:

```bash
npx playwright test lectures/02-playwright
```

To run only one spec file in headed mode, pass its path:

```bash
npx playwright test lectures/02-playwright/tests/dropdowns.spec.ts --headed
```

## Lecture 3: Page Object Model

Read the [Lecture 3 notes](lectures/03-pom/README.md) for the Page Object Model,
refactoring guidance, best practices, exercises, and fictional account credentials.
The [sign-in page](lectures/03-pom/pages/login.html) and account page form a simple
customer-facing application; teaching material stays in the notes.
The [tests](lectures/03-pom/tests/login.spec.ts) demonstrate typed page objects,
page transitions, and assertions in test files. Run them with:

```bash
npx playwright test lectures/03-pom
```

### Lecture 3 homework

Use the [homework pages](lectures/03-pom/homework/pages/) to create `LoginPage`,
`OrdersPage`, and `AccountPage` in `lectures/03-pom/homework/page-objects/`.
Implement the 7 scenarios in
[homework.spec.ts](lectures/03-pom/homework/tests/homework.spec.ts), replacing
each `test.fixme` with a working test. Demo credentials are shown on the login page.
Run the homework with:

```bash
npx playwright test lectures/03-pom/homework
```

## Lecture 4 workshop: POM vs Functional Helpers vs Fixtures vs Factory Functions

The [workshop notes](lectures/04-workshop/README.md) compare four ways to organize
tests: the Page Object Model, functional helpers, fixtures (`test.extend`), and
factory functions. Each pattern implements the same 5 scenarios for the small
[TaskBoard app](lectures/04-workshop/pages/login.html), in its own folder under
[patterns/](lectures/04-workshop/patterns/). The final `5-combined` demo uses all
patterns together. [PATTERNS.md](lectures/04-workshop/PATTERNS.md) explains how each
pattern works, with pros and cons. Run them with:

```bash
npx playwright test lectures/04-workshop
```

## Lecture 5: Automation API testing with Playwright

[Lecture 5](lectures/05-api-testing/README.md) tests a small local REST API with Playwright's
`request` fixture. The [server](lectures/05-api-testing/server/server.mjs) has no dependencies,
and Playwright starts it automatically through `webServer`. `api-tests/` holds API-only tests
(CRUD, validation, 401/403). `ui-tests/` signs in through the API once, saves the session with
`storageState`, seeds data through the API, checks it in the UI and cleans up in a fixture.
The lecture has its own config, so run it with:

```bash
npm run test:api     # runs the tests; starts the API server automatically
npm run start:api    # starts only the API server + UI on http://localhost:3001
```

To see how the tests run step by step, open the animated walkthrough
[api-flow.html](lectures/05-api-testing/api-flow.html) in a browser.

## Lecture 6: Data-driven testing, configuration & parallel execution

[Lecture 6](lectures/06-scaling/README.md) scales a suite with data-driven tests (typed arrays,
shared datasets and JSON files), lifecycle hooks (`beforeAll`, `beforeEach`, `afterEach`,
`afterAll`), a central `playwright.config.ts`, desktop and mobile projects (Chrome, Firefox,
Safari, Pixel 7, iPhone 14, plus a mobile profile with emulated locale, time zone and geolocation), parallel workers, serial
mode and sharding. A small local [server](lectures/06-scaling/server/server.mjs) is started
automatically through `webServer`. Run it with:

```bash
npm run test:scaling     # every project; starts the app automatically
npm run start:scaling    # starts only the app on http://localhost:3002
```

The animated walkthrough [scaling-flow.html](lectures/06-scaling/scaling-flow.html) shows each topic step by step.

## Final project: BookNest test automation framework

The [final project](lectures/07-final-project/README.md) is a local online bookstore, **BookNest**.
It has a frontend (catalog, cart, checkout, orders, admin) and a REST API, served by a
dependency-free [server](lectures/07-final-project/app/server.mjs). Students build their own
Playwright + TypeScript framework for it:

- at least 7 UI tests and 3 API tests
- Chrome and Firefox
- parallel execution with 2 shards

The README lists the app's pages, API and business rules, plus the business cases to cover.
[GRADING.md](lectures/07-final-project/GRADING.md) is the shared 100-point rubric.
[booknest-flow.html](lectures/07-final-project/booknest-flow.html) is an animated walkthrough of
what happens inside the app (login, cart and prices, checkout and orders).

```bash
npm run start:final    # starts BookNest on http://localhost:3003
npm run test:final     # runs the students' suite (lectures/07-final-project/playwright.config.ts)
```
