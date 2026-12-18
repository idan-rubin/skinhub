import { stripTypeScriptTypes } from "node:module";
import { readFile } from "node:fs/promises";

export async function compile(path: string) {
  const source = await readFile(path, "utf8");
  // Host modules and common modules share the same flat output directory.
  return stripTypeScriptTypes(source, { mode: "strip" }).replace(
    /(from\s+["'])(?:\.\.\/src\/|\.\/)([\w-]+)\.ts(["'])/g,
    "$1./$2.js$3",
  );
}
