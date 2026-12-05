import { afterEach, describe, expect, it, vi } from 'vitest';
import { getMovie, getShow, search } from './tmdb';
import { fakeFetch, requestedUrl, tmdbPage } from './testing/fake-fetch';

const arrival = { id: 329865, title: 'Arrival', release_date: '2016-11-10', poster_path: '/x2FJsf1ElAgr63Y3PNPtJrcmpoe.jpg' };
const severance = { id: 95396, name: 'Severance', first_air_date: '2022-02-17', poster_path: '/pPHpeI2X1qEd1CS1SeyrdhZ4qnT.jpg' };

afterEach(() => {
	vi.restoreAllMocks();
});

describe('TMDB search', () => {
	it.each([
		['movie', '/3/search/movie'],
		['show', '/3/search/tv'],
		['multi', '/3/search/multi'],
	])('type=%s searches %s', async (type, path) => {
		const fetch = fakeFetch(() => tmdbPage([]));

		const response = await search('arrival', type);

		expect(response.status).toBe(200);
		expect(fetch).toHaveBeenCalledOnce();
		const url = requestedUrl(fetch);
		expect(url.hostname).toBe('api.themoviedb.org');
		expect(url.pathname).toBe(path);
		expect(url.searchParams.get('query')).toBe('arrival');
	});

	it('returns the TMDB results as JSON', async () => {
		fakeFetch(() => tmdbPage([arrival]));

		const response = await search('arrival', 'movie');

		expect(response.headers.get('Content-Type')).toContain('application/json');
		const body = await response.json<{ results: unknown[] }>();
		expect(body.results).toEqual([expect.objectContaining({ id: 329865, title: 'Arrival' })]);
	});

	it('returns show results for type=show', async () => {
		fakeFetch(() => tmdbPage([severance]));

		const body = await (await search('severance', 'show')).json<{ results: unknown[] }>();

		expect(body.results).toEqual([expect.objectContaining({ id: 95396, name: 'Severance' })]);
	});

	it('sends the query through intact, including characters that need encoding', async () => {
		const fetch = fakeFetch(() => tmdbPage([]));
		const query = 'Spider-Man: Into the Spider-Verse & more #1?';

		await search(query, 'movie');

		expect(requestedUrl(fetch).searchParams.get('query')).toBe(query);
	});

	it('accepts a 200-character query', async () => {
		fakeFetch(() => tmdbPage([]));

		const response = await search('a'.repeat(200), 'movie');

		expect(response.status).toBe(200);
	});

	it('sends the trimmed query to TMDB', async () => {
		const fetch = fakeFetch(() => tmdbPage([]));

		await search('  arrival \n', 'movie');

		expect(requestedUrl(fetch).searchParams.get('query')).toBe('arrival');
	});

	it('measures the length limit after trimming', async () => {
		const fetch = fakeFetch(() => tmdbPage([]));

		const response = await search(`  ${'a'.repeat(200)}  `, 'movie');

		expect(response.status).toBe(200);
		expect(requestedUrl(fetch).searchParams.get('query')).toBe('a'.repeat(200));
	});

	describe('type=multi', () => {
		const multiArrival = { ...arrival, media_type: 'movie' };
		const multiSeverance = { ...severance, media_type: 'tv' };
		const person = { id: 1245, name: 'Scarlett Johansson', media_type: 'person', known_for_department: 'Acting' };

		it('drops people and keeps movies and shows, in TMDB order', async () => {
			fakeFetch(() => tmdbPage([person, multiArrival, { ...person, id: 2 }, multiSeverance]));

			const body = await (await search('arrival', 'multi')).json<{ results: { id: number; media_type: string }[] }>();

			expect(body.results.map(({ id, media_type }) => ({ id, media_type }))).toEqual([
				{ id: 329865, media_type: 'movie' },
				{ id: 95396, media_type: 'tv' },
			]);
		});

		it('keeps media_type on each result, so the client can tell movies from shows', async () => {
			fakeFetch(() => tmdbPage([multiArrival, multiSeverance]));

			const body = await (await search('arrival', 'multi')).json<{ results: unknown[] }>();

			expect(body.results).toEqual([
				expect.objectContaining({ id: 329865, title: 'Arrival', media_type: 'movie' }),
				expect.objectContaining({ id: 95396, name: 'Severance', media_type: 'tv' }),
			]);
		});

		it('returns an empty results array when every result is a person', async () => {
			fakeFetch(() => tmdbPage([person, { ...person, id: 2 }]));

			const response = await search('scarlett', 'multi');

			expect(response.status).toBe(200);
			expect((await response.json<{ results: unknown[] }>()).results).toEqual([]);
		});

		it('keeps the paging fields', async () => {
			fakeFetch(() =>
				Response.json({ page: 2, results: [person, multiArrival], total_pages: 5, total_results: 98 }),
			);

			const body = await (await search('arrival', 'multi')).json<{ page: number; total_pages: number }>();

			expect(body.page).toBe(2);
			expect(body.total_pages).toBe(5);
		});

		it('does not filter movie or show searches', async () => {
			// /search/movie and /search/tv results carry no media_type; they must all come through.
			fakeFetch(() => tmdbPage([arrival, { ...arrival, id: 2 }]));

			const body = await (await search('arrival', 'movie')).json<{ results: unknown[] }>();

			expect(body.results).toHaveLength(2);
		});
	});

	describe('rejects bad input without calling TMDB', () => {
		it.each([
			['a missing query', null, 'movie'],
			['an empty query', '', 'movie'],
			['a whitespace-only query', '   ', 'movie'],
			['a query over 200 characters', 'a'.repeat(201), 'movie'],
			['a missing type', 'arrival', null],
			['an unknown type', 'arrival', 'person'],
			['a type in the wrong case', 'arrival', 'Movie'],
			// TMDB's name for shows; the proxy's API says show.
			['type=tv', 'arrival', 'tv'],
		])('%s', async (_case, query, type) => {
			const fetch = fakeFetch(() => tmdbPage([]));

			const response = await search(query, type);

			expect(response.status).toBe(400);
			expect(fetch).not.toHaveBeenCalled();
		});
	});
});

describe('TMDB details', () => {
	const arrivalDetails = {
		id: 329865,
		title: 'Arrival',
		release_date: '2016-11-10',
		runtime: 116,
		tagline: 'Why are they here?',
		vote_average: 7.6,
		poster_path: '/x2FJsf1ElAgr63Y3PNPtJrcmpoe.jpg',
	};
	const severanceDetails = {
		id: 95396,
		name: 'Severance',
		first_air_date: '2022-02-17',
		number_of_seasons: 2,
		number_of_episodes: 19,
		seasons: [
			{ id: 1, season_number: 0, name: 'Specials', episode_count: 1 },
			{ id: 2, season_number: 1, name: 'Season 1', episode_count: 9 },
			{ id: 3, season_number: 2, name: 'Season 2', episode_count: 10 },
		],
	};

	it('fetches /movie/{id} and returns the fields the top result shows', async () => {
		const fetch = fakeFetch(() => Response.json(arrivalDetails));

		const response = await getMovie(329865);

		expect(requestedUrl(fetch).pathname).toBe('/3/movie/329865');
		expect(response.headers.get('Content-Type')).toContain('application/json');
		expect(await response.json()).toEqual(
			expect.objectContaining({ runtime: 116, tagline: 'Why are they here?', vote_average: 7.6 }),
		);
	});

	it('fetches /tv/{id} and returns every season with its episode count', async () => {
		const fetch = fakeFetch(() => Response.json(severanceDetails));

		const response = await getShow(95396);

		expect(requestedUrl(fetch).pathname).toBe('/3/tv/95396');
		const body = await response.json<typeof severanceDetails>();
		expect(body.number_of_seasons).toBe(2);
		expect(body.number_of_episodes).toBe(19);
		// Specials (season 0) included: the client decides whether they count.
		expect(body.seasons.map(({ season_number, episode_count }) => [season_number, episode_count])).toEqual([
			[0, 1],
			[1, 9],
			[2, 10],
		]);
	});
});
