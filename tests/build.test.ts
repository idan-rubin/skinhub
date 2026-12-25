import { test } from "node:test";
import assert from "node:assert/strict";
import { page } from "../scripts/page.ts";
import {
  artwork,
  firstHighlight,
  layoutFor,
  type Skin,
} from "../src/config.ts";
import { skins } from "../src/skins.ts";
const sample: Skin = {
  id: "sample",
  title: "Sample",
  art: "sail",
  size: "wide",
  x: 0,
  y: 0,
  highlights: ["A day at sea"],
};

test("a linked tile opens an HTTPS app in a separate tab", () => {
  const html = page([
    { ...sample, id: "custom", title: "A & B", url: "https://example.com/" },
  ]);
  assert.match(html, /data-skin="custom"/);
  assert.match(html, /href="https:\/\/example.com\/"/);
  const [link] = html.match(/<a [^>]*data-skin="custom"[^>]*>/g) ?? [];
  assert.ok(link);
  assert.match(link, /target="_blank"/);
  assert.match(link, /rel="noopener noreferrer"/);
  assert.ok(html.includes("A &amp; B"));
});
test("config rejects duplicate keys, overlaps, blank names and invalid destinations", () => {
  for (const url of [
    "file:///example",
    "https://name@example.com",
    "http://example.org",
    "data:text/plain,test",
    "//example.org",
    "",
  ]) {
    assert.throws(() => layoutFor([{ ...sample, url }]));
  }
  assert.throws(() => layoutFor([sample, sample]));
  assert.throws(() => layoutFor([sample, { ...sample, id: "second" }]));
  assert.throws(() => layoutFor([{ ...sample, title: " " }]));
  assert.throws(() => layoutFor([]));
});
test("a preview tile stays in the launcher alongside linked tiles", () => {
  const html = page([
    sample,
    { ...sample, id: "library", x: 4, url: "https://example.org/" },
  ]);
  assert.match(
    html,
    /<button [^>]*data-skin="sample"[^>]*aria-haspopup="dialog"/,
  );
  assert.match(html, /<a [^>]*data-skin="library"[^>]*target="_blank"/);
  assert.equal(html.match(/target="_blank"/g)?.length, 1);
});

test("the configured launcher builds with relative assets and an explicit policy", () => {
  const html = page();
  const links = skins.filter((s) => s.url);
  assert.equal(html.match(/target="_blank"/g)?.length ?? 0, links.length);
  assert.ok(html.includes("Content-Security-Policy"));
  assert.ok(html.includes("script-src 'self'"));
  assert.doesNotMatch(html, / (?:src|href)="\/| on\w+=/);
  assert.equal(
    html.match(/<(?:a|button) [^>]*data-skin=/g)?.length,
    skins.length,
  );
  for (const name of [
    "edit",
    "cancel",
    "done",
    "reset",
    "motion",
    "sizes",
    "pin",
    "toggle",
  ])
    assert.ok(html.includes('id="' + name + '"'));
});

test("pinned updates render as accessible text before the first turn", () => {
  const skin = { ...sample, highlights: ["Up & away", "Next"], pinned: true };
  const html = page([skin]);
  assert.match(html, /class="tile sail wide pinned"/);
  assert.match(html, /aria-describedby="update-sample"/);
  assert.match(html, /id="update-sample">Up &amp; away<\/span>/);
  assert.deepEqual(layoutFor([skin]).tiles, [
    { id: "sample", size: "wide", x: 0, y: 0, pinned: true },
  ]);
});

test("a local action changes only the first update and can be undone", () => {
  const toggle = { label: "Arrived", highlight: "Back at the dock" };
  const skin = { ...sample, toggle };
  assert.equal(firstHighlight(skin, true), toggle.highlight);
  assert.equal(firstHighlight(skin, false), sample.highlights[0]);
  assert.equal(firstHighlight(sample, true), sample.highlights[0]);
  assert.equal(firstHighlight({ ...sample, highlights: [] }, false), "");
  for (const invalid of [
    { ...skin, url: "https://example.org" },
    { ...skin, highlights: [] },
    { ...skin, toggle: { ...toggle, label: " " } },
    { ...skin, toggle: { ...toggle, highlight: " " } },
    { ...sample, pinned: true, highlights: [] },
  ])
    assert.throws(() => layoutFor([invalid]));
});

test("all artwork renders on repeated tiles with shared, unique paint references", () => {
  for (const art of artwork) {
    const html = page([
      { ...sample, art },
      { ...sample, art, id: "second", x: 4 },
    ]);
    assert.equal(
      html.match(/<svg [^>]*class="(?:glyph|scene)/g)?.length,
      2,
      art,
    );
    const ids = [...html.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]);
    assert.equal(new Set(ids).size, ids.length);
    for (const [, id] of html.matchAll(/url\(#([^)]+)\)/g))
      assert.ok(ids.includes(id));
  }
});
