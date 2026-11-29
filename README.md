# MediaJack

MediaJack is a free, local-first tracker for games, shows, and movies. The
desktop app uses Tauri 2 and a static, client-rendered SvelteKit frontend.
Its playing-card details are a subtle nod to “jack of all trades.”

## Current MVP status

This repository is an early desktop-first prototype, not yet the complete
0.1 MVP described in [the architecture notes](ARCHITECTURE.md).

Implemented: a local library with media/status filters, sorting, grid/list
views, manual item entry, lists, and basic statistics. The desktop app stores
data in SQLite; browser preview storage is local to that browser. Built-in
statuses are fixed for the MVP. Fresh installs start empty—MediaJack does not
ship a demo catalog or seed sample library.

Not implemented yet: TMDB/IGDB search, full item pages, session/viewing
management, timer, episode quick-marking, rating controls, trash restore,
export/import, automatic backups, or the planned shared web/core/storage
architecture. Search is visibly unavailable until provider adapters are added.
See [BACKLOG.md](BACKLOG.md) for phase order and boundaries.

## Run the desktop app

Prerequisites: Node.js 20.19+ and the
[Tauri prerequisites](https://tauri.app/start/prerequisites/).

```sh
cd apps/desktop
npm install
npm run tauri:dev
```

For frontend-only browser development, run `npm run dev`. The static
SvelteKit app uses file-based routes and does not use server routes or
server-side data access. Tailwind CSS v4 and shadcn-svelte-compatible
components provide the UI primitives.

```sh
npm run check
npm run build
npm run tauri:build -- --bundles deb
```

## Current structure

```text
apps/
  desktop/
    src/routes/          SvelteKit pages
    src/lib/             UI, domain, and storage adapter
    src-tauri/           Tauri host and SQLite migrations
```

The target multi-app structure and current migration boundary are documented
in [ARCHITECTURE.md](ARCHITECTURE.md).
