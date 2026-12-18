import { test } from "node:test";
import assert from "node:assert/strict";
import { page } from "../scripts/page.ts";
import { layoutFor } from "../src/config.ts";
import { skins } from "../src/skins.ts";
test("a linked tile opens an HTTPS app in a separate tab", () => {
  const html = page([
    { ...skins[0], id: "custom", title: "A & B", url: "https://example.com/" },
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
    assert.throws(() => layoutFor([{ ...skins[0], url }]));
  }
  assert.throws(() => layoutFor([...skins, skins[0]]));
  assert.throws(() => layoutFor([skins[0], { ...skins[0], id: "second" }]));
  assert.throws(() => layoutFor([{ ...skins[0], title: " " }]));
  assert.throws(() => layoutFor([]));
});
test("sample build is relative, has an explicit policy and no inline handlers", () => {
  const html = page();
  assert.doesNotMatch(html, /target="_blank"/);
  assert.ok(html.includes("Content-Security-Policy"));
  assert.ok(html.includes("script-src 'self'"));
  assert.doesNotMatch(html, / (?:src|href)="\/| on\w+=/);
  assert.equal(html.match(/data-skin=/g)?.length, skins.length);
  for (const name of ["edit", "cancel", "done", "reset", "motion", "sizes"])
    assert.ok(html.includes('id="' + name + '"'));
});
