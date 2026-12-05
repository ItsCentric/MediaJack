import { createExecutionContext, env, waitOnExecutionContext } from 'cloudflare:test';
import { afterEach, describe, expect, it, vi } from 'vitest';
import worker from './index';
import { fakeFetch, requestedUrl, tmdbError, tmdbPage } from './testing/fake-fetch';

/** Sends a request through the Worker's fetch handler, as Cloudflare would. */
async function call(path: string, init?: { method?: string }): Promise<Response> {
	const request = new Request<unknown, IncomingRequestCfProperties>(`https://proxy.test${path}`, init);
	const ctx = createExecutionContext();
	const response = await worker.fetch(request, env, ctx);
	await waitOnExecutionContext(ctx);
	return response;
}

/**
 * Every error is JSON `{ error: { kind } }`, so the client can map it to a UI state
 * without parsing messages. Kinds are `ProviderErrorKind` from @mediajack/core.
 */
async function expectError(response: Response, status: number, kind: string) {
	expect(response.status).toBe(status);
	expect(response.headers.get('Content-Type')).toContain('application/json');
	const body = await response.json<{ error?: { kind?: string } }>();
	expect(body.error?.kind).toBe(kind);
}

afterEach(() => {
	vi.restoreAllMocks();
});

describe('routing', () => {
	it('answers the health check', async () => {
		const response = await call('/v1/health');

		expect(response.status).toBe(200);
		expect(await response.text()).toBe('OK');
	});

	it('routes /v1/tmdb/search to TMDB with the q and type parameters', async () => {
		const fetch = fakeFetch(() => tmdbPage([{ id: 329865, title: 'Arrival' }]));

		const response = await call('/v1/tmdb/search?q=arrival&type=movie');

		expect(response.status).toBe(200);
		expect(fetch).toHaveBeenCalledOnce();
		const body = await response.json<{ results: { id: number }[] }>();
		expect(body.results[0]?.id).toBe(329865);
	});

	it.each(['/', '/v1', '/v1/tmdb', '/v2/health', '/v1/health/extra', '/v1/tmdb/search/movie'])(
		'returns not_found for %s',
		async (path) => {
			await expectError(await call(path), 404, 'not_found');
		},
	);

	it.each(['POST', 'PUT', 'DELETE', 'PATCH'])('rejects %s with 405', async (method) => {
		const response = await call('/v1/health', { method });

		expect(response.status).toBe(405);
	});

	it('returns bad_request for invalid search parameters', async () => {
		await expectError(await call('/v1/tmdb/search?type=movie'), 400, 'bad_request');
	});
});

describe('details routes', () => {
	it('routes /v1/tmdb/movie/:id to TMDB movie details', async () => {
		const fetch = fakeFetch(() => Response.json({ id: 329865, title: 'Arrival', runtime: 116 }));

		const response = await call('/v1/tmdb/movie/329865');

		expect(response.status).toBe(200);
		expect(requestedUrl(fetch).pathname).toBe('/3/movie/329865');
		expect(await response.json()).toEqual(expect.objectContaining({ id: 329865, title: 'Arrival' }));
	});

	it('routes /v1/tmdb/show/:id to TMDB TV details', async () => {
		const fetch = fakeFetch(() => Response.json({ id: 95396, name: 'Severance', number_of_seasons: 2 }));

		const response = await call('/v1/tmdb/show/95396');

		expect(response.status).toBe(200);
		expect(requestedUrl(fetch).pathname).toBe('/3/tv/95396');
		expect(await response.json()).toEqual(expect.objectContaining({ id: 95396, name: 'Severance' }));
	});

	it.each([
		'/v1/tmdb/movie',
		'/v1/tmdb/movie/',
		'/v1/tmdb/movie/abc',
		'/v1/tmdb/movie/12abc',
		'/v1/tmdb/movie/-1',
		'/v1/tmdb/movie/1.5',
		'/v1/tmdb/movie/1e3',
		'/v1/tmdb/movie/329865/extra',
		'/v1/tmdb/show/abc',
		'/v1/tmdb/show/',
		// The old name; shows are /show/.
		'/v1/tmdb/tv/95396',
	])('returns not_found for %s without calling TMDB', async (path) => {
		const fetch = fakeFetch(() => Response.json({}));

		await expectError(await call(path), 404, 'not_found');
		expect(fetch).not.toHaveBeenCalled();
	});

	it.each([
		['movie', '/v1/tmdb/movie/999999999'],
		['show', '/v1/tmdb/show/999999999'],
	])('maps an unknown %s id from TMDB (404) to not_found', async (_type, path) => {
		fakeFetch(() => tmdbError(404, 34, 'The resource you requested could not be found.'));

		await expectError(await call(path), 404, 'not_found');
	});

	it('maps other upstream errors on details the same way as on search', async () => {
		fakeFetch(() => tmdbError(429, 25, 'Your request count is over the allowed limit.'));

		await expectError(await call('/v1/tmdb/show/95396'), 429, 'rate_limited');
	});
});

describe('upstream errors', () => {
	// The proxy's own key is wrong: the client can't fix that, so it isn't a 401 to the client.
	it('maps a TMDB 401 to a 502 with kind unauthorized', async () => {
		fakeFetch(() => tmdbError(401, 7, 'Invalid API key: You must be granted a valid key.'));

		await expectError(await call('/v1/tmdb/search?q=arrival&type=movie'), 502, 'unauthorized');
	});

	it('maps a TMDB 429 to a 429 with kind rate_limited', async () => {
		fakeFetch(() => tmdbError(429, 25, 'Your request count is over the allowed limit.'));

		await expectError(await call('/v1/tmdb/search?q=arrival&type=movie'), 429, 'rate_limited');
	});

	// A TMDB server error is not the client's fault, so it must not come back as a 400.
	it.each([500, 503])('maps a TMDB %i to a 502 with kind bad_response', async (status) => {
		fakeFetch(() => tmdbError(status, 11, 'Internal error: Something went wrong.'));

		await expectError(await call('/v1/tmdb/search?q=arrival&type=movie'), 502, 'bad_response');
	});

	it('maps a failed connection to a 502 with kind network', async () => {
		fakeFetch(() => Promise.reject(new TypeError('Network connection lost.')));

		await expectError(await call('/v1/tmdb/search?q=arrival&type=movie'), 502, 'network');
	});

	it('never echoes the API key or upstream error details to the client', async () => {
		fakeFetch(() => tmdbError(401, 7, 'Invalid API key: You must be granted a valid key.'));

		const text = await (await call('/v1/tmdb/search?q=arrival&type=movie')).text();

		expect(text).not.toContain('test-tmdb-key');
		expect(text).not.toContain('Invalid API key');
	});
});
