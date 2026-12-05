import { AnilistResponse } from "./graphql";
import { providerError } from "./http";

export async function anilistQuery(
  query: string,
  variables: Record<string, any>,
): Promise<Response> {
  const response = await fetch(`https://graphql.anilist.co`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      query,
      variables,
    }),
  });
  if (response.status === 404) {
    return providerError("not_found", 404);
  }
  if (response.status === 429) {
    return providerError("rate_limited", 429);
  }
  if (response.status !== 200) {
    return providerError("bad_response", 502);
  }
  const json: AnilistResponse<any> = await response.json();
  if (!json.data && !json.errors) {
    return providerError("bad_response", 502);
  }
  if (json.errors) {
    switch (json.errors[0].status) {
      case 404:
        return providerError("not_found", 404);
      case 429:
        return providerError("rate_limited", 429);
      default:
        return providerError("bad_response", 502);
    }
  }
  return Response.json(json.data);
}
