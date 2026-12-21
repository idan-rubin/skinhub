import {
  sizes,
  gridRows,
  byPosition,
  width,
  height,
  area,
  bottom,
  clamp,
  overlaps,
  type Layout,
  type Tile,
  type Size,
  type Rect,
} from "./grid.ts";
import { canonical, validLayout } from "./grid.ts";

type Drag = {
  tile: HTMLElement;
  pointer: number;
  startX: number;
  startY: number;
  dx: number;
  dy: number;
  x: number;
  y: number;
  active: boolean;
};
function isSize(v: unknown): v is Size {
  return typeof v === "string" && Object.hasOwn(sizes, v);
}

// Try the vacated space first, then the nearest available cells. Unrelated
// tiles stay put, including any gaps the owner has deliberately left.
function nearest(
  tile: Tile,
  placed: Tile[],
  cols: number,
  preferred: Tile | null,
): Tile {
  const free = (t: Tile) =>
    t.x >= 0 &&
    t.x + width(t) <= cols &&
    t.y >= 0 &&
    t.y + height(t) <= gridRows &&
    !placed.some((o) => overlaps(t, o));
  if (preferred && free(preferred)) return preferred;
  let best,
    score = Infinity;
  const end = Math.min(
    gridRows - height(tile),
    Math.max(tile.y, bottom(placed)),
  );
  for (let y = 0; y <= end; y++)
    for (let x = 0; x <= cols - width(tile); x++) {
      const cost = (tile.x - x) ** 2 + (tile.y - y) ** 2;
      if (cost >= score) continue;
      const next = { ...tile, x, y };
      if (free(next)) {
        best = next;
        score = cost;
      }
    }
  if (!best) throw Error("No free position for tile");
  return best;
}

export function change(
  layout: Layout,
  id: string,
  patch: Partial<Rect>,
): Layout {
  const { cols, tiles } = layout;
  const old = tiles.find((t) => t.id === id)!,
    target = { ...old, ...patch };
  target.x = clamp(target.x, cols - width(target));
  target.y = clamp(target.y, gridRows - height(target));
  if (old.x === target.x && old.y === target.y && old.size === target.size)
    return layout;
  const placed = [target],
    displaced: Tile[] = [];
  for (const t of tiles) {
    if (t.id === id) continue;
    (overlaps(t, target) ? displaced : placed).push(t);
  }
  displaced.sort((a, b) => area(b) - area(a) || byPosition(a, b));
  for (const tile of displaced) {
    const preferred =
      old.size === target.size && area(tile) <= area(old)
        ? {
            ...tile,
            x: old.x + tile.x - target.x,
            y: old.y + tile.y - target.y,
          }
        : null;
    placed.push(nearest(tile, placed, cols, preferred));
  }
  return { cols, tiles: placed.sort(byPosition) };
}

// Fold the two desktop halves into four-column pages on narrow screens.
// A tile straddling the fold is fitted without changing the saved coordinates.
export function fit(layout: Layout, cols: 4 | 8): Layout {
  if (layout.cols === cols) return layout;
  const tiles: Tile[] = [];
  for (const tile of [...layout.tiles].sort(byPosition)) {
    const page = cols === 4 ? Math.floor(tile.x / 4) : Math.floor(tile.y / 4);
    const x =
      cols === 4
        ? Math.min(tile.x % 4, 4 - width(tile))
        : tile.x + 4 * (page % 2);
    const y =
      cols === 4
        ? Math.floor(tile.y / 4) * 8 + 4 * page + (tile.y % 4)
        : Math.floor(page / 2) * 4 + (tile.y % 4);
    const next = { ...tile, x, y: Math.min(y, gridRows - height(tile)) };
    tiles.push(nearest(next, tiles, cols, next));
  }
  return { cols, tiles: tiles.sort(byPosition) };
}

function setBounds(element: HTMLElement, t: Rect) {
  element.style.setProperty("--col", String(t.x + 1));
  element.style.setProperty("--row", String(t.y + 1));
  element.style.setProperty("--w", String(width(t)));
  element.style.setProperty("--h", String(height(t)));
}

export function installEditor(
  deck: HTMLElement,
  defaults: Layout,
  storageKey: string,
  onModeChange: (active: boolean) => void,
  quiet: () => boolean,
) {
  const $ = (selector: string) =>
    document.querySelector<HTMLElement>(selector)!;
  const header = $("header"),
    edit = $("#edit"),
    done = $("#done"),
    cancel = $("#cancel");
  const reset = $("#reset"),
    help = $("#edit-help"),
    instructions = $("#instructions");
  const picker = $("#sizes"),
    pin = $("#pin"),
    notice = $("#announce"),
    status = $("#layout-status");
  const hint = instructions.textContent;
  const narrow = matchMedia("(max-width: 800px)");
  const columns = (): 4 | 8 => (narrow.matches ? 4 : 8);
  const links = [...deck.querySelectorAll<HTMLElement>(".tile")];
  const id = (tile: HTMLElement) => tile.dataset.skin!;
  const items = new Map(links.map((tile) => [id(tile), tile]));
  const urls = new Map(links.map((tile) => [tile, tile.getAttribute("href")!]));
  const label = (tile: HTMLElement) =>
    tile.querySelector(".label")!.textContent!;
  const mark = document.createElement("div");
  mark.className = "drop-mark";
  mark.setAttribute("aria-hidden", "true");
  let saved = defaults,
    editing = false,
    selected: HTMLElement | null = null,
    drag: Drag | null = null,
    frame = 0,
    skipClick = false;
  try {
    const local: unknown = JSON.parse(
      localStorage.getItem(storageKey) ?? "null",
    );
    if (validLayout(local, [...items.keys()])) saved = canonical(local);
  } catch {
    // Storage is optional in an embedded or private browser.
  }
  let draft = saved,
    view = fit(saved, columns()),
    rows = 0;
  const current = (tile: HTMLElement) =>
    view.tiles.find((t) => t.id === id(tile))!;

  function drawGrid() {
    deck.querySelectorAll(".guide").forEach((cell) => cell.remove());
    const used = bottom(view.tiles);
    if (!editing) return;
    rows = Math.min(gridRows, Math.max(4, used + 1));
    const cells = document.createDocumentFragment();
    for (let y = 0; y < rows; y++)
      for (let x = 0; x < view.cols; x++) {
        const cell = document.createElement("div"),
          spot: Rect = { x, y, size: "small" };
        const owner = view.tiles.find((t) => overlaps(t, spot));
        if (owner?.size === "small") continue;
        cell.className = "guide " + (owner ? "occupied" : "empty");
        cell.setAttribute("aria-hidden", "true");
        setBounds(cell, spot);
        cells.append(cell);
      }
    deck.append(cells);
  }

  function render(animate = false, reveal: HTMLElement | null = null) {
    const before =
      animate && !quiet()
        ? new Map(links.map((tile) => [tile, tile.getBoundingClientRect()]))
        : null;
    view = fit(draft, columns());
    // DOM order follows the visible layout for keyboard and screen reader users.
    const sorted = [...view.tiles].sort(byPosition);
    const order = [...deck.querySelectorAll(".tile")];
    for (const t of sorted) {
      const tile = items.get(t.id)!;
      for (const size of Object.keys(sizes))
        tile.classList.toggle(size, size === t.size);
      tile.classList.toggle(
        "pinned",
        !!t.pinned && !!tile.querySelector(".highlight")?.textContent,
      );
      setBounds(tile, t);
    }
    if (sorted.some((t, i) => items.get(t.id)! !== order[i]))
      deck.prepend(...sorted.map((t) => items.get(t.id)!));
    drawGrid();
    // Reveal the final bounds before the transition scales a growing tile down.
    if (reveal) {
      const top = window.scrollY;
      reveal.scrollIntoView({ block: "nearest", inline: "nearest" });
      if (window.scrollY !== top) return;
    }
    if (before)
      for (const [tile, rect] of before) {
        const now = tile.getBoundingClientRect(),
          x = rect.x - now.x,
          y = rect.y - now.y;
        if (x || y || rect.width !== now.width || rect.height !== now.height) {
          const transform =
            "translate(" +
            x +
            "px," +
            y +
            "px) scale(" +
            rect.width / now.width +
            "," +
            rect.height / now.height +
            ")";
          tile.animate(
            [
              { transform, transformOrigin: "top left" },
              { transform: "none", transformOrigin: "top left" },
            ],
            { duration: 190, easing: "cubic-bezier(.2,.8,.3,1)" },
          );
        }
      }
  }
  function select(tile: HTMLElement | null, message?: string) {
    selected = tile;
    deck.classList.toggle("can-place", !!tile);
    for (const link of links)
      link.setAttribute("aria-pressed", String(link === tile));
    picker.hidden = !tile;
    pin.hidden =
      !tile ||
      current(tile).size === "small" ||
      !tile.querySelector(".highlight")?.textContent;
    instructions.classList.toggle("has-tile", !!tile);
    instructions.textContent = tile ? label(tile) : hint;
    if (tile) {
      pin.setAttribute("aria-pressed", String(!!current(tile).pinned));
      picker.setAttribute("aria-label", label(tile) + " size");
      for (const b of picker.querySelectorAll("button")) {
        b.setAttribute(
          "aria-pressed",
          String(b.dataset.size === current(tile).size),
        );
      }
    }
    notice.textContent =
      message ||
      (tile
        ? label(tile) + " selected. Choose a size or a destination."
        : hint);
  }
  function mode(active: boolean) {
    stopDrag();
    editing = active;
    edit.hidden = active;
    done.hidden = cancel.hidden = help.hidden = !active;
    document.documentElement.classList.toggle("editing", active);
    select(null);
    for (const tile of links) {
      if (active) {
        tile.removeAttribute("href");
        tile.setAttribute("role", "button");
        tile.tabIndex = 0;
      } else {
        if (urls.get(tile)) tile.setAttribute("href", urls.get(tile)!);
        for (const attr of ["role", "tabindex", "aria-pressed"])
          tile.removeAttribute(attr);
      }
    }
    // Restore the committed sizes before choosing which live face to draw.
    render();
    onModeChange(active);
    (active ? cancel : edit).focus({ preventScroll: true });
  }
  edit.hidden = false;
  edit.addEventListener("click", () => {
    mode(true);
  });
  cancel.addEventListener("click", () => {
    draft = saved;
    mode(false);
  });
  reset.addEventListener("click", () => {
    stopDrag();
    draft = defaults;
    render(true);
    select(null, "Original layout restored. Choose Done to save.");
  });
  done.addEventListener("click", () => {
    saved = draft;
    mode(false);
    try {
      localStorage.setItem(storageKey, JSON.stringify(canonical(saved)));
      status.textContent = "";
      notice.textContent = "Layout saved in this browser.";
    } catch {
      status.textContent =
        "Storage is unavailable. Your layout will last until you reload.";
    }
  });

  function apply(tile: HTMLElement, patch: Partial<Rect>, keep = false) {
    const next = change(view, id(tile), patch);
    if (next !== view) {
      draft = next;
      render(true, keep ? tile : null);
    }
    const t = current(tile);
    select(
      keep ? tile : null,
      label(tile) +
        ", " +
        t.size +
        ", column " +
        (t.x + 1) +
        ", row " +
        (t.y + 1) +
        ".",
    );
    tile.focus({ preventScroll: true });
  }
  picker.addEventListener("click", (e) => {
    const size = (e.target as Element).closest<HTMLElement>("[data-size]")
      ?.dataset.size;
    if (selected && isSize(size)) apply(selected, { size }, true);
  });
  pin.addEventListener("click", () => {
    if (!selected) return;
    const pinned = !current(selected).pinned;
    const key = id(selected);
    draft = {
      ...draft,
      tiles: draft.tiles.map((t) => (t.id === key ? { ...t, pinned } : t)),
    };
    render();
    select(
      selected,
      label(selected) + (pinned ? " update pinned." : " update unpinned."),
    );
  });
  function choose(tile: HTMLElement) {
    if (!selected || tile === selected) {
      select(selected ? null : tile);
      return;
    }
    const { x, y } = current(tile);
    apply(selected, { x, y });
  }
  deck.addEventListener("click", (event) => {
    if (!editing) return;
    event.preventDefault();
    if (skipClick && event.detail) {
      skipClick = false;
      return;
    }
    const tile = (event.target as Element).closest<HTMLElement>(".tile");
    if (tile) choose(tile);
    else if (selected) {
      const cell = (event.target as Element).closest<HTMLElement>(
        ".guide.empty",
      );
      if (!cell) return;
      apply(selected, {
        x: Number(cell.style.getPropertyValue("--col")) - 1,
        y: Number(cell.style.getPropertyValue("--row")) - 1,
      });
    }
  });
  document.addEventListener("keydown", (event) => {
    if (!editing) return;
    if (event.key === "Escape") {
      event.preventDefault();
      if (drag || selected) {
        stopDrag();
        select(null);
      } else cancel.click();
      return;
    }
    const tile = (event.target as Element).closest<HTMLElement>(".tile");
    if (!tile || drag || event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      if (!event.repeat) choose(tile);
      return;
    }
    const offset = {
      ArrowUp: [0, -1],
      ArrowDown: [0, 1],
      ArrowLeft: [-1, 0],
      ArrowRight: [1, 0],
    }[event.key];
    const size: Size | undefined = (
      { 1: "small", 2: "medium", 3: "wide" } as Record<string, Size>
    )[event.key];
    if (size || offset) {
      event.preventDefault();
      const t = current(tile);
      apply(
        tile,
        size ? { size } : { x: t.x + offset![0], y: t.y + offset![1] },
        true,
      );
    }
  });

  // Use the grab offset so a wide tile never jumps to put its corner at the cursor.
  function destination() {
    if (!drag) return null;
    const { tile, x, y, dx, dy } = drag;
    const box = deck.getBoundingClientRect(),
      t = current(tile);
    if (
      x < box.left ||
      x > box.right ||
      y < Math.max(header.getBoundingClientRect().bottom, box.top) ||
      y > box.bottom
    )
      return null;
    const gap = parseFloat(getComputedStyle(deck).columnGap),
      step = (box.width + gap) / view.cols;
    return {
      x: clamp(Math.round((x - dx - box.left) / step), view.cols - width(t)),
      y: clamp(Math.round((y - dy - box.top) / step), rows - height(t)),
    };
  }
  function preview() {
    if (!drag) return;
    const { tile, x, y, dx, dy } = drag,
      home = tile.getBoundingClientRect();
    tile.style.setProperty("--drag-x", x - dx - home.left + "px");
    tile.style.setProperty("--drag-y", y - dy - home.top + "px");
    const spot = destination(),
      target = spot && { ...current(tile), ...spot };
    for (const t of view.tiles) {
      items
        .get(t.id)!
        .classList.toggle(
          "displaced",
          !!target && t.id !== target.id && overlaps(target, t),
        );
    }
    if (!target) {
      mark.remove();
      return;
    }
    setBounds(mark, target);
    if (!mark.isConnected) deck.append(mark);
  }
  function scrollEdge() {
    if (!drag?.active) return;
    const edge = 50;
    const top = header.getBoundingClientRect().bottom;
    const delta =
      Math.min(0, drag.y - top - edge) ||
      Math.max(0, drag.y - innerHeight + edge);
    if (!delta) return;
    const previous = window.scrollY;
    window.scrollBy(
      0,
      Math.sign(delta) * Math.min(15, Math.ceil(Math.abs(delta) * 0.3)),
    );
    if (previous !== window.scrollY) {
      preview();
      frame = requestAnimationFrame(scrollEdge);
    }
  }
  function stopDrag() {
    if (!drag) return;
    const { tile, pointer } = drag;
    drag = null;
    cancelAnimationFrame(frame);
    if (tile.hasPointerCapture(pointer)) tile.releasePointerCapture(pointer);
    tile.classList.remove("drag-source");
    tile.style.removeProperty("--drag-x");
    tile.style.removeProperty("--drag-y");
    mark.remove();
    for (const link of links) link.classList.remove("displaced");
  }
  deck.addEventListener("pointerdown", (event) => {
    const tile = (event.target as Element).closest<HTMLElement>(".tile");
    if (!editing || !tile || !event.isPrimary || event.button !== 0 || drag)
      return;
    skipClick = false;
    const rect = tile.getBoundingClientRect();
    drag = {
      tile,
      pointer: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      startX: event.clientX,
      startY: event.clientY,
      dx: event.clientX - rect.left,
      dy: event.clientY - rect.top,
      active: false,
    };
    tile.setPointerCapture(event.pointerId);
  });
  deck.addEventListener("pointermove", (event) => {
    if (!drag || event.pointerId !== drag.pointer) return;
    drag.x = event.clientX;
    drag.y = event.clientY;
    if (!drag.active) {
      if (Math.hypot(drag.x - drag.startX, drag.y - drag.startY) < 7) return;
      drag.active = skipClick = true;
      select(null);
      drag.tile.classList.add("drag-source");
    }
    preview();
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(scrollEdge);
  });
  deck.addEventListener("pointerup", (event) => {
    if (!drag || event.pointerId !== drag.pointer) return;
    const { tile, active } = drag;
    drag.x = event.clientX;
    drag.y = event.clientY;
    const dest = active && destination();
    stopDrag();
    if (dest) apply(tile, dest);
  });
  for (const type of ["lostpointercapture", "pointercancel"] as const) {
    deck.addEventListener(type, (e) => {
      if (drag?.pointer === e.pointerId) stopDrag();
    });
  }
  window.addEventListener("blur", stopDrag);
  window.addEventListener("resize", stopDrag);
  narrow.addEventListener("change", () => {
    stopDrag();
    render();
  });
  render();
}
