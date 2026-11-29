# Architecture

## Product principles

- Keep the library on the user's device. No account, analytics, or library
  upload is part of the MVP.
- Use one SvelteKit application as the product, configured as a static
  client-rendered app. Desktop and later mobile clients should be thin shells.
- Keep core domain rules platform-independent; isolate persistence behind a
  storage interface and metadata sources behind provider interfaces.
- Do not invent provider metadata. Until provider adapters are available,
  search reports that it is unavailable and users can add an item manually.
- Keep the schema forward-compatible for sync and additional media, without
  exposing deferred features such as custom statuses in the MVP.

## Target repository shape

```text
apps/
  web/          SvelteKit product and static web build
  desktop/      Tauri host; Rust-only desktop capabilities
  mobile/       Capacitor shell, after MVP
  extension/    browser extension, after MVP
  proxy/        optional serverless metadata proxy, Phase 2
packages/
  core/         pure domain models, rules, and export format
  storage/      storage interface, adapters, and migrations
  providers/    TMDB and IGDB adapters
```

Only `apps/desktop` exists as an application today. It currently contains both
the SvelteKit frontend and Tauri host. The next architecture migration should
move the product to `apps/web`, extract shared packages as they are needed,
and leave the desktop app as a shell. Do not duplicate UI or domain behavior
in the wrappers.

## Current implementation boundaries

- `apps/desktop/src/routes` owns route-level UI.
- `apps/desktop/src/lib/domain.ts` owns shared media and built-in status
  definitions.
- `apps/desktop/src/lib/storage.ts` is the current storage boundary: SQLite
  through Tauri and browser local storage for preview.
- `apps/desktop/src-tauri/migrations` contains the SQLite schema.
- `apps/desktop/src/lib/components/ui` contains locally authored
  shadcn-svelte-compatible primitives. Provider initialization could not
  reach the upstream registry in this environment; the components follow the
  configured shadcn-svelte aliases and local theme tokens.

SvelteKit's universal/server-side data loading is intentionally unused.
Storage and Tauri calls are initialized from the browser lifecycle, after
mount. Keep DOM, Tauri, and storage APIs out of the future `packages/core`.

## Status rules

The database stores each status with one of the stable base types:
`wishlist`, `planned`, `active`, `paused`, `stopped`, and `finished`. Item
status is derived from its runs in this order: active, paused, finished,
stopped; items without runs use their manual status.

MVP statuses are fixed:

| Media | Statuses |
| --- | --- |
| Games | Wishlist, Backlog, Playing, On hold, Stopped, Completed |
| Shows | Planned (wishlist), Backlog, Watching, Paused, Stopped, Watched |
| Movies | Planned (wishlist), Backlog, Watched |

Custom statuses remain representable in the schema for later, but there is no
MVP UI or storage operation for creating them. Existing records are preserved;
the UI presents known base types using the canonical MVP label.

## Storage and privacy

The database schema is the source of truth for desktop persistence. The
browser preview currently uses local storage and is not yet a supported web
storage adapter. The web adapter decision (SQLite WASM versus IndexedDB) is
open; time-box a Phase 1 spike before committing to either.

Metadata lookups will be the only planned network activity. TMDB serves movies
and shows; IGDB serves games. A small optional proxy is planned to protect
shared provider credentials and cache lookups. No provider credentials or
proxy endpoint are currently configured, so search is unavailable.

## Deferred platform capabilities

Represent platform-specific features through capabilities (for example,
desktop-only game auto-tracking) when they are introduced. Do not add
scattered platform checks or build mobile/extension code before their planned
phases.
