import { TMDBError } from "@lorenzopant/tmdb";
import { search } from "./tmdb";
import { providerError } from "./http";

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
        default:
          return providerError("not_found", 404);
      }
    } catch (error) {
      console.error(error);
      if (error instanceof TMDBError) {
        if (error.http_status_code === 401) {
          console.error(error);
          return providerError("unauthorized", 502);
        } else if (error.http_status_code === 429) {
          return providerError("rate_limited", 429);
        } else {
          return providerError("bad_response", 502);
        }
      }
      return providerError("network", 502);
    }
  },
} satisfies ExportedHandler<Env>;
