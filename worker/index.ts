import { validBoard } from "./board.ts";
import { profile } from "./profile.ts";
import { canonical } from "../src/grid.ts";

type AccountRow = { payload: string; revision: number };
async function scopeFor(request: Request) {
  const id = request.headers.get("oai-authenticated-user-id")?.trim();
  if (!id) return null;
  // Only the site-scoped visitor identity supplied by Sites determines the row.
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode("skinhub-layout:" + id),
  );
  return Array.from(new Uint8Array(digest), (n) =>
    n.toString(16).padStart(2, "0"),
  ).join("");
}
function snapshot(row: AccountRow | null) {
  if (!row) return { revision: 0, layout: null };
  const layout: unknown = JSON.parse(row.payload);
  if (
    !validBoard(layout) ||
    !Number.isSafeInteger(row.revision) ||
    row.revision < 1
  )
    throw Error("Invalid saved layout");
  return { revision: row.revision, layout: canonical(layout) };
}
async function loadLayout(env: Env, account: string) {
  const row = await env.DB.prepare(
    "SELECT revision, payload FROM tile_layouts WHERE account = ?",
  )
    .bind(account)
    .first();
  return snapshot(row);
}
async function layoutEndpoint(request: Request, env: Env) {
  const account = await scopeFor(request);
  if (!account) return output({ error: "Sign in to sync your layout." }, 401);
  if (request.headers.get("x-skinhub-account") !== account)
    return output({ error: "Reload to switch accounts." }, 403);
  if (request.method === "GET") return output(await loadLayout(env, account));
  if (request.method !== "PUT")
    return output({ error: "Use GET or PUT." }, 405);
  const origin = request.headers.get("origin");
  if (
    (origin && origin !== new URL(request.url).origin) ||
    (request.headers.has("sec-fetch-site") &&
      request.headers.get("sec-fetch-site") !== "same-origin") ||
    request.headers.get("content-type")?.split(";")[0].trim() !==
      "application/json"
  )
    return output({ error: "Same-site JSON required." }, 403);
  const body = await request.text();
  if (body.length > 4096) return output({ error: "Layout too large." }, 413);
  let patch: unknown;
  try {
    patch = JSON.parse(body);
  } catch {
    return output({ error: "Invalid JSON." }, 400);
  }
  if (
    !patch ||
    typeof patch !== "object" ||
    !("revision" in patch) ||
    typeof patch.revision !== "number" ||
    !Number.isSafeInteger(patch.revision) ||
    patch.revision < 0 ||
    !("layout" in patch) ||
    !validBoard(patch.layout)
  )
    return output({ error: "Invalid layout." }, 400);

  const payload = JSON.stringify(canonical(patch.layout));
  // A conditional write prevents stale tabs and automatic imports from replacing a newer grid.
  const result =
    patch.revision === 0
      ? await env.DB.prepare(
          "INSERT INTO tile_layouts (account,revision,payload) VALUES (?,1,?) ON CONFLICT(account) DO NOTHING RETURNING revision,payload",
        )
          .bind(account, payload)
          .first()
      : await env.DB.prepare(
          "UPDATE tile_layouts SET revision=revision+1,payload=? WHERE account=? AND revision=? RETURNING revision,payload",
        )
          .bind(payload, account, String(patch.revision))
          .first();
  if (result) return output(snapshot(result));
  const current = await loadLayout(env, account);
  // A retry after a lost acknowledgement may already be committed.
  return output(
    current,
    JSON.stringify(current.layout) === payload ? 200 : 409,
  );
}
type Destination = { title: string; href: string };
const catalogKeys = [
  profile.theater,
  profile.route,
  profile.community,
  profile.city,
  profile.calendar,
  profile.trend,
  profile.starter,
  profile.preview,
  profile.notes,
  profile.studio,
  "template",
  "links",
] as const;
type Catalog = Record<string, Destination>;
function catalogValid(data: unknown): data is Catalog {
  if (!data || typeof data !== "object") return false;
  return catalogKeys.every((key) => {
    const entry = (data as Partial<Catalog>)[key];
    if (
      !entry ||
      typeof entry.title !== "string" ||
      !entry.title.trim() ||
      entry.title.length > 90 ||
      typeof entry.href !== "string"
    )
      return false;
    if (key === "links") return entry.href === "#workbench";
    try {
      const destination = new URL(entry.href);
      return (
        destination.protocol === "https:" &&
        !destination.username &&
        !destination.password
      );
    } catch {
      return false;
    }
  });
}
export async function catalogFor(
  env: Env,
  account: string,
): Promise<Catalog | null> {
  const row = await env.DB.prepare(
    "SELECT c.payload FROM skin_catalog AS c INNER JOIN tile_layouts AS t ON c.account = t.account WHERE c.account = ?",
  )
    .bind(account)
    .first();
  if (!row) return null;
  const data: unknown = JSON.parse(row.payload);
  if (!catalogValid(data)) throw Error("Catalog unavailable");
  return data;
}
export function renderCatalog(template: string, catalog: Catalog) {
  return template.replace(
    /__(href|title)_([a-z][a-z0-9-]*)__/g,
    (_, property: "title" | "href", id: keyof Catalog) =>
      catalog[id][property]
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#39;"),
  );
}
async function home(request: Request, env: Env) {
  const account = await scopeFor(request);
  if (!account) return output({ error: "Sign in to open skinhub." }, 401);
  let saved = null;
  let catalog: Catalog | null;
  try {
    catalog = await catalogFor(env, account);
    if (!catalog)
      return output({ error: "This account has no launchpad." }, 403);
  } catch {
    return output(
      { error: "Your launchpad could not load. Please try again." },
      503,
    );
  }
  try {
    saved = await loadLayout(env, account);
  } catch {
    // A local layout remains usable if the grid itself is unavailable.
  }
  const state = encodeURIComponent(JSON.stringify({ account, saved }));
  return new Response(
    renderCatalog(ASSETS["/"][1].replace("__SKINHUB_LAYOUT__", state), catalog),
    {
      headers: {
        "content-type": "text/html; charset=utf-8",
        "cache-control": "private, no-store",
        "x-content-type-options": "nosniff",
        "referrer-policy": "no-referrer",
      },
    },
  );
}
interface Env {
  DB: {
    prepare(sql: string): {
      first(): Promise<{ payload: string } | null>;
      bind(...args: string[]): {
        run(): Promise<unknown>;
        first(): Promise<AccountRow | null>;
      };
    };
  };
}
interface Envelope {
  id?: unknown;
  method: string;
  params?: { protocolVersion?: string; name?: string; arguments?: unknown };
}
declare const ASSETS: Record<string, [string, string, boolean?]>;
const IDS: string[] = [
  profile.theater,
  profile.route,
  profile.community,
  profile.city,
  profile.calendar,
  profile.trend,
];
const STATES = ["ok", "attention", "stale", "unavailable"];
const sql = "SELECT payload, checked_at FROM tile_status LIMIT 1";
function output(data: unknown, status = 200) {
  return Response.json(data, {
    status,
    headers: {
      "cache-control": "private, no-store",
      "x-content-type-options": "nosniff",
    },
  });
}
// Rich views are small, optional companions to the public-facing strings.
// The feed never stores GPS coordinates, journals or private photo tokens.
const motifs = [
  "stage",
  "piano",
  "mic",
  "jazz",
  "street",
  "chairs",
  "fan",
  "guitar",
  "desert",
  "bridge",
  "city",
  "portrait",
];
const hosts = [
  "imagescdn.homes.com",
  "photos.zillowstatic.com",
  "images1.apartments.com",
  "ssl.cdn-redfin.com",
];
const visualSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    routeDate: {
      type: "string",
      description: "Local day of the depicted trip route, YYYY-MM-DD.",
    },
    route: {
      type: "array",
      minItems: 2,
      maxItems: 24,
      description:
        profile.route +
        " only. Ordered mapped stops excluding home, projected to a local square from 0 to 100, north up. Never send geographical coordinates.",
      items: {
        type: "array",
        minItems: 2,
        maxItems: 2,
        items: { type: "integer", minimum: 0, maximum: 100 },
      },
    },
    week: {
      type: "array",
      minItems: 7,
      maxItems: 7,
      description:
        profile.trend +
        " only. Relative height of each daily weight normalized from 0 to 100, oldest first ending on check day. Use null for gaps. Require two actual measurements.",
      items: { type: ["integer", "null"], minimum: 0, maximum: 100 },
    },
    shows: {
      type: "array",
      maxItems: 3,
      description:
        profile.theater +
        " only. Exact titles from these highlights, verified venues and stage artwork motifs.",
      items: {
        type: "object",
        required: ["title", "venue", "motif"],
        additionalProperties: false,
        properties: {
          title: { type: "string", maxLength: 84 },
          venue: { type: "string", maxLength: 64 },
          motif: { enum: motifs },
        },
      },
    },
    photo: {
      type: "string",
      maxLength: 512,
      description:
        profile.city +
        " only. Public, query-free HTTPS photo for a confirmed featured apartment in the first message. No private or signed links.",
    },
  },
};
function bounded(value: unknown): value is number {
  return (
    typeof value === "number" &&
    Number.isInteger(value) &&
    value >= 0 &&
    value <= 100
  );
}
function visualFor(id: string, input: unknown, messages: string[]) {
  if (input == null || !messages.length) return;
  if (typeof input === "object") {
    if (id === profile.route && "route" in input && "routeDate" in input) {
      const { route, routeDate } = input;
      if (
        Array.isArray(route) &&
        route.length >= 2 &&
        route.length <= 24 &&
        route.every(
          (p) => Array.isArray(p) && p.length === 2 && p.every(bounded),
        ) &&
        typeof routeDate === "string" &&
        /^\d{4}-\d\d-\d\d$/.test(routeDate) &&
        Number.isFinite(Date.parse(routeDate)) &&
        new Date(routeDate).toISOString().startsWith(routeDate)
      )
        return { route, routeDate };
    }
    if (id === profile.trend && "week" in input) {
      const { week } = input;
      if (
        Array.isArray(week) &&
        week.length === 7 &&
        week.every((n) => n === null || bounded(n)) &&
        week.filter(bounded).length >= 2
      )
        return { week };
    }
    if (
      id === profile.theater &&
      "shows" in input &&
      Array.isArray(input.shows) &&
      input.shows.length <= 3
    ) {
      return {
        shows: input.shows.map((show) => {
          if (
            !show ||
            typeof show.title !== "string" ||
            !messages.some((m) => m.split(" · ")[0] === show.title) ||
            typeof show.venue !== "string" ||
            show.venue.length > 64 ||
            /[<>\r\n]/.test(show.venue) ||
            !motifs.includes(show.motif)
          )
            throw Error("Unmatched production.");
          return { title: show.title, venue: show.venue, motif: show.motif };
        }),
      };
    }
    if (
      id === profile.city &&
      "photo" in input &&
      typeof input.photo === "string" &&
      input.photo.length <= 512
    ) {
      const url = new URL(input.photo);
      if (
        url.protocol === "https:" &&
        hosts.includes(url.host) &&
        !url.username &&
        !url.password &&
        !url.search &&
        !url.hash
      )
        return { photo: url.href };
    }
  }
  throw Error("Invalid tile visual.");
}
function validate(input: unknown) {
  if (
    !input ||
    typeof input !== "object" ||
    !("tiles" in input) ||
    !("checkedAt" in input) ||
    typeof input.checkedAt !== "string"
  )
    throw Error("Invalid data.");
  if (
    !input ||
    !Array.isArray(input.tiles) ||
    input.tiles.length !== IDS.length
  )
    throw Error("Send one entry per skin.");
  const dt = new Date(input.checkedAt);
  if (
    typeof input.checkedAt !== "string" ||
    !Number.isFinite(dt.valueOf()) ||
    dt.valueOf() > Date.now() + 600000
  )
    throw Error("Invalid check time.");
  const used = new Set();
  const tiles = input.tiles.map((t) => {
    if (
      !t ||
      !IDS.includes(t.id) ||
      used.has(t.id) ||
      !STATES.includes(t.state) ||
      !Array.isArray(t.messages) ||
      t.messages.length > 3
    )
      throw Error("Invalid tile.");
    used.add(t.id);
    const line = (v: unknown) => {
      if (
        typeof v !== "string" ||
        !v.trim() ||
        v.length > 84 ||
        /[<>\r\n]/.test(v)
      )
        throw Error("Invalid tile text.");
      return v.trim();
    };
    const messages: string[] = t.messages.map(line);
    return {
      id: t.id,
      state: t.state,
      messages,
      visual:
        t.state === "ok" || t.state === "attention"
          ? visualFor(t.id, t.visual, messages)
          : undefined,
      issue: t.issue ? line(t.issue) : "",
    };
  });
  return { checkedAt: dt.toISOString(), tiles };
}
async function read(env: Env) {
  const row = await env.DB.prepare(sql).first();
  return row?.payload
    ? JSON.parse(row.payload)
    : { checkedAt: null, tiles: [] };
}
async function write(env: Env, input: unknown) {
  const valid = validate(input);
  // Older writers send only text. Keep matched, historic art, but never
  // carry a listing, a rolling health series or mismatched trip forward.
  const last = await read(env);
  for (const tile of valid.tiles) {
    if (tile.visual || tile.state !== "ok" || !tile.messages.length) continue;
    const prev = last.tiles.find((p: { id: string }) => p.id === tile.id);
    if (!prev?.visual) continue;
    if (
      tile.id === profile.route &&
      JSON.stringify(prev.messages) === JSON.stringify(tile.messages) &&
      /past trip/i.test(tile.messages.join(" "))
    )
      tile.visual = prev.visual;
    if (tile.id === profile.theater && prev.visual.shows) {
      const shows = prev.visual.shows.filter((s: { title: string }) =>
        tile.messages.some((m) => m.split(" · ")[0] === s.title),
      );
      if (shows.length) tile.visual = { shows };
    }
  }
  await env.DB.prepare(
    "INSERT INTO tile_status (id,payload,checked_at) VALUES (1,?,?) ON CONFLICT(id) DO UPDATE SET payload=excluded.payload,checked_at=excluded.checked_at WHERE excluded.checked_at >= tile_status.checked_at",
  )
    .bind(JSON.stringify(valid), valid.checkedAt)
    .run();
  const current = await read(env);
  return { checkedAt: current.checkedAt, tiles: current.tiles };
}
const entry = {
  type: "object",
  required: ["id", "state", "messages"],
  properties: {
    id: { enum: IDS },
    state: { enum: STATES },
    messages: {
      type: "array",
      maxItems: 3,
      items: { type: "string", maxLength: 84 },
    },
    issue: { type: "string", maxLength: 84 },
    visual: visualSchema,
  },
  additionalProperties: false,
};
const schema = {
  type: "object",
  required: ["checkedAt", "tiles"],
  properties: {
    checkedAt: { type: "string" },
    tiles: { type: "array", minItems: 6, maxItems: 6, items: entry },
  },
  additionalProperties: false,
};
async function mcp(request: Request, env: Env) {
  const q: Envelope = await request.json();
  const response = (result: unknown) =>
    output({ jsonrpc: "2.0", id: q.id ?? null, result });
  if (q.method === "server/discover")
    return response({
      supportedVersions: ["2026-07-28"],
      capabilities: { tools: {} },
    });
  if (q.method === "initialize")
    return response({
      protocolVersion: q.params?.protocolVersion ?? "2026-07-28",
      capabilities: { tools: {} },
      serverInfo: { name: "skin-deck", version: "1.0.0" },
    });
  if (q.method === "notifications/initialized")
    return new Response(null, { status: 202 });
  if (q.method === "tools/list")
    return response({
      tools: [
        {
          name: "read_tile_highlights",
          description:
            "Read the six owner-only skinhub summaries and their optional artwork.",
          inputSchema: { type: "object", additionalProperties: false },
        },
        {
          name: "save_tile_highlights",
          description:
            "Save six verified owner-only summaries and actionable status. Use a middle dot between headline and time. Include matching visual data when available, such as projected route stops, relative weekly trend, production motifs and verified listing photo. Omit private chat, contacts, addresses, detailed health metrics and raw coordinates. Never invent highlights.",
          inputSchema: schema,
        },
      ],
    });
  if (q.method === "tools/call") {
    try {
      const a = q.params?.name;
      const result =
        a === "read_tile_highlights"
          ? await read(env)
          : a === "save_tile_highlights"
            ? await write(env, q.params?.arguments)
            : null;
      if (!result) throw Error("Unknown tool.");
      return response({
        content: [{ type: "text", text: JSON.stringify(result) }],
        structuredContent: result,
      });
    } catch (e) {
      return response({
        isError: true,
        content: [
          {
            type: "text",
            text: e instanceof Error ? e.message : "Invalid request",
          },
        ],
      });
    }
  }
  return output({
    jsonrpc: "2.0",
    id: q.id ?? null,
    error: { code: -32601, message: "Method not found" },
  });
}
export default {
  async fetch(request: Request, env: Env) {
    const u = new URL(request.url);
    try {
      if (u.pathname === "/api/layout")
        return await layoutEndpoint(request, env);
      if (u.pathname === "/" && request.method === "GET")
        return await home(request, env);
      if (u.pathname === "/mcp" && request.method === "POST")
        return await mcp(request, env);
      if (u.pathname === "/api/tiles" && request.method === "GET")
        return output(await read(env));
      if (u.pathname === "/api/tiles" && request.method === "POST") {
        // The Site is owner-private. Dispatch authorizes visitors and service access.
        // Browser pages cannot submit an unattended refresh; do not add CORS.
        if (
          request.headers.has("origin") ||
          request.headers.get("x-skin-deck-writer") !== "summary-v1" ||
          !request.headers.get("content-type")?.startsWith("application/json")
        )
          return output({ error: "Service request required." }, 403);
        const body = await request.text();
        if (body.length > 8192) return output({ error: "Too much data." }, 413);
        try {
          return output(await write(env, JSON.parse(body)));
        } catch {
          return output({ error: "Could not save this refresh." }, 400);
        }
      }
      const asset = ASSETS[u.pathname];
      if (!asset || !["GET", "HEAD"].includes(request.method))
        return new Response("Not found", { status: 404 });
      return new Response(
        request.method === "HEAD"
          ? null
          : asset[2]
            ? Uint8Array.from(atob(asset[1]), (c) => c.charCodeAt(0))
            : asset[1],
        {
          headers: {
            "content-type": asset[0],
            "cache-control": "private, no-cache",
            "x-content-type-options": "nosniff",
            "referrer-policy": "no-referrer",
          },
        },
      );
    } catch {
      return output({ error: "skinhub data is temporarily unavailable." }, 503);
    }
  },
};
