# End-to-end tests

Browser tests for the web app, written with [Playwright](https://playwright.dev).
They drive the real UI the way a person would: click buttons, fill in forms and
check what appears on screen.

## Running them

One-time setup, after `bun install` at the repository root:

```sh
cd apps/web
bunx playwright install chromium
```

Playwright runs on Node, so Node.js must be installed alongside Bun.

Then, from `apps/web` (or `bun run test:e2e` from the repository root):

```sh
bun run test:e2e                          # the whole suite
bun run test:e2e e2e/lists.spec.ts        # one file
bun run test:e2e -g "requires a title"    # tests whose name matches
bun run test:e2e --headed                 # watch the browser while it runs
bun run test:e2e:ui                       # Playwright's interactive UI mode
```

Playwright builds the app and serves it with `vite preview` on port 4173,
which takes a few seconds before the first test. A server already running on
that port is reused locally (never in CI), so you can keep
`bun run preview --port 4173` open while iterating.

When a test fails, the report in `playwright-report/` has a screenshot and a
trace: a step-by-step recording of the page you can open with
`bunx playwright show-trace <path to trace.zip>`. Both folders are git-ignored.

CI runs the suite on every pull request (`.github/workflows/ci.yml`), retrying
a failed test up to twice. When a run fails, download the `playwright-report`
artifact from the run's summary page and open its `index.html` for the same
screenshots and traces.

## What's covered

| File | Covers |
| --- | --- |
| `navigation.spec.ts` | Redirect from `/`, the main navigation and its current-page state, the sidebar's media shortcuts and lists |
| `library.spec.ts` | Empty state; adding items (fields per media type and status, validation, "Add and add another", persistence after reload); status filter, search, sorting, grid/list view; quick details, adding to a list, moving to the trash |
| `lists.spec.ts` | Creating lists and validation, adding items, switching lists, persistence |
| `stats-and-search.spec.ts` | Stat card totals, stats updating after an add, manual add from Search |

## How they work

- **Browser preview mode.** Tests run the web build in Chromium, so the app
  uses its localStorage adapter. The desktop app's SQLite storage (Tauri) isn't
  exercised here.
- **Fresh state per test.** Each test gets a new browser context with empty
  storage, so tests don't depend on each other and run in parallel.
- **Seeding.** Tests that need an existing library call the `seed()` fixture
  before the first `page.goto`. It writes `sampleItems` and `sampleLists`
  (or data you pass) into the adapter's localStorage keys
  (`mediajack.items.v1`, `mediajack.lists.v1`) before the app starts. It runs
  only once per test, so a `page.reload()` checks real persistence instead of
  re-seeding. If the storage format changes, update the keys in `fixtures.ts`.
- **Desktop size only.** The suite runs at 1440×900. Below 780px, the
  navigation buttons and Library's "Add to library" button show only icons and
  have no accessible name, so role-based locators can't find them. Add a
  phone-sized project once those buttons get labels.

## Writing tests

- Import `test`, `expect` and the helpers from `./fixtures.ts`, not from
  `@playwright/test`, so the `seed` fixture is available.
- Find elements the way a user or screen reader would: `getByRole` with an
  accessible name, `getByLabel`, `getByPlaceholder`, `getByText`. Avoid CSS
  classes; the markup is Tailwind utilities and changes freely. If something
  can't be found by role or label, that usually means it's missing an
  accessible name: fix the app.
- Reuse the helpers: `open()` waits for the library to load, `navButton()`,
  `addDialog()`, `libraryCard()` and `addThroughDialog()` cover the common
  steps.
- Assert what the user sees (headings, toasts, counts) and let Playwright's
  auto-waiting `expect` handle timing. Never add fixed waits.
- Use `seed()` when a test is about using existing data. Go through the UI
  when the test is about creating it.
- Name tests by behaviour ("requires a title"), not implementation.
- When metadata providers are added, record their responses and serve them
  with `page.route()`, so tests never call live APIs.
