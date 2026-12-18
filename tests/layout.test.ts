import { test } from "node:test";
import assert from "node:assert/strict";
import { fit, change } from "../src/layout.ts";
import { sizes, canonical, validLayout, type Layout } from "../src/grid.ts";
import { layoutFor, flipSideways } from "../src/config.ts";
import { skins } from "../src/skins.ts";
const initial = layoutFor(skins);
const ids = skins.map((s) => s.id);
test("phone and desktop share one source of truth", () => {
  const phone = fit(initial, 4);
  assert.ok(validLayout(phone, ids));
  assert.deepEqual(fit(phone, 8), canonical(initial));
});
test("resizing and moving preserve unique tiles and stable saved coordinates", () => {
  for (const cols of [4, 8] as const) {
    let layout = fit(initial, cols);
    for (const size of ["wide", "medium", "small", "wide"] as const) {
      for (const id of ids) {
        layout = change(layout, id, { size });
        assert.equal(layout.tiles.find((t) => t.id === id)!.size, size);
        for (const [x, y] of [
          [0, 0],
          [1, 2],
          [3, 1],
          [cols, 8],
          [-1, -1],
        ]) {
          layout = change(layout, id, { x, y });
          const saved = JSON.stringify(layout);
          assert.ok(validLayout(JSON.parse(saved), ids));
          assert.ok(validLayout(fit(layout, cols === 8 ? 4 : 8), ids));
          assert.equal(JSON.stringify(layout), saved);
          assert.equal(
            layout.tiles.find((t) => t.id === id)!.x,
            Math.max(0, Math.min(x, cols - sizes[size][0])),
          );
        }
      }
    }
  }
});
test("moving one small tile onto another swaps them", () => {
  const moved = change(initial, "film", { x: 1, y: 3 });
  assert.equal(moved.tiles.find((t) => t.id === "lunar")?.x, 0);
  assert.deepEqual(initial, layoutFor(skins));
});
test("old, corrupt and overlapping grids are ignored", () => {
  for (const patch of [
    { id: "post" },
    { x: -1 },
    { size: "constructor" },
    { x: 1 },
    { y: 1.2 },
    { y: 64 },
  ]) {
    const copy: Layout = structuredClone(initial);
    Object.assign(copy.tiles[0], patch);
    assert.equal(validLayout(copy, ids), false);
  }
  for (const item of [null, {}, 42, { cols: 4, tiles: [] }, initial.tiles])
    assert.equal(validLayout(item, ids), false);
  assert.equal(validLayout(initial, ids.slice(1)), false);
});
test("only square highlights have a chance to turn sideways", () => {
  assert.ok(flipSideways(true, () => 0.49));
  assert.ok(!flipSideways(true, () => 0.5));
  assert.ok(!flipSideways(false, () => 0));
});
