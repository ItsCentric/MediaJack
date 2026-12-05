import type { ProviderErrorKind } from "@mediajack/core";

export function providerError(
  kind: ProviderErrorKind,
  status: number,
): Response {
  return Response.json(
    { error: { kind } },
    {
      status,
    },
  );
}
