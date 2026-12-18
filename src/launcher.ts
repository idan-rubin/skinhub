import { installMasks } from "./masks.ts";
import { installEditor, type LayoutStorage } from "./layout.ts";
import {
  lines,
  liveMessageCount,
  paint,
  fitStory,
  period,
  flipSideways,
  type Highlight,
} from "./views.ts";
import type { Layout } from "./grid.ts";
type View = "live" | "details" | "logos";
interface Feed {
  checkedAt: string | null;
  tiles: Highlight[];
}
export function mount(options: {
  storage: LayoutStorage;
  defaults: (cols: 4 | 8) => Layout;
  pauseKey: string;
  viewKey: string;
  initial?: Highlight[];
  load?: () => Promise<Feed>;
  preview?: (tile: HTMLElement, dialog: HTMLDialogElement) => void;
}) {
  const deck = document.querySelector<HTMLElement>(".deck")!;
  const dialog = document.querySelector("dialog");
  let view: View = "live",
    page = 0;
  const switcher = document.querySelector<HTMLElement>(".view-switch")!;
  const eye = document.querySelector<HTMLButtonElement>("#view")!;
  const panel = document.querySelector<HTMLElement>("#view-panel")!;
  const next = document.querySelector<HTMLButtonElement>("#next-details")!;
  let editing = false;
  const tiles = new Map(
    Array.from(document.querySelectorAll<HTMLElement>("[data-skin]")).map(
      (e) => [e.dataset.skin!, e],
    ),
  );
  const ids = [...tiles.keys()];
  const toggle = document.querySelector<HTMLButtonElement>("#motion")!,
    stamp = document.querySelector<HTMLElement>("#checked");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  let paused = false,
    timer: ReturnType<typeof setTimeout> | undefined,
    order = 0,
    checkedAt: string | null = null,
    entries = new Map(options.initial?.map((e) => [e.id, e])),
    failed = false;
  const offsets = new Map<string, number>();
  try {
    const mode = localStorage.getItem(options.viewKey);
    if (mode === "logos" || mode === "details") view = mode;
    paused = localStorage.getItem(options.pauseKey) === "true";
  } catch {}
  const theater = deck.querySelector<HTMLElement>('.tile[data-kind="theater"]');
  const masks = theater ? installMasks(theater) : null;
  const route = deck.querySelector<HTMLElement>('.tile[data-kind="route"]');
  const camel = route?.querySelector<SVGElement>(".route-camel");
  function greet() {
    if (
      !editing &&
      !paused &&
      !reduce.matches &&
      !document.hidden &&
      route &&
      camel &&
      !route.classList.contains("show-peek")
    ) {
      camel.classList.add("greeting");
    }
  }
  if (route && camel) {
    const greetingTimer = setTimeout(greet, 2650);
    function greetOnVisit() {
      clearTimeout(greetingTimer);
      greet();
    }
    route.addEventListener("pointerenter", greetOnVisit);
    route.addEventListener("focus", greetOnVisit);
    camel.addEventListener("animationend", (event) => {
      if (event.animationName === "camel-nod")
        camel.classList.remove("greeting");
    });
  }
  // Keep the hit area fixed. Only the pane, light and emblem follow the pointer.

  let trackingTile: HTMLElement | null = null,
    pendingFrame = 0;
  function releaseTile() {
    cancelAnimationFrame(pendingFrame);
    if (!trackingTile) return;
    trackingTile.classList.remove("tracking");
    for (const name of ["pitch", "yaw", "mx", "my", "dx", "dy"])
      trackingTile.style.removeProperty("--" + name);
    trackingTile = null;
  }
  deck.addEventListener("pointermove", (event) => {
    const tile = (event.target as Element).closest<HTMLElement>(".tile");
    if (tile !== trackingTile) releaseTile();
    if (
      !tile ||
      event.pointerType !== "mouse" ||
      editing ||
      paused ||
      reduce.matches ||
      tile.classList.contains("show-peek")
    )
      return;
    trackingTile = tile;
    cancelAnimationFrame(pendingFrame);
    pendingFrame = requestAnimationFrame(() => {
      const box = tile.getBoundingClientRect();
      const x = (event.clientX - box.left) / box.width - 0.5;
      const y = (event.clientY - box.top) / box.height - 0.5;
      const depth = tile.classList.contains("wide") ? 6 : 10;
      tile.style.setProperty("--pitch", -y * 10 + "deg");
      tile.style.setProperty("--yaw", x * depth + "deg");
      tile.style.setProperty("--mx", 50 + x * 100 + "%");
      tile.style.setProperty("--my", 50 + y * 100 + "%");
      tile.style.setProperty("--dx", x * 7 + "px");
      tile.style.setProperty("--dy", y * 7 + "px");
      tile.classList.add("tracking");
    });
  });
  deck.addEventListener("pointerleave", releaseTile);
  deck.addEventListener("pointercancel", releaseTile);
  window.addEventListener("blur", releaseTile);
  const longAgo = () =>
    checkedAt && Date.now() - Date.parse(checkedAt) > 36 * 3600000;
  function endPass(pane: HTMLElement) {
    pane.classList.remove("passing");
    pane.querySelector(".outgoing")?.remove();
  }
  deck.addEventListener("animationend", (event) => {
    if (event.animationName === "pass-message")
      endPass(event.target as HTMLElement);
  });
  function clearMotion() {
    clearTimeout(timer);
    deck.querySelectorAll<HTMLElement>(".passing").forEach(endPass);
    for (const tile of tiles.values()) {
      tile.classList.remove("show-peek");
      tile.removeAttribute("title");
    }
  }
  const measure = new ResizeObserver((entries) => {
    for (const { target } of entries) fitStory(target as HTMLElement);
  });
  for (const tile of tiles.values())
    measure.observe(tile.querySelector(".peek-face")!);

  function messages(id: string) {
    if (tiles.get(id)?.classList.contains("small")) return [];
    return lines(entries.get(id), !failed && !longAgo());
  }
  function show(id: string, k: number, oneAtATime = false) {
    const choices = messages(id);
    if (!choices.length) return;
    const tile = tiles.get(id)!;
    if (tile === theater) masks?.setActive(false);
    paint(
      tile,
      entries.get(id)!,
      choices[k % choices.length],
      !failed && !longAgo(),
      oneAtATime,
    );
    tile.classList.add("show-peek");
  }
  const dwell = 4600;
  const gap = 1300;
  function cycle() {
    const picks = ids.filter((id) => messages(id).length);
    if (!picks.length) return;
    const id = picks[order % picks.length];
    const tile = tiles.get(id)!;
    const watching = () => tile.matches(":focus-within, :hover");
    if (watching()) {
      order++;
      timer = setTimeout(cycle, gap);
      return;
    }
    const delay = tile === theater && masks ? masks.delayBeforeFlip() : 0;
    if (delay > 0) {
      timer = setTimeout(cycle, Math.ceil(delay));
      return;
    }
    order++;
    const count = liveMessageCount(entries.get(id)!, !failed && !longAgo());
    let shown = 0;
    const pane = tile.querySelector<HTMLElement>(".pane")!;
    function chooseAxis() {
      const sideways = flipSideways(tile.classList.contains("medium"));
      if (sideways === tile.classList.contains("sideways")) return;
      // On the message side both the pane and the text are rotated 180°.
      // Orient them together before animating, so the text stays upright.
      pane.style.transition = "none";
      tile.classList.toggle("sideways", sideways);
      void getComputedStyle(pane).transform;
      pane.style.removeProperty("transition");
    }
    chooseAxis();
    function advance() {
      const k = offsets.get(id) ?? 0;
      show(id, k, count > 1);
      shown++;
      offsets.set(id, k + 1);
    }
    advance();
    function step() {
      if (watching()) {
        timer = setTimeout(step, 300);
        return;
      }
      endPass(pane);
      chooseAxis();
      if (
        shown < count &&
        !failed &&
        !longAgo() &&
        shown < messages(id).length
      ) {
        // The old message stays on the back while the next occupies the
        // hidden front. Restore the logo behind it once the turn lands.
        const copy = pane
          .querySelector(".peek-face")!
          .cloneNode(true) as HTMLElement;
        copy.classList.add("outgoing");
        pane.append(copy);
        pane.classList.add("passing");
        advance();
        timer = setTimeout(step, dwell);
        return;
      }
      tile.classList.remove("show-peek");
      tile.removeAttribute("title");
      if (tile === theater) masks?.setActive(true, true);
      timer = setTimeout(cycle, gap);
    }
    timer = setTimeout(step, dwell);
  }
  function light() {
    const root = document.documentElement;
    if (!root.dataset.period || (!paused && !editing && !document.hidden))
      root.dataset.period = period(new Date().getHours());
  }
  function closeMenu() {
    panel.hidden = true;
    eye.setAttribute("aria-expanded", "false");
  }
  function sync() {
    releaseTile();
    const quiet =
      !!dialog?.open || paused || reduce.matches || editing || document.hidden;
    const root = document.documentElement;
    root.classList.toggle("motion-off", quiet);
    root.classList.toggle("private-view", view === "logos");
    if (quiet) {
      masks?.setActive(false);
      camel?.classList.remove("greeting");
    }
    clearMotion();
    light();
    toggle.hidden = editing || reduce.matches;
    const action = paused ? "Play tiles" : "Pause tiles";
    toggle.querySelector("span")!.textContent = action;
    toggle.setAttribute("aria-label", action);
    switcher.hidden = editing;
    if (editing || document.hidden) closeMenu();
    panel
      .querySelectorAll<HTMLElement>("[data-view]")
      .forEach((b) =>
        b.setAttribute("aria-pressed", String(b.dataset.view === view)),
      );
    next.hidden =
      editing ||
      view !== "details" ||
      !ids.some((id) => messages(id).length > 1);
    if (editing || document.hidden) return;
    if (view === "details" || (view === "live" && reduce.matches)) {
      for (const id of ids) show(id, page);
      next.hidden = !ids.some((id) => messages(id).length > 1);
    } else if (view === "live" && !quiet) timer = setTimeout(cycle, 2100);
    masks?.setActive(!quiet && !theater?.classList.contains("show-peek"));
  }
  eye.addEventListener("click", () => {
    panel.hidden = !panel.hidden;
    eye.setAttribute("aria-expanded", String(!panel.hidden));
    if (!panel.hidden)
      panel
        .querySelector<HTMLElement>('[aria-pressed="true"]')
        ?.focus({ preventScroll: true });
  });
  panel.addEventListener("click", (e) => {
    const value = (e.target as Element).closest<HTMLElement>("[data-view]")
      ?.dataset.view;
    if (value !== "logos" && value !== "live" && value !== "details") return;
    view = value;
    page = 0;
    try {
      localStorage.setItem(options.viewKey, view);
    } catch {}
    closeMenu();
    eye.focus({ preventScroll: true });
    render();
  });
  document.addEventListener("pointerdown", (e) => {
    if (!switcher.contains(e.target as Node)) closeMenu();
  });
  document.addEventListener("focusin", (e) => {
    if (!switcher.contains(e.target as Node)) closeMenu();
  });
  document.addEventListener("keydown", (e) => {
    if (!panel.hidden && e.key === "Escape") {
      closeMenu();
      eye.focus();
    }
  });
  next.addEventListener("click", () => {
    page++;
    sync();
  });
  let expired = false;
  function render() {
    const stale = Boolean(longAgo());
    expired = stale;
    const concealed = editing || view === "logos";
    if (stamp)
      stamp.textContent = failed
        ? checkedAt
          ? "Refresh unavailable · showing previous highlights"
          : "Highlights temporarily unavailable"
        : checkedAt
          ? stale
            ? "Highlights may be out of date"
            : "Checked " +
              new Intl.DateTimeFormat(undefined, {
                month: "short",
                day: "numeric",
                hour: "numeric",
                minute: "2-digit",
              }).format(Date.parse(checkedAt))
          : "Waiting for highlights";
    for (const [id, tile] of tiles) {
      const data = entries.get(id),
        badge = tile.querySelector<HTMLElement>(".tile-badge")!,
        detail = tile.querySelector<HTMLElement>(".tile-status")!;
      const issue = data?.issue || "";
      const details = messages(id);
      const venues = tile.classList.contains("wide")
        ? data?.visual?.shows?.map((s) => s.venue)
        : undefined;
      if (concealed || tile.classList.contains("small")) {
        const face = tile.querySelector<HTMLElement>(".peek-face")!;
        const heading = face.querySelector<HTMLElement>(".peek-message")!;
        heading.textContent = "";
        face.prepend(heading);
        face
          .querySelectorAll(".story,.mini,.aged")
          .forEach((el) => el.remove());
      }
      badge.hidden =
        concealed || !issue || stale || failed || data?.state !== "attention";
      badge.title = badge.hidden ? "" : issue;
      detail.textContent = badge.hidden ? "" : issue;
      tile.setAttribute(
        "aria-label",
        concealed
          ? tile.dataset.name!
          : [
              tile.dataset.name,
              ...(details.length && (data?.state === "stale" || stale || failed)
                ? ["Older information"]
                : []),
              ...details,
              ...(venues ?? []),
              badge.hidden || details.includes(issue) ? null : issue,
            ]
              .filter(Boolean)
              .join(". "),
      );
    }
    sync();
  }
  async function refresh() {
    if (!options.load) return;
    try {
      const d = await options.load();
      if (!Array.isArray(d.tiles)) throw Error();
      if (
        failed ||
        checkedAt !== d.checkedAt ||
        expired !== Boolean(longAgo()) ||
        JSON.stringify([...entries.values()]) !== JSON.stringify(d.tiles)
      ) {
        checkedAt = d.checkedAt;
        entries = new Map(
          d.tiles.filter((t) => tiles.has(t.id)).map((t) => [t.id, t]),
        );
        failed = false;
        render();
      }
    } catch {
      if (!failed) {
        failed = true;
        render();
      }
    }
  }
  toggle.addEventListener("click", () => {
    paused = !paused;
    try {
      localStorage.setItem(options.pauseKey, String(paused));
    } catch {}
    sync();
  });
  reduce.addEventListener("change", sync);
  document.addEventListener("visibilitychange", () => {
    sync();
    if (!document.hidden) void refresh();
  });
  if (dialog && options.preview) {
    for (const tile of tiles.values()) {
      if (tile.tagName !== "BUTTON") continue;
      tile.addEventListener("click", () => {
        if (editing) return;
        options.preview!(tile, dialog);
        dialog.showModal();
        sync();
      });
    }
    dialog
      .querySelector("button")!
      .addEventListener("click", () => dialog.close());
    dialog.addEventListener("close", sync);
  }
  installEditor(
    deck,
    options.defaults,
    options.storage,
    (active) => {
      editing = active;
      render();
    },
    () => paused || reduce.matches,
  );
  render();
  void refresh();
  setInterval(() => {
    if (!document.hidden) {
      light();
      void refresh();
    }
  }, 60000);
}
