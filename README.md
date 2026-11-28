# MediaJack

MediaJack is an offline-first media tracker for games, shows, and movies. The
desktop app is built with Tauri 2, Svelte 5 and TypeScript. Its cards borrow
their subtle playing-card motif from the name: a jack of all trades.

## Run the desktop app

Prerequisites: Node.js 20.19+ and the [Tauri prerequisites](https://tauri.app/start/prerequisites/).

```sh
cd apps/desktop
npm install
npm run tauri:dev
```

For frontend-only development in a browser, run `npm run dev`. The browser
preview uses local storage; the desktop build uses the local SQLite database.
To run type checks and create a production frontend bundle:

```sh
npm run check
npm run build
```

To package a Debian desktop installer:

```sh
npm run tauri:build -- --bundles deb
```

## MVP features

- A searchable, filterable library with card and list layouts.
- Games, shows, and movies with status, platform/service, ownership, show
  progress, play time, and movie viewing location.
- A small local discovery catalog and manual add flow. Provider search is not
  connected yet and the sample catalog works without API keys.
- Custom statuses mapped to the schema's base types, custom lists, summary
  stats, and a local-only settings page.
- SQLite persistence in the Tauri app, using the initial schema in
  `apps/desktop/src-tauri/migrations/001_initial.sql`.

The schema includes the planned sync change log, but sync, external metadata
providers, attachments, and episode metadata are not part of this first MVP.

## Structure

```text
apps/
  desktop/
    src/                 Svelte UI and portable storage adapter
    src-tauri/           Tauri host, SQLite plugin, and SQL migrations
```

The Svelte app runs in a browser as well as Tauri, keeping the UI decoupled from
desktop APIs for future web and mobile clients.
