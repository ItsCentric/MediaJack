import { describe, expect, it } from "vitest";
import {
  builtInStatuses,
  type MediaItem,
  type MediaType,
} from "@mediajack/core";
import {
  defaultOwnership,
  defaultStatus,
  initialForm,
  nextItemForm,
  toNewItem,
  visibleSections,
  type Section,
} from "./add-item";
import type { AddItemForm } from "./schemas";

const today = new Date("2026-11-30T09:00:00Z");

/** Every built-in status of every media type. */
const statusCases = Object.entries(builtInStatuses).flatMap(
  ([mediaType, statuses]) =>
    statuses.map((status) => ({ mediaType: mediaType as MediaType, ...status })),
);

function form(overrides: Partial<AddItemForm>): AddItemForm {
  return {
    ...initialForm(
      {
        mediaType: "game",
        title: "",
        statusName: "Backlog",
        statusBase: "planned",
      },
      today,
    ),
    ...overrides,
  };
}

describe("defaults", () => {
  it("starts each media type on its planned status, not the wishlist", () => {
    expect(defaultStatus("game")).toEqual({ name: "Backlog", base: "planned" });
    expect(defaultStatus("show")).toEqual({ name: "Planned", base: "planned" });
    expect(defaultStatus("movie")).toEqual({
      name: "Planned",
      base: "planned",
    });
  });

  it("picks the usual way to own each media type", () => {
    expect(defaultOwnership("game")).toBe("owned");
    expect(defaultOwnership("show")).toBe("subscription");
    expect(defaultOwnership("movie")).toBe("not_owned");
  });
});

describe("initialForm", () => {
  it("fills a blank draft with defaults and today as the start date", () => {
    expect(
      initialForm(
        {
          mediaType: "show",
          title: "",
          statusName: "Planned",
          statusBase: "planned",
        },
        today,
      ),
    ).toEqual({
      title: "",
      mediaType: "show",
      year: undefined,
      statusName: "Planned",
      statusBase: "planned",
      startedOn: "2026-11-30",
      progress: 0,
      total: undefined,
      platform: "",
      ownership: "subscription",
      store: "",
      location: "home",
    });
  });

  it("keeps what the entry already knows", () => {
    const entry: MediaItem = {
      id: "x",
      mediaType: "movie",
      title: "Dune",
      year: 2021,
      statusName: "Watched",
      statusBase: "finished",
      ownership: "owned",
      store: "Blu-ray",
      location: "theatre",
    };
    expect(initialForm(entry, today)).toMatchObject({
      title: "Dune",
      year: 2021,
      statusName: "Watched",
      statusBase: "finished",
      ownership: "owned",
      store: "Blu-ray",
      location: "theatre",
    });
  });
});

describe("nextItemForm", () => {
  it("clears the item but keeps the media type, ownership and where it was watched", () => {
    const filled = form({
      mediaType: "movie",
      title: "Arrival",
      year: 2016,
      statusName: "Watched",
      statusBase: "finished",
      ownership: "owned",
      store: "Blu-ray",
      location: "theatre",
    });
    expect(nextItemForm(filled)).toEqual({
      ...filled,
      title: "",
      year: undefined,
      statusName: "Planned",
      statusBase: "planned",
      progress: 0,
      total: undefined,
      platform: "",
      store: "",
    });
  });
});

describe("visibleSections", () => {
  // The sections each built-in status shows, by media type and status name. Every section not listed is hidden.
  const shown: Record<MediaType, Record<string, Section[]>> = {
    game: {
      Wishlist: [],
      Backlog: ["platform", "ownership"],
      Playing: ["startedOn", "platform", "ownership"],
      "On hold": ["platform", "ownership"],
      Stopped: ["platform", "ownership"],
      Completed: ["platform", "ownership"],
    },
    show: {
      Wishlist: [],
      Planned: ["ownership"],
      Watching: ["startedOn", "progress", "ownership"],
      Paused: ["progress", "ownership"],
      "Did not finish": ["progress", "ownership"],
      Watched: ["progress", "ownership"],
    },
    movie: {
      Wishlist: [],
      Planned: ["ownership"],
      "Did not finish": ["ownership"],
      Watched: ["ownership", "location"],
    },
  };

  it.each(statusCases)("$mediaType $name", ({ mediaType, name, base }) => {
    const expected = shown[mediaType][name];
    expect(expected, `no expectation for ${mediaType} ${name}`).toBeDefined();
    const sections = visibleSections(mediaType, base);
    expect(
      Object.keys(sections).filter((section) => sections[section as Section]),
    ).toEqual(expect.arrayContaining(expected!));
    expect(Object.values(sections).filter(Boolean)).toHaveLength(
      expected!.length,
    );
  });
});

describe("toNewItem", () => {
  // Every field the dialog can show, filled in, as if the user typed in each one before settling on a status.
  const filledIn = {
    startedOn: "2026-11-30",
    progress: 3,
    total: 9,
    platform: "PC",
    ownership: "borrowed",
    store: "Steam",
    location: "theatre",
  } satisfies Partial<AddItemForm>;

  const sectionFields: Record<Section, (keyof typeof filledIn)[]> = {
    startedOn: ["startedOn"],
    progress: ["progress", "total"],
    platform: ["platform"],
    ownership: ["ownership", "store"],
    location: ["location"],
  };

  it.each(statusCases)(
    "saves only the shown fields for $mediaType $name",
    ({ mediaType, name, base }) => {
      const data = form({
        ...filledIn,
        mediaType,
        title: "Item",
        statusName: name,
        statusBase: base,
      });
      const item = toNewItem(data, null);
      const sections = visibleSections(mediaType, base);
      for (const [section, fields] of Object.entries(sectionFields)) {
        for (const field of fields) {
          expect(item[field], `${field} (${section} section)`).toEqual(
            sections[section as Section] ? filledIn[field] : undefined,
          );
        }
      }
    },
  );

  it("turns blank text and missing numbers into absent fields", () => {
    const item = toNewItem(
      form({
        title: "Hades",
        statusName: "Playing",
        statusBase: "active",
        platform: "",
        store: "",
        year: null,
      }),
      null,
    );
    expect(item).toMatchObject({
      platform: undefined,
      store: undefined,
      year: undefined,
    });
  });

  it("carries over details the form does not show from an existing item", () => {
    const source: MediaItem = {
      id: "x",
      mediaType: "game",
      title: "Hades",
      statusName: "Playing",
      statusBase: "active",
      timeHours: 41,
      franchise: "Hades",
      summary: "Escape the underworld.",
    };
    expect(toNewItem(form({ title: "Hades" }), source)).toMatchObject({
      timeHours: 41,
      franchise: "Hades",
      summary: "Escape the underworld.",
    });
  });
});
