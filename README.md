# MediaJack

MediaJack is a free, local-first tracker for games, shows, and movies. The
desktop app uses Tauri 2 and a static, client-rendered SvelteKit frontend.
Its playing-card details are a subtle nod to “jack of all trades.”

## Current MVP status

This repository is an early desktop-first prototype, not yet the complete
0.1 MVP described in [the architecture notes](ARCHITECTURE.md). The initial
app split is in place: `apps/web` owns the SvelteKit product, `apps/desktop`
contains the Tauri host, `packages/core` contains shared domain types and
rules, and `packages/storage` contains the shared persistence adapter/schema.

Implemented: a local library with media/status filters, sorting, grid/list
views, manual item entry, lists, and basic statistics. The desktop app stores
data in SQLite; browser preview storage is local to that browser. Built-in
statuses are fixed for the MVP. Fresh installs start empty—MediaJack does not
ship a demo catalog or seed sample library.

Not implemented yet: TMDB/IGDB search, full item pages, session/viewing
management, timer, episode quick-marking, rating controls, trash restore,
export/import, automatic backups, and metadata providers. Search is visibly
unavailable until provider adapters are added.
See [BACKLOG.md](BACKLOG.md) for phase order and boundaries.

## Run the desktop app

Prerequisites: Bun, Node.js 20.19+, and the
[Tauri prerequisites](https://tauri.app/start/prerequisites/).

```sh
bun install
cd apps/web
bun run dev
```

The static SvelteKit app uses file-based routes and does not use server routes
or server-side data access. Tailwind CSS v4 and shadcn-svelte-compatible
components provide the UI primitives. To run the Tauri desktop shell, install
its CLI and start it from another terminal:

```sh
cd apps/desktop
bun run tauri:dev
```

The Tauri hooks start/build the frontend in `apps/web`. Install dependencies once from the repository root. Frontend checks and
builds run from `apps/web`:

```sh
bun run check
bun run build
```

## Testing

End-to-end tests drive the web app in a real browser with Playwright. After a
one-time `bunx playwright install chromium` in `apps/web`, run them from the
repository root:

```sh
bun run test:e2e
```

See [apps/web/e2e/README.md](apps/web/e2e/README.md) for running single tests,
debugging failures, what's covered and how to write new tests.

CI (`.github/workflows/ci.yml`) runs `bun run check` and the end-to-end suite
on every pull request and on pushes to `development` and `main`.

Package a Linux Debian bundle from `apps/desktop`:

```sh
bun run tauri:build -- --bundles deb
```

## Current structure

```text
apps/
  web/                   SvelteKit pages and app-specific UI/state
  desktop/src-tauri/     Tauri host
packages/
  core/                  Shared media and status domain definitions
  storage/               Shared persistence adapter and SQLite schema
```

The current boundaries and remaining migration work are documented in
[ARCHITECTURE.md](ARCHITECTURE.md).
