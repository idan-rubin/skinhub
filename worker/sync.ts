import { fromBands, isBands, validBoard } from "./board.ts";
import { canonical, type Layout } from "../src/grid.ts";

export type Remote = { revision: number; layout: Layout | null };
export type Local = { revision: number; layout: Layout; pending: boolean };
type SyncAction = "accept" | "upload" | "conflict" | "wait";

function goodRevision(n: unknown): n is number {
  return typeof n === "number" && Number.isSafeInteger(n) && n >= 0;
}
function isRemote(value: unknown): value is Remote {
  return (
    !!value &&
    typeof value === "object" &&
    "revision" in value &&
    goodRevision(value.revision) &&
    "layout" in value &&
    (value.revision === 0 ? value.layout === null : validBoard(value.layout))
  );
}
function equal(a: Layout, b: Layout) {
  return JSON.stringify(canonical(a)) === JSON.stringify(canonical(b));
}

// Only upload an unsent edit against the version it was made on. A lost
// acknowledgement and an independently identical edit need no further write.
export function reconcile(local: Local | null, remote: Remote): SyncAction {
  if (!local) return "accept";
  if (remote.revision < local.revision) return "wait";
  if (!local.pending || (remote.layout && equal(local.layout, remote.layout)))
    return "accept";
  return remote.revision === local.revision ? "upload" : "conflict";
}
export function readLocal(
  read: (key: string) => string | null,
  key: string,
  cols: 4 | 8,
): Local | null {
  function parse(k: string): unknown {
    try {
      return JSON.parse(read(k) ?? "null");
    } catch {
      return null;
    }
  }
  const v = parse(key);
  if (
    v &&
    typeof v === "object" &&
    "layout" in v &&
    validBoard(v.layout) &&
    "revision" in v &&
    goodRevision(v.revision) &&
    "pending" in v &&
    typeof v.pending === "boolean"
  )
    return {
      layout: canonical(v.layout),
      revision: v.revision,
      pending: v.pending,
    };
  const last = parse("skinhub.layout.v2");
  const old = parse("skinhub.layout.v1");
  const layout = validBoard(last)
    ? canonical(last)
    : isBands(old)
      ? fromBands(cols, old)
      : null;
  if (!layout) return null;
  return {
    layout,
    revision: 0,
    pending: !equal(layout, fromBands(layout.cols)),
  };
}

// Another tab may have cached a newer, unsent edit during a network request.
// An unrelated acknowledgement must not remove its recovery copy.
export function canCache(
  previous: Local | null,
  stored: Local | null,
  next: Local,
) {
  if (!stored || next.pending) return true;
  if (stored.revision > next.revision) return false;
  if (!stored.pending || equal(stored.layout, next.layout)) return true;
  return (
    !!previous?.pending &&
    previous.revision === stored.revision &&
    equal(previous.layout, stored.layout)
  );
}

function bootstrap(): { account: string | null; saved: Remote | null } {
  try {
    const meta = document.querySelector<HTMLMetaElement>(
      'meta[name="skinhub-layout"]',
    )!;
    const { account, saved } = JSON.parse(decodeURIComponent(meta.content));
    if (typeof account === "string" && account)
      return { account, saved: isRemote(saved) ? saved : null };
  } catch {}
  return { account: null, saved: null };
}

export function installSync(options: {
  fallback: Layout;
  edit: HTMLElement;
  status: HTMLElement;
  isEditing: () => boolean;
  restore: (layout: Layout) => void;
}) {
  const { account, saved } = bootstrap();
  const { fallback, edit, status } = options;
  const key = "skinhub.layout.v3." + account;
  let local = account
    ? readLocal((k) => localStorage.getItem(k), key, fallback.cols)
    : null;
  let generation = 0,
    writing = false,
    reading = false;
  let warning = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  function clear() {
    clearTimeout(timer);
    status.replaceChildren();
    status.classList.remove("toast");
    warning = false;
  }
  function notice(message: string, actions: [string, () => void][] = []) {
    clear();
    const label = document.createElement("span");
    label.textContent = message;
    status.append(label);
    for (const [name, action] of actions) {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = name;
      button.addEventListener("click", action);
      status.append(button);
    }
    warning = actions.length > 0;
    if (!warning) {
      status.classList.add("toast");
      timer = setTimeout(clear, 2800);
    }
  }
  function cache(record: Local) {
    const previous = local;
    local = record;
    try {
      if (!account) return false;
      if (!record.pending) {
        const stored = readLocal(
          (k) => (k === key ? localStorage.getItem(key) : null),
          key,
          fallback.cols,
        );
        if (!canCache(previous, stored, record)) return false;
      }
      localStorage.setItem(key, JSON.stringify(record));
      return true;
    } catch {
      return false;
    }
  }
  function failed() {
    if (!account) {
      notice("Reload and sign in to save this layout.", [
        ["Reload", () => location.reload()],
      ]);
      return;
    }
    const message = local?.pending
      ? cache(local)
        ? "Saved on this device. Waiting to sync."
        : "Layout isn’t saved yet. Keep this tab open."
      : "Couldn’t check your account layout.";
    notice(message, [["Retry", () => void refresh(true)]]);
  }
  async function request(change?: Local) {
    const response = await fetch("/api/layout", {
      method: change ? "PUT" : "GET",
      cache: "no-store",
      credentials: "same-origin",
      headers: {
        "x-skinhub-account": account!,
        "content-type": "application/json",
      },
      body: change
        ? JSON.stringify({ revision: change.revision, layout: change.layout })
        : undefined,
      keepalive: !!change,
      signal: AbortSignal.timeout(10000),
    });
    if (!response.ok && response.status !== 409)
      throw Error("Sync unavailable");
    const remote: unknown = await response.json();
    if (!isRemote(remote)) throw Error("Invalid layout response");
    return remote;
  }
  function accept(remote: Remote, announce = false) {
    if (remote.layout) {
      const changed = !local || !equal(local.layout, remote.layout);
      cache({
        revision: remote.revision,
        layout: remote.layout,
        pending: false,
      });
      if (changed) options.restore(remote.layout);
    }
    if (warning) clear();
    if (announce) notice("Layout saved to your account");
  }
  function conflict(remote: Remote) {
    notice("You have two different layouts.", [
      [
        "Use account layout",
        () => {
          accept(remote);
          notice("Account layout restored");
        },
      ],
      [
        "Keep this layout",
        () => {
          if (local) void save(local.layout, remote.revision);
        },
      ],
    ]);
  }
  async function save(
    layout: Layout,
    revision = local?.revision ?? 0,
    quiet = false,
  ) {
    if (writing) return;
    const record = { layout: canonical(layout), revision, pending: true };
    cache(record);
    generation++;
    if (!account) {
      failed();
      return;
    }
    writing = true;
    edit.toggleAttribute("disabled", true);
    if (!quiet) notice("Saving layout…");
    try {
      const remote = await request(record);
      if (!remote.layout) throw Error("Missing layout");
      if (equal(record.layout, remote.layout)) accept(remote, true);
      else conflict(remote);
    } catch {
      failed();
    } finally {
      writing = false;
      edit.toggleAttribute("disabled", false);
    }
  }
  function receive(remote: Remote) {
    switch (reconcile(local, remote)) {
      case "accept":
        accept(remote, !!local?.pending);
        break;
      case "upload":
        if (local) void save(local.layout, local.revision, true);
        break;
      case "conflict":
        conflict(remote);
        break;
      case "wait":
        failed();
        break;
    }
  }
  async function refresh(manual = false) {
    if (
      !account ||
      options.isEditing() ||
      writing ||
      reading ||
      document.hidden
    )
      return;
    const version = generation;
    reading = true;
    if (manual) notice("Checking layout…");
    try {
      const remote = await request();
      if (!options.isEditing() && generation === version) receive(remote);
    } catch {
      if (!options.isEditing() && generation === version) failed();
    } finally {
      reading = false;
    }
  }
  const initial =
    saved && reconcile(local, saved) === "accept" && saved.layout
      ? saved.layout
      : (local?.layout ?? fallback);
  function start() {
    if (saved) receive(saved);
    else if (account) void refresh();
    else failed();
    const check = () => void refresh();
    window.addEventListener("online", check);
    window.addEventListener("focus", check);
    window.addEventListener("pageshow", (e) => {
      if (e.persisted) check();
    });
    document.addEventListener("visibilitychange", check);
    setInterval(check, 60000);
  }
  return {
    initial,
    start,
    save,
    refresh,
    begin() {
      generation++;
      clear();
    },
  };
}
