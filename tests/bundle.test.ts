import test from "node:test";
import assert from "node:assert/strict";
import { ownerBundle } from "../scripts/owner-bundle.ts";
import { profile, parseProfile } from "../worker/profile.ts";
import { compile } from "../scripts/compile.ts";
import { sharedModules } from "../scripts/assets.ts";
import type service from "../worker/index.ts";
import { createHash } from "node:crypto";

const board = {
  ...profile,
  route: "walk-2",
  theater: "concert",
  tagline: "Sample & friends",
};
const catalog = Object.fromEntries(
  [
    board.theater,
    board.route,
    board.community,
    board.city,
    board.calendar,
    board.trend,
    board.starter,
    board.preview,
    board.notes,
    board.studio,
    "links",
    "template",
  ].map((key) => [
    key,
    {
      title: key,
      href: key === "links" ? "#workbench" : "https://example.org/" + key,
    },
  ]),
);

test("owner build rejects missing fields, aliases, and unrecognized configuration", async () => {
  for (const wrong of [
    null,
    {},
    { ...board, route: "links" },
    { ...board, city: board.theater },
    { ...board, route: "../other" },
    { ...board, unknown: "field" },
  ]) {
    assert.throws(() => parseProfile(wrong));
  }
  await assert.rejects(
    ownerBundle(board, async () => Buffer.alloc(0)),
    /Empty brand/,
  );
});

test("packaged worker shares the Pages renderer and serves the signed-in catalog", async () => {
  const files: string[] = [];
  const code = await ownerBundle(board, async (name) => {
    files.push(name);
    return Buffer.from("test-logo");
  });
  assert.ok(files.includes("walk-2.png"));
  assert.ok(!code.includes("Sample tiles · Layout saved"));
  const { default: worker } = (await import(
    "data:text/javascript;base64," + Buffer.from(code).toString("base64")
  )) as { default: typeof service };
  const user = "sample-owner";
  const digest = createHash("sha256")
    .update("skinhub-layout:" + user)
    .digest("hex");
  const env = {
    DB: {
      prepare: (query: string) => ({
        first: async () => null,
        bind: (id: string) => ({
          first: async () =>
            query.includes("skin_catalog") && id === digest
              ? { payload: JSON.stringify(catalog), revision: 1 }
              : null,
          run: async () => {},
        }),
      }),
    },
  };
  const get = (path: string, visitor?: string) =>
    worker.fetch(
      new Request("https://example.test" + path, {
        headers: visitor ? { "oai-authenticated-user-id": visitor } : {},
      }),
      env,
    );
  assert.equal((await get("/")).status, 401);
  assert.equal((await get("/", "other")).status, 403);
  const response = await get("/", user);
  assert.equal(response.status, 200);
  assert.match(response.headers.get("cache-control") ?? "", /no-store/);
  const html = await response.text();
  assert.match(html, /data-skin="walk-2"/);
  assert.match(html, /href="https:\/\/example.org\/walk-2"/);
  assert.match(html, /Sample &amp; friends/);
  assert.doesNotMatch(html, /__(href|title|SKINHUB_LAYOUT)_/);
  for (const name of sharedModules) {
    const asset = await get("/" + name + ".js", user);
    assert.equal(await asset.text(), await compile("src/" + name + ".ts"));
  }
  assert.equal((await get("/brand/route.png", user)).status, 200);
  assert.equal((await get("/skins.js", user)).status, 404);
  assert.equal((await get("/.openai/board.json", user)).status, 404);
});
