import { test } from "node:test";
import assert from "node:assert/strict";
import { indexPage } from "../scripts/owner-page.ts";
test("The launcher includes all six skins, edit controls and browser assets", () => {
  const page = indexPage();
  for (const id of [
    "theater",
    "route",
    "community",
    "city",
    "calendar",
    "trend",
  ])
    assert.equal(page.split('data-skin="' + id + '"').length, 2);
  for (const id of ["edit", "done", "cancel", "reset", "sizes"])
    assert.ok(page.includes('id="' + id + '"'));
  assert.ok(page.includes('src="./deck.js"'));
  assert.ok(page.includes('href="./deck.css"'));
});

test("All linked tiles open a new tab while All links stays on the launcher", () => {
  const tiles = indexPage().match(/<a [^>]*class="tile [^"]*"[^>]*>/g) ?? [];
  assert.equal(tiles.length, 8);
  const internal = tiles.filter((tag) => tag.includes('data-tool="links"'));
  assert.equal(internal.length, 1);
  assert.doesNotMatch(internal[0], /target=/);
  for (const tag of tiles.filter((tag) => !internal.includes(tag))) {
    assert.match(tag, /target="_blank"/);
    assert.match(tag, /rel="noopener noreferrer"/);
  }
});
