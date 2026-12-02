import { describe, expect, it } from "vitest";
import {
  builtInStatuses,
  formatOwnership,
  mediaLabel,
  mediaTypes,
  newId,
  statusLabel,
  type MediaType,
  type StatusBase,
} from "./index";

const allMediaTypes = mediaTypes.map((media) => media.id);

describe("built-in statuses", () => {
  it("cover every media type", () => {
    expect(Object.keys(builtInStatuses).sort()).toEqual(
      [...allMediaTypes].sort(),
    );
  });

  it.each(allMediaTypes)("%s statuses have unique names", (type) => {
    const names = builtInStatuses[type].map((status) => status.name);
    expect(new Set(names).size).toBe(names.length);
  });

  // statusLabel maps a base type back to one name, so two statuses sharing a base would be
  // indistinguishable once stored.
  it.each(allMediaTypes)(
    "%s statuses each use a different base type",
    (type) => {
      const bases = builtInStatuses[type].map((status) => status.base);
      expect(new Set(bases).size).toBe(bases.length);
    },
  );

  it("every media type can be finished and has something to start from", () => {
    for (const type of allMediaTypes) {
      const bases = builtInStatuses[type].map((status) => status.base);
      expect(bases).toContain("finished");
      expect(bases).toContain("planned");
    }
  });

  it("pins the MVP status lists", () => {
    expect(builtInStatuses.game.map((status) => status.name)).toEqual([
      "Wishlist",
      "Backlog",
      "Playing",
      "On hold",
      "Stopped",
      "Completed",
    ]);
    expect(builtInStatuses.show.map((status) => status.name)).toEqual([
      "Wishlist",
      "Planned",
      "Watching",
      "Paused",
      "Did not finish",
      "Watched",
    ]);
    expect(builtInStatuses.movie.map((status) => status.name)).toEqual([
      "Wishlist",
      "Planned",
      "Did not finish",
      "Watched",
    ]);
  });
});

describe("statusLabel", () => {
  it.each<[MediaType, StatusBase, string]>([
    ["game", "active", "Playing"],
    ["show", "active", "Watching"],
    ["game", "finished", "Completed"],
    ["movie", "finished", "Watched"],
    ["game", "planned", "Backlog"],
    ["show", "wishlist", "Wishlist"],
  ])("labels %s/%s as %s", (type, base, label) => {
    expect(statusLabel(type, base, "fallback")).toBe(label);
  });

  it("uses the canonical label even when a different name was stored", () => {
    expect(statusLabel("game", "paused", "Paused for now")).toBe("On hold");
  });

  it("falls back to the stored name when the media type has no status with that base", () => {
    expect(statusLabel("movie", "active", "Watching in theatre")).toBe(
      "Watching in theatre",
    );
  });
});

describe("mediaLabel", () => {
  it("gives the singular label", () => {
    expect(allMediaTypes.map(mediaLabel)).toEqual(["Game", "Show", "Movie"]);
  });
});

describe("formatOwnership", () => {
  it("labels each ownership value", () => {
    expect(formatOwnership("used_to_own")).toBe("Used to own");
    expect(formatOwnership("not_owned")).toBe("Not owned");
    expect(formatOwnership("subscription")).toBe("Subscription");
  });

  it("is empty when there is no ownership", () => {
    expect(formatOwnership(undefined)).toBe("");
  });
});

describe("newId", () => {
  it("returns unique UUIDs", () => {
    const ids = Array.from({ length: 1000 }, newId);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids.slice(0, 10))
      expect(id).toMatch(
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/,
      );
  });
});
