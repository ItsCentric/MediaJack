# Backlog and delivery phases

This backlog follows the MediaJack MVP plan. Keep work within the current
phase; defer anything explicitly marked post-MVP.

## Phase 0 — Foundations

- Move the SvelteKit product from `apps/desktop` to `apps/web`; keep Tauri as a
  thin shell.
- Establish the planned Bun, Vitest, ESLint, and Prettier workflow and CI.
- Finalize design tokens and add the theme, shell, and component foundations.
- Register TMDB and IGDB access; decide proxy deployment and attribution.

## Phase 1 — Data layer

- Split pure domain rules into `packages/core`; storage interfaces and
  adapters into `packages/storage`.
- Add migrations for the complete schema and seed built-in statuses,
  platforms, and stores.
- Evaluate SQLite WASM versus IndexedDB for web storage.
- Implement derived status, rating scales, duration calculations,
  episode-progress rules, and versioned export/import.
- Add unit tests for status precedence and export/import round trips; run the
  same storage suite against each adapter.

## Phase 2 — Browse and discover

- Add `packages/providers` with TMDB movie/show and IGDB game search/details.
- Add the optional caching proxy and user-supplied-key setting.
- Add provider caching, attribution, offline/error states, and a real search
  grid/list.
- Build metadata-backed item pages with missing fields hidden or clearly
  represented.
- Add DLC linking and editable parent association.

## Phase 3 — Tracking

- Make add fields depend on media type and status; support duplicates as a
  copy or a new run.
- Add in-library item pages, status changes, copies, ratings, tags, and
  manual lists.
- Games: playthroughs, session logging, timer, completion flag, and notes.
- Shows: viewing runs, episode progress, and quick-mark actions.
- Movies: viewing runs with home/theatre and viewing details.
- Add undo and trash restore.

## Phase 4 — Desktop persistence

- Add the SQLite storage adapter under `packages/storage` and run schema
  migrations at startup.
- Store the database in the Tauri app-data directory.
- Add daily rotating backups plus manual export/import from the desktop app.
- Package Linux first and verify offline use and restore behavior.

## Phase 5 — Polish and release

- Complete basic statistics: counts by status and media type, total time
  played, and items completed this year.
- Add rating-scale, theme, data-location, and privacy settings.
- Complete accessibility, error/loading/empty-state, and performance passes.
- Deploy the static web build and add browser persistence/back-up messaging.
- Run a private beta and tag 0.1 after the data restore checklist passes.

## Post-MVP

- v0.2 automatic game tracking (desktop only, off by default).
- v0.3 imports from Steam, Trakt, and Letterboxd.
- v0.4 attachments.
- v0.5 sync.
- v0.6 Capacitor mobile companion.
- Later: browser extension, advanced statistics, custom statuses/fields,
  smart lists, AniList, and additional media types.

## Decisions still open

- Choose web persistence after the Phase 1 spike.
- Select an exact source-available license before public release.
- Confirm whether planned and backlog remain separate for shows and movies.
