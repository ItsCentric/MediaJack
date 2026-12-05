export type MediaType = "game" | "show" | "movie";
export type StatusBase =
  "wishlist" | "planned" | "active" | "paused" | "stopped" | "finished";
export type Ownership =
  | "owned"
  | "used_to_own"
  | "borrowed"
  | "rented"
  | "subscription"
  | "not_owned";

export type ProviderErrorKind =
  | "not_found"
  | "bad_request"
  | "bad_response"
  | "unauthorized"
  | "rate_limited"
  | "network";

export interface MediaItem {
  id: string;
  mediaType: MediaType;
  title: string;
  year?: number;
  statusName: string;
  statusBase: StatusBase;
  rating?: number;
  finishedOn?: string;
  progress?: number;
  total?: number;
  platform?: string;
  ownership?: Ownership;
  store?: string;
  timeHours?: number;
  location?: "home" | "theatre";
  franchise?: string;
  summary?: string;
}

export interface NewItem extends Omit<MediaItem, "id"> {
  startedOn?: string;
}

export interface MediaList {
  id: string;
  name: string;
  itemIds: string[];
}

export const mediaTypes: { id: MediaType; label: string; symbol: string }[] = [
  { id: "game", label: "Games", symbol: "◆" },
  { id: "show", label: "Shows", symbol: "●" },
  { id: "movie", label: "Movies", symbol: "▲" },
];

export const builtInStatuses: Record<
  MediaType,
  { name: string; base: StatusBase }[]
> = {
  game: [
    { name: "Wishlist", base: "wishlist" },
    { name: "Backlog", base: "planned" },
    { name: "Playing", base: "active" },
    { name: "On hold", base: "paused" },
    { name: "Stopped", base: "stopped" },
    { name: "Completed", base: "finished" },
  ],
  show: [
    { name: "Wishlist", base: "wishlist" },
    { name: "Planned", base: "planned" },
    { name: "Watching", base: "active" },
    { name: "Paused", base: "paused" },
    { name: "Did not finish", base: "stopped" },
    { name: "Watched", base: "finished" },
  ],
  movie: [
    { name: "Wishlist", base: "wishlist" },
    { name: "Planned", base: "planned" },
    { name: "Did not finish", base: "stopped" },
    { name: "Watched", base: "finished" },
  ],
};

export function newId(): string {
  return crypto.randomUUID();
}

export function formatOwnership(value?: Ownership): string {
  const labels: Record<Ownership, string> = {
    owned: "Owned",
    used_to_own: "Used to own",
    borrowed: "Borrowed",
    rented: "Rented",
    subscription: "Subscription",
    not_owned: "Not owned",
  };
  return value ? labels[value] : "";
}

export function mediaLabel(type: MediaType): string {
  return (
    mediaTypes.find((media) => media.id === type)?.label.slice(0, -1) ?? type
  );
}

export function statusLabel(
  mediaType: MediaType,
  base: StatusBase,
  fallback: string,
): string {
  return (
    builtInStatuses[mediaType].find((status) => status.base === base)?.name ??
    fallback
  );
}
