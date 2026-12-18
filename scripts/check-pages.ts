import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import { publicFiles, modules } from "./assets.ts";
import { skins } from "../src/skins.ts";

// Check the actual upload directory, including any stray files or directories.
const files = await readdir("dist", { withFileTypes: true });
assert.deepEqual(files.map((f) => f.name).sort(), [...publicFiles].sort());
for (const file of files)
  assert.ok(file.isFile(), file.name + " must be a file");

// Project Pages sites are served below a path. Every local reference must
// resolve inside this build, including imports rewritten from TypeScript.
function checkReferences(file: string, source: string, pattern: RegExp) {
  for (const [, ref] of source.matchAll(pattern)) {
    assert.ok(
      ref.startsWith("./") && publicFiles.includes(ref.slice(2)),
      `${file} refers to an unavailable asset: ${ref}`,
    );
  }
}
const html = await readFile("dist/index.html", "utf8");
checkReferences(
  "index.html",
  html,
  /<(?:link|script|img) [^>]*?(?:href|src)="([^"]+)"/g,
);
checkReferences(
  "deck.css",
  await readFile("dist/deck.css", "utf8"),
  /url\(["']?([^"')]+)["']?\)/g,
);
for (const name of modules) {
  const file = name + ".js";
  const source = await readFile("dist/" + file, "utf8");
  assert.doesNotMatch(
    source,
    /\/api\/(?:layout|tiles)|oai-authenticated-user-id|\.openai\//,
  );
  checkReferences(
    file,
    source,
    /^(?:import|export)\s+(?:[^;]*?\s+from\s+)?["']([^"']+)["']/gm,
  );
}

// Allow forks to link their own apps while keeping the official demo local.
if (process.env.GITHUB_REPOSITORY === "idan-rubin/skinhub") {
  assert.ok(
    skins.every((skin) => skin.url === undefined),
    "The public demo uses preview tiles only",
  );
}
