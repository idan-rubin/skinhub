import { test } from "node:test";
import assert from "node:assert/strict";
import { fromBands, validBoard } from "../worker/board.ts";

import { fit, change } from "../src/layout.ts";
import { sizes, type Layout } from "../src/grid.ts";
function permutations(items: string[]): string[][] {
  if (!items.length) return [[]];
  return items.flatMap((item, i) =>
    permutations(items.filter((_, j) => i !== j)).map((tail) => [
      item,
      ...tail,
    ]),
  );
}
const get = (layout: Layout, id: string) =>
  layout.tiles.find((t) => t.id === id)!;
const roundtrip = (layout: Layout): unknown =>
  JSON.parse(JSON.stringify(layout));
test("every original saved arrangement keeps its positions across both widths", () => {
  const orders = permutations(["route", "community", "city", "small"]);
  const groups = permutations(["calendar", "trend", "template", "links"]);
  for (const order of orders)
    for (const small of groups)
      for (let index = 0; index < 3; index++) {
        const bands = [order.slice(0, 2), order.slice(2)];
        bands.splice(index, 0, ["theater"]);
        const phone = fromBands(4, { bands, small }),
          desktop = fromBands(8, { bands, small });
        assert.ok(validBoard(phone) && validBoard(desktop));
        assert.deepEqual(fit(desktop, 4), phone);
        assert.deepEqual(fit(phone, 8), desktop);
      }
});
test("a small tile moves independently to an empty cell or swaps with a peer", () => {
  const start = fromBands(8),
    after = change(start, "calendar", { x: 3, y: 4 });
  assert.deepEqual(get(after, "calendar"), {
    id: "calendar",
    x: 3,
    y: 4,
    size: "small",
  });
  for (const t of start.tiles)
    if (t.id !== "calendar") assert.deepEqual(get(after, t.id), t);
  const swap = change(start, "trend", { x: 6, y: 0 });
  assert.equal(get(swap, "calendar").x, 7);
  assert.equal(get(swap, "trend").x, 6);
  assert.deepEqual(start, fromBands(8));
});
test("resizing holds the top left corner when possible and clamps at the right edge", () => {
  const start = fromBands(4);
  const grown = change(start, "trend", { size: "wide" });
  assert.deepEqual(get(grown, "trend"), {
    id: "trend",
    x: 0,
    y: 4,
    size: "wide",
  });
  assert.deepEqual(get(grown, "theater"), get(start, "theater"));
  assert.ok(validBoard(grown));
  const shrunk = change(grown, "trend", { size: "small" });
  assert.equal(get(shrunk, "trend").x, 0);
  for (const t of grown.tiles)
    if (t.id !== "trend") assert.deepEqual(get(shrunk, t.id), t);
});
test("every tile accepts every size, even when other tiles fill the target", () => {
  for (const cols of [4, 8] as const) {
    let state = fromBands(cols);
    for (const size of ["wide", "medium", "small", "wide"] as const)
      for (const tile of state.tiles) {
        state = change(state, tile.id, { size });
        assert.ok(validBoard(roundtrip(state)));
        assert.equal(get(state, tile.id).size, size);
        for (const [x, y] of [
          [0, 0],
          [cols - 1, 0],
          [1, 2],
          [cols, 8],
          [-1, -1],
        ]) {
          const placed = change(state, tile.id, { x, y });
          assert.ok(
            validBoard(placed) && validBoard(fit(placed, cols === 4 ? 8 : 4)),
          );
          assert.equal(
            get(placed, tile.id).x,
            Math.max(0, Math.min(x, cols - sizes[size][0])),
          );
        }
      }
  }
});
test("corrupt layouts, duplicates, overlaps and invalid sizes are rejected", () => {
  for (const patch of [
    { id: "route" },
    { size: "huge" },
    { y: 2 },
    { x: -1 },
    { x: 1 },
    { y: 1.4 },
    { y: 200 },
  ]) {
    const layout = fromBands(4);
    Object.assign(layout.tiles[0], patch);
    assert.equal(validBoard(layout), false);
  }
  for (const bad of [
    null,
    {},
    [],
    { cols: 4, tiles: [] },
    { cols: 9, tiles: [] },
  ]) {
    assert.equal(validBoard(bad), false);
    assert.deepEqual(fromBands(8, bad), fromBands(8));
  }
});
