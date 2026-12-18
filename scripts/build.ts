import { staticAssets, modules } from "./assets.ts";
import { compile } from "./compile.ts";
import {
  readFile,
  writeFile,
  rm,
  mkdir,
  copyFile,
  appendFile,
} from "node:fs/promises";
import { page } from "./page.ts";

// Pages has no profile, database, worker, or owner assets.
await rm("dist", { recursive: true, force: true });
await mkdir("dist");
await writeFile("dist/index.html", page());
for (const name of staticAssets) await copyFile("src/" + name, "dist/" + name);
await appendFile("dist/deck.css", await readFile("src/demo.css"));
for (const name of modules)
  await writeFile("dist/" + name + ".js", await compile("src/" + name + ".ts"));
