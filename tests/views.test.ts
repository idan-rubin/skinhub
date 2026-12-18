import { test } from "node:test";
import assert from "node:assert/strict";
import app from "../worker/index.ts";
import {
  flipSideways,
  lines,
  liveMessageCount,
  period,
  seriesSegments,
} from "../src/views.ts";
import { indexPage } from "../scripts/owner-page.ts";

test("Square highlights can turn either way and wide ones always flip vertically", () => {
  assert.equal(
    flipSideways(true, () => 0.49),
    true,
  );
  assert.equal(
    flipSideways(true, () => 0.5),
    false,
  );
  assert.equal(
    flipSideways(false, () => 0),
    false,
  );
  assert.equal(
    flipSideways(false, () => 0.99),
    false,
  );
});

test("Daylight follows the local clock across midnight", () => {
  assert.deepEqual([0, 5, 6, 11, 12, 17, 18, 23].map(period), [
    "evening",
    "evening",
    "morning",
    "morning",
    "afternoon",
    "afternoon",
    "evening",
    "evening",
  ]);
});
test("Show actions only for current, actionable entries", () => {
  const data = {
    id: "community",
    state: "attention",
    issue: "Sign in",
    messages: ["Shift", "Shift"],
  };
  assert.deepEqual(lines(data, true), ["Shift", "Sign in"]);
  assert.deepEqual(lines(data, false), ["Shift"]);
  assert.deepEqual(lines({ ...data, state: "stale" }, true), ["Shift"]);
  assert.deepEqual(lines({ ...data, state: "unavailable" }, true), []);
});
test("Each additional highlight gets a separate 50 percent chance", () => {
  const data = {
    id: "sample",
    state: "ok",
    messages: ["First", "Second", "Third"],
  };
  const outcomes = [0.49, 0.5].flatMap((first) =>
    [0.49, 0.5].map((second) => {
      const rolls = [first, second];
      const count = liveMessageCount(data, true, () => rolls.shift()!);
      assert.equal(rolls.length, first < 0.5 ? 0 : 1);
      return count;
    }),
  );
  assert.deepEqual(outcomes, [3, 2, 1, 1]);
});

test("Live turns stop at three or the last distinct highlight", () => {
  const count = (messages: string[]) =>
    liveMessageCount({ id: "sample", state: "ok", messages }, true, () => 0);
  assert.equal(count([]), 0);
  assert.equal(count(["Solo", " Solo ", " "]), 1);
  assert.equal(count(["First", "Second", "First"]), 2);
  assert.equal(count(["First", "Second", "Third", "Fourth"]), 3);
});

test("Old information and action prompts never trigger a follow-up", () => {
  const data = {
    id: "sample",
    state: "ok",
    messages: ["First", "Second", "Third"],
  };
  const noRoll = () => assert.fail("Should not draw a random number");
  assert.equal(liveMessageCount(data, false, noRoll), 1);
  for (const state of ["stale", "attention"]) {
    assert.equal(
      liveMessageCount({ ...data, state, issue: "Sign in" }, true, noRoll),
      1,
    );
  }
  assert.equal(
    liveMessageCount({ ...data, state: "unavailable" }, true, noRoll),
    0,
  );
});

test("Missing measurements break a trend instead of fabricating a line", () => {
  assert.deepEqual(seriesSegments([0, 100, null, null, 50, 10, null]), [
    "M10,78 L25,18",
    "M70,48 L85,72",
  ]);
});
test("Display menu includes manual and concealed modes", () => {
  const page = indexPage();
  for (const key of [
    'data-view="live"',
    'data-view="details"',
    'data-view="logos"',
    'id="next-details"',
  ])
    assert.ok(page.includes(key));
});
function client() {
  let row: string | undefined;
  const db = {
    prepare: () => ({
      first: async () => (row ? { payload: row } : null),
      bind: (payload: string) => ({
        first: async () => null,
        run: async () => {
          row = payload;
        },
      }),
    }),
  };
  return async (overrides: Record<string, object>) => {
    const tiles = [
      "theater",
      "city",
      "route",
      "community",
      "calendar",
      "trend",
    ].map((id) => ({
      id,
      state: "ok",
      messages: ["Past trip"],
      ...overrides[id],
    }));
    const response = await app.fetch(
      new Request("https://example.test/mcp", {
        method: "POST",
        body: JSON.stringify({
          method: "tools/call",
          params: {
            name: "save_tile_highlights",
            arguments: { checkedAt: new Date().toISOString(), tiles },
          },
        }),
      }),
      { DB: db },
    );
    const body = (await response.json()) as {
      result: {
        isError?: boolean;
        structuredContent?: { tiles: Array<{ id: string; visual?: unknown }> };
      };
    };
    return body.result;
  };
}
test("A plain refresh retains only a matching past route and matching play artwork", async () => {
  const save = client();
  const route = {
    routeDate: "2026-01-01",
    route: [
      [0, 0],
      [50, 100],
    ],
  };
  const play = {
    shows: [{ title: "Title", venue: "Theatre", motif: "stage" }],
  };
  const first = await save({
    route: { visual: route },
    trend: { visual: { week: [0, null, 40, 20, null, null, null] } },
    theater: { messages: ["Title · 8 PM"], visual: play },
    city: { visual: { photo: "https://photos.zillowstatic.com/public.jpg" } },
  });
  assert.ok(first.structuredContent);
  const update = await save({ theater: { messages: ["Title · 7 PM"] } });
  const lookup = (id: string) =>
    update.structuredContent?.tiles.find((t) => t.id === id)?.visual;
  assert.deepEqual(lookup("route"), route);
  assert.deepEqual(lookup("theater"), play);
  assert.equal(lookup("trend"), undefined);
  assert.equal(lookup("city"), undefined);
  const changed = await save({ route: { messages: ["Other trip"] } });
  assert.ok(changed.structuredContent?.tiles.every((t) => !t.visual));
});
test("Do not store untrusted links, invalid routes or insufficient trend data", async () => {
  const save = client();
  for (const photo of [
    "http://photos.zillowstatic.com/public.jpg",
    "https://example.com/pic",
    "https://photos.zillowstatic.com/p?key=private",
  ]) {
    assert.equal((await save({ city: { visual: { photo } } })).isError, true);
  }
  assert.equal(
    (
      await save({
        trend: {
          visual: { week: [null, null, null, null, null, 1, null] },
        },
      })
    ).isError,
    true,
  );
  assert.equal(
    (
      await save({
        route: {
          visual: {
            routeDate: "2026-02-31",
            route: [
              [10, 12],
              [30, 5],
            ],
          },
        },
      })
    ).isError,
    true,
  );
  assert.equal(
    (
      await save({
        route: {
          visual: {
            routeDate: "2026-02-28",
            route: [
              [10, 12],
              [30, 110],
            ],
          },
        },
      })
    ).isError,
    true,
  );
  const stale = await save({
    city: {
      state: "stale",
      visual: { photo: "https://photos.zillowstatic.com/public.jpg" },
    },
  });
  assert.ok(stale.structuredContent?.tiles.every((t) => !t.visual));
});
