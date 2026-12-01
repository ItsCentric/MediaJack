# MediaJack repository instructions

## Project shape

- MediaJack is a local-first desktop-first tracker for games, shows, and movies.
- `apps/web` is the static, client-rendered SvelteKit product; `apps/desktop` is the Tauri 2 host; `packages/core` and `packages/storage` contain shared domain and persistence code.
- Provider adapters do not exist yet; see `ARCHITECTURE.md` before implementing them.
- Do not add server routes or server-side data loading. `apps/web/src/routes/+layout.ts` sets `ssr = false`.

## Working commands

Install the Bun workspace from the repository root with `bun install`. Run
frontend commands from `apps/web`, and Tauri commands from `apps/desktop`.

```sh
# apps/web
bun run dev
bun run check
bun run build

# apps/desktop
bun run tauri:dev
bun run tauri:build -- --bundles deb
```

- `apps/web` `bun run dev` starts the browser preview on `127.0.0.1:1420`.
- `apps/desktop` Tauri hooks start/build the frontend in `../web`.
- `bun run check` runs SvelteKit sync, `svelte-check`, and the Node TypeScript project check. Use this for the primary fast validation.
- `bun run build` creates the static frontend bundle in `dist`.
- The Tauri bundle command is Linux-oriented and can replace `deb` with another supported Tauri bundle target.

End-to-end tests use Playwright (`apps/web/e2e`, config in `apps/web/playwright.config.ts`). From `apps/web`, after a one-time `bunx playwright install chromium`:

```sh
bun run test:e2e                          # whole suite (builds and serves the app on port 4173)
bun run test:e2e e2e/lists.spec.ts        # one file
bun run test:e2e -g "requires a title"    # tests matching a name
```

Write tests with `test`/`expect` from `e2e/fixtures.ts` (it adds the `seed` fixture and shared helpers), locate elements by role, label or text rather than CSS classes, and never use fixed waits. Add or update e2e tests when changing user-facing flows. See `apps/web/e2e/README.md`.

Unit and integration tests use Vitest (`vitest.config.ts` at the root, projects `core`, `storage` and `web`). From the repository root:

```sh
bun run test                                        # all unit tests
bun run test --project storage                      # one project
bun run test packages/core/src/index.test.ts        # one file
bun run test -t "round-trips a show in progress"    # tests matching a name
bun run check:packages                              # type-check packages and their tests
```

Put tests next to the code as `*.test.ts`. Storage behaviour shared by every adapter goes in `packages/storage/src/adapter.contract.test.ts`, which runs against both adapters; SQLite tests use `memorySqlite()` from `packages/storage/src/testing/memory-sqlite.ts`, an in-memory database with the real migrations applied. Keep testable UI logic in plain modules under `apps/web/src/lib` (for example `add-item.ts`) rather than in components. CI (`.github/workflows/ci.yml`) runs both type-checks, the unit tests and the e2e suite on every pull request. There is no ESLint or Prettier configuration yet.

Rust commands run from the repository root:

```sh
cargo check --manifest-path apps/desktop/src-tauri/Cargo.toml
cargo test --manifest-path apps/desktop/src-tauri/Cargo.toml
cargo test --manifest-path apps/desktop/src-tauri/Cargo.toml test_name
cargo fmt --manifest-path apps/desktop/src-tauri/Cargo.toml -- --check
cargo clippy --manifest-path apps/desktop/src-tauri/Cargo.toml -- -D warnings
```

The Rust host has no application tests yet; the test commands become meaningful when tests are added.

## Architecture and data flow

- `apps/web/src/routes/` contains route-level UI. Main routes are library, search, lists, statistics, and settings.
- `packages/core/src/index.ts` is the source of shared media types, built-in status names/base types, item types, and pure formatting helpers.
- `packages/storage` defines the `StorageAdapter` interface (`src/adapter.ts`) with `LocalStorageAdapter` (`src/local.ts`) and `SqliteAdapter` (`src/sqlite/`); `openStorage()` in `src/index.ts` selects one with `isTauri()`. Its SQLite migration is in `packages/storage/migrations` and is registered by Tauri at startup.
- `apps/web/src/lib/media-state.ts` owns Svelte writable stores and coordinates refresh, loading, notice, error, dialog, and collection actions.
- Browser preview storage uses versioned `localStorage` keys; the SQLite adapter uses `@tauri-apps/plugin-sql` with `sqlite:mediajack.db` through the structural `SqlDatabase` interface.
- New storage operations go on the `StorageAdapter` interface and must be implemented by every adapter. Browser preview must work without Tauri APIs. The web app reaches storage only through `apps/web/src/lib/media-state.ts`, which refreshes the shared Svelte state after writes.
- `packages/storage/migrations/001_initial.sql` is the SQLite schema source of truth. Tauri registers this migration from `apps/desktop/src-tauri/src/lib.rs`.
- Schema changes require preserving forward-compatible fields and stable IDs. The database includes future concepts such as copies, runs, sessions, tags, custom fields, providers, sync change logs, and attachments even where the MVP UI does not expose them.
- Soft-deleted records use `deleted_at`; list and item operations should keep that convention. Desktop writes use HLC-style entries in `change_log` for changed fields.

## Status and domain conventions

- A status has both a display `name` and a stable `base_type`: `wishlist`, `planned`, `active`, `paused`, `stopped`, or `finished`.
- MVP statuses are fixed by media type in `builtInStatuses`. Custom statuses must not be added to the MVP UI or storage operations.
- Status scope depends on the base type: wishlist/planned statuses belong to the item; active/paused/finished/stopped statuses belong to runs.
- Desktop derived status precedence is active, paused, finished, stopped; items with no run use their manual status.
- Built-in status records are seeded into SQLite by `ensureBaseData()` in `packages/storage/src/sqlite/seed.ts`; browser preview status values come directly from the domain definitions.
- MediaItems include a canonical `statusName` and `statusBase`. Preserve both when reading or creating records.
- Do not duplicate provider metadata or seed a demo catalog. Search is intentionally unavailable until provider adapters exist.

## Frontend conventions

- Use the `#lib` and `#lib/*` aliases for web-app code, `@mediajack/core` for shared domain code, and `$app/*` for SvelteKit APIs.
- Route components use Svelte 5 runes-capable syntax with legacy reactive statements already present (`$: ...`) in parts of the UI; follow the existing style in the file being changed.
- UI primitives in `apps/web/src/lib/components/ui` are shadcn-svelte components. Add new ones with `bunx shadcn-svelte@latest add <name>` from `apps/web` rather than hand-writing them; use `Dialog`/`AlertDialog`/`Select` instead of hand-built modals, `confirm()` or native `<select>`. Style with Tailwind utilities using the theme tokens and `max-laptop:`/`max-tablet:`/`max-mobile:`/`wide:` breakpoints defined in `app.css`; don't add new classes to `app.css`. Reuse the shared components in `lib/components` and class strings in `lib/styles.ts` / `lib/media-style.ts`. Use arbitrary px sizes (`text-[13px]`) rather than named sizes (`text-sm`) when matching existing styles, since named sizes also set line-height.
- Initialize client storage through `onMount()` in the root layout. Tauri plugin calls and `localStorage` access belong behind `packages/storage`, not in route components or pure core code.
- Keep layout and route components focused on interaction and presentation; use `media-state.ts` for shared state and mutation coordination.
- Tailwind CSS v4 is configured in `apps/web/vite.config.ts`, along with the static adapter. The static build uses `apps/web/dist`, `fallback: 'index.html'`, and strict port `1420`.

## Scope boundaries

- Keep provider lookup, external credentials, analytics, and account/network behavior out of the current implementation. Architecture notes explicitly defer TMDB/IGDB and proxy work.
- Keep platform-specific capability code in Tauri or explicit desktop-only boundaries. Do not add scattered platform checks or unrelated mobile/extension implementations.
- Read `ARCHITECTURE.md` before changing the repository shape or persistence model, and `BACKLOG.md` before implementing features marked for a later phase.
