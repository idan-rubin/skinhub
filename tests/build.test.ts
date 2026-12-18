import { test } from "node:test";
import assert from "node:assert/strict";
import { page } from "../scripts/page.ts";
import { layoutFor, type Skin } from "../src/config.ts";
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
  for (const name of ["edit", "cancel", "done", "reset", "motion", "sizes"])
    assert.ok(html.includes('id="' + name + '"'));
});
