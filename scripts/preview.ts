import { publicFiles } from "./assets.ts";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
const types = new Map([
  ["html", "text/html"],
  ["js", "text/javascript"],
  ["css", "text/css"],
  ["svg", "image/svg+xml"],
]);
const files = new Map<string, Buffer>();
for (const file of publicFiles) files.set(file, await readFile("dist/" + file));
const server = createServer((req, res) => {
  const path = req.url?.split("?")[0] || "/";
  const name =
    path === "/" || path === "/skinhub/"
      ? "index.html"
      : path.replace(/^\/(?:skinhub\/)?/, "");
  const body = files.get(name);
  if (body) {
    res.writeHead(200, {
      "Content-Type": types.get(name.split(".")[1]) + "; charset=utf-8",
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "no-store",
    });
    res.end(body);
  } else {
    res.writeHead(404);
    res.end();
  }
});
server.listen(Number(process.env.PORT ?? 4173), "127.0.0.1", () => {
  const addr = server.address();
  if (addr && typeof addr !== "string")
    console.log("http://127.0.0.1:" + addr.port + "/skinhub/");
});
