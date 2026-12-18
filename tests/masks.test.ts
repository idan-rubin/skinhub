import { test } from "node:test";
import assert from "node:assert/strict";
import { expressionFrame, maskFace } from "../src/masks.ts";

test("Both masks trade expressions and hold the new faces until the next swap", () => {
  const start = { gold: 1, violet: 0 };
  const end = { gold: 0, violet: 1 };
  assert.deepEqual(expressionFrame(0, false), start);
  assert.deepEqual(expressionFrame(1, false), end);
  assert.deepEqual(expressionFrame(1.1, false), end);
  assert.deepEqual(expressionFrame(0, true), end);
  assert.deepEqual(expressionFrame(1, true), start);
});

test("The smile changes gradually in both directions through a neutral expression", () => {
  for (const reverse of [false, true]) {
    let previous = expressionFrame(0, reverse);
    for (let i = 1; i <= 100; i++) {
      const frame = expressionFrame(i / 100, reverse);
      assert.equal(frame.gold + frame.violet, 1);
      assert.ok(
        reverse ? frame.gold > previous.gold : frame.gold < previous.gold,
      );
      previous = frame;
    }
    assert.deepEqual(expressionFrame(0.5, reverse), { gold: 0.5, violet: 0.5 });
  }
});

test("Both eyes and the mouth change while the glass outline stays put", () => {
  const [sad, neutral, happy] = [0, 0.5, 1].map((s) =>
    maskFace(s).split("M").slice(1),
  );
  for (const path of [sad, neutral, happy]) {
    assert.equal(path.length, 4);
    assert.equal(path[0], sad[0]);
    assert.doesNotMatch(path.join(""), /NaN|Infinity/);
  }
  for (const part of [1, 2, 3]) {
    assert.equal(new Set([sad[part], neutral[part], happy[part]]).size, 3);
  }
});
