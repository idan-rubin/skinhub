import { stripTypeScriptTypes } from "node:module";
import { readFile, writeFile, rm, mkdir, copyFile } from "node:fs/promises";
import { page } from "./page.ts";

// Only the browser entry points and their explicit assets go to Pages.
await rm("dist", { recursive: true, force: true });
await mkdir("dist");
await writeFile("dist/index.html", page());
for (const name of ["deck.css", "mark.svg", "light.svg"])
  await copyFile("src/" + name, "dist/" + name);
for (const name of ["app", "layout", "grid", "config", "skins"]) {
  const source = await readFile("src/" + name + ".ts", "utf8");
  const code = stripTypeScriptTypes(source, { mode: "strip" }).replace(
    /(from\s+["']\.\/[^"']+)\.ts(["'])/g,
    "$1.js$2",
  );
  await writeFile("dist/" + name + ".js", code);
}
