import { defineConfig } from 'vitest/config'

// Unit and integration tests for the shared packages and the web app's non-UI code.
// End-to-end browser tests are separate (Playwright, apps/web/e2e).
export default defineConfig({
  test: {
    projects: [
      { test: { name: 'core', root: './packages/core', include: ['src/**/*.test.ts'], environment: 'node' } },
      { test: { name: 'storage', root: './packages/storage', include: ['src/**/*.test.ts'], environment: 'node' } },
      { test: { name: 'web', root: './apps/web', include: ['src/**/*.test.ts'], environment: 'node' } },
      // Runs inside the Workers runtime, so it keeps its own config (Cloudflare's Vitest plugin).
      './apps/proxy/vitest.config.mts',
    ],
  },
})
