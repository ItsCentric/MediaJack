import { TMDBError } from "@lorenzopant/tmdb";
import { getMovie, getShow, search } from "./tmdb";
import { providerError } from "./http";
import { anilistQuery } from "./anilist";
import { animeDetailsQuery, animeSearchQuery } from "./graphql";

const tmdbMoviePattern = new URLPattern({
  pathname: "/v1/tmdb/movie/:id(\\d+)",
});
const tmdbShowPattern = new URLPattern({
  pathname: "/v1/tmdb/show/:id(\\d+)",
});
const anilistAnimePattern = new URLPattern({
  pathname: "/v1/anilist/anime/:id(\\d+)",
});

export default {
  async fetch(request, env, ctx): Promise<Response> {
    if (request.method !== "GET") {
      return new Response("Method not allowed", { status: 405 });
    }
    const url = new URL(request.url);
    try {
      switch (url.pathname) {
        case "/v1/health":
          return new Response("OK");
        case "/v1/tmdb/search": {
          const query = url.searchParams.get("q");
          const type = url.searchParams.get("type");
          return await search(query, type);
        }
        case "/v1/anilist/search": {
          const queriedTitle = url.searchParams.get("q")?.trim();
          if (!queriedTitle || queriedTitle.length > 200) {
            return providerError("bad_request", 400);
          }
          return await anilistQuery(animeSearchQuery, { search: queriedTitle });
        }
        default: {
          const movieMatch = tmdbMoviePattern.exec(url);
          if (movieMatch)
            return await getMovie(Number(movieMatch.pathname.groups.id));
          const showMatch = tmdbShowPattern.exec(url);
          if (showMatch)
            return await getShow(Number(showMatch.pathname.groups.id));
          const animeMatch = anilistAnimePattern.exec(url);
          if (animeMatch)
            return await anilistQuery(animeDetailsQuery, {
              mediaId: Number(animeMatch.pathname.groups.id),
            });
          return providerError("not_found", 404);
        }
      }
    } catch (error) {
      console.error(error);
      if (error instanceof TMDBError) {
        if (error.http_status_code === 401) {
          console.error(error);
          return providerError("unauthorized", 502);
        } else if (error.http_status_code === 429) {
          return providerError("rate_limited", 429);
        } else if (error.http_status_code === 404) {
          return providerError("not_found", 404);
        } else {
          return providerError("bad_response", 502);
        }
      }
      return providerError("network", 502);
    }
  },
} satisfies ExportedHandler<Env>;
