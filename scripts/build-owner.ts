import { readFile, writeFile, mkdir, rm, cp } from "node:fs/promises";
import { ownerBundle } from "./owner-bundle.ts";

// Run only in a separate, owner-only Sites checkout. This command never
// contacts the database or reads actual destinations, highlights or layouts.
const read = async (name: string) =>
  JSON.parse(await readFile(".openai/" + name + ".json", "utf8"));
const host = await read("hosting");
if (
  !host.project_id ||
  host.static ||
  host.d1 !== "DB" ||
  !host.capabilities?.includes("mcp")
)
  throw Error("Expected an owner-only worker with DB and MCP bindings");
const worker = await ownerBundle(await read("board"), (name) =>
  readFile("worker/web/brand/" + name),
);
await rm("dist", { recursive: true, force: true });
await mkdir("dist/server", { recursive: true });
await cp(".openai/hosting.json", "dist/.openai/hosting.json");
await cp("drizzle", "dist/drizzle", { recursive: true });
await writeFile("dist/server/index.js", worker);
