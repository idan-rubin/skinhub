import { test } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { readFileSync, readdirSync } from "node:fs";
import worker, { catalogFor, renderCatalog } from "../worker/index.ts";
import { indexPage } from "../scripts/owner-page.ts";
import { change, fit } from "../src/layout.ts";
import { fromBands } from "../worker/board.ts";
import { canonical } from "../src/grid.ts";
import { canCache, reconcile, readLocal } from "../worker/sync.ts";

const desktop = fromBands(8);
const wide = change(desktop, "route", { size: "wide" });
const swapped = change(desktop, "calendar", { x: 7, y: 0 });
const signedIn = "demo-owner";
const origin = "https://example.test";

function database() {
  const db = new DatabaseSync(":memory:");
  for (const migration of readdirSync("drizzle")
    .filter((x) => x.endsWith(".sql"))
    .sort()) {
    db.exec(readFileSync("drizzle/" + migration, "utf8"));
  }
  return {
    prepare(sql: string) {
      const query = db.prepare(sql);
      function bound(...args: string[]) {
        return {
          first: async () =>
            (query.get(...args) as
              { revision: number; payload: string } | undefined) ?? null,
          run: async () => query.run(...args),
        };
      }
      return { ...bound(), bind: bound };
    },
  };
}
async function scope(id: string) {
  const bytes = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode("skinhub-layout:" + id),
  );
  return Buffer.from(bytes).toString("hex");
}
function session() {
  const DB = database();
  return async function call(
    change?: unknown,
    user = signedIn,
    overrides: Record<string, string> = {},
    site = origin,
  ) {
    const headers = {
      "oai-authenticated-user-id": user,
      "x-skinhub-account": await scope(user),
      origin: site,
      "content-type": "application/json",
      ...overrides,
    };
    return worker.fetch(
      new Request(site + "/api/layout", {
        method: change ? "PUT" : "GET",
        headers,
        body: change ? JSON.stringify(change) : undefined,
      }),
      { DB },
    );
  };
}
test("A new browser and a renamed host load the signed-in owner's exact positions and sizes", async () => {
  const call = session();
  const start = await call();
  assert.deepEqual(await start.json(), { layout: null, revision: 0 });
  assert.match(start.headers.get("cache-control")!, /no-store/);
  const initial = await call({ revision: 0, layout: swapped });
  assert.equal(initial.status, 200);
  const save = await call({ revision: 1, layout: wide });
  assert.equal(save.status, 200);
  const elsewhere = await call(
    undefined,
    signedIn,
    {},
    "https://new.example.test",
  );
  assert.deepEqual(await elsewhere.json(), {
    revision: 2,
    layout: canonical(wide),
  });
  const other = await call(undefined, "other-account");
  assert.deepEqual(await other.json(), { layout: null, revision: 0 });
  assert.equal(
    (await call({ revision: 0, layout: desktop }, "other-account")).status,
    200,
  );
  assert.deepEqual(await (await call()).json(), {
    revision: 2,
    layout: canonical(wide),
  });
  const phone = change(fit(wide, 4), "route", { size: "small" });
  assert.equal((await call({ revision: 2, layout: phone })).status, 200);
  assert.deepEqual(await (await call()).json(), {
    revision: 3,
    layout: canonical(phone),
  });
});
test("A stale tab, late import, or retried save cannot erase newer positions", async () => {
  const call = session();
  const first = { revision: 0, layout: wide };
  assert.equal((await call(first)).status, 200);
  assert.equal((await call(first)).status, 200);
  assert.equal((await call({ revision: 0, layout: swapped })).status, 409);
  const [one, two] = await Promise.all([
    call({ revision: 1, layout: swapped }),
    call({ revision: 1, layout: desktop }),
  ]);
  assert.deepEqual([one.status, two.status].sort(), [200, 409]);
  assert.deepEqual(await one.json(), await two.json());
  assert.equal((await call({ revision: 2, layout: desktop })).status, 200);
  assert.deepEqual(await (await call()).json(), {
    revision: 3,
    layout: canonical(desktop),
  });
});
test("Reject missing identity, switched accounts, cross-origin writes and invalid grids", async () => {
  const call = session();
  const good = { layout: wide, revision: 0 };
  assert.equal((await call(good, "")).status, 401);
  assert.equal((await call(undefined, "")).status, 401);
  assert.equal(
    (
      await call(good, signedIn, {
        "x-skinhub-account": await scope("different"),
      })
    ).status,
    403,
  );
  assert.equal(
    (await call(good, signedIn, { origin: "https://other.test" })).status,
    403,
  );
  for (const layout of [
    { ...wide, cols: 6 },
    { ...wide, tiles: [] },
    { ...wide, tiles: wide.tiles.map((t) => ({ ...t, x: 0, y: 0 })) },
  ]) {
    assert.equal((await call({ layout, revision: 0 })).status, 400);
  }
  assert.equal((await call({ revision: -1, layout: wide })).status, 400);
  assert.equal((await call({ ...good, spill: "a".repeat(4100) })).status, 413);
  assert.deepEqual(await (await call()).json(), { revision: 0, layout: null });
  const clean = await call({
    revision: 0,
    layout: {
      ...wide,
      other: true,
      tiles: wide.tiles.map((t) => ({ ...t, other: true })),
    },
  });
  assert.deepEqual(await clean.json(), {
    revision: 1,
    layout: canonical(wide),
  });
});
test("Import earlier browser layouts once and never publish a fresh default automatically", () => {
  const old = {
    bands: [["community", "route"], ["theater"], ["small", "city"]],
    small: ["links", "calendar", "template", "trend"],
  };
  const v1 = readLocal(
    (k) => (k.endsWith(".v1") ? JSON.stringify(old) : null),
    "cache",
    4,
  );
  assert.deepEqual(v1?.layout, canonical(fromBands(4, old)));
  const v2 = readLocal(
    (k) => (k.endsWith(".v2") ? JSON.stringify(swapped) : null),
    "cache",
    4,
  );
  assert.equal(reconcile(v2, { revision: 0, layout: null }), "upload");
  assert.equal(reconcile(v2, { revision: 1, layout: wide }), "conflict");
  assert.equal(reconcile(v2, { revision: 1, layout: swapped }), "accept");
  assert.equal(
    readLocal(() => null, "cache", 4),
    null,
  );
  assert.equal(
    readLocal(
      () => {
        throw Error("blocked");
      },
      "cache",
      4,
    ),
    null,
  );
  assert.equal(
    readLocal(
      (k) => (k.endsWith(".v2") ? JSON.stringify(desktop) : null),
      "cache",
      8,
    )?.pending,
    false,
  );
});
test("Offline changes retry only against their own saved version", () => {
  const record = { layout: swapped, revision: 4, pending: true };
  const local = readLocal(
    (k) => JSON.stringify(k === "cache" ? record : desktop),
    "cache",
    8,
  );
  assert.equal(reconcile(local, { layout: wide, revision: 4 }), "upload");
  assert.equal(reconcile(local, { layout: wide, revision: 5 }), "conflict");
  assert.equal(reconcile(local, { layout: swapped, revision: 5 }), "accept");
  assert.equal(reconcile(local, { layout: wide, revision: 3 }), "wait");
  assert.equal(
    reconcile({ ...record, pending: false }, { layout: wide, revision: 5 }),
    "accept",
  );
});

test("A stale browser tab cannot discard another tab's pending recovery copy", () => {
  const pending = { revision: 1, pending: true, layout: wide };
  const accepted = { revision: 2, pending: false, layout: swapped };
  assert.equal(canCache(null, pending, accepted), false);
  assert.equal(
    canCache({ ...pending, layout: desktop }, pending, accepted),
    false,
  );
  assert.equal(canCache(pending, pending, accepted), true);
  assert.equal(canCache(null, pending, { ...accepted, layout: wide }), true);
  assert.equal(canCache(null, { ...accepted, revision: 3 }, accepted), false);
});

async function setupCatalog() {
  const DB = database();
  const data = Object.fromEntries(
    [
      "theater",
      "route",
      "community",
      "city",
      "calendar",
      "trend",
      "starter",
      "preview",
      "notes",
      "studio",
      "template",
      "links",
    ].map((id) => [
      id,
      {
        title: id,
        href: id === "links" ? "#workbench" : "https://example.org/" + id,
      },
    ]),
  );
  await DB.prepare(
    "INSERT INTO tile_layouts (account,revision,payload) VALUES (?,1,?)",
  )
    .bind("first", JSON.stringify(desktop))
    .run();
  await DB.prepare("INSERT INTO skin_catalog (account,payload) VALUES (?,?)")
    .bind("first", JSON.stringify(data))
    .run();
  return { DB, data };
}
test("Only a matching saved account renders its catalog", async () => {
  const { DB, data } = await setupCatalog();
  data.theater = {
    title: 'A & B "Live"',
    href: "https://example.org/app?a=1&b=2",
  };
  await DB.prepare("UPDATE skin_catalog SET payload=? WHERE account=?")
    .bind(JSON.stringify(data), "first")
    .run();
  assert.deepEqual(await catalogFor({ DB }, "first"), data);
  assert.equal(await catalogFor({ DB }, "second"), null);
  const stored = await catalogFor({ DB }, "first");
  assert.ok(stored);
  const html = renderCatalog(indexPage(), stored);
  assert.ok(html.includes("A &amp; B &quot;Live&quot;"));
  assert.ok(html.includes("https://example.org/app?a=1&amp;b=2"));
  assert.doesNotMatch(html, /__(title|href)_/);
  assert.equal((await worker.fetch(new Request(origin), { DB })).status, 401);
  assert.equal(
    (
      await worker.fetch(
        new Request(origin, {
          headers: { "oai-authenticated-user-id": "another" },
        }),
        { DB },
      )
    ).status,
    403,
  );
});
test("The catalog does not accept non HTTPS destinations", async () => {
  const { DB, data } = await setupCatalog();
  data.city.href = "file:///sample";
  await DB.prepare("UPDATE skin_catalog SET payload=? WHERE account=?")
    .bind(JSON.stringify(data), "first")
    .run();
  await assert.rejects(catalogFor({ DB }, "first"), /Catalog unavailable/);
});

test("Reading a catalog never creates or modifies a row", async () => {
  const { DB } = await setupCatalog();
  const before = await DB.prepare("SELECT payload FROM skin_catalog").first();
  assert.ok(await catalogFor({ DB }, "first"));
  assert.equal(await catalogFor({ DB }, "unknown"), null);
  assert.deepEqual(
    await DB.prepare("SELECT payload FROM skin_catalog").first(),
    before,
  );
  assert.equal(
    await DB.prepare(
      "SELECT payload FROM skin_catalog WHERE account='unknown'",
    ).first(),
    null,
  );
});
