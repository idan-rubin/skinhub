import { test } from "node:test";
import assert from "node:assert/strict";
import { fit, change } from "../src/layout.ts";
import {
  sizes,
  gridRows,
  canonical,
  validLayout,
  type Layout,
} from "../src/grid.ts";
import { layoutFor, flipSideways } from "../src/config.ts";
import { skins } from "../src/skins.ts";

// Keep the cases below stable when a fork replaces the example catalog.
const initial: Layout = {
  cols: 8,
  tiles: [
    { id: "banner", size: "wide", x: 0, y: 0 },
    { id: "left", size: "medium", x: 4, y: 0 },
    { id: "right", size: "medium", x: 6, y: 0 },
    { id: "post", size: "small", x: 0, y: 2 },
    { id: "clock", size: "small", x: 1, y: 2 },
    { id: "album", size: "medium", x: 2, y: 2 },
    { id: "view", size: "wide", x: 4, y: 2 },
    { id: "film", size: "small", x: 0, y: 3 },
    { id: "lunar", size: "small", x: 1, y: 3 },
  ],
};
const ids = initial.tiles.map((t) => t.id);

test("the configured tiles fit on both phone and desktop", () => {
  const layout = layoutFor(skins);
  for (const cols of [4, 8] as const)
    assert.ok(
      validLayout(
        fit(layout, cols),
        skins.map((s) => s.id),
      ),
    );
});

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
  const before = structuredClone(initial);
  const moved = change(initial, "film", { x: 1, y: 3 });
  assert.equal(moved.tiles.find((t) => t.id === "lunar")?.x, 0);
  assert.deepEqual(initial, before);
});
test("pinned faces follow a tile through folding, resizing and a saved layout", () => {
  const layout = structuredClone(initial);
  layout.tiles[1].pinned = true;
  const phone = fit(layout, 4);
  const small = change(phone, "left", { size: "small" });
  const saved = JSON.parse(JSON.stringify(canonical(small)));
  assert.ok(validLayout(saved, ids));
  const restored = change(fit(saved, 8), "left", { size: "medium" });
  assert.deepEqual(
    restored.tiles.filter((t) => t.pinned).map((t) => t.id),
    ["left"],
  );
});
test("old, corrupt and overlapping grids are ignored", () => {
  for (const patch of [
    { pinned: "false" },
    { id: "post" },
    { x: -1 },
    { size: "constructor" },
    { x: 1 },
    { y: 1.2 },
    { y: gridRows - 1 },
    { y: gridRows },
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

test("32 wide tiles can fold and move even when gaps split the free rows", () => {
  const tiles: Layout["tiles"] = Array.from({ length: 32 }, (_, i) => ({
    id: "tile-" + i,
    size: "wide",
    x: (i % 2) * 4,
    y: 2 * Math.floor(i / 2) + Math.floor(i / 8) + 1,
  }));
  const keys = tiles.map((t) => t.id);
  const desktop: Layout = { cols: 8, tiles };
  assert.ok(validLayout(desktop, keys));
  const folded = fit(desktop, 4);
  assert.ok(validLayout(folded, keys));

  const packed: Layout = {
    cols: 4,
    tiles: tiles.map((t, i) => ({ ...t, x: 0, y: i * 2 })),
  };
  const moved = change(packed, keys[0], { y: 1 });
  assert.ok(validLayout(moved, keys));
  assert.equal(moved.tiles.find((t) => t.id === keys[0])?.y, 1);
  assert.equal(packed.tiles[0].y, 0);

  const scattered: Layout = {
    cols: 4,
    tiles: tiles.map((t, i) => ({ ...t, x: 0, y: i * 3 + 1 })),
  };
  assert.ok(validLayout(scattered, keys));
  const collision = change(scattered, keys[0], { y: 3 });
  assert.ok(validLayout(collision, keys));
  assert.ok(validLayout(fit(collision, 8), keys));
});
