import { execFileSync } from "node:child_process";
import {
  mkdirSync,
  readFileSync,
  realpathSync,
  unlinkSync,
  writeFileSync,
} from "node:fs";
import { dirname, join, sep } from "node:path";
import { parseProfile } from "../worker/profile.ts";

const marker = ".openai/skinhub-release.json";
const board = ".openai/board.json";
const managed =
  /^(?:(?:src|tests|scripts)\/[\w.-]+\.(?:ts|css|svg)|worker\/[\w-]+\.ts|drizzle\/[\w-]+\.sql|package(?:-lock)?\.json|tsconfig\.json)$/;
const retired =
  /^worker\/web\/(?:deck\.css|(?:deck|grid|layout|masks|sync|views)\.ts|(?:light|mark)\.svg)$/;

// The original page builder assigned roles in this order. Read only its literal
// keys and display copy. Never import or execute code from a legacy checkout.
export function legacyProfile(worker: string, page: string) {
  const literal = worker.match(
    /const catalogKeys = \[([\s\S]*?)\] as const;/,
  )?.[1];
  const keys =
    literal
      ?.split(",")
      .map((s) => s.trim())
      .filter(Boolean)
      .map((s) => JSON.parse(s)) ?? [];
  if (keys.length !== 12 || keys[10] !== "template" || keys[11] !== "links")
    throw Error("Unknown legacy catalog");
  const [
    theater,
    route,
    community,
    city,
    calendar,
    trend,
    starter,
    preview,
    notes,
    studio,
  ] = keys;
  const wordmark = page.match(/class: "[\w-]+-mark" \}, "([^"]+)"/)?.[1];
  const tagline = page.match(/class: "lead" \}, "([^"]+)"/)?.[1];
  return parseProfile({
    theater,
    route,
    community,
    city,
    calendar,
    trend,
    starter,
    preview,
    notes,
    studio,
    wordmark,
    tagline,
  });
}

function checkout(path: string, privateTarget = false) {
  const cwd = realpathSync(path);
  const git = (...args: string[]) =>
    execFileSync("git", args, { cwd, encoding: "utf8" }).trimEnd();
  if (
    realpathSync(git("rev-parse", "--show-toplevel")) !== cwd ||
    git("status", "--porcelain", ...(privateTarget ? ["--ignored"] : []))
  )
    throw Error("Use clean checkouts and a fresh private destination");
  const entries = git("ls-tree", "-rz", "HEAD").split("\0").filter(Boolean);
  const files = new Map(
    entries.map((row) => {
      const match = row.match(/^100644 blob ([a-f0-9]+)\t(.+)$/);
      if (!match) throw Error("Only regular source files are supported");
      return [match[2], match[1]] as const;
    }),
  );
  const read = (name: string) => readFileSync(join(cwd, name), "utf8");
  return { cwd, files, read, commit: git("rev-parse", "HEAD") };
}

export function stageSite(source: string, target: string, initial?: string) {
  const src = checkout(source);
  const dst = checkout(target, true);
  if (
    src.cwd === dst.cwd ||
    src.cwd.startsWith(dst.cwd + sep) ||
    dst.cwd.startsWith(src.cwd + sep)
  )
    throw Error("Checkouts must be separate");
  if (
    src.files.has(".openai/hosting.json") ||
    !src.files.has("scripts/build-owner.ts")
  )
    throw Error("Expected the public source checkout first");
  const host = JSON.parse(dst.read(".openai/hosting.json"));
  if (
    !host.project_id ||
    host.static ||
    host.d1 !== "DB" ||
    !host.capabilities?.includes("mcp")
  )
    throw Error("Expected a Sites worker with DB and MCP bindings");

  const incoming = new Map(
    [...src.files].filter(([name]) => managed.test(name)),
  );
  const existing = new Map(
    [...dst.files].filter(([name]) => managed.test(name) || retired.test(name)),
  );
  const release = dst.files.has(marker) ? JSON.parse(dst.read(marker)) : null;
  if (release) {
    if (
      JSON.stringify(release.files) !==
      JSON.stringify(Object.fromEntries(existing))
    )
      throw Error(
        "Managed files changed outside the public release. Review before continuing.",
      );
  } else if (initial !== dst.commit) {
    throw Error(
      "First import requires the reviewed private commit as the second argument",
    );
  }
  const profile = dst.files.has(board)
    ? parseProfile(JSON.parse(dst.read(board)))
    : legacyProfile(
        dst.read("worker/index.ts"),
        dst.read("scripts/index-page.ts"),
      );
  for (const role of ["route", "community", "calendar", "trend"] as const) {
    const ext = role === "route" || role === "calendar" ? "png" : "svg";
    if (!dst.files.has("worker/web/brand/" + profile[role] + "." + ext))
      throw Error("Missing private artwork for " + role);
  }
  for (const [name, hash] of existing)
    if (name.startsWith("drizzle/") && incoming.get(name) !== hash)
      throw Error("Applied migrations are immutable");
  if (release?.commit === src.commit) return false;

  // All writes are confined to the disposable private checkout.
  function put(name: string, contents: string) {
    const file = join(dst.cwd, name);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, contents);
  }
  for (const name of existing.keys())
    if (!incoming.has(name)) unlinkSync(join(dst.cwd, name));
  for (const name of incoming.keys()) put(name, src.read(name));
  if (!dst.files.has(board))
    put(board, JSON.stringify(profile, null, 2) + "\n");
  put(
    marker,
    JSON.stringify(
      { commit: src.commit, files: Object.fromEntries(incoming) },
      null,
      2,
    ) + "\n",
  );
  return true;
}

if (import.meta.main) {
  const [, , target, initial] = process.argv;
  if (!target) throw Error("Pass a fresh private checkout path");
  console.log(
    stageSite(process.cwd(), target, initial)
      ? "Staged private release"
      : "Already staged",
  );
}
