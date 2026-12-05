import { env } from "cloudflare:workers";
import { TMDB } from "@lorenzopant/tmdb";
import { providerError } from "./http";

type SearchType = (typeof searchTypes)[number];

const tmdb = new TMDB(env.TMDB_API_KEY);
const searchTypes = ["movie", "show", "multi"] as const;

export function isSearchType(type: string): type is SearchType {
  return searchTypes.includes(type as SearchType);
}

export async function search(
  query: string | null,
  type: string | null,
): Promise<Response> {
  if (!query) {
    return providerError("bad_request", 400);
  }
  const trimmedQuery = query.trim();
  if (trimmedQuery.length === 0 || trimmedQuery.length > 200) {
    return providerError("bad_request", 400);
  }
  if (!type || !isSearchType(type)) {
    return providerError("bad_request", 400);
  }
  switch (type) {
    case "movie": {
      const result = await tmdb.search.movies({ query: trimmedQuery });
      return Response.json(result);
    }
    case "show": {
      const result = await tmdb.search.tv_series({ query: trimmedQuery });
      return Response.json(result);
    }
    case "multi": {
      const result = await tmdb.search.multi({ query: trimmedQuery });
      result.results = result.results.filter(
        (item) => item.media_type === "movie" || item.media_type === "tv",
      );
      return Response.json(result);
    }
  }
}

export async function getMovie(id: number): Promise<Response> {
  const result = await tmdb.movies.details({ movie_id: id });
  return Response.json(result);
}

export async function getShow(id: number): Promise<Response> {
  const result = await tmdb.tv_series.details({ series_id: id });
  return Response.json(result);
}
