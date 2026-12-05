# Backlog and delivery phases

This backlog follows the MediaJack MVP plan. Keep work within the current
phase; defer anything explicitly marked post-MVP.

## Phase 0 — Foundations

- Establish the planned Bun, Vitest, ESLint, and Prettier workflow and CI.
- Finalize design tokens and add the theme, shell, and component foundations.
- Register TMDB and IGDB access (AniList needs no key); deploy the metadata
  proxy on Cloudflare Workers; settle attribution.

## Phase 1 — Data layer

- Add migrations for the complete schema and seed built-in statuses,
  platforms, and stores.
- Evaluate SQLite WASM versus IndexedDB for web storage.
- Implement derived status, rating scales, duration calculations,
  episode-progress rules, and versioned export/import.
- Add unit tests for status precedence and export/import round trips; run the
  same storage suite against each adapter.

## Phase 2 — Browse and discover

- Add the metadata proxy (`apps/proxy`) with search and details routes for
  TMDB movies/shows, IGDB games and AniList anime, plus caching and rate
  limits.
- Add `packages/providers`: client adapters for the proxy, searching all three
  providers in parallel.
- Merge anime found in both TMDB and AniList (AniList by default), and let an
  item switch its details source, carrying episode progress over by episode
  number.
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
  smart lists, and additional media types.

## Decisions still open

- Choose web persistence after the Phase 1 spike.
- Choose between the original and the second-pass (V2) designs in the mockup.
- Select an exact source-available license before public release.
