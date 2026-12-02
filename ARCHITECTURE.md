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

`apps/web`, `apps/desktop`, `packages/core`, and `packages/storage` are in
place. The web app owns the SvelteKit product; desktop contains the Tauri host
and invokes the web app's dev/build scripts. `packages/core` contains
platform-independent media models and domain helpers. `packages/storage`
contains the shared browser/Tauri storage adapter and SQLite migration. Keep
Svelte/UI state in the app, pure domain rules in core, and persistence code
and schema in storage; app wrappers should consume these shared packages
rather than duplicating behavior.

## Current implementation boundaries

- `apps/web/src/routes` owns route-level UI.
- `packages/core/src/index.ts` owns shared media models, built-in status
  definitions, and pure domain formatting helpers.
- `packages/storage` is the storage boundary. `src/adapter.ts` defines the
  `StorageAdapter` interface; `src/local.ts` (browser preview, local storage)
  and `src/sqlite/` (desktop, SQLite through Tauri) implement it.
  `openStorage()` in `src/index.ts` picks the adapter for the runtime once;
  callers never branch on the platform.
- `packages/storage/migrations` contains the SQLite schema registered by the
  Tauri host.
- `apps/web/src/lib/components/ui` contains shadcn-svelte components (built
  on bits-ui), added with `bunx shadcn-svelte@latest add <name>` from
  `apps/web`. They are owned source and may be edited; they read the theme
  tokens in `app.css`. The app is dark-only (`class="dark"` on `<html>`).
- Styling is Tailwind utilities in markup. `app.css` holds only the theme
  (shadcn tokens, the palette as `bg-panel`, `text-pink`, `border-line`, …,
  `font-display`), desktop-first breakpoints used as `max-laptop:` (≤1160px),
  `max-tablet:` (≤780px), `max-mobile:` (≤480px) and `wide:` (≥1500px), base
  element resets and the app-wide focus outline. That outline is unlayered,
  so it beats utilities; fields that hide it use `outline-none!`. Shared
  pieces are components in `lib/components` (`Page` and `PageHeader` on every
  route, `Eyebrow`, `SectionLabel`, `EmptyState`, `InlineAlert`,
  `TypeSymbol`) or class strings: `lib/media-style.ts` has per-media-type and
  per-status colours, `lib/styles.ts` has form fields, compact Select
  triggers and the round icon button.

SvelteKit's universal/server-side data loading is intentionally unused.
Storage and Tauri calls are initialized from the browser lifecycle, after
mount. Keep DOM, Tauri, and storage APIs out of `packages/core`.

## Status rules

The database stores each status with one of the stable base types:
`wishlist`, `planned`, `active`, `paused`, `stopped`, and `finished`. Item
status is derived from its runs in this order: active, paused, finished,
stopped; items without runs use their manual status.

MVP statuses are fixed. Each media type has at most one status per base type,
and new items start on the `planned` one:

| Media | wishlist | planned | active | paused | stopped | finished |
| --- | --- | --- | --- | --- | --- | --- |
| Games | Wishlist | Backlog | Playing | On hold | Stopped | Completed |
| Shows | Wishlist | Planned | Watching | Paused | Did not finish | Watched |
| Movies | Wishlist | Planned | – | – | Did not finish | Watched |

The Add dialog shows a field only when it applies to the item's media type and
status, and saves only the fields it shows. `visibleSections()` in
`apps/web/src/lib/add-item.ts` is the single rule for both.

Custom statuses remain representable in the schema for later, but there is no
MVP UI or storage operation for creating them. Existing records are preserved;
the UI presents known base types using the canonical MVP label.

## Storage and privacy

The database schema is the source of truth for desktop persistence. The
browser preview currently uses local storage and is not yet a supported web
storage adapter. The production web adapter decision (SQLite WASM versus
IndexedDB) is open; time-box a Phase 1 spike before committing to either.

Metadata lookups will be the only planned network activity. TMDB serves movies
and shows; IGDB serves games. Provider adapters and the optional caching proxy
are not implemented; add `packages/providers` when that work begins. No
provider credentials or proxy endpoint are currently configured, so search
is unavailable.

## Deferred platform capabilities

Represent platform-specific features through capabilities (for example,
desktop-only game auto-tracking) when they are introduced. Do not add
scattered platform checks or build mobile/extension code before their planned
phases.
