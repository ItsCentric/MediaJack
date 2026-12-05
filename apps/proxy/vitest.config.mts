import { cloudflareTest } from '@cloudflare/vitest-plugin';
import { defineConfig } from 'vitest/config';

export default defineConfig({
	plugins: [
		cloudflareTest({
			wrangler: { configPath: './wrangler.jsonc' },
			// A fixed fake secret, so tests never depend on (or send) the real one in .dev.vars.
			miniflare: { bindings: { TMDB_API_KEY: 'test-tmdb-key' } },
		}),
	],
	test: {
		name: 'proxy',
		include: ['src/**/*.test.ts'],
	},
});
