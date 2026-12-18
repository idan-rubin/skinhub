import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import {
  mkdtempSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
  rmSync,
  existsSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { legacyProfile, stageSite } from "../scripts/stage-site.ts";
import { profile } from "../worker/profile.ts";

const keys = [
  "theater",
  "route",
  "community",
  "city",
  "calendar",
  "trend",
  "starter",
  "preview",
  "notes",
  "studio",
  "template",
  "links",
];
const worker = "const catalogKeys = " + JSON.stringify(keys) + " as const;";
const page =
  'el("span", { class: "stage-mark" }, "stage"), el("div", { class: "lead" }, "Arts and culture")';
test("first import reconstructs only the expected board roles", () => {
  assert.deepEqual(legacyProfile(worker, page), profile);
  assert.throws(() => legacyProfile(worker.replace("template", "other"), page));
  assert.throws(() => legacyProfile(worker, ""));
});
test("stage pins a single public revision and protects owner inputs and edits", (t) => {
  const root = mkdtempSync(join(tmpdir(), "skinhub-test-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  function fixture(name: string) {
    const cwd = join(root, name);
    mkdirSync(cwd);
    const git = (...args: string[]) =>
      execFileSync("git", args, { cwd, encoding: "utf8" }).trim();
    git("init", "-q");
    function write(file: string, value: string) {
      mkdirSync(dirname(join(cwd, file)), { recursive: true });
      writeFileSync(join(cwd, file), value);
    }
    function save() {
      git("add", "-A");
      git(
        "-c",
        "user.name=Fixture",
        "-c",
        "user.email=ci@example.test",
        "commit",
        "--no-gpg-sign",
        "-qm",
        "Fixture",
      );
      return git("rev-parse", "HEAD");
    }
    return {
      cwd,
      git,
      write,
      save,
      read: (file: string) => readFileSync(join(cwd, file), "utf8"),
    };
  }
  const source = fixture("public"),
    dest = fixture("private");
  source.write("scripts/build-owner.ts", "// builder");
  source.write("worker/index.ts", "// worker");
  source.write("src/deck.css", "body {}");
  source.write(".github/workflows/example.yml", "excluded");
  const start = source.save();
  const host = JSON.stringify({
    project_id: "local",
    d1: "DB",
    capabilities: ["mcp"],
  });
  dest.write(".openai/hosting.json", host);
  dest.write("scripts/index-page.ts", page);
  dest.write("worker/index.ts", worker);
  for (const asset of [
    "route.png",
    "calendar.png",
    "community.svg",
    "trend.svg",
  ])
    dest.write("worker/web/brand/" + asset, "fixture art");
  const approved = dest.save();
  assert.throws(() => stageSite(source.cwd, dest.cwd), /First import/);
  assert.equal(stageSite(source.cwd, dest.cwd, approved), true);
  assert.deepEqual(JSON.parse(dest.read(".openai/board.json")), profile);
  assert.equal(
    JSON.parse(dest.read(".openai/skinhub-release.json")).commit,
    start,
  );
  assert.equal(dest.read(".openai/hosting.json"), host);
  assert.equal(dest.read("worker/web/brand/route.png"), "fixture art");
  assert.ok(!existsSync(join(dest.cwd, ".github")));
  assert.ok(!existsSync(join(dest.cwd, "scripts/index-page.ts")));
  assert.equal(source.git("status", "--porcelain"), "");
  assert.throws(() => stageSite(source.cwd, dest.cwd), /clean checkouts/);
  dest.save();
  assert.equal(stageSite(source.cwd, dest.cwd), false);
  source.write("src/deck.css", "html {}");
  source.save();
  assert.equal(stageSite(source.cwd, dest.cwd), true);
  assert.equal(dest.read("src/deck.css"), "html {}");
  dest.write("worker/index.ts", "// local changes");
  dest.save();
  assert.throws(() => stageSite(source.cwd, dest.cwd), /changed outside/);
});
