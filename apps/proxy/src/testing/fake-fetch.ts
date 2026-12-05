import { vi } from 'vitest';

/**
 * Replaces the global fetch for one test, so no request leaves the test runtime.
 * Each call gets a fresh Response (a body can only be read once). Call
 * `vi.restoreAllMocks()` in afterEach.
 */
export function fakeFetch(respond: (url: URL) => Response | Promise<Response>) {
	return vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
		const url = new URL(input instanceof Request ? input.url : String(input));
		return respond(url);
	});
}

/** The URL of the nth upstream request a fake fetch received. */
export function requestedUrl(spy: ReturnType<typeof fakeFetch>, call = 0): URL {
	const input = spy.mock.calls[call]?.[0];
	if (input === undefined) throw new Error(`fetch was not called ${call + 1} time(s)`);
	return new URL(input instanceof Request ? input.url : String(input));
}

/** A TMDB error body, in the shape TMDB sends for failed requests. */
export function tmdbError(status: number, statusCode: number, message: string): Response {
	return Response.json({ success: false, status_code: statusCode, status_message: message }, { status });
}

/** A page of TMDB search results. */
export function tmdbPage<T>(results: T[]): Response {
	return Response.json({ page: 1, results, total_pages: 1, total_results: results.length });
}

/** The method, headers and JSON body of the nth upstream request a fake fetch received. */
export function requestedInit(spy: ReturnType<typeof fakeFetch>, call = 0) {
	const args = spy.mock.calls[call];
	if (args === undefined) throw new Error(`fetch was not called ${call + 1} time(s)`);
	const [input, init] = args;
	const request = input instanceof Request ? input : new Request(String(input), init);
	return {
		method: request.method,
		headers: request.headers,
		json: async <T = unknown>() => (await request.clone().json()) as T,
	};
}

/** A successful AniList GraphQL response. */
export function anilistData(data: unknown, headers?: HeadersInit): Response {
	return Response.json({ data }, { headers });
}

/** An AniList error response: the HTTP status, with the same status inside `errors`, as AniList sends it. */
export function anilistError(status: number, message: string, data: unknown = null): Response {
	return Response.json({ errors: [{ message, status, locations: [{ line: 1, column: 1 }] }], data }, { status });
}
