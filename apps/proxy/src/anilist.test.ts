import { afterEach, describe, expect, it, vi } from 'vitest';
import { anilistQuery } from './anilist';
import { animeDetailsQuery, animeSearchQuery } from './graphql';
import { anilistData, anilistError, fakeFetch, requestedInit, requestedUrl } from './testing/fake-fetch';

afterEach(() => {
	vi.restoreAllMocks();
});

/** The JSON error kind and status of a proxy response. */
async function errorOf(response: Response) {
	const body = await response.json<{ error?: { kind?: string } }>();
	return { status: response.status, kind: body.error?.kind };
}

/** The `$names` a GraphQL operation declares, such as `["mediaId"]` for `query($mediaId: Int)`. */
function declaredVariables(query: string): string[] {
	const header = query.slice(0, query.indexOf('{'));
	return [...header.matchAll(/\$(\w+)\s*:/g)].map((match) => match[1] ?? '');
}

/**
 * The fields selected directly inside the first `<field>(…) { … }` block of a query,
 * leaving out anything nested deeper, such as the `id` inside `relations { … }`.
 */
function topLevelFields(query: string, field: string): string[] {
	const start = query.indexOf('{', query.search(new RegExp(`\\b${field}\\s*[({]`)));
	let depth = 0;
	let text = '';
	for (const char of query.slice(start)) {
		if (char === '{') depth++;
		else if (char === '}' && --depth === 0) break;
		else if (depth === 1) text += char;
	}
	// Drop argument lists such as voiceActorRoles(language: JAPANESE).
	return text.replace(/\([^)]*\)/g, ' ').match(/\w+/g) ?? [];
}

describe('anilistQuery', () => {
	it('POSTs the query and variables as JSON to the AniList GraphQL endpoint', async () => {
		const fetch = fakeFetch(() => anilistData({ Media: { id: 154587 } }));

		await anilistQuery('query($mediaId: Int) { Media(id: $mediaId) { id } }', { mediaId: 154587 });

		expect(requestedUrl(fetch).href).toBe('https://graphql.anilist.co/');
		const init = requestedInit(fetch);
		expect(init.method).toBe('POST');
		expect(init.headers.get('Content-Type')).toContain('application/json');
		expect(await init.json()).toEqual({
			query: 'query($mediaId: Int) { Media(id: $mediaId) { id } }',
			variables: { mediaId: 154587 },
		});
	});

	it("returns AniList's data unwrapped, as JSON", async () => {
		fakeFetch(() => anilistData({ Media: { id: 154587, title: { romaji: 'Sousou no Frieren' } } }));

		const response = await anilistQuery(animeDetailsQuery, { mediaId: 154587 });

		expect(response.status).toBe(200);
		expect(response.headers.get('Content-Type')).toContain('application/json');
		expect(await response.json()).toEqual({ Media: { id: 154587, title: { romaji: 'Sousou no Frieren' } } });
	});

	it("does not pass AniList's own headers on to the client", async () => {
		fakeFetch(() =>
			anilistData(
				{ Media: { id: 1 } },
				{
					'Set-Cookie': 'laravel_session=abc; path=/',
					'Access-Control-Allow-Origin': '*',
					'Cache-Control': 'no-cache, private',
					'X-RateLimit-Remaining': '29',
				},
			),
		);

		const response = await anilistQuery(animeDetailsQuery, { mediaId: 1 });

		expect(response.headers.get('Set-Cookie')).toBeNull();
		expect(response.headers.get('Access-Control-Allow-Origin')).toBeNull();
		expect(response.headers.get('Cache-Control')).toBeNull();
		expect(response.headers.get('X-RateLimit-Remaining')).toBeNull();
	});

	describe('maps AniList errors to error kinds', () => {
		// AniList sends these with a matching HTTP status, which the proxy must not mistake for a generic failure.
		it('HTTP 404 (unknown id) → 404 not_found', async () => {
			fakeFetch(() => anilistError(404, 'Not Found.', { Media: null }));

			expect(await errorOf(await anilistQuery(animeDetailsQuery, { mediaId: 999999999 }))).toEqual({
				status: 404,
				kind: 'not_found',
			});
		});

		it('HTTP 429 → 429 rate_limited', async () => {
			fakeFetch(() => anilistError(429, 'Too Many Requests.'));

			expect(await errorOf(await anilistQuery(animeSearchQuery, { search: 'frieren' }))).toEqual({
				status: 429,
				kind: 'rate_limited',
			});
		});

		// A 400 means the proxy built a bad query: not the client's fault.
		it('HTTP 400 (invalid query) → 502 bad_response', async () => {
			fakeFetch(() => anilistError(400, 'Cannot query field "nope" on type "Media".'));

			expect(await errorOf(await anilistQuery(animeSearchQuery, { search: 'frieren' }))).toEqual({
				status: 502,
				kind: 'bad_response',
			});
		});

		it.each([500, 503])('HTTP %i with a non-JSON body → 502 bad_response', async (status) => {
			fakeFetch(() => new Response('<html>Service Unavailable</html>', { status, headers: { 'Content-Type': 'text/html' } }));

			expect(await errorOf(await anilistQuery(animeSearchQuery, { search: 'frieren' }))).toEqual({
				status: 502,
				kind: 'bad_response',
			});
		});

		it('HTTP 200 with a GraphQL errors array → 502 bad_response', async () => {
			fakeFetch(() =>
				Response.json({ errors: [{ message: 'Internal Server Error', status: 500, locations: [] }], data: null }),
			);

			expect(await errorOf(await anilistQuery(animeSearchQuery, { search: 'frieren' }))).toEqual({
				status: 502,
				kind: 'bad_response',
			});
		});

		it('HTTP 200 with neither data nor errors → 502 bad_response', async () => {
			fakeFetch(() => Response.json({}));

			expect(await errorOf(await anilistQuery(animeSearchQuery, { search: 'frieren' }))).toEqual({
				status: 502,
				kind: 'bad_response',
			});
		});

		it("never echoes AniList's error message", async () => {
			fakeFetch(() => anilistError(400, 'Cannot query field "nope" on type "Media".'));

			const text = await (await anilistQuery(animeSearchQuery, { search: 'frieren' })).text();

			expect(text).not.toContain('Cannot query field');
		});
	});
});

describe('AniList queries', () => {
	// The bug this guards against: sending { id } to a query that declares $mediaId made
	// AniList ignore the id and return the first anime in its database.
	it.each([
		['search', animeSearchQuery, ['search']],
		['details', animeDetailsQuery, ['mediaId']],
	])('the %s query declares exactly the variables the routes send', (_name, query, sent) => {
		expect(declaredVariables(query).sort()).toEqual([...sent].sort());
	});

	it.each([
		['search', animeSearchQuery],
		['details', animeDetailsQuery],
	])('the %s query excludes adult titles', (_name, query) => {
		expect(query).toMatch(/isAdult:\s*false/);
	});

	it('search returns a page of results, not a single best match', () => {
		expect(animeSearchQuery).toMatch(/Page\s*(\([^)]*\))?\s*\{\s*media\s*\(/);
	});

	it('search leaves out music videos and asks for the fields results need', () => {
		expect(animeSearchQuery).toMatch(/format_not:\s*MUSIC/);
		for (const field of ['format', 'episodes', 'romaji', 'english', 'native']) {
			expect(animeSearchQuery).toMatch(new RegExp(`\\b${field}\\b`));
		}
	});

	it('details asks for the MAL id of the anime itself, not only of its relations', () => {
		expect(topLevelFields(animeDetailsQuery, 'Media')).toContain('idMal');
	});
});
