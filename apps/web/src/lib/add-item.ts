import {
  builtInStatuses,
  type MediaType,
  type NewItem,
  type Ownership,
} from "@mediajack/core";
import type { Entry } from "#lib/media-state";
import type { AddItemForm } from "#lib/schemas";

/** The sections of the item form
 * `progress` holds the `progress` and `total` fields.
 * `ownership` holds the `ownership` and `store` fields.
 * Other sections are single fields.
 */
export type Section =
  "progress" | "ownership" | "startedOn" | "platform" | "location";

/** The status a new item starts in: the "planned" status. */
export function defaultStatus(mediaType: MediaType): {
  name: string;
  base: AddItemForm["statusBase"];
} {
  const status = builtInStatuses[mediaType].find((s) => s.base === "planned");
  if (!status) throw new Error(`No planned status for media type ${mediaType}`);
  return status;
}

/** How people usually have each media type: games are owned, shows streamed, movies not owned. */
export function defaultOwnership(mediaType: MediaType): Ownership {
  return mediaType === "show"
    ? "subscription"
    : mediaType === "movie"
      ? "not_owned"
      : "owned";
}

/** The add form's starting values for an entry (a blank draft, a search result, or an existing item). */
export function initialForm(
  entry: Entry,
  today: Date = new Date(),
): AddItemForm {
  const mediaType = entry.mediaType ?? "game";
  const status = defaultStatus(mediaType);
  return {
    title: entry.title ?? "",
    mediaType,
    year: entry.year,
    statusName: entry.statusName ?? status.name,
    statusBase: entry.statusBase ?? status.base,
    startedOn: today.toISOString().slice(0, 10),
    progress: entry.progress ?? 0,
    total: entry.total,
    platform: entry.platform ?? "",
    ownership: entry.ownership ?? defaultOwnership(mediaType),
    store: entry.store ?? "",
    location: entry.location ?? "home",
  };
}

/** The form after "Add and add another": same media type, ownership and location; the rest cleared. */
export function nextItemForm(data: AddItemForm): AddItemForm {
  const status = defaultStatus(data.mediaType);
  return {
    ...data,
    title: "",
    year: undefined,
    statusName: status.name,
    statusBase: status.base,
    progress: 0,
    total: undefined,
    platform: "",
    store: "",
  };
}

/** Converts submitted form data to a new item, keeping only the fields that apply to its type and status. */
export function toNewItem(data: AddItemForm, source: Entry | null): NewItem {
  const isVisible = visibleSections(data.mediaType, data.statusBase);
  return {
    mediaType: data.mediaType,
    title: data.title,
    year: data.year ?? undefined,
    statusName: data.statusName,
    statusBase: data.statusBase,
    progress: isVisible.progress ? data.progress : undefined,
    total: isVisible.progress ? (data.total ?? undefined) : undefined,
    platform: isVisible.platform ? data.platform || undefined : undefined,
    ownership: isVisible.ownership ? data.ownership : undefined,
    store: isVisible.ownership ? data.store || undefined : undefined,
    timeHours: source && "timeHours" in source ? source.timeHours : undefined,
    location: isVisible.location ? data.location : undefined,
    franchise: source && "franchise" in source ? source.franchise : undefined,
    summary: source && "summary" in source ? source.summary : undefined,
    startedOn: isVisible.startedOn ? data.startedOn : undefined,
  };
}

/** Which sections of the form should be visible for a given media type and status; hidden sections and their fields should not be saved. */
export function visibleSections(
  mediaType: MediaType,
  statusBase: AddItemForm["statusBase"],
): Record<Section, boolean> {
  const started = statusBase !== "wishlist" && statusBase !== "planned";

  return {
    startedOn: statusBase === "active",
    progress: mediaType === "show" && started,
    platform: mediaType === "game" && statusBase !== "wishlist",
    ownership: statusBase !== "wishlist",
    location: mediaType === "movie" && statusBase === "finished",
  };
}
