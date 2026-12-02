import { beforeEach, describe, expect, it } from "vitest";
import { builtInStatuses, type MediaType, type NewItem } from "@mediajack/core";
import { memorySqlite, migrationFiles } from "../testing/memory-sqlite";
import { SqliteAdapter } from "./adapter";
import { ensureBaseData } from "./seed";

describe("migrations", () => {
  it("apply cleanly to an empty database", () => {
    const db = memorySqlite();
    expect(migrationFiles().length).toBeGreaterThan(0);
    expect(db.raw.prepare("PRAGMA integrity_check").all()).toEqual([
      { integrity_check: "ok" },
    ]);
    expect(db.raw.prepare("PRAGMA foreign_key_check").all()).toEqual([]);
  });

  it("create the tables the adapter uses", () => {
    const db = memorySqlite();
    const tables = (
      db.raw
        .prepare("SELECT name FROM sqlite_master WHERE type = 'table'")
        .all() as { name: string }[]
    ).map((row) => row.name);
    for (const table of [
      "meta",
      "media_type",
      "status",
      "item",
      "copy",
      "run",
      "season",
      "episode_watch",
      "platform",
      "store",
      "franchise",
      "list",
      "list_item",
      "change_log",
    ]) {
      expect(tables).toContain(table);
    }
  });

  it("reject an unknown status base type", () => {
    const db = memorySqlite();
    db.raw.exec(
      "INSERT INTO media_type (id, name, has_episodes, has_sessions, has_location) VALUES ('game', 'Games', 0, 1, 0)",
    );
    expect(() =>
      db.raw.exec(
        "INSERT INTO status (id, media_type, name, base_type, scope, sort_order, is_builtin, created_at, updated_at) VALUES ('s', 'game', 'Odd', 'someday', 'item', 0, 1, 0, 0)",
      ),
    ).toThrow(/CHECK constraint/);
  });
});

describe("base data", () => {
  it("seeds every built-in status with its base type", async () => {
    const db = memorySqlite();
    await ensureBaseData(db);
    for (const [mediaType, statuses] of Object.entries(builtInStatuses)) {
      const rows = await db.select<
        { name: string; base_type: string; scope: string }[]
      >(
        "SELECT name, base_type, scope FROM status WHERE media_type = $1 ORDER BY sort_order",
        [mediaType],
      );
      expect(rows.map((row) => [row.name, row.base_type])).toEqual(
        statuses.map((status) => [status.name, status.base]),
      );
      // Wishlist and planned statuses belong to the item; the rest are tracked on a run.
      for (const row of rows)
        expect(row.scope).toBe(
          row.base_type === "wishlist" || row.base_type === "planned"
            ? "item"
            : "run",
        );
    }
  });

  it("is safe to run on every start", async () => {
    const db = memorySqlite();
    await ensureBaseData(db);
    const count = (table: string) =>
      (
        db.raw.prepare(`SELECT COUNT(*) AS n FROM ${table}`).get() as {
          n: number;
        }
      ).n;
    const before = ["status", "platform", "store", "media_type", "meta"].map(
      count,
    );
    await ensureBaseData(db);
    await ensureBaseData(db);
    expect(
      ["status", "platform", "store", "media_type", "meta"].map(count),
    ).toEqual(before);
  });

  it("keeps the device id between starts", async () => {
    const db = memorySqlite();
    const deviceId = () =>
      (
        db.raw
          .prepare("SELECT value FROM meta WHERE key = 'device_id'")
          .get() as { value: string }
      ).value;
    await ensureBaseData(db);
    const first = deviceId();
    await ensureBaseData(db);
    expect(deviceId()).toBe(first);
  });
});

describe("SqliteAdapter", () => {
  let db: ReturnType<typeof memorySqlite>;
  let adapter: SqliteAdapter;

  beforeEach(async () => {
    db = memorySqlite();
    adapter = new SqliteAdapter(db);
    await adapter.initialize();
  });

  it("rejects a status that does not exist for the media type", async () => {
    const item: NewItem = {
      mediaType: "movie",
      title: "Dune",
      statusName: "Playing",
      statusBase: "active",
    };
    await expect(adapter.addItem(item)).rejects.toThrow(
      'Unknown status "Playing" for movie',
    );
    expect(await adapter.listItems()).toEqual([]);
  });

  it("records each change in the change log for sync", async () => {
    const item = await adapter.addItem({
      mediaType: "game",
      title: "Celeste",
      statusName: "Backlog",
      statusBase: "planned",
    });
    const rows = db.raw
      .prepare(
        "SELECT field, value_json, hlc FROM change_log WHERE table_name = 'item' AND row_id = ?",
      )
      .all(item.id) as { field: string; value_json: string; hlc: string }[];
    expect(
      Object.fromEntries(
        rows.map((row) => [row.field, JSON.parse(row.value_json)]),
      ),
    ).toMatchObject({ id: item.id, title: "Celeste", media_type: "game" });
    // Logical clock entries are unique and sort in the order they were written.
    const clocks = rows.map((row) => row.hlc);
    expect(new Set(clocks).size).toBe(clocks.length);
    expect([...clocks].sort()).toEqual(clocks);
  });

  it("stores show progress as watched episodes", async () => {
    await adapter.addItem({
      mediaType: "show",
      title: "Severance",
      statusName: "Watching",
      statusBase: "active",
      progress: 3,
      total: 9,
    });
    const watched = db.raw
      .prepare(
        "SELECT episode_number FROM episode_watch ORDER BY episode_number",
      )
      .all() as { episode_number: number }[];
    expect(watched.map((row) => row.episode_number)).toEqual([1, 2, 3]);
  });

  it("never stores more watched episodes than the show has", async () => {
    const saved = await adapter.addItem({
      mediaType: "show",
      title: "Short",
      statusName: "Watching",
      statusBase: "active",
      progress: 12,
      total: 4,
    });
    expect(saved).toMatchObject({ progress: 4, total: 4 });
  });

  it("reuses platforms and stores by name", async () => {
    const game = {
      mediaType: "game",
      statusName: "Playing",
      statusBase: "active",
      platform: "Steam Deck",
      ownership: "owned",
      store: "GOG",
    } as const;
    await adapter.addItem({ ...game, title: "One" });
    await adapter.addItem({ ...game, title: "Two" });
    expect(
      db.raw
        .prepare("SELECT COUNT(*) AS n FROM platform WHERE name = 'Steam Deck'")
        .get(),
    ).toEqual({ n: 1 });
    expect(
      db.raw
        .prepare("SELECT COUNT(*) AS n FROM store WHERE name = 'GOG'")
        .get(),
    ).toEqual({ n: 1 });
  });

  describe("status derived from runs", () => {
    // Adds an extra run with the given status to an item, as later tracking features will.
    function addRun(
      itemId: string,
      mediaType: MediaType,
      statusName: string,
      updatedAt: number,
    ) {
      const status = db.raw
        .prepare("SELECT id FROM status WHERE media_type = ? AND name = ?")
        .get(mediaType, statusName) as { id: string };
      db.raw
        .prepare(
          "INSERT INTO run (id, item_id, status_id, time_offset_seconds, created_at, updated_at) VALUES (?, ?, ?, 0, ?, ?)",
        )
        .run(
          `run-${statusName}-${updatedAt}`,
          itemId,
          status.id,
          updatedAt,
          updatedAt,
        );
    }

    it.each([
      ["Playing", "Completed", "Playing"],
      ["On hold", "Completed", "On hold"],
      ["Completed", "Stopped", "Completed"],
      ["Stopped", "Stopped", "Stopped"],
    ])(
      "an item with %s and %s runs shows as %s",
      async (first, second, expected) => {
        const item = await adapter.addItem({
          mediaType: "game",
          title: "Hades",
          statusName: first,
          statusBase: builtInStatuses.game.find((s) => s.name === first)!.base,
        });
        addRun(item.id, "game", second, Date.now() + 1000);
        expect((await adapter.listItems())[0]!.statusName).toBe(expected);
      },
    );

    it("uses the manual status when an item has no runs", async () => {
      await adapter.addItem({
        mediaType: "show",
        title: "Andor",
        statusName: "Planned",
        statusBase: "planned",
      });
      expect((await adapter.listItems())[0]).toMatchObject({
        statusName: "Planned",
        statusBase: "planned",
      });
      expect(db.raw.prepare("SELECT COUNT(*) AS n FROM run").get()).toEqual({
        n: 0,
      });
    });

    it("ignores trashed runs", async () => {
      const item = await adapter.addItem({
        mediaType: "game",
        title: "Hades",
        statusName: "Completed",
        statusBase: "finished",
      });
      addRun(item.id, "game", "Playing", Date.now() + 1000);
      db.raw
        .prepare(
          "UPDATE run SET deleted_at = 1 WHERE status_id = (SELECT id FROM status WHERE media_type = 'game' AND name = 'Playing')",
        )
        .run();
      expect((await adapter.listItems())[0]!.statusName).toBe("Completed");
    });
  });
});
