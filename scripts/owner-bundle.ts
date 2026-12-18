import { readFile } from "node:fs/promises";
import { sharedModules, staticAssets } from "./assets.ts";
import { compile } from "./compile.ts";
import { indexPage } from "./owner-page.ts";
import { parseProfile } from "../worker/profile.ts";

type Asset = [contentType: string, content: string, base64?: boolean];
type Brand = "route" | "community" | "calendar" | "trend";
const logoFormats = {
  route: "png",
  community: "svg",
  calendar: "png",
  trend: "svg",
} as const;
const js = "text/javascript; charset=utf-8";

// The worker host accepts one module. Include only the three pure dependencies
// of the server. Reject new imports until the build knows how to resolve them.
function inline(source: string, allowed: string[]) {
  const body = source.replace(
    /^import\s*\{[^}]*\}\s*from\s*["']\.\/([\w-]+)\.js["'];/gm,
    (_, name: string) => {
      if (!allowed.includes(name))
        throw Error("Unknown worker module: " + name);
      return "";
    },
  );
  if (/^\s*import\b/m.test(body)) throw Error("Unresolved worker import");
  return body;
}

export async function ownerBundle(
  config: unknown,
  readBrand: (filename: string) => Promise<Buffer>,
) {
  const profile = parseProfile(config);
  const definition = "const profile = " + JSON.stringify(profile) + ";\n";
  const assets: Record<string, Asset> = {
    "/": ["text/html; charset=utf-8", indexPage(profile)],
    "/profile.js": [js, "export " + definition],
  };
  for (const name of sharedModules)
    assets["/" + name + ".js"] = [js, await compile("src/" + name + ".ts")];
  for (const name of ["board", "sync", "deck"])
    assets["/" + name + ".js"] = [js, await compile("worker/" + name + ".ts")];
  for (const name of staticAssets)
    assets["/" + name] = [
      name.endsWith(".svg") ? "image/svg+xml" : "text/css; charset=utf-8",
      await readFile("src/" + name, "utf8"),
    ];

  for (const role of Object.keys(logoFormats) as Brand[]) {
    const ext = logoFormats[role];
    const bytes = await readBrand(profile[role] + "." + ext);
    if (!bytes.length) throw Error("Empty brand asset: " + role);
    assets["/brand/" + role + "." + ext] =
      ext === "png"
        ? ["image/png", bytes.toString("base64"), true]
        : ["image/svg+xml", bytes.toString("utf8")];
  }

  const grid = inline(assets["/grid.js"][1], []).replace(/^export /gm, "");
  const board = inline(assets["/board.js"][1], ["profile", "grid"]).replace(
    /^export /gm,
    "",
  );
  const server = inline(await compile("worker/index.ts"), [
    "profile",
    "board",
    "grid",
  ]);
  return [
    "const ASSETS = " + JSON.stringify(assets) + ";",
    definition,
    grid,
    board,
    server,
  ].join("\n");
}
